import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass, Download, Globe, RefreshCw, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ROUTES } from '@/app/routes';
import { Alert } from '@/components/feedback';
import { GlassButton, GlassSegmentedControl } from '@/components/glass';
import { RevealBlock } from '@/components/motion/EditorialReveal';
import { Button, SectionHeading } from '@/components/ui';
import { websiteExtensionBridge, type ExtensionBridgeStatus } from '@/services';
import type { BrowserTarget } from '@/types';

const BROWSER_TARGETS: Array<{ id: BrowserTarget; runtime: string }> = [
  { id: 'opera_gx', runtime: 'MV3 · Opera GX' },
  { id: 'chrome', runtime: 'MV3 · Chrome' },
  { id: 'edge', runtime: 'MV3 · Edge' },
];

export function ExtensionsPage() {
  const { t } = useTranslation();
  const [selectedTarget, setSelectedTarget] = useState<BrowserTarget>('opera_gx');
  const [statuses, setStatuses] = useState<Partial<Record<BrowserTarget, ExtensionBridgeStatus>>>(
    {},
  );
  const [checkingTarget, setCheckingTarget] = useState<BrowserTarget | null>(null);

  const handleDetect = async (target: BrowserTarget) => {
    setSelectedTarget(target);
    setCheckingTarget(target);
    try {
      const result = await websiteExtensionBridge.detectConnection(target);
      setStatuses((prev) => ({ ...prev, [target]: result }));
    } finally {
      setCheckingTarget(null);
    }
  };

  return (
    <div className="cf-container py-10 sm:py-14 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <SectionHeading
          eyebrow={t('extensions.eyebrow')}
          title={t('extensions.title') + ' · ALPHA'}
          description={t('extensions.subtitle')}
        />
        <Link to={ROUTES.EXTENSIONS_SETUP} className="no-underline shrink-0">
          <GlassButton>{t('extensions.setupGuide')}</GlassButton>
        </Link>
      </div>

      <Alert
        tone="warning"
        title="Experimental alpha — Grievance Bridge"
        description={t('extensions.alphaWarning', {defaultValue:'Live portal autofill is not yet reliable. Review every field and use manual copy if needed. Install only if you want to test this experimental feature.'})}
      />

      {/* Interactive Liquid Glass Browser Selector */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <GlassSegmentedControl
          ariaLabel={t('extensions.selectedTargetLabel')}
          value={selectedTarget}
          onChange={(next) => setSelectedTarget(next)}
          options={BROWSER_TARGETS.map(({ id }) => ({
            value: id,
            label: `${t(`extensions.targets.${id}.name`)} · MV3`,
          }))}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {BROWSER_TARGETS.map(({ id, runtime }) => {
          const st = statuses[id];
          const isChecking = checkingTarget === id;
          const isConnected = st?.connection === 'connected';
          const isSelected = selectedTarget === id;

          return (
            <article
              key={id}
              onClick={() => setSelectedTarget(id)}
              className={`cf-surface-card p-6 flex flex-col justify-between gap-6 transition-all cursor-pointer ${
                isSelected
                  ? 'border-[var(--cf-color-accent)] shadow-[var(--cf-shadow-md)]'
                  : 'hover:border-[var(--cf-border-strong)]'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  {id === 'opera_gx' ? (
                    <Compass className="h-5 w-5 text-[var(--cf-color-accent)]" aria-hidden="true" />
                  ) : (
                    <Globe className="h-5 w-5 text-[var(--cf-color-accent)]" aria-hidden="true" />
                  )}
                  <span className="text-xs font-medium text-[var(--cf-text-tertiary)]">
                    {runtime}
                  </span>
                </div>
                <h2 className="text-lg font-semibold tracking-tight text-[var(--cf-text-primary)]">
                  {t(`extensions.targets.${id}.name`)}
                </h2>
                <p className="text-sm text-[var(--cf-text-secondary)] leading-relaxed">
                  {t(`extensions.targets.${id}.description`)}
                </p>
              </div>

              <div className="space-y-3 pt-4 border-t border-[var(--cf-border-subtle)]">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--cf-text-secondary)]">
                    {t('extensions.connectionLabel')}
                  </span>
                  <span className="cf-tabular-nums font-medium text-[var(--cf-text-primary)] inline-flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className={`h-2 w-2 rounded-full ${
                        isChecking
                          ? 'bg-[var(--cf-color-accent)] animate-pulse'
                          : isConnected
                            ? 'bg-[var(--cf-status-success)]'
                            : st
                              ? 'bg-[var(--cf-status-warning)]'
                              : 'bg-[var(--cf-border-strong)]'
                      }`}
                    />
                    {isChecking
                      ? t('extensions.connectionChecking')
                      : st
                        ? `${isConnected ? t('extensions.connectionConnected') : st.connection}${
                            st.extensionVersion ? ` (v${st.extensionVersion})` : ''
                          }`
                        : t('extensions.connectionUnavailable')}
                  </span>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full"
                  onClick={(e) => {
                    e.stopPropagation();
                    void handleDetect(id);
                  }}
                  disabled={isChecking}
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${isChecking ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  {isChecking ? t('common.loading') : t('extensions.testConnection')}
                </Button>
                <a
                  href={'/downloads/grievance-bridge-' + id.replace('_','-') + '.zip'}
                  download
                  className="cf-glass cf-glass-interactive cf-glass-pressable w-full min-h-10 inline-flex items-center justify-center gap-2 rounded-[var(--cf-radius-pill)] bg-[var(--cf-color-accent)]! text-[var(--cf-color-on-accent)]! text-sm font-medium no-underline"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  {t('extensions.downloadZip', {defaultValue:'Download ZIP'})}
                </a>
              </div>
            </article>
          );
        })}
      </div>

      {/* Selected Browser Runtime Notes */}
      <AnimatePresence mode="wait">
        <motion.div
          key={selectedTarget}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="cf-surface-card p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--cf-color-accent)]">
              {t('extensions.selectedTargetLabel')} · {t(`extensions.targets.${selectedTarget}.name`)}
            </p>
            <p className="text-sm text-[var(--cf-text-secondary)] leading-relaxed">
              {t(`extensions.targetHighlights.${selectedTarget}`)}
            </p>
          </div>
          <Link to={ROUTES.EXTENSIONS_SETUP} className="no-underline shrink-0">
            <Button size="sm" variant="outline">
              {t('extensions.setupGuide')}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </Link>
        </motion.div>
      </AnimatePresence>

      <RevealBlock className="cf-surface-card p-6 sm:p-7 flex items-start gap-4">
        <ShieldCheck
          className="h-5 w-5 text-[var(--cf-status-success)] shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="space-y-1">
          <h3 className="text-base font-semibold text-[var(--cf-text-primary)]">
            {t('extensions.safetyNoteTitle')}
          </h3>
          <p className="text-sm text-[var(--cf-text-secondary)] leading-relaxed">
            {t('extensions.safetyNoteBody')}
          </p>
        </div>
      </RevealBlock>
    </div>
  );
}
