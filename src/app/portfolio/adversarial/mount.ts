import type { MountWidget, WidgetConfig } from '../quantum/widgets';
import { defencesWidget } from './defences';
import { evasionWidget } from './evasion';
import { extractionWidget } from './extraction';
import { inferenceWidget } from './inference';
import { poisoningWidget } from './poisoning';
import type { Strings } from './strings';

const WIDGETS = {
  evasion: evasionWidget,
  poisoning: poisoningWidget,
  extraction: extractionWidget,
  inference: inferenceWidget,
  defences: defencesWidget
} satisfies Record<
  string,
  (root: HTMLElement, label: string, t: Strings) => () => void
>;

export interface AdversarialConfig extends WidgetConfig {
  type: keyof typeof WIDGETS;
}

/** Monta la animación que pide cada bloque. Va aparte porque arrastra Three.js. */
export const mountAdversarial =
  (t: Strings): MountWidget<AdversarialConfig> =>
  (figure, config) =>
    WIDGETS[config.type]?.(figure, config.title ?? config.type, t);
