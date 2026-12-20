import { Injectable } from '@angular/core';
import { updatePrimaryPalette, usePreset } from '@openng/optimus-ui-themes';
import Aura from '@openng/optimus-ui-themes/aura';
import Lara from '@openng/optimus-ui-themes/lara';
import Material from '@openng/optimus-ui-themes/material';
import Nora from '@openng/optimus-ui-themes/nora';

import {
  DARK_MODE_CLASS,
  DEFAULT_THEME,
  PRIMARY_COLORS,
  type ColorScheme_t,
  type PresetName_t,
  type Theme_t,
  primaryPalette
} from './theme';

export * from './theme';

export const PRESETS = {
  aura: Aura,
  lara: Lara,
  material: Material,
  nora: Nora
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
