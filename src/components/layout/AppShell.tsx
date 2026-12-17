import React from 'react';
import { FolderTree, LayoutGrid, Moon, Network, Plus, Settings, Sun } from 'lucide-react';
import type { ThemeMode } from '../../contracts/erp';
import { useI18n } from '../../lib/i18n';

export type ActiveSection = 'dashboard' | 'units' | 'categories';

interface AppShellProps {
  activeSection: ActiveSection;
  onSelectSection: (section: ActiveSection) => void;
  onOpenOptions: () => void;
  onOpenNewResource: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  children: React.ReactNode;
}

export function AppShell({
  activeSection,
  onSelectSection,
  onOpenOptions,
  onOpenNewResource,
  theme,
  onToggleTheme,
  children,
}: AppShellProps) {
  const { t } = useI18n();

  return (
    <div
      className="flex min-h-screen flex-col"
      style={{ backgroundColor: 'var(--canvas-bg)', color: 'var(--text-primary)' }}
    >
      {/* Top Bar following Horyzont header & 3-zone contract */}
      <header
        className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 px-4 md:px-5"
        style={{
          borderBottom: '1px solid var(--border-subtle)',
          backgroundColor: 'color-mix(in srgb, var(--canvas-bg) 92%, transparent)',
          backdropFilter: 'blur(10px)',
        }}
      >
        <button
          type="button"
          onClick={() => onSelectSection('dashboard')}
          className="font-display shrink-0 cursor-pointer border-0 bg-transparent p-0 text-left text-[18px] font-medium tracking-[-0.02em] whitespace-nowrap"
          style={{ color: 'var(--text-primary)' }}
        >
          {t('app.brand')}
        </button>

        <nav className="hidden items-center gap-6 md:flex" aria-label={t('nav.dashboard')}>
          <button
            type="button"
            onClick={() => onSelectSection('dashboard')}
            className="cursor-pointer border-0 bg-transparent px-1 py-1 text-[12px] font-medium whitespace-nowrap transition-colors"
            style={{
              color:
                activeSection === 'dashboard'
                  ? 'var(--text-primary)'
                  : 'var(--text-muted)',
              borderBottom:
                activeSection === 'dashboard'
                  ? '1px solid var(--border-strong)'
                  : '1px solid transparent',
            }}
          >
            {t('nav.dashboard')}
          </button>
          <button
            type="button"
            onClick={() => onSelectSection('units')}
            className="cursor-pointer border-0 bg-transparent px-1 py-1 text-[12px] font-medium whitespace-nowrap transition-colors"
            style={{
              color:
                activeSection === 'units'
                  ? 'var(--text-primary)'
                  : 'var(--text-muted)',
              borderBottom:
                activeSection === 'units'
                  ? '1px solid var(--border-strong)'
                  : '1px solid transparent',
            }}
          >
            {t('nav.units')}
          </button>
          <button
            type="button"
            onClick={() => onSelectSection('categories')}
            className="cursor-pointer border-0 bg-transparent px-1 py-1 text-[12px] font-medium whitespace-nowrap transition-colors"
            style={{
              color:
                activeSection === 'categories'
                  ? 'var(--text-primary)'
                  : 'var(--text-muted)',
              borderBottom:
                activeSection === 'categories'
                  ? '1px solid var(--border-strong)'
                  : '1px solid transparent',
            }}
          >
            {t('nav.categories')}
          </button>
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            className="hz-btn hz-btn-primary"
            onClick={onOpenNewResource}
          >
            <Plus size={16} />
            <span>{t('nav.addResource')}</span>
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        {/* Left Vertical Navigation Rail (Horyzont style) */}
        <aside
          className="hidden w-12 shrink-0 flex-col items-center justify-between py-2.5 md:flex"
          style={{
            borderRight: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--canvas-bg)',
          }}
        >
          <div className="flex flex-col items-center gap-1.5">
            <RailButton
              active={activeSection === 'dashboard'}
              label={t('nav.dashboard')}
              onClick={() => onSelectSection('dashboard')}
              icon={<LayoutGrid size={16} />}
            />
            <RailButton
              active={activeSection === 'units'}
              label={t('nav.units')}
              onClick={() => onSelectSection('units')}
              icon={<Network size={16} />}
            />
            <RailButton
              active={activeSection === 'categories'}
              label={t('nav.categories')}
              onClick={() => onSelectSection('categories')}
              icon={<FolderTree size={16} />}
            />
          </div>

          <div className="flex flex-col items-center gap-1.5">
            <RailButton
              active={false}
              label={theme === 'light' ? t('settings.themeDark') : t('settings.themeLight')}
              onClick={onToggleTheme}
              icon={theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            />
            <RailButton
              active={false}
              label={t('nav.options')}
              onClick={onOpenOptions}
              icon={<Settings size={16} />}
            />
          </div>
        </aside>

        {/* Main Content Workspace */}
        <main className="min-w-0 flex-1 pb-16 md:pb-6">{children}</main>

        {/* Mobile Bottom Touch Bar (>= 44px targets, <= 15% height) */}
        <nav
          className="fixed right-0 bottom-0 left-0 z-20 flex h-13 items-center justify-around px-2 md:hidden"
          style={{
            borderTop: '1px solid var(--border-subtle)',
            backgroundColor: 'color-mix(in srgb, var(--canvas-bg) 95%, transparent)',
            backdropFilter: 'blur(10px)',
          }}
          aria-label={t('nav.dashboard')}
        >
          <button
            type="button"
            onClick={() => onSelectSection('dashboard')}
            className="hz-touch-target flex min-w-[44px] items-center justify-center gap-1.5 border-0 bg-transparent px-3 text-[11px] font-medium"
            style={{
              color:
                activeSection === 'dashboard'
                  ? 'var(--text-primary)'
                  : 'var(--text-muted)',
            }}
          >
            <LayoutGrid size={16} />
            <span>{t('nav.dashboard')}</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectSection('units')}
            className="hz-touch-target flex min-w-[44px] items-center justify-center gap-1.5 border-0 bg-transparent px-2.5 text-[11px] font-medium"
            style={{
              color:
                activeSection === 'units'
                  ? 'var(--text-primary)'
                  : 'var(--text-muted)',
            }}
          >
            <Network size={16} />
            <span>{t('nav.units')}</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectSection('categories')}
            className="hz-touch-target flex min-w-[44px] items-center justify-center gap-1.5 border-0 bg-transparent px-3 text-[11px] font-medium"
            style={{
              color:
                activeSection === 'categories'
                  ? 'var(--text-primary)'
                  : 'var(--text-muted)',
            }}
          >
            <FolderTree size={16} />
            <span>{t('nav.categories')}</span>
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            className="hz-touch-target flex min-w-[44px] items-center justify-center border-0 bg-transparent px-2"
            style={{ color: 'var(--text-muted)' }}
            aria-label={theme === 'light' ? t('settings.themeDark') : t('settings.themeLight')}
          >
            {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          </button>
          <button
            type="button"
            onClick={onOpenOptions}
            className="hz-touch-target flex min-w-[44px] items-center justify-center gap-1.5 border-0 bg-transparent px-3 text-[11px] font-medium"
            style={{ color: 'var(--text-muted)' }}
          >
            <Settings size={16} />
            <span>{t('nav.options')}</span>
          </button>
        </nav>
      </div>
    </div>
  );
}

interface RailButtonProps {
  active: boolean;
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
}

function RailButton({ active, label, icon, onClick }: RailButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className="flex h-9 w-9 cursor-pointer items-center justify-center transition-colors"
      style={{
        borderRadius: 'var(--radius-control)',
        border: active ? '1px solid var(--accent-primary)' : '1px solid transparent',
        backgroundColor: active ? 'var(--accent-primary)' : 'transparent',
        color: active ? 'var(--accent-primary-fg)' : 'var(--text-muted)',
      }}
    >
      {icon}
    </button>
  );
}
