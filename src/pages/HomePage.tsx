import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  ChevronDown,
  GraduationCap,
  HeartPulse,
  ShieldCheck,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ROUTES } from '@/app/routes';
import { EDITORIAL_MEDIA } from '@/assets/editorialMedia';
import { Alert } from '@/components/feedback';
import { GlassButton, GlassComposer, GlassSegmentedControl } from '@/components/glass';
import {
  EditorialImage,
  RevealBlock,
  RevealItem,
  RevealStagger,
} from '@/components/motion/EditorialReveal';
import { SectionHeading } from '@/components/ui';

type FocusKey = 'education' | 'health_awareness' | 'public_safety' | 'civic_issues';

const CATEGORIES: Array<{
  key: FocusKey;
  number: string;
  Icon: typeof GraduationCap;
  media: (typeof EDITORIAL_MEDIA)[keyof typeof EDITORIAL_MEDIA];
  altKey: string;
}> = [
  {
    key: 'education',
    number: '01',
    Icon: GraduationCap,
    media: EDITORIAL_MEDIA.educationLearning,
    altKey: 'home.media.educationAlt',
  },
  {
    key: 'health_awareness',
    number: '02',
    Icon: HeartPulse,
    media: EDITORIAL_MEDIA.healthcareAwareness,
    altKey: 'home.media.healthAlt',
  },
  {
    key: 'public_safety',
    number: '03',
    Icon: ShieldCheck,
    media: EDITORIAL_MEDIA.communityWelfare,
    altKey: 'home.media.safetyAlt',
  },
  {
    key: 'civic_issues',
    number: '04',
    Icon: Building2,
    media: EDITORIAL_MEDIA.urbanDevelopment,
    altKey: 'home.media.civicAlt',
  },
];

export function HomePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [draft, setDraft] = useState('');
  const [activeFocus, setActiveFocus] = useState<FocusKey>('civic_issues');
  const [expandedFocus, setExpandedFocus] = useState<boolean>(true);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    navigate(ROUTES.ASSISTANT, { state: { initialDraft: trimmed } });
  };

  const selectedCategory = CATEGORIES.find((c) => c.key === activeFocus) ?? CATEGORIES[0];

  return (
    <div className="py-10 sm:py-16 lg:py-20 space-y-20 sm:space-y-28">
      {/* Editorial Hero */}
      <section className="cf-container space-y-10 sm:space-y-14">
        <div className="max-w-3xl mx-auto text-center space-y-6">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--cf-color-accent)]">
            {t('home.heroEyebrow')}
          </p>
          <h1 className="text-[var(--cf-text-hero)] font-bold tracking-[-0.03em] text-[var(--cf-text-primary)] leading-[var(--cf-leading-tight)]">
            {t('home.heroTitle')}
          </h1>
          <p className="text-base sm:text-lg text-[var(--cf-text-secondary)] leading-relaxed max-w-2xl mx-auto">
            {t('home.heroSubtitle')}
          </p>

          <div className="pt-2 text-left">
            <GlassComposer
              value={draft}
              onChange={setDraft}
              onSubmit={handleSubmit}
              placeholder={t('home.composerPlaceholder')}
              inputLabel={t('home.composerInputLabel')}
              submitLabel={t('home.getAssistance')}
              rows={3}
              leadingSlot={
                <Link
                  to={ROUTES.REPORT}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] no-underline whitespace-nowrap"
                >
                  <span>{t('manualReport.openManualForm')}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              }
            />
          </div>

          <p className="text-xs text-[var(--cf-text-tertiary)] pt-1">{t('brand.disclaimer')}</p>
        </div>

        {/* Wide Architectural Hero Visual */}
        <RevealBlock className="max-w-6xl mx-auto">
          <EditorialImage
            src={EDITORIAL_MEDIA.heroInfrastructure.src}
            alt={t('home.media.heroAlt')}
            width={EDITORIAL_MEDIA.heroInfrastructure.width}
            height={EDITORIAL_MEDIA.heroInfrastructure.height}
            priority
            parallax
            caption={t('home.media.heroCaption')}
            aspectClassName="aspect-[16/9]"
          />
        </RevealBlock>
      </section>

      {/* Interactive Focus Areas Showcase */}
      <section aria-labelledby="categories-heading" className="cf-container space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[var(--cf-border-default)] pb-5">
          <SectionHeading
            as="h2"
            eyebrow={t('brand.tagline')}
            title={t('home.categoriesHeading')}
          />
          <div className="overflow-x-auto pb-1">
            <GlassSegmentedControl<FocusKey>
              size="sm"
              ariaLabel={t('home.categoriesHeading')}
              value={activeFocus}
              onChange={(next) => setActiveFocus(next)}
              options={CATEGORIES.map(({ key }) => ({
                value: key,
                label: t(`home.categories.${key}.title`),
              }))}
            />
          </div>
        </div>

        {/* Selected Focus Editorial Split */}
        <RevealBlock>
          <div className="cf-surface-elevated p-5 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-stretch">
            <div className="lg:col-span-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedCategory.key}
                  initial={{ opacity: 0, scale: 0.99 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.99 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full"
                >
                  <EditorialImage
                    src={selectedCategory.media.src}
                    alt={t(selectedCategory.altKey)}
                    width={selectedCategory.media.width}
                    height={selectedCategory.media.height}
                    aspectClassName="aspect-[4/3] lg:h-full"
                  />
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="lg:col-span-6 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="cf-tabular-nums text-xs font-semibold tracking-widest text-[var(--cf-color-accent)]">
                    {selectedCategory.number}
                  </span>
                  <selectedCategory.Icon
                    className="h-5 w-5 text-[var(--cf-color-accent)]"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--cf-text-primary)]">
                  {t(`home.categories.${selectedCategory.key}.title`)}
                </h3>
                <p className="text-sm sm:text-base text-[var(--cf-text-secondary)] leading-relaxed">
                  {t(`home.categories.${selectedCategory.key}.description`)}
                </p>

                {/* Expandable Feature Explanation */}
                <div className="pt-2 border-t border-[var(--cf-border-subtle)]">
                  <button
                    type="button"
                    aria-expanded={expandedFocus}
                    onClick={() => setExpandedFocus((prev) => !prev)}
                    className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--cf-color-accent)] hover:underline cursor-pointer py-1"
                  >
                    <span>
                      {expandedFocus
                        ? t('home.focusDetails.hidePrompt')
                        : t('home.focusDetails.expandPrompt')}
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-200 ${
                        expandedFocus ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {expandedFocus && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="pt-2 text-sm text-[var(--cf-text-secondary)] leading-relaxed">
                          {t(`home.focusDetails.${selectedCategory.key}`)}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <GlassButton
                  variant="accent"
                  onClick={() =>
                    navigate(ROUTES.ASSISTANT, {
                      state: {
                        initialDraft: `${t(`home.categories.${selectedCategory.key}.title`)}: `,
                      },
                    })
                  }
                >
                  {t('home.focusDetails.startFocus')}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </GlassButton>
                <Link to={ROUTES.RESOURCES} className="no-underline">
                  <GlassButton>{t('nav.resources')}</GlassButton>
                </Link>
              </div>
            </div>
          </div>
        </RevealBlock>

        {/* All Four Focus Areas Quick-Select Grid */}
        <RevealStagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {CATEGORIES.map(({ key, number, Icon }) => {
            const isSelected = key === activeFocus;
            return (
              <RevealItem key={key}>
                <button
                  type="button"
                  onClick={() => setActiveFocus(key)}
                  aria-pressed={isSelected}
                  className={`w-full h-full text-left cf-surface-card p-5 flex flex-col justify-between gap-4 cursor-pointer transition-all ${
                    isSelected
                      ? 'border-[var(--cf-color-accent)] ring-1 ring-[var(--cf-color-accent)]/25'
                      : 'hover:border-[var(--cf-border-strong)]'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="cf-tabular-nums text-xs font-semibold tracking-widest text-[var(--cf-text-tertiary)]">
                      {number}
                    </span>
                    <Icon
                      className={`h-4 w-4 ${
                        isSelected
                          ? 'text-[var(--cf-color-accent)]'
                          : 'text-[var(--cf-text-secondary)]'
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-base font-semibold text-[var(--cf-text-primary)]">
                      {t(`home.categories.${key}.title`)}
                    </h3>
                    <p className="text-xs text-[var(--cf-text-secondary)] leading-relaxed">
                      {t(`home.categories.${key}.description`)}
                    </p>
                  </div>
                </button>
              </RevealItem>
            );
          })}
        </RevealStagger>
      </section>

      {/* Full-Width Civic Development Feature Section */}
      <section className="cf-container">
        <RevealBlock>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-5">
              <SectionHeading
                as="h2"
                eyebrow={t('home.media.developmentEyebrow')}
                title={t('home.media.developmentTitle')}
                description={t('home.media.developmentDescription')}
              />
              <div className="flex flex-wrap gap-3 pt-1">
                <Link to={ROUTES.REPORT} className="no-underline">
                  <GlassButton variant="accent">
                    {t('home.media.startManualReport')}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </GlassButton>
                </Link>
                <Link to={ROUTES.COMMUNITY} className="no-underline">
                  <GlassButton>{t('nav.community')}</GlassButton>
                </Link>
              </div>
            </div>
            <div className="lg:col-span-7">
              <EditorialImage
                src={EDITORIAL_MEDIA.urbanDevelopment.src}
                alt={t('home.media.developmentAlt')}
                width={EDITORIAL_MEDIA.urbanDevelopment.width}
                height={EDITORIAL_MEDIA.urbanDevelopment.height}
                parallax
                aspectClassName="aspect-[16/9]"
              />
            </div>
          </div>
        </RevealBlock>
      </section>

      {/* Grievance Bridge & Citizen Digital Access */}
      <section className="cf-container">
        <RevealBlock>
          <div className="cf-surface-elevated p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <SectionHeading
                  as="h2"
                  eyebrow={t('home.bridge.eyebrow')}
                  title={t('home.bridge.title')}
                  description={t('home.bridge.description')}
                />
              </div>

              <Alert
                tone="info"
                title={t('brand.tagline')}
                description={t('brand.disclaimer')}
              />

              <div className="flex flex-wrap items-center gap-3">
                <Link to={ROUTES.EXTENSIONS} className="no-underline">
                  <GlassButton variant="accent">
                    {t('home.bridge.exploreExtensions')}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </GlassButton>
                </Link>
                <Link to={ROUTES.HOW_IT_WORKS} className="no-underline">
                  <GlassButton variant="default">{t('home.bridge.learnHowItWorks')}</GlassButton>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <EditorialImage
                src={EDITORIAL_MEDIA.digitalServices.src}
                alt={t('home.bridge.imageAlt')}
                width={EDITORIAL_MEDIA.digitalServices.width}
                height={EDITORIAL_MEDIA.digitalServices.height}
                caption={t('home.bridge.imageCaption')}
                aspectClassName="aspect-[4/3] lg:h-full"
              />
            </div>
          </div>
        </RevealBlock>
      </section>
    </div>
  );
}
