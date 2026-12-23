import { MOCK_FRIENDS } from '@/mocks';
import type { Friend, Presence, PrivacyPreferences, UpdatePresenceRequest, User } from '@/types';
import { apiClient, shouldUseMockServices } from './apiClient';
import { authService } from './authService';
import type { UserService } from './contracts';
import { profilePreferencesStorage } from './profilePreferencesStorage';
import { realtimeClient } from './realtimeClient';

let currentPresence: Presence = {
  userId: authService.getCurrentSession()?.user.id ?? 'u-aarav',
  status: 'available',
  availableTonight: true,
  neighborhood: 'Indiranagar',
  note: 'Down for tonight',
  updatedAt: new Date().toISOString(),
};

/**
 * UserService covering profile, friends, presence, and privacy settings.
 * Routes through apiClient when VITE_USE_MOCK_SERVICES=false.
 */
export const userService: UserService = {
  async getCurrentUser(): Promise<User> {
    if (!shouldUseMockServices()) {
      return apiClient.get<User>('/users/me');
    }
    const session = authService.getCurrentSession();
    if (!session) {
      throw new Error('No active demo session.');
    }
    return session.user;
  },

  async getFriends(): Promise<Friend[]> {
    if (!shouldUseMockServices()) {
      return apiClient.get<Friend[]>('/users/me/friends');
    }
    return MOCK_FRIENDS;
  },

  async getPresence(): Promise<Presence> {
    if (!shouldUseMockServices()) {
      const presence = await apiClient.get<Presence>('/users/me/presence');
      currentPresence = presence;
      return presence;
    }
    return currentPresence;
  },

  async updatePresence(patch: UpdatePresenceRequest): Promise<Presence> {
    if (!shouldUseMockServices()) {
      const updated = await apiClient.patch<Presence>('/users/me/presence', patch);
      currentPresence = updated;
      return updated;
    }

    const expiresAt = patch.autoExpireHours
      ? new Date(Date.now() + patch.autoExpireHours * 3_600_000).toISOString()
      : undefined;
    currentPresence = {
      ...currentPresence,
      availableTonight: patch.availableTonight,
      status: patch.status,
      neighborhood: patch.neighborhood ?? currentPresence.neighborhood,
      note: patch.note ?? (patch.availableTonight ? 'Down for tonight' : 'Busy tonight'),
      expiresAt,
      updatedAt: new Date().toISOString(),
    };
    realtimeClient.publish(
      `presence:${currentPresence.neighborhood.toLowerCase()}`,
      'presence.changed',
      currentPresence
    );
    return currentPresence;
  },

  async getPrivacyPreferences(): Promise<PrivacyPreferences> {
    if (!shouldUseMockServices()) {
      const prefs = await apiClient.get<PrivacyPreferences>('/users/me/preferences');
      profilePreferencesStorage.save(prefs);
      return prefs;
    }
    return profilePreferencesStorage.load();
  },

  async savePrivacyPreferences(prefs: PrivacyPreferences): Promise<PrivacyPreferences> {
    profilePreferencesStorage.save(prefs);
    if (!shouldUseMockServices()) {
      return apiClient.patch<PrivacyPreferences>('/users/me/preferences', prefs);
    }
    return prefs;
  },
};
