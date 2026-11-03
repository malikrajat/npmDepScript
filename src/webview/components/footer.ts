import type { RunContext } from '../../shared/types';
import { button, element } from '../dom';
import type { AppActions } from '../uiTypes';

export function renderFooter(runContext: RunContext | null, actions: AppActions): HTMLElement {
  const footer = element('footer', 'footer');
  const details = runContext ? ` · ${runContext.runner} · ${runContext.workingDirectory}` : '';

  footer.append(
    element(
      'span',
      'footer__text',
      `Scripts run in the VS Code terminal${details} · package.json changes refresh automatically`,
    ),
    button('Need help? support@rajatmalik.dev', {
      className: 'footer__link',
      action: 'email-support',
      title: 'Email npmDepScript support',
      onClick: () => actions.emailSupport(),
    }),
  );
  return footer;
}
