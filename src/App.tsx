import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { ROUTES } from '@/app/routes';
import { LoadingSpinner } from '@/components/feedback';
import { AppShell } from '@/components/layout';
import { RouteTransition } from '@/components/motion/EditorialReveal';
import { AuthProvider, ErrorBoundary, PreferencesProvider, usePreferences } from '@/providers';
import { HomePage } from '@/pages/HomePage';

const AssistantPage = lazy(() =>
  import('@/pages/AssistantPage').then((m) => ({ default: m.AssistantPage })),
);
const ManualReportPage = lazy(() =>
  import('@/pages/ManualReportPage').then((m) => ({ default: m.ManualReportPage })),
);
const ReportReviewPage = lazy(() =>
  import('@/pages/ReportReviewPage').then((m) => ({ default: m.ReportReviewPage })),
);
const ActionPlanPage = lazy(() =>
  import('@/pages/ActionPlanPage').then((m) => ({ default: m.ActionPlanPage })),
);
const ResourcesPage = lazy(() =>
  import('@/pages/ResourcesPage').then((m) => ({ default: m.ResourcesPage })),
);
const CommunityPage = lazy(() =>
  import('@/pages/CommunityPage').then((m) => ({ default: m.CommunityPage })),
);
const MyReportsPage = lazy(() =>
  import('@/pages/MyReportsPage').then((m) => ({ default: m.MyReportsPage })),
);
const ExtensionsPage = lazy(() =>
  import('@/pages/ExtensionsPage').then((m) => ({ default: m.ExtensionsPage })),
);
const ExtensionSetupPage = lazy(() =>
  import('@/pages/ExtensionSetupPage').then((m) => ({ default: m.ExtensionSetupPage })),
);
const SettingsPage = lazy(() =>
  import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);
const SignInPage = lazy(() =>
  import('@/pages/SignInPage').then((m) => ({ default: m.SignInPage })),
);
const AdminPage = lazy(() =>
  import('@/pages/AdminPage').then((m) => ({ default: m.AdminPage })),
);
const InfoPage = lazy(() =>
  import('@/pages/InfoPage').then((m) => ({ default: m.InfoPage })),
);
const PendingRoutePage = lazy(() =>
  import('@/pages/PendingRoutePage').then((m) => ({ default: m.PendingRoutePage })),
);

function RouteFallback() {
  return (
    <div className="cf-container py-16 flex justify-center">
      <LoadingSpinner />
    </div>
  );
}

export function AppRoutes() {
  const { preferences } = usePreferences();
  const location = useLocation();

  return (
    <MotionConfig reducedMotion={preferences.reducedMotion ? 'always' : 'user'}>
      <AppShell>
        <Suspense fallback={<RouteFallback />}>
          <RouteTransition routeKey={location.pathname}>
            <Routes>
              <Route path={ROUTES.HOME} element={<HomePage />} />
              <Route path={ROUTES.ASSISTANT} element={<AssistantPage />} />
              <Route path={ROUTES.REPORT} element={<ManualReportPage />} />
              <Route path={ROUTES.REPORT_REVIEW} element={<ReportReviewPage />} />
              <Route path={ROUTES.ACTION_PLAN} element={<ActionPlanPage />} />
              <Route path={ROUTES.RESOURCES} element={<ResourcesPage />} />
              <Route path={ROUTES.COMMUNITY} element={<CommunityPage />} />
              <Route path={ROUTES.MY_REPORTS} element={<MyReportsPage />} />
              <Route path={ROUTES.EXTENSIONS} element={<ExtensionsPage />} />
              <Route path={ROUTES.EXTENSIONS_SETUP} element={<ExtensionSetupPage />} />
              <Route path={ROUTES.HOW_IT_WORKS} element={<InfoPage mode="howItWorks" />} />
              <Route path={ROUTES.SETTINGS} element={<SettingsPage />} />
              <Route path={ROUTES.SIGN_IN} element={<SignInPage />} />
              <Route path={ROUTES.PRIVACY} element={<InfoPage mode="privacy" />} />
              <Route path={ROUTES.ADMIN} element={<AdminPage />} />
              <Route path="*" element={<PendingRoutePage routeKey="notFound" />} />
            </Routes>
          </RouteTransition>
        </Suspense>
      </AppShell>
    </MotionConfig>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <PreferencesProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </AuthProvider>
      </PreferencesProvider>
    </ErrorBoundary>
  );
}

export default App;
