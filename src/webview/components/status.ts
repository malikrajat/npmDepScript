import { button, element } from '../dom';

export type StatusKind = 'loading' | 'empty' | 'error';

export function renderStatus(
  kind: StatusKind,
  title: string,
  detail?: string,
  retry?: () => void,
  diagnostics?: () => void,
): HTMLElement {
  const box = element('div', `status status--${kind}`);
  box.setAttribute('role', kind === 'error' ? 'alert' : 'status');

  if (kind === 'loading') {
    box.append(element('span', 'spinner'));
  }

  box.append(element('h2', 'status__title', title));

  if (detail) {
    box.append(element('p', 'status__detail', detail));
  }

  if (retry) {
    box.append(
      button('Try again', {
        className: 'button button--secondary',
        action: 'refresh',
        onClick: retry,
      }),
    );
  }

  if (diagnostics) {
    box.append(
      button('Download diagnostics', {
        className: 'button button--secondary',
        action: 'download-diagnostics',
        title: 'Download extension diagnostics logs for support',
        onClick: diagnostics,
      }),
    );
  }

  return box;
}
