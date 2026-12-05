import { ICONS, type IconName } from './icons';

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className !== undefined) {
    node.className = className;
  }
  if (text !== undefined) {
    node.textContent = text;
  }
  return node;
}

export function svgIcon(name: IconName, className = 'icon'): SVGSVGElement {
  const svg = document.createElementNS(SVG_NAMESPACE, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.8');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('class', className);
  for (const pathData of ICONS[name]) {
    const path = document.createElementNS(SVG_NAMESPACE, 'path');
    path.setAttribute('d', pathData);
    svg.append(path);
  }
  return svg;
}

export function button(label: string, iconName: IconName, className = 'button'): HTMLButtonElement {
  const element = el('button', className);
  element.type = 'button';
  element.append(svgIcon(iconName), el('span', 'button-label', label));
  return element;
}

export function clearNode(node: Element): void {
  while (node.firstChild !== null) {
    node.firstChild.remove();
  }
}

export function setHidden(node: HTMLElement, hidden: boolean): void {
  node.hidden = hidden;
}
