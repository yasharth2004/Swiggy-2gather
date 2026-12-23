import { ASSETS } from '@/assets';
import { MOCK_CURRENT_USER, MOCK_FRIENDS } from '@/mocks';
import type { BookingRecord } from '@/types/booking';
import { apiClient, shouldUseMockServices } from './apiClient';
import type { BookingService } from './contracts';

const STORAGE_KEY = 'gather.demo.bookings.v1';

function createSeedBookings(): BookingRecord[] {
  const [rahul, ananya, kabir] = MOCK_FRIENDS;
  return [
    {
      id: 'bk-past-1',
      reference: 'GTH-7314',
      planId: 'past-indiranagar-social',
      planTitle: 'Saturday night out · Indiranagar Social',
      experienceId: 'exp-indie-music',
      experienceTitle: 'Indie Live Music Night',
      venue: 'Indiranagar Social',
      platform: 'Scenes',
      dateLabel: '12 Dec · 7:30 PM',
      imageUrl: ASSETS.venues.rooftopLiveMusic,
      amountPaid: 449,
      paymentMethodLabel: 'UPI · Demo Sandbox',
      paidCount: 4,
      totalSpots: 4,
      members: [
        { id: MOCK_CURRENT_USER.id, name: 'You', avatarUrl: MOCK_CURRENT_USER.avatarUrl, paid: true },
        { id: rahul.id, name: rahul.name, avatarUrl: rahul.avatarUrl, paid: true },
        { id: ananya.id, name: ananya.name, avatarUrl: ananya.avatarUrl, paid: true },
        { id: kabir.id, name: kabir.name, avatarUrl: kabir.avatarUrl, paid: true },
      ],
      rating: 4.8,
      status: 'completed',
      createdAt: '2026-12-12T14:00:00.000Z',
      simulatedPayment: true,
    },
  ];
}

function canUseStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

let memoryFallback: BookingRecord[] | null = null;

function readBookings(): BookingRecord[] {
  if (!canUseStorage()) {
    if (!memoryFallback) memoryFallback = createSeedBookings();
    return memoryFallback;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createSeedBookings();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const seeded = createSeedBookings();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return parsed as BookingRecord[];
  } catch {
    return createSeedBookings();
  }
}

function writeBookings(records: BookingRecord[]): void {
  if (!canUseStorage()) {
    memoryFallback = records;
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    memoryFallback = records;
  }
}

function generateReference(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `GTH-${num}`;
}

/**
 * BookingService supporting live REST endpoints and localStorage mock fallback.
 */
export const bookingService: BookingService = {
  async listBookings(): Promise<BookingRecord[]> {
    if (!shouldUseMockServices()) {
      return apiClient.get<BookingRecord[]>('/bookings');
    }
    return readBookings();
  },

  async getBookingByReference(reference: string): Promise<BookingRecord | undefined> {
    if (!shouldUseMockServices()) {
      try {
        return await apiClient.get<BookingRecord>(
          `/bookings/${encodeURIComponent(reference)}`
        );
      } catch {
        return undefined;
      }
    }
    return readBookings().find((item) => item.reference === reference);
  },

  async createConfirmedBooking(params, idempotencyKey?: string): Promise<BookingRecord> {
    if (!shouldUseMockServices()) {
      return apiClient.post<BookingRecord>('/bookings', params, { idempotencyKey });
    }

    const reference = generateReference();
    const paidCount = params.members.filter((m) => m.paid).length;
    const record: BookingRecord = {
      id: `bk-${Date.now()}`,
      reference,
      planId: params.planId,
      planTitle: params.planTitle,
      experienceId: params.experienceId,
      experienceTitle: params.experienceTitle,
      venue: params.venue,
      platform: params.platform,
      dateLabel: params.dateLabel,
      imageUrl: params.imageUrl,
      amountPaid: params.amountPaid,
      paymentMethodLabel: params.paymentMethodLabel,
      paidCount,
      totalSpots: params.members.length,
      members: params.members,
      status: 'confirmed',
      createdAt: new Date().toISOString(),
      simulatedPayment: true,
    };

    const next = [record, ...readBookings()];
    writeBookings(next);
    return record;
  },

  async toggleDinnerAddon(
    reference: string,
    dinnerAddonAdded?: boolean
  ): Promise<BookingRecord | undefined> {
    if (!shouldUseMockServices()) {
      return apiClient.patch<BookingRecord>(
        `/bookings/${encodeURIComponent(reference)}/addon`,
        dinnerAddonAdded !== undefined ? { dinnerAddonAdded } : {}
      );
    }

    const all = readBookings();
    const target = all.find((item) => item.reference === reference);
    if (!target) return undefined;

    const updated: BookingRecord = {
      ...target,
      dinnerAddonAdded:
        dinnerAddonAdded !== undefined ? dinnerAddonAdded : !target.dinnerAddonAdded,
    };
    writeBookings(all.map((item) => (item.reference === reference ? updated : item)));
    return updated;
  },

  async resetDemoBookings(): Promise<BookingRecord[]> {
    if (!shouldUseMockServices()) {
      return this.listBookings();
    }
    const seeded = createSeedBookings();
    writeBookings(seeded);
    return seeded;
  },
};
