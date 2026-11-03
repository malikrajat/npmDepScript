import type { RunContext } from '../../shared/types';
import { element } from '../dom';

export function renderFooter(runContext: RunContext | null): HTMLElement {
  const footer = element('footer', 'footer');
  const details = runContext ? ` · ${runContext.runner} · ${runContext.workingDirectory}` : '';

  footer.append(
    element(
      'span',
      undefined,
      `Scripts run in the VS Code terminal${details} · package.json changes refresh automatically`,
    ),
  );
  return footer;
}
