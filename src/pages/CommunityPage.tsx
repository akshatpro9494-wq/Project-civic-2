import { useEffect, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Alert, EmptyState, SkeletonList } from '@/components/feedback';
import { GlassToolbar } from '@/components/glass';
import { RevealBlock, RevealItem, RevealStagger } from '@/components/motion/EditorialReveal';
import { SectionHeading, Select } from '@/components/ui';
import { usePreferences } from '@/providers';
import {
  firestoreAnalyticsService,
  type CommunityAnalyticsSnapshot,
} from '@/services';

export function CommunityPage() {
  const { t } = useTranslation();
  const { resolvedTheme } = usePreferences();
  const [snapshot, setSnapshot] = useState<CommunityAnalyticsSnapshot | null>(null);
  const [selectedState, setSelectedState] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setErrorMsg(null);
      try {
        const data = await firestoreAnalyticsService.getCommunitySnapshot(
          selectedState || undefined,
        );
        if (active) setSnapshot(data);
      } catch (err) {
        if (active) {
          setErrorMsg(err instanceof Error ? err.message : 'Unable to load community metrics.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [selectedState]);

  const categoryChartData =
    snapshot?.byCategory.map((item) => ({
      name: t(`categories.${item.category}`),
      count: item.count,
    })) ?? [];

  const isDark = resolvedTheme === 'dark';
  const chartAccent = isDark ? '#409CFF' : '#0066CC';
  const chartTick = isDark ? '#A1A1AA' : '#6E6E73';
  const chartGrid = isDark ? 'rgba(245, 245, 247, 0.12)' : 'rgba(29, 29, 31, 0.1)';
  const tooltipStyle = {
    backgroundColor: isDark ? '#1C1C1E' : '#FFFFFF',
    borderColor: isDark ? '#414147' : '#D9DCE3',
    borderRadius: '12px',
    color: isDark ? '#F5F5F7' : '#1D1D1F',
    fontSize: '12px',
  };

  return (
    <div className="cf-container py-10 sm:py-14 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading
          eyebrow={t('community.eyebrow')}
          title={t('routes.community.title')}
          description={t('routes.community.description')}
        />

        {snapshot && snapshot.availableStates.length > 0 && (
          <GlassToolbar ariaLabel={t('community.stateFilterLabel')}>
            <div className="w-52">
              <label htmlFor="community-state-filter" className="cf-sr-only">
                {t('community.stateFilterLabel')}
              </label>
              <Select
                id="community-state-filter"
                value={selectedState}
                onChange={(e) => setSelectedState(e.target.value)}
              >
                <option value="">{t('community.allStates')}</option>
                {snapshot.availableStates.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </Select>
            </div>
          </GlassToolbar>
        )}
      </div>

      <Alert
        tone="info"
        title={t('community.privacyNoticeTitle')}
        description={t('community.privacyNoticeDesc')}
      />

      {errorMsg && <Alert tone="emergency" title={errorMsg} />}

      {loading ? (
        <SkeletonList count={2} columns={2} label={t('common.loading')} />
      ) : !snapshot || snapshot.totalAnonymizedReports === 0 ? (
        <EmptyState
          icon={<BarChart3 className="h-7 w-7" aria-hidden="true" />}
          title={t('community.emptyTitle')}
          description={t('community.emptyDesc')}
        />
      ) : (
        <div className="space-y-6">
          <RevealBlock className="cf-surface-card p-6 sm:p-7">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--cf-text-secondary)]">
              {t('community.totalLabel')}
            </p>
            <p className="cf-tabular-nums text-3xl sm:text-4xl font-bold tracking-tight text-[var(--cf-text-primary)] mt-1.5">
              {snapshot.totalAnonymizedReports}
            </p>
          </RevealBlock>

          <RevealStagger className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <RevealItem>
              <section className="cf-surface-card p-6 space-y-4">
                <h2 className="text-base font-semibold tracking-tight text-[var(--cf-text-primary)]">
                  {t('community.byCategoryHeading')}
                </h2>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={categoryChartData}>
                      <CartesianGrid stroke={chartGrid} strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fontSize: 12, fill: chartTick }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: chartTick }} />
                      <Tooltip
                        contentStyle={tooltipStyle}
                        cursor={{
                          fill: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.04)',
                        }}
                      />
                      <Bar
                        dataKey="count"
                        fill={chartAccent}
                        radius={[6, 6, 0, 0]}
                        animationDuration={450}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>
            </RevealItem>

            <RevealItem>
              <section className="cf-surface-card p-6 space-y-4">
                <h2 className="text-base font-semibold tracking-tight text-[var(--cf-text-primary)]">
                  {t('community.overTimeHeading')}
                </h2>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={snapshot.overTime}>
                      <CartesianGrid stroke={chartGrid} strokeDasharray="3 3" />
                      <XAxis dataKey="date" tick={{ fontSize: 12, fill: chartTick }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: chartTick }} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Line
                        type="monotone"
                        dataKey="count"
                        stroke={chartAccent}
                        strokeWidth={2.5}
                        dot={{ r: 4, fill: chartAccent }}
                        activeDot={{ r: 6 }}
                        animationDuration={450}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </section>
            </RevealItem>
          </RevealStagger>
        </div>
      )}
    </div>
  );
}
