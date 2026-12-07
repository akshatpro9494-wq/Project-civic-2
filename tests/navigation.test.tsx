import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import '@/locales/i18n';
import { AuthProvider, PreferencesProvider } from '@/providers';
import { AppRoutes } from '@/App';

function renderAt(initialEntry: string) {
  return render(
    <PreferencesProvider>
      <AuthProvider>
        <MemoryRouter initialEntries={[initialEntry]}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>
    </PreferencesProvider>,
  );
}

describe('App Navigation & Stage 2 Routes', () => {
  it('renders Homepage hero and navigation links', () => {
    renderAt('/');
    expect(
      screen.getByRole('heading', { name: /Every problem\. A way forward\./i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: /Primary navigation/i })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: /Mobile navigation/i })).toBeInTheDocument();
  });

  it('renders honest AI configuration notice on /assistant when API status is unavailable in test env', async () => {
    renderAt('/assistant');
    expect(
      await screen.findByText(/Third-party AI processing notice/i),
    ).toBeInTheDocument();
    expect(
      await screen.findByText(/AI API configuration required/i),
    ).toBeInTheDocument();
  });

  it('renders three browser targets with disabled downloads on /extensions', async () => {
    renderAt('/extensions');
    expect(await screen.findByText('Opera GX')).toBeInTheDocument();
    expect(screen.getByText('Google Chrome')).toBeInTheDocument();
    expect(screen.getByText('Microsoft Edge')).toBeInTheDocument();
    const disabledButtons = screen.getAllByRole('button', { name: /Package pending/i });
    expect(disabledButtons).toHaveLength(3);
    disabledButtons.forEach((btn) => expect(btn).toBeDisabled());
  });

  it('renders restricted state on /admin for unauthenticated users', async () => {
    renderAt('/admin');
    expect(await screen.findByRole('heading', { name: /Restricted Administration/i })).toBeInTheDocument();
  });
});
