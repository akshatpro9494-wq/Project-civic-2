import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, ExternalLink, Phone, ShieldAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Alert, EmptyState, SkeletonList } from '@/components/feedback';
import { GlassSegmentedControl, GlassToolbar } from '@/components/glass';
import { RevealItem, RevealStagger } from '@/components/motion/EditorialReveal';
import { SearchField, SectionHeading, StatusBadge } from '@/components/ui';
import { usePreferences } from '@/providers';
import { firestoreResourceRepository } from '@/services';
import type { ProblemCategory, VerifiedResource } from '@/types';

const CATEGORIES: Array<ProblemCategory | 'all'> = [
  'all',
  'public_safety',
  'civic_issues',
  'health_awareness',
  'education',
  'other',
];

export function ResourcesPage() {
  const { t } = useTranslation();
  const { preferences } = usePreferences();

  const [resources, setResources] = useState<VerifiedResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [sourceNote, setSourceNote] = useState<'firestore' | 'seed_fallback'>('firestore');
  const [searchText, setSearchText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ProblemCategory | 'all'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const { items, source } = await firestoreResourceRepository.listAllResources(false);
      if (!active) return;
      setResources(items);
      setSourceNote(source);
      setLoading(false);
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const filtered = resources.filter((item) => {
    if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
    if (searchText.trim()) {
      const q = searchText.trim().toLowerCase();
      const hay = [
        item.name,
        item.purpose,
        item.jurisdiction,
        item.descriptionEn,
        item.descriptionHi,
        item.helplineNumber ?? '',
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="cf-container py-10 sm:py-14 space-y-8">
      <SectionHeading
        eyebrow={t('resources.eyebrow')}
        title={t('routes.resources.title')}
        description={t('routes.resources.description')}
      />

      <Alert
        tone="emergency"
        title={t('resources.emergencyBannerTitle')}
        description={t('resources.emergencyBannerDesc')}
      />

      {/* Liquid Glass Filter Bar */}
      <GlassToolbar
        ariaLabel={t('resources.searchLabel')}
        className="w-full flex-col items-stretch! gap-3"
      >
        <div className="w-full">
          <SearchField
            aria-label={t('resources.searchLabel')}
            placeholder={t('resources.searchPlaceholder')}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </div>
        <div className="w-full overflow-x-auto pb-0.5">
          <GlassSegmentedControl
            size="sm"
            ariaLabel={t('resources.categoryFilterLabel')}
            value={selectedCategory}
            onChange={(next) => setSelectedCategory(next)}
            options={CATEGORIES.map((cat) => ({
              value: cat,
              label: cat === 'all' ? t('resources.allCategories') : t(`categories.${cat}`),
            }))}
          />
        </div>
      </GlassToolbar>

      {sourceNote === 'seed_fallback' && (
        <p className="text-xs text-[var(--cf-text-secondary)]">
          {t('resources.seedFallbackNote')}
        </p>
      )}

      {loading ? (
        <SkeletonList count={4} columns={2} label={t('common.loading')} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<ShieldAlert className="h-7 w-7" aria-hidden="true" />}
          title={t('resources.emptyTitle')}
          description={t('resources.emptyDesc')}
        />
      ) : (
        <RevealStagger className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((res) => {
            const isExpanded = expandedId === res.id;
            return (
              <RevealItem key={res.id}>
                <article className="cf-surface-card h-full p-6 flex flex-col justify-between gap-4 transition-colors hover:border-[var(--cf-border-strong)]">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StatusBadge tone={res.category === 'public_safety' ? 'emergency' : 'info'}>
                        {t(`categories.${res.category}`)}
                      </StatusBadge>
                      <span className="cf-tabular-nums text-xs text-[var(--cf-text-tertiary)]">
                        {t('resources.verifiedOn', { date: res.verificationDate })}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <h2 className="text-lg font-semibold tracking-tight text-[var(--cf-text-primary)]">
                        {res.name}
                      </h2>
                      <p className="text-xs font-medium text-[var(--cf-text-secondary)]">
                        {t('resources.jurisdictionLabel')}: {res.jurisdiction}
                      </p>
                    </div>

                    <p className="text-sm text-[var(--cf-text-secondary)] leading-relaxed">
                      {preferences.locale === 'hi' ? res.descriptionHi : res.descriptionEn}
                    </p>
                  </div>

                  <div className="pt-3.5 border-t border-[var(--cf-border-subtle)] space-y-3">
                    {res.helplineNumber && (
                      <p className="cf-tabular-nums text-sm font-semibold text-[var(--cf-text-primary)] inline-flex items-center gap-2">
                        <Phone className="h-4 w-4 text-[var(--cf-color-accent)]" aria-hidden="true" />
                        {t('resources.helplineLabel')}: {res.helplineNumber}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-medium">
                      <div className="flex flex-wrap gap-x-4 gap-y-2">
                        <a
                          href={res.officialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[var(--cf-color-accent)] hover:underline"
                        >
                          {t('resources.officialSite')}
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                        {res.registrationUrl && (
                          <a
                            href={res.registrationUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[var(--cf-color-accent)] hover:underline"
                          >
                            {t('resources.directComplaint')}
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        )}
                      </div>

                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() => setExpandedId(isExpanded ? null : res.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] cursor-pointer transition-colors"
                      >
                        {isExpanded ? t('resources.hideDetails') : t('resources.expandDetails')}
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
                          aria-hidden="true"
                        />
                      </button>
                    </div>

                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          <div className="pt-3 border-t border-[var(--cf-border-subtle)] space-y-2 text-xs text-[var(--cf-text-secondary)]">
                            {res.purpose && (
                              <p className="leading-relaxed">
                                <span className="font-semibold text-[var(--cf-text-primary)]">
                                  {t('resources.purposeLabel')}:{' '}
                                </span>
                                {res.purpose}
                              </p>
                            )}
                            <div>
                              <a
                                href={res.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] hover:underline"
                              >
                                {t('resources.sourceLink')}: {res.sourceUrl}
                                <ExternalLink className="h-3 w-3" aria-hidden="true" />
                              </a>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </article>
              </RevealItem>
            );
          })}
        </RevealStagger>
      )}
    </div>
  );
}
