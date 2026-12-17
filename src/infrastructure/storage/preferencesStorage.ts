import type { UiPreferences } from '../../contracts/erp';

const PREFERENCES_KEY = 'horyzont_mini_erp_prefs_v1';

export const DEFAULT_PREFERENCES: UiPreferences = {
  theme: 'light',
  fontPreset: 'architectural',
  locale: 'pl',
  dashboardViewMode: 'split',
  unitsLayoutMode: 'topRow',
};

export function loadPreferences(): UiPreferences {
  try {
    const raw = window.localStorage.getItem(PREFERENCES_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<UiPreferences>;
    return {
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      fontPreset: parsed.fontPreset === 'technical_hud' ? 'technical_hud' : 'architectural',
      locale: parsed.locale === 'en' ? 'en' : 'pl',
      dashboardViewMode:
        parsed.dashboardViewMode === 'cards' || parsed.dashboardViewMode === 'table'
          ? parsed.dashboardViewMode
          : 'split',
      unitsLayoutMode: parsed.unitsLayoutMode === 'columns' ? 'columns' : 'topRow',
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: UiPreferences): void {
  try {
    window.localStorage.setItem(PREFERENCES_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage access errors
  }
}
