import { describeFilter } from '../core/filters';
import { computeStats } from '../core/stats';
import { redactSecrets } from '../core/redaction';
import type {
  EnvironmentInfo,
  LogEntry,
  LogFilter,
  LogLevel,
  LogLensSettings,
  LogSource,
  ScreenshotResult,
} from '../core/types';

const WIDTH = 1400;
const PADDING = 48;
const SCALE = 2;
const MAX_LOGICAL_HEIGHT = 15000;
const CARD_GAP = 12;
const MONO_FONT = 'ui-monospace, "Cascadia Code", Consolas, "Courier New", monospace';
const UI_FONT = '"Segoe UI", -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif';

interface Theme {
  readonly background: string;
  readonly panel: string;
  readonly panelStrong: string;
  readonly border: string;
  readonly foreground: string;
  readonly muted: string;
  readonly accent: string;
  readonly error: string;
  readonly warn: string;
  readonly info: string;
  readonly debug: string;
  readonly trace: string;
  readonly fatal: string;
  readonly success: string;
}

interface WrappedText {
  readonly lines: readonly string[];
  readonly truncated: boolean;
}

interface EntryLayout {
  readonly entry: LogEntry;
  readonly badge: string;
  readonly message: WrappedText;
  readonly details: WrappedText | undefined;
  readonly stack: WrappedText | undefined;
  readonly height: number;
}

interface Layout {
  readonly entries: readonly EntryLayout[];
  readonly omitted: number;
  readonly contentHeight: number;
}

function cssVariable(name: string, fallback: string): string {
  const value = getComputedStyle(document.body).getPropertyValue(name).trim();
  return value.length > 0 ? value : fallback;
}

function resolveTheme(): Theme {
  return {
    background: cssVariable('--vscode-editor-background', '#0b1220'),
    panel: cssVariable('--vscode-editorWidget-background', '#111c31'),
    panelStrong: cssVariable('--vscode-sideBar-background', '#0e1728'),
    border: cssVariable('--vscode-panel-border', '#26344d'),
    foreground: cssVariable('--vscode-editor-foreground', '#e6edf7'),
    muted: cssVariable('--vscode-descriptionForeground', '#9fb0c8'),
    accent: cssVariable('--vscode-textLink-foreground', '#4da3ff'),
    error: cssVariable('--vscode-errorForeground', '#f14c4c'),
    warn: cssVariable('--vscode-editorWarning-foreground', '#f5a623'),
    info: cssVariable('--vscode-charts-blue', '#4da3ff'),
    debug: cssVariable('--vscode-charts-purple', '#b18cff'),
    trace: cssVariable('--vscode-charts-foreground', '#8b9bb4'),
    fatal: cssVariable('--vscode-charts-red', '#ff4d6d'),
    success: cssVariable('--vscode-testing-iconPassed', '#4ec9b0'),
  };
}

function levelColor(level: LogLevel, theme: Theme): string {
  switch (level) {
    case 'trace':
      return theme.trace;
    case 'debug':
      return theme.debug;
    case 'info':
      return theme.info;
    case 'warn':
      return theme.warn;
    case 'error':
      return theme.error;
    case 'fatal':
      return theme.fatal;
  }
}

function roundRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const safeRadius = Math.max(0, Math.min(radius, width / 2, height / 2));
  context.beginPath();
  context.moveTo(x + safeRadius, y);
  context.arcTo(x + width, y, x + width, y + height, safeRadius);
  context.arcTo(x + width, y + height, x, y + height, safeRadius);
  context.arcTo(x, y + height, x, y, safeRadius);
  context.arcTo(x, y, x + width, y, safeRadius);
  context.closePath();
}

function fillRoundRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  color: string | CanvasGradient,
  alpha = 1,
): void {
  context.save();
  context.globalAlpha = alpha;
  context.fillStyle = color;
  roundRect(context, x, y, width, height, radius);
  context.fill();
  context.restore();
}

function wrapText(
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): WrappedText {
  const redacted = redactSecrets(text).replace(/\r\n?/g, '\n');
  const paragraphs = redacted.split('\n');
  const lastParagraph = paragraphs[paragraphs.length - 1];
  const lines: string[] = [];
  let truncated = false;

  for (const paragraph of paragraphs) {
    if (lines.length >= maxLines) {
      truncated = true;
      break;
    }
    if (paragraph.length === 0) {
      lines.push('');
      continue;
    }
    let current = '';
    const tokens = paragraph.split(/(\s+)/);
    for (const token of tokens) {
      if (token.length === 0) {
        continue;
      }
      const candidate = current + token;
      if (context.measureText(candidate).width <= maxWidth) {
        current = candidate;
        continue;
      }
      if (current.trim().length > 0) {
        lines.push(current.trimEnd());
        if (lines.length >= maxLines) {
          truncated = true;
          break;
        }
        current = token.trimStart();
      } else {
        // Break very long tokens (URLs, hashes, minified stacks) by character.
        let chunk = '';
        for (const character of token) {
          if (context.measureText(chunk + character).width > maxWidth) {
            lines.push(chunk);
            if (lines.length >= maxLines) {
              truncated = true;
              break;
            }
            chunk = character;
          } else {
            chunk += character;
          }
        }
        current = chunk;
      }
      if (truncated) {
        break;
      }
    }
    if (truncated && lines.length >= maxLines) {
      break;
    }
    if (current.trim().length > 0) {
      lines.push(current.trimEnd());
      if (lines.length >= maxLines && paragraph !== lastParagraph) {
        truncated = true;
        break;
      }
    }
  }

  if (lines.length > maxLines) {
    return { lines: lines.slice(0, maxLines), truncated: true };
  }
  if (truncated && lines.length > 0) {
    const lastIndex = lines.length - 1;
    const last = lines[lastIndex];
    if (last !== undefined) {
      lines[lastIndex] = `${last.replace(/…$/, '')}…`;
    }
  }
  return { lines, truncated };
}

function buildLayout(
  measure: CanvasRenderingContext2D,
  entries: readonly LogEntry[],
  settings: LogLensSettings,
): Layout {
  const cardWidth = WIDTH - PADDING * 2;
  const textWidth = cardWidth - 56;
  const maxEntries = Math.max(10, Math.min(500, Math.floor(settings.screenshotMaxEntries)));
  const visible = entries.slice(0, maxEntries);
  const layouts: EntryLayout[] = [];
  let usedHeight = 0;
  let omitted = Math.max(0, entries.length - visible.length);

  for (const entry of visible) {
    if (usedHeight > MAX_LOGICAL_HEIGHT - 320) {
      omitted += 1;
      continue;
    }

    measure.font = `600 17px ${UI_FONT}`;
    const message = wrapText(measure, entry.message, textWidth, 5);

    let details: WrappedText | undefined;
    if (entry.details !== undefined && entry.details.length > 0) {
      measure.font = `400 13px ${MONO_FONT}`;
      details = wrapText(measure, entry.details, textWidth - 8, 8);
    }

    let stack: WrappedText | undefined;
    if (entry.stack !== undefined && entry.stack.length > 0) {
      measure.font = `400 12.5px ${MONO_FONT}`;
      stack = wrapText(measure, entry.stack, textWidth - 8, 12);
    }

    const height =
      18 +
      22 +
      8 +
      message.lines.length * 24 +
      (message.truncated ? 18 : 0) +
      (details !== undefined
        ? 12 + 16 + details.lines.length * 19 + (details.truncated ? 18 : 0)
        : 0) +
      (stack !== undefined ? 12 + 16 + stack.lines.length * 18 + (stack.truncated ? 18 : 0) : 0) +
      18;

    layouts.push({
      entry,
      badge: entry.level.toUpperCase(),
      message,
      details,
      stack,
      height: Math.max(78, height),
    });
    usedHeight += Math.max(78, height) + CARD_GAP;
  }

  return { entries: layouts, omitted, contentHeight: usedHeight };
}

function drawLogo(context: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  const gradient = context.createLinearGradient(x, y, x + size, y + size);
  gradient.addColorStop(0, '#3b82f6');
  gradient.addColorStop(1, '#22d3ee');
  fillRoundRect(context, x, y, size, size, 16, gradient);
  context.save();
  context.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  context.lineWidth = 3.2;
  context.beginPath();
  context.arc(x + size * 0.44, y + size * 0.44, size * 0.2, 0, Math.PI * 2);
  context.stroke();
  context.beginPath();
  context.moveTo(x + size * 0.58, y + size * 0.58);
  context.lineTo(x + size * 0.76, y + size * 0.76);
  context.stroke();
  context.restore();
}

function drawPill(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string,
  color: string,
  theme: Theme,
  alpha = 0.16,
): number {
  context.font = `600 13px ${UI_FONT}`;
  const width = Math.ceil(context.measureText(label).width) + 24;
  fillRoundRect(context, x, y, width, 26, 13, color, alpha);
  context.fillStyle = color;
  context.textBaseline = 'middle';
  context.fillText(label, x + 12, y + 14);
  void theme;
  return width;
}

function drawEntry(
  context: CanvasRenderingContext2D,
  layout: EntryLayout,
  y: number,
  theme: Theme,
  sources: readonly LogSource[],
): void {
  const cardX = PADDING;
  const cardWidth = WIDTH - PADDING * 2;
  const cardHeight = layout.height;
  const color = levelColor(layout.entry.level, theme);
  const sourceLabel =
    sources.find((source) => source.id === layout.entry.source)?.label ??
    layout.entry.sourceLabel ??
    layout.entry.source;

  fillRoundRect(context, cardX, y, cardWidth, cardHeight, 14, theme.panel, 0.94);
  context.save();
  context.strokeStyle = theme.border;
  context.lineWidth = 1;
  roundRect(context, cardX + 0.5, y + 0.5, cardWidth - 1, cardHeight - 1, 14);
  context.stroke();
  context.restore();
  fillRoundRect(context, cardX, y, 5, cardHeight, 2.5, color);

  const innerX = cardX + 26;
  let cursorY = y + 18;

  context.textBaseline = 'top';
  const badgeWidth = 70;
  fillRoundRect(context, innerX, cursorY, badgeWidth, 22, 6, color, 0.16);
  context.fillStyle = color;
  context.font = `700 11px ${UI_FONT}`;
  context.fillText(layout.badge, innerX + 10, cursorY + 5);

  context.fillStyle = theme.muted;
  context.font = `500 13px ${UI_FONT}`;
  const time = new Date(layout.entry.timestamp).toLocaleString();
  context.fillText(time, innerX + badgeWidth + 12, cursorY + 4);

  const tags = [
    ...(layout.entry.tags ?? []),
    ...(layout.entry.workspace !== undefined ? [layout.entry.workspace] : []),
  ].join(' · ');
  context.textAlign = 'right';
  context.fillStyle = theme.muted;
  context.font = `500 13px ${UI_FONT}`;
  context.fillText(
    redactSecrets(tags.length > 0 ? `${sourceLabel} · ${tags}` : sourceLabel).slice(0, 100),
    cardX + cardWidth - 24,
    cursorY + 4,
  );
  context.textAlign = 'left';

  cursorY += 30;
  context.fillStyle = theme.foreground;
  context.font = `600 17px ${UI_FONT}`;
  for (const line of layout.message.lines) {
    context.fillText(line, innerX, cursorY);
    cursorY += 24;
  }
  if (layout.message.truncated) {
    context.fillStyle = theme.muted;
    context.font = `400 12px ${UI_FONT}`;
    context.fillText('... message truncated in screenshot', innerX, cursorY);
    cursorY += 18;
  }

  const drawSection = (
    label: string,
    wrapped: WrappedText,
    lineHeight: number,
    fontSize: number,
  ): void => {
    cursorY += 12;
    context.fillStyle = theme.muted;
    context.font = `700 11px ${UI_FONT}`;
    context.fillText(label.toUpperCase(), innerX, cursorY);
    cursorY += 16;
    context.font = `400 ${fontSize}px ${MONO_FONT}`;
    context.fillStyle =
      layout.entry.level === 'error' || layout.entry.level === 'fatal'
        ? theme.foreground
        : theme.muted;
    for (const line of wrapped.lines) {
      context.fillText(line, innerX, cursorY);
      cursorY += lineHeight;
    }
    if (wrapped.truncated) {
      context.fillStyle = theme.muted;
      context.font = `400 12px ${UI_FONT}`;
      context.fillText('... truncated', innerX, cursorY);
      cursorY += 18;
    }
  };

  if (layout.details !== undefined) {
    drawSection('Details', layout.details, 19, 13);
  }
  if (layout.stack !== undefined) {
    drawSection('Stack', layout.stack, 18, 12.5);
  }
}

function drawEmptyState(
  context: CanvasRenderingContext2D,
  y: number,
  theme: Theme,
  filtered: boolean,
): void {
  const cardX = PADDING;
  const cardWidth = WIDTH - PADDING * 2;
  const height = 150;
  fillRoundRect(context, cardX, y, cardWidth, height, 14, theme.panel, 0.94);
  context.strokeStyle = theme.border;
  context.lineWidth = 1;
  roundRect(context, cardX + 0.5, y + 0.5, cardWidth - 1, height - 1, 14);
  context.stroke();

  context.textAlign = 'center';
  context.fillStyle = theme.muted;
  context.font = `600 20px ${UI_FONT}`;
  context.fillText(
    filtered ? 'No entries match these filters' : 'No log entries captured yet',
    cardX + cardWidth / 2,
    y + 58,
  );
  context.font = `400 14px ${UI_FONT}`;
  context.fillText(
    filtered
      ? 'Adjust the panel filters and capture again.'
      : 'Errors and failures will appear here automatically.',
    cardX + cardWidth / 2,
    y + 90,
  );
  context.textAlign = 'left';
}

export function renderLogScreenshot(input: {
  readonly entries: readonly LogEntry[];
  readonly sources: readonly LogSource[];
  readonly settings: LogLensSettings;
  readonly environment: EnvironmentInfo;
  readonly filter: LogFilter;
  readonly extensionVersion: string;
  readonly filtered: boolean;
  readonly now?: number;
}): ScreenshotResult {
  const theme = resolveTheme();
  const now = input.now ?? Date.now();
  const stats = computeStats(input.entries);
  const measureCanvas = document.createElement('canvas');
  measureCanvas.width = WIDTH;
  measureCanvas.height = 10;
  const measure = measureCanvas.getContext('2d');
  if (measure === null) {
    throw new Error('Canvas 2D is not available in this webview');
  }
  const layout = buildLayout(measure, input.entries, input.settings);

  const heroHeight = 170;
  const filterLineHeight = 46;
  const entryStart = PADDING + heroHeight + filterLineHeight;
  const entryHeight =
    layout.entries.length === 0
      ? 150 + CARD_GAP
      : layout.entries.reduce((total, entry) => total + entry.height + CARD_GAP, 0);
  const omittedHeight = layout.omitted > 0 ? 38 : 0;
  const footerHeight = 64;
  const logicalHeight = Math.min(
    MAX_LOGICAL_HEIGHT,
    Math.max(720, entryStart + entryHeight + omittedHeight + footerHeight + PADDING),
  );

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH * SCALE;
  canvas.height = Math.ceil(logicalHeight * SCALE);
  const context = canvas.getContext('2d');
  if (context === null) {
    throw new Error('Canvas 2D is not available in this webview');
  }
  context.scale(SCALE, SCALE);
  context.fillStyle = theme.background;
  context.fillRect(0, 0, WIDTH, logicalHeight);

  const heroGradient = context.createLinearGradient(
    PADDING,
    PADDING,
    WIDTH - PADDING,
    PADDING + 170,
  );
  heroGradient.addColorStop(0, theme.panelStrong);
  heroGradient.addColorStop(1, theme.panel);
  fillRoundRect(
    context,
    PADDING,
    PADDING - 8,
    WIDTH - PADDING * 2,
    heroHeight,
    22,
    heroGradient,
    0.98,
  );
  context.save();
  context.strokeStyle = theme.border;
  context.lineWidth = 1;
  roundRect(context, PADDING + 0.5, PADDING - 7.5, WIDTH - PADDING * 2 - 1, heroHeight - 1, 22);
  context.stroke();
  context.restore();

  drawLogo(context, PADDING + 28, PADDING + 20, 62);

  context.textBaseline = 'top';
  context.fillStyle = theme.foreground;
  context.font = `700 40px ${UI_FONT}`;
  context.fillText('Log Lens', PADDING + 108, PADDING + 20);
  context.fillStyle = theme.muted;
  context.font = `400 16px ${UI_FONT}`;
  context.fillText(
    'Local error capture and report · nothing was uploaded',
    PADDING + 110,
    PADDING + 72,
  );

  context.textAlign = 'right';
  context.fillStyle = theme.muted;
  context.font = `500 14px ${UI_FONT}`;
  context.fillText(
    `Log Lens v${input.extensionVersion} · ${new Date(now).toLocaleString()}`,
    WIDTH - PADDING - 28,
    PADDING + 26,
  );
  context.fillStyle = theme.muted;
  context.font = `400 13px ${UI_FONT}`;
  context.fillText(
    `${input.environment.workspaceName ?? '(no workspace)'} · ${input.environment.os}`,
    WIDTH - PADDING - 28,
    PADDING + 50,
  );
  context.textAlign = 'left';

  const pills = [
    `${stats.total} ${stats.total === 1 ? 'entry' : 'entries'}`,
    `${stats.errors} ${stats.errors === 1 ? 'error' : 'errors'}`,
    `${stats.warnings} ${stats.warnings === 1 ? 'warning' : 'warnings'}`,
    `${input.sources.length} ${input.sources.length === 1 ? 'source' : 'sources'}`,
  ];
  const pillColors = [theme.accent, theme.error, theme.warn, theme.success];
  let pillX = PADDING + 28;
  const pillY = PADDING + 112;
  for (let index = 0; index < pills.length; index += 1) {
    const label = pills[index];
    const color = pillColors[index];
    if (label === undefined || color === undefined) {
      continue;
    }
    pillX += drawPill(context, pillX, pillY, label, color, theme) + 10;
  }

  context.fillStyle = theme.muted;
  context.font = `400 13px ${UI_FONT}`;
  context.fillText(
    `Filter: ${describeFilter(input.filter)}`,
    PADDING + 4,
    PADDING + heroHeight + 10,
  );
  context.textAlign = 'right';
  context.fillText(
    `Capture level: ${input.settings.captureLevel} · Retention: ${input.settings.retentionDays}d · Max: ${input.settings.maxEntries}`,
    WIDTH - PADDING - 4,
    PADDING + heroHeight + 10,
  );
  context.textAlign = 'left';

  let cursorY = entryStart;
  if (layout.entries.length === 0) {
    drawEmptyState(context, cursorY, theme, input.filtered);
    cursorY += 150 + CARD_GAP;
  } else {
    for (const entry of layout.entries) {
      drawEntry(context, entry, cursorY, theme, input.sources);
      cursorY += entry.height + CARD_GAP;
    }
  }

  if (layout.omitted > 0) {
    context.fillStyle = theme.muted;
    context.font = `500 13px ${UI_FONT}`;
    context.fillText(
      `+ ${layout.omitted} more ${layout.omitted === 1 ? 'entry' : 'entries'} not shown. Use Export Logs for the complete report.`,
      PADDING + 4,
      cursorY + 8,
    );
    cursorY += omittedHeight;
  }

  const footerY = Math.min(logicalHeight - 34, cursorY + 20);
  context.strokeStyle = theme.border;
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(PADDING, footerY - 12);
  context.lineTo(WIDTH - PADDING, footerY - 12);
  context.stroke();
  context.fillStyle = theme.muted;
  context.font = `400 12px ${UI_FONT}`;
  context.fillText('Generated locally by Log Lens. No data was uploaded.', PADDING, footerY);
  context.textAlign = 'right';
  context.fillText(
    input.filtered ? 'Filtered log view' : 'Complete log view',
    WIDTH - PADDING,
    footerY,
  );
  context.textAlign = 'left';

  return {
    dataUrl: canvas.toDataURL('image/png'),
    width: canvas.width,
    height: canvas.height,
  };
}
