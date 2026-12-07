import { IntegrationUnavailableError, type ServiceAvailability } from './errors';

export interface AuthSession {
  uid: string;
  displayName?: string;
  isAnonymous: boolean;
}

/**
 * Contract for Firebase Authentication (to be configured in Google AI Studio).
 */
export interface AuthProvider {
  getAvailability(): ServiceAvailability;
  getCurrentSession(): Promise<AuthSession | null>;
  signInWithGoogle(): Promise<AuthSession>;
  signOut(): Promise<void>;
}

export const stage1AuthProvider: AuthProvider = {
  getAvailability() {
    return {
      configured: false,
      stageNote: 'Firebase Authentication will be configured in Google AI Studio.',
    };
  },
  async getCurrentSession() {
    return null;
  },
  async signInWithGoogle() {
    throw new IntegrationUnavailableError('AuthProvider');
  },
  async signOut() {
    throw new IntegrationUnavailableError('AuthProvider');
  },
};
