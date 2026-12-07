import { describe, expect, it } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import '@/locales/i18n';
import { PreferencesProvider } from '@/providers';
import { SettingsPage } from '@/pages/SettingsPage';

function renderSettings() {
  return render(
    <PreferencesProvider>
      <MemoryRouter>
        <SettingsPage />
      </MemoryRouter>
    </PreferencesProvider>,
  );
}

describe('PreferencesProvider & SettingsPage', () => {
  it('switches theme preference and updates document attribute', () => {
    renderSettings();
    const darkRadio = screen.getByRole('radio', { name: /dark/i });
    fireEvent.click(darkRadio);
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('switches material quality modes (enhanced, balanced, essential)', () => {
    renderSettings();
    fireEvent.click(screen.getByRole('radio', { name: /enhanced/i }));
    expect(document.documentElement.getAttribute('data-material-quality')).toBe('enhanced');

    fireEvent.click(screen.getByRole('radio', { name: /essential/i }));
    expect(document.documentElement.getAttribute('data-material-quality')).toBe('essential');
  });

  it('toggles reduced motion and reduced transparency', () => {
    renderSettings();
    const motionSwitch = screen.getByRole('switch', { name: /reduce motion/i });
    fireEvent.click(motionSwitch);
    expect(document.documentElement.getAttribute('data-reduced-motion')).toBe('true');

    const transparencySwitch = screen.getByRole('switch', { name: /reduce transparency/i });
    fireEvent.click(transparencySwitch);
    expect(document.documentElement.getAttribute('data-reduced-transparency')).toBe('true');
  });

  it('switches locale between English and Hindi', () => {
    renderSettings();
    const hindiRadio = screen.getByRole('radio', { name: 'हिन्दी' });
    fireEvent.click(hindiRadio);
    expect(document.documentElement.getAttribute('lang')).toBe('hi');
    expect(screen.getByText('दिखावट और सुगम्यता')).toBeInTheDocument();

    const englishRadio = screen.getByRole('radio', { name: 'English' });
    fireEvent.click(englishRadio);
    expect(document.documentElement.getAttribute('lang')).toBe('en');
  });
});
