import { definePreset } from '@openng/optimus-ui-themes';
import Lara from '@openng/optimus-ui-themes/lara';

/**
 * Tema por defecto. Va aparte de ConfigService para que el bundle inicial
 * solo cargue el preset Lara; el resto de presets llega con el panel de
 * configuración, que se carga bajo demanda.
 */
export const DARK_MODE_CLASS = 'app-dark';

export type PresetName_t = 'aura' | 'lara' | 'material' | 'nora';
export type ColorScheme_t = 'light' | 'dark';

export const PRIMARY_COLORS = [
  'blue',
  'indigo',
  'purple',
  'violet',
  'teal',
  'emerald',
  'orange',
  'pink'
] as const;
export type PrimaryColor_t = (typeof PRIMARY_COLORS)[number];

export type Theme_t = {
  theme: string;
  preset: PresetName_t;
  scheme: ColorScheme_t;
  color: PrimaryColor_t;
};

export const DEFAULT_THEME: Theme_t = {
  theme: 'lara-light-blue',
  preset: 'lara',
  scheme: 'light',
  color: 'blue'
};

const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;

export function primaryPalette(color: PrimaryColor_t): Record<number, string> {
  return Object.fromEntries(
    SHADES.map((shade) => [shade, `{${color}.${shade}}`])
  );
}

export const DEFAULT_PRESET = definePreset(Lara, {
  semantic: { primary: primaryPalette(DEFAULT_THEME.color) }
});
