import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Database, Lock, Plus, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ROUTES } from '@/app/routes';
import { Alert, SkeletonList } from '@/components/feedback';
import { GlassButton } from '@/components/glass';
import {
  Button,
  FormField,
  SectionHeading,
  Select,
  StatusBadge,
  TextArea,
  TextInput,
} from '@/components/ui';
import { useAuth } from '@/providers';
import { firestoreResourceRepository } from '@/services';
import type { ProblemCategory, VerifiedResource } from '@/types';

const CATEGORIES: ProblemCategory[] = [
  'public_safety',
  'civic_issues',
  'health_awareness',
  'education',
  'other',
];

const EMPTY_FORM = {
  id: '',
  name: '',
  category: 'civic_issues' as ProblemCategory,
  purpose: '',
  jurisdiction: 'All India (National)',
  officialUrl: 'https://',
  registrationUrl: '',
  helplineNumber: '',
  sourceUrl: 'https://',
  verificationDate: new Date().toISOString().slice(0, 10),
  descriptionEn: '',
  descriptionHi: '',
  active: true,
};

export function AdminPage() {
  const { t } = useTranslation();
  const { user, authReady, isAdmin } = useAuth();

  const [resources, setResources] = useState<VerifiedResource[]>([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'success' | 'emergency'; text: string } | null>(
    null,
  );

  const loadAll = async () => {
    setLoading(true);
    try {
      const { items } = await firestoreResourceRepository.listAllResources(true);
      setResources(items);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authReady && isAdmin) {
      void loadAll();
    }
  }, [authReady, isAdmin]);

  if (!authReady) {
    return (
      <div className="cf-container py-10 sm:py-14 max-w-5xl">
        <SkeletonList count={2} label={t('common.loading')} />
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="cf-container py-10 sm:py-14 max-w-3xl space-y-6">
        <div className="flex items-center gap-2">
          <StatusBadge tone="emergency">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            {t('admin.restrictedBadge')}
          </StatusBadge>
        </div>

        <SectionHeading
          title={t('routes.admin.title')}
          description={t('admin.restrictedDesc')}
        />

        <Alert
          tone="emergency"
          title={t('admin.authRequiredTitle')}
          description={t('admin.authRequiredDesc')}
          action={
            <Link to={ROUTES.SIGN_IN} className="no-underline">
              <Button size="sm">{t('nav.signIn')}</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const handleSeedDefaults = async () => {
    setSaving(true);
    setNotice(null);
    try {
      const count = await firestoreResourceRepository.seedDefaultResources(user.uid);
      await loadAll();
      setNotice({
        tone: 'success',
        text: t('admin.seededNotice', { count }),
      });
    } catch (err) {
      setNotice({
        tone: 'emergency',
        text: err instanceof Error ? err.message : 'Failed to seed resources.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveResource = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.id.trim() || !form.name.trim()) return;
    setSaving(true);
    setNotice(null);
    try {
      await firestoreResourceRepository.upsertResource(user.uid, {
        id: form.id.trim(),
        name: form.name.trim(),
        category: form.category,
        purpose: form.purpose.trim(),
        jurisdiction: form.jurisdiction.trim(),
        officialUrl: form.officialUrl.trim(),
        registrationUrl: form.registrationUrl.trim() || undefined,
        helplineNumber: form.helplineNumber.trim() || undefined,
        sourceUrl: form.sourceUrl.trim(),
        verificationDate: form.verificationDate.trim(),
        descriptionEn: form.descriptionEn.trim(),
        descriptionHi: form.descriptionHi.trim(),
        active: form.active,
      });
      await loadAll();
      setForm(EMPTY_FORM);
      setNotice({ tone: 'success', text: t('admin.resourceSaved') });
    } catch (err) {
      setNotice({
        tone: 'emergency',
        text: err instanceof Error ? err.message : 'Failed to save resource.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (res: VerifiedResource) => {
    setSaving(true);
    setNotice(null);
    try {
      await firestoreResourceRepository.upsertResource(user.uid, {
        ...res,
        active: !res.active,
        verificationDate: new Date().toISOString().slice(0, 10),
      });
      await loadAll();
    } catch (err) {
      setNotice({
        tone: 'emergency',
        text: err instanceof Error ? err.message : 'Failed to update resource status.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="cf-container py-10 sm:py-14 max-w-5xl space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2.5">
          <StatusBadge tone="success">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {t('auth.adminBadge')}
          </StatusBadge>
          <SectionHeading
            title={t('admin.consoleTitle')}
            description={t('admin.consoleDesc')}
          />
        </div>
        <GlassButton onClick={handleSeedDefaults} disabled={saving}>
          <Database className="h-4 w-4" aria-hidden="true" />
          {t('admin.seedDefaults')}
        </GlassButton>
      </div>

      {notice && <Alert tone={notice.tone} title={notice.text} />}

      <form onSubmit={handleSaveResource} className="cf-surface-card p-6 sm:p-8 space-y-4">
        <h2 className="text-lg font-semibold tracking-tight flex items-center gap-2">
          <Plus className="h-4 w-4 text-[var(--cf-color-accent)]" aria-hidden="true" />
          {t('admin.upsertHeading')}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <FormField id="adm-id" label={t('admin.fieldId')}>
            <TextInput
              id="adm-id"
              value={form.id}
              onChange={(e) => setForm((f) => ({ ...f, id: e.target.value }))}
              placeholder="e.g., mp-cm-helpline"
              required
            />
          </FormField>
          <FormField id="adm-name" label={t('admin.fieldName')}>
            <TextInput
              id="adm-name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required
            />
          </FormField>
          <FormField id="adm-cat" label={t('manualReport.categoryLabel')}>
            <Select
              id="adm-cat"
              value={form.category}
              onChange={(e) =>
                setForm((f) => ({ ...f, category: e.target.value as ProblemCategory }))
              }
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {t(`categories.${c}`)}
                </option>
              ))}
            </Select>
          </FormField>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <FormField id="adm-jur" label={t('resources.jurisdictionLabel')}>
            <TextInput
              id="adm-jur"
              value={form.jurisdiction}
              onChange={(e) => setForm((f) => ({ ...f, jurisdiction: e.target.value }))}
              required
            />
          </FormField>
          <FormField id="adm-helpline" label={t('resources.helplineLabel')}>
            <TextInput
              id="adm-helpline"
              value={form.helplineNumber}
              onChange={(e) => setForm((f) => ({ ...f, helplineNumber: e.target.value }))}
            />
          </FormField>
          <FormField id="adm-verdate" label={t('admin.fieldVerificationDate')}>
            <TextInput
              id="adm-verdate"
              type="date"
              value={form.verificationDate}
              onChange={(e) => setForm((f) => ({ ...f, verificationDate: e.target.value }))}
              required
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <FormField id="adm-url" label={t('resources.officialSite')}>
            <TextInput
              id="adm-url"
              type="url"
              value={form.officialUrl}
              onChange={(e) => setForm((f) => ({ ...f, officialUrl: e.target.value }))}
              required
            />
          </FormField>
          <FormField id="adm-regurl" label={t('resources.directComplaint')}>
            <TextInput
              id="adm-regurl"
              type="url"
              value={form.registrationUrl}
              onChange={(e) => setForm((f) => ({ ...f, registrationUrl: e.target.value }))}
            />
          </FormField>
          <FormField id="adm-srcurl" label={t('resources.sourceLink')}>
            <TextInput
              id="adm-srcurl"
              type="url"
              value={form.sourceUrl}
              onChange={(e) => setForm((f) => ({ ...f, sourceUrl: e.target.value }))}
              required
            />
          </FormField>
        </div>

        <FormField id="adm-purpose" label={t('admin.fieldPurpose')}>
          <TextInput
            id="adm-purpose"
            value={form.purpose}
            onChange={(e) => setForm((f) => ({ ...f, purpose: e.target.value }))}
            required
          />
        </FormField>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField id="adm-desc-en" label={t('admin.fieldDescEn')}>
            <TextArea
              id="adm-desc-en"
              rows={3}
              value={form.descriptionEn}
              onChange={(e) => setForm((f) => ({ ...f, descriptionEn: e.target.value }))}
              required
            />
          </FormField>
          <FormField id="adm-desc-hi" label={t('admin.fieldDescHi')}>
            <TextArea
              id="adm-desc-hi"
              rows={3}
              value={form.descriptionHi}
              onChange={(e) => setForm((f) => ({ ...f, descriptionHi: e.target.value }))}
              required
            />
          </FormField>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--cf-border-subtle)]">
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
              className="accent-[var(--cf-color-accent)]"
            />
            <span>{t('admin.fieldActive')}</span>
          </label>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => setForm(EMPTY_FORM)}>
              {t('common.reset')}
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? t('common.saving') : t('admin.saveResource')}
            </Button>
          </div>
        </div>
      </form>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">{t('admin.existingHeading')}</h2>
        {loading ? (
          <SkeletonList count={3} label={t('common.loading')} />
        ) : (
          <div className="cf-surface-card divide-y divide-[var(--cf-border-subtle)] overflow-hidden">
            {resources.map((res) => (
              <div
                key={res.id}
                className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-[var(--cf-text-primary)]">
                      {res.name}
                    </span>
                    <StatusBadge tone={res.active ? 'success' : 'warning'}>
                      {res.active ? t('admin.activeBadge') : t('admin.disabledBadge')}
                    </StatusBadge>
                  </div>
                  <p className="cf-tabular-nums text-xs text-[var(--cf-text-secondary)]">
                    {res.id} · {res.jurisdiction} · {res.verificationDate}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setForm({
                        id: res.id,
                        name: res.name,
                        category: res.category,
                        purpose: res.purpose,
                        jurisdiction: res.jurisdiction,
                        officialUrl: res.officialUrl,
                        registrationUrl: res.registrationUrl ?? '',
                        helplineNumber: res.helplineNumber ?? '',
                        sourceUrl: res.sourceUrl,
                        verificationDate: res.verificationDate,
                        descriptionEn: res.descriptionEn,
                        descriptionHi: res.descriptionHi,
                        active: res.active,
                      })
                    }
                  >
                    {t('common.edit')}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={saving}
                    onClick={() => handleToggleActive(res)}
                  >
                    {res.active ? t('admin.disable') : t('admin.enable')}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
