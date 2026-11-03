export function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);

  if (className) {
    node.className = className;
  }
  if (text !== undefined) {
    node.textContent = text;
  }

  return node;
}

export interface ButtonOptions {
  className?: string;
  action?: string;
  title?: string;
  onClick?: () => void;
}

export function button(label: string, options: ButtonOptions = {}): HTMLButtonElement {
  const node = element('button', options.className);
  node.type = 'button';
  node.textContent = label;

  if (options.action) {
    node.dataset.action = options.action;
  }
  if (options.title) {
    node.title = options.title;
  }
  if (options.onClick) {
    node.addEventListener('click', options.onClick);
  }

  return node;
}
