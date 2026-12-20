import { Injectable } from '@angular/core';
import {
  definePreset,
  updatePrimaryPalette,
  usePreset
} from '@openng/optimus-ui-themes';
import Aura from '@openng/optimus-ui-themes/aura';
import Lara from '@openng/optimus-ui-themes/lara';
import Material from '@openng/optimus-ui-themes/material';
import Nora from '@openng/optimus-ui-themes/nora';

export const DARK_MODE_CLASS = 'app-dark';

export const PRESETS = {
  aura: Aura,
  lara: Lara,
  material: Material,
  nora: Nora
};
export type PresetName_t = keyof typeof PRESETS;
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

export const THEMES: Theme_t[] = (
  Object.keys(PRESETS) as PresetName_t[]
).flatMap((preset) =>
  (['light', 'dark'] as ColorScheme_t[]).flatMap((scheme) =>
    PRIMARY_COLORS.map((color) => ({
      theme: `${preset}-${scheme}-${color}`,
      preset,
      scheme,
      color
    }))
  )
);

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

export const DEFAULT_PRESET = definePreset(PRESETS[DEFAULT_THEME.preset], {
  semantic: { primary: primaryPalette(DEFAULT_THEME.color) }
});

@Injectable({
  providedIn: 'root'
})
export class ConfigService {
  sidebarConfigVisible = false;
  theme: Theme_t = DEFAULT_THEME;

  setTheme(theme: Theme_t) {
    if (theme.preset !== this.theme.preset) {
      usePreset(PRESETS[theme.preset]);
    }
    updatePrimaryPalette(primaryPalette(theme.color));
    window.document.documentElement.classList.toggle(
      DARK_MODE_CLASS,
      theme.scheme === 'dark'
    );
    this.theme = theme;
  }
}
