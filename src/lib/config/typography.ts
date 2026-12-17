export type FontPresetId = 'architectural' | 'technical_hud';

export interface TypographyConfig {
  id: FontPresetId;
  labelKey: string;
  displayFamily: string;
  bodyFamily: string;
  monoFamily: string;
}

export const TYPOGRAPHY_PRESETS: Record<FontPresetId, TypographyConfig> = {
  architectural: {
    id: 'architectural',
    labelKey: 'settings.fontArchitectural',
    displayFamily: 'Plus Jakarta Sans',
    bodyFamily: 'Plus Jakarta Sans',
    monoFamily: 'JetBrains Mono',
  },
  technical_hud: {
    id: 'technical_hud',
    labelKey: 'settings.fontTechnicalHud',
    displayFamily: 'Chakra Petch',
    bodyFamily: 'Plus Jakarta Sans',
    monoFamily: 'JetBrains Mono',
  },
};

export const DEFAULT_FONT_PRESET: FontPresetId = 'architectural';

export function applyFontPreset(preset: FontPresetId): void {
  document.documentElement.setAttribute('data-font-preset', preset);
}
