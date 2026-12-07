import { z } from 'zod';

export const ThemePreferenceSchema = z.enum(['light', 'dark', 'system']);
export type ThemePreference = z.infer<typeof ThemePreferenceSchema>;

export const MaterialQualitySchema = z.enum(['enhanced', 'balanced', 'essential']);
export type MaterialQuality = z.infer<typeof MaterialQualitySchema>;

export const AppLocaleSchema = z.enum(['en', 'hi']);
export type AppLocale = z.infer<typeof AppLocaleSchema>;

export const UserPreferencesSchema = z.object({
  theme: ThemePreferenceSchema.default('system'),
  materialQuality: MaterialQualitySchema.default('balanced'),
  reducedMotion: z.boolean().default(false),
  reducedTransparency: z.boolean().default(false),
  locale: AppLocaleSchema.default('en'),
});
export type UserPreferences = z.infer<typeof UserPreferencesSchema>;

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  theme: 'system',
  materialQuality: 'balanced',
  reducedMotion: false,
  reducedTransparency: false,
  locale: 'en',
};
