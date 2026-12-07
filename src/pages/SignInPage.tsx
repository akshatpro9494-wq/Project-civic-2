import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LogIn, LogOut, ShieldCheck, Trash2, UserCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ROUTES } from '@/app/routes';
import { Alert } from '@/components/feedback';
import { GlassButton } from '@/components/glass';
import { Button, Dialog, SectionHeading, StatusBadge } from '@/components/ui';
import { useAuth } from '@/providers';

export function SignInPage() {
  const { t } = useTranslation();
  const {
    user,
    authReady,
    isAdmin,
    isConfigured,
    authError,
    clearAuthError,
    signInWithGoogle,
    signOut,
    deleteAccountAndData,
  } = useAuth();

  const [busy, setBusy] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleSignIn = async () => {
    setBusy(true);
    setStatusMessage(null);
    clearAuthError();
    try {
      const signedIn = await signInWithGoogle();
      if (signedIn) {
        setStatusMessage(t('auth.signedInSuccess'));
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    setStatusMessage(null);
    try {
      await signOut();
      setStatusMessage(t('auth.signedOutSuccess'));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAccount = async () => {
    setBusy(true);
    setStatusMessage(null);
    try {
      await deleteAccountAndData();
      setConfirmDeleteOpen(false);
      setStatusMessage(t('auth.accountDeleted'));
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Failed to delete account data.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="cf-container py-10 sm:py-14 max-w-2xl space-y-8">
      <SectionHeading
        eyebrow={t('auth.eyebrow')}
        title={t('routes.signin.title')}
        description={t('auth.subtitle')}
      />

      {!isConfigured && (
        <Alert
          tone="warning"
          title={t('auth.notConfiguredTitle')}
          description={t('auth.notConfiguredDesc')}
        />
      )}

      {authError && (
        <Alert tone="emergency" title={t('auth.errorTitle')} description={authError} />
      )}

      {statusMessage && <Alert tone="success" title={statusMessage} />}

      <section className="cf-surface-card p-6 sm:p-8 space-y-6">
        {!authReady ? (
          <p className="text-sm text-[var(--cf-text-secondary)]">{t('auth.restoringSession')}</p>
        ) : user ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <div className="h-11 w-11 rounded-full bg-[var(--cf-color-accent-subtle)] text-[var(--cf-color-accent)] flex items-center justify-center shrink-0">
                  <UserCheck className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-base font-semibold text-[var(--cf-text-primary)]">
                    {user.displayName || t('auth.citizenAccount')}
                  </p>
                  <p className="text-xs text-[var(--cf-text-secondary)]">{user.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge tone="success">{t('auth.connectedBadge')}</StatusBadge>
                {isAdmin && <StatusBadge tone="info">{t('auth.adminBadge')}</StatusBadge>}
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-4 border-t border-[var(--cf-border-subtle)]">
              <Link to={ROUTES.MY_REPORTS} className="no-underline">
                <GlassButton variant="accent">{t('nav.myReports')}</GlassButton>
              </Link>
              {isAdmin && (
                <Link to={ROUTES.ADMIN} className="no-underline">
                  <GlassButton>
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    {t('auth.adminConsole')}
                  </GlassButton>
                </Link>
              )}
              <Button variant="outline" onClick={handleSignOut} disabled={busy}>
                <LogOut className="h-4 w-4" aria-hidden="true" />
                {t('auth.signOut')}
              </Button>
            </div>

            <div className="pt-5 border-t border-[var(--cf-border-subtle)] space-y-2.5">
              <h2 className="text-sm font-semibold text-[var(--cf-status-emergency)]">
                {t('auth.deleteHeading')}
              </h2>
              <p className="text-xs sm:text-sm text-[var(--cf-text-secondary)] leading-relaxed">
                {t('auth.deleteDesc')}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmDeleteOpen(true)}
                disabled={busy}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                {t('auth.deleteAction')}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <p className="text-sm sm:text-base text-[var(--cf-text-secondary)] leading-relaxed">
              {t('auth.guestModeNote')}
            </p>
            <div className="flex flex-wrap gap-3">
              <GlassButton variant="accent" onClick={handleSignIn} disabled={busy || !isConfigured}>
                <LogIn className="h-4 w-4" aria-hidden="true" />
                {busy ? t('auth.signingIn') : t('auth.googleSignIn')}
              </GlassButton>
              <Link to={ROUTES.ASSISTANT} className="no-underline">
                <GlassButton>{t('auth.continueGuest')}</GlassButton>
              </Link>
            </div>
          </div>
        )}
      </section>

      <Dialog
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        title={t('auth.deleteConfirmTitle')}
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--cf-text-secondary)] leading-relaxed">
            {t('auth.deleteConfirmDesc')}
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmDeleteOpen(false)} disabled={busy}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" onClick={handleDeleteAccount} disabled={busy}>
              {t('auth.confirmDeleteButton')}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
