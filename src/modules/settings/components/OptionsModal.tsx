import React, { useRef, useState } from 'react';
import { Download, Moon, RotateCcw, Sun, Trash2, Upload } from 'lucide-react';
import type { ThemeMode } from '../../../contracts/erp';
import type { FontPresetId } from '../../../lib/config/typography';
import { useI18n, type Locale } from '../../../lib/i18n';
import { APP_VERSION, VERSION_HISTORY } from '../../../lib/version';
import { ModalDialog } from '../../../components/ui/ModalDialog';
import { SegmentedControl } from '../../../components/ui/SegmentedControl';
import { StatusNotice } from '../../../components/ui/StatusNotice';

interface OptionsModalProps {
  open: boolean;
  onClose: () => void;
  theme: ThemeMode;
  onThemeChange: (theme: ThemeMode) => void;
  fontPreset: FontPresetId;
  onFontPresetChange: (preset: FontPresetId) => void;
  onExportJson: () => Promise<void>;
  onImportJson: (file: File) => Promise<void>;
  onResetSample: () => Promise<void>;
  onClearAllResources: () => Promise<void>;
}

type OptionsTab = 'appearance' | 'data' | 'about';

export function OptionsModal({
  open,
  onClose,
  theme,
  onThemeChange,
  fontPreset,
  onFontPresetChange,
  onExportJson,
  onImportJson,
  onResetSample,
  onClearAllResources,
}: OptionsModalProps) {
  const { locale, setLocale, t } = useI18n();
  const [activeTab, setActiveTab] = useState<OptionsTab>('appearance');
  const [confirmAction, setConfirmAction] = useState<'reset' | 'clear' | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await onImportJson(file);
    e.target.value = '';
  };

  return (
    <ModalDialog
      open={open}
      title={t('settings.title')}
      subtitle={t('settings.subtitle')}
      maxWidthClass="max-w-[520px]"
      onClose={() => {
        setConfirmAction(null);
        onClose();
      }}
      footerActions={
        <button
          type="button"
          className="hz-btn"
          onClick={() => {
            setConfirmAction(null);
            onClose();
          }}
        >
          {t('app.close')}
        </button>
      }
    >
      <SegmentedControl<OptionsTab>
        fullWidth
        ariaLabel={t('settings.title')}
        value={activeTab}
        onChange={(tab) => {
          setConfirmAction(null);
          setActiveTab(tab);
        }}
        options={[
          { value: 'appearance', label: t('settings.tabAppearance') },
          { value: 'data', label: t('settings.tabData') },
          { value: 'about', label: t('settings.tabAbout') },
        ]}
      />

      {activeTab === 'appearance' ? (
        <div className="flex flex-col gap-3.5 pt-1">
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
              {t('settings.themeLabel')}
            </span>
            <SegmentedControl<ThemeMode>
              fullWidth
              ariaLabel={t('settings.themeLabel')}
              value={theme}
              onChange={onThemeChange}
              options={[
                {
                  value: 'light',
                  label: t('settings.themeLight'),
                  icon: <Sun size={14} />,
                },
                {
                  value: 'dark',
                  label: t('settings.themeDark'),
                  icon: <Moon size={14} />,
                },
              ]}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
              {t('settings.fontLabel')}
            </span>
            <SegmentedControl<FontPresetId>
              fullWidth
              ariaLabel={t('settings.fontLabel')}
              value={fontPreset}
              onChange={onFontPresetChange}
              options={[
                { value: 'architectural', label: t('settings.fontArchitectural') },
                { value: 'technical_hud', label: t('settings.fontTechnicalHud') },
              ]}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
              {t('settings.languageLabel')}
            </span>
            <SegmentedControl<Locale>
              fullWidth
              ariaLabel={t('settings.languageLabel')}
              value={locale}
              onChange={setLocale}
              options={[
                { value: 'pl', label: t('settings.langPl') },
                { value: 'en', label: t('settings.langEn') },
              ]}
            />
          </div>
        </div>
      ) : null}

      {activeTab === 'data' ? (
        <div className="flex flex-col gap-3 pt-1">
          <StatusNotice variant="info">{t('settings.storageNotice')}</StatusNotice>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button type="button" className="hz-btn" onClick={onExportJson}>
              <Download size={14} />
              <span>{t('settings.exportJson')}</span>
            </button>

            <button
              type="button"
              className="hz-btn"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={14} />
              <span>{t('settings.importJson')}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleFileChange}
            />
          </div>

          <div
            className="flex flex-col gap-2 pt-2"
            style={{ borderTop: '1px solid var(--border-subtle)' }}
          >
            {confirmAction === 'reset' ? (
              <StatusNotice variant="warning">
                <div className="flex flex-col gap-2">
                  <div>{t('settings.resetConfirm')}</div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="hz-btn hz-btn-primary"
                      onClick={async () => {
                        await onResetSample();
                        setConfirmAction(null);
                      }}
                    >
                      {t('app.yes')}
                    </button>
                    <button
                      type="button"
                      className="hz-btn"
                      onClick={() => setConfirmAction(null)}
                    >
                      {t('app.no')}
                    </button>
                  </div>
                </div>
              </StatusNotice>
            ) : confirmAction === 'clear' ? (
              <StatusNotice variant="danger">
                <div className="flex flex-col gap-2">
                  <div>{t('settings.clearConfirm')}</div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="hz-btn hz-btn-danger"
                      onClick={async () => {
                        await onClearAllResources();
                        setConfirmAction(null);
                      }}
                    >
                      {t('app.yes')}
                    </button>
                    <button
                      type="button"
                      className="hz-btn"
                      onClick={() => setConfirmAction(null)}
                    >
                      {t('app.no')}
                    </button>
                  </div>
                </div>
              </StatusNotice>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  className="hz-btn"
                  onClick={() => setConfirmAction('reset')}
                >
                  <RotateCcw size={14} />
                  <span>{t('settings.resetSample')}</span>
                </button>
                <button
                  type="button"
                  className="hz-btn hz-btn-danger"
                  onClick={() => setConfirmAction('clear')}
                >
                  <Trash2 size={14} />
                  <span>{t('settings.clearAll')}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      ) : null}

      {activeTab === 'about' ? (
        <div className="flex flex-col gap-2.5 pt-1">
          <div
            className="flex items-center justify-between p-3"
            style={{
              borderRadius: 'var(--radius-control)',
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--surface-inset)',
            }}
          >
            <span className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
              {t('settings.versionLabel')}
            </span>
            <span className="font-mono-tabular text-[12px] font-semibold">
              v{APP_VERSION}
            </span>
          </div>

          {VERSION_HISTORY.map((entry) => (
            <div
              key={entry.version}
              className="p-3"
              style={{
                borderRadius: 'var(--radius-control)',
                border: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--surface-primary)',
              }}
            >
              <div className="font-mono-tabular text-[11px] font-semibold">
                v{entry.version} · {entry.date}
              </div>
              <div
                className="mt-1 text-[11px]"
                style={{ color: 'var(--text-secondary)' }}
              >
                {t(entry.summaryKey)}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </ModalDialog>
  );
}
