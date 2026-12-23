import type { ExperiencePlatform, Friend } from './index';

export type PaymentMethodId = 'upi-demo' | 'card-demo' | 'wallet-demo';

export interface PaymentMethodOption {
  id: PaymentMethodId;
  label: string;
  subtitle: string;
  badge: string;
}

export interface SpotPayment {
  friendId: string;
  name: string;
  avatarUrl: string;
  spotNumber: number;
  amount: number;
  status: 'paid' | 'paying-now' | 'pending';
}

export interface ShareBreakdown {
  basePrice: number;
  groupDiscount: number;
  convenienceFee: number;
  totalAmount: number;
}

export interface PaymentRequest {
  planId: string;
  userId: string;
  amount: number;
  methodId: PaymentMethodId;
}

export interface PaymentResult {
  transactionId: string;
  methodId: PaymentMethodId;
  amountPaid: number;
  paidAt: string;
  simulated: true;
}

export interface BookingRecord {
  id: string;
  reference: string;
  planId: string;
  planTitle: string;
  experienceId: string;
  experienceTitle: string;
  venue: string;
  platform: ExperiencePlatform;
  dateLabel: string;
  imageUrl: string;
  amountPaid: number;
  paymentMethodLabel: string;
  paidCount: number;
  totalSpots: number;
  members: Array<Pick<Friend, 'id' | 'name' | 'avatarUrl'> & { paid: boolean }>;
  rating?: number;
  status: 'confirmed' | 'completed';
  dinnerAddonAdded?: boolean;
  createdAt: string;
  simulatedPayment: true;
}

export interface PrivacyPreferences {
  visibility: 'friends' | 'close-circle' | 'only-me';
  autoExpireHours: 2 | 4 | 8;
  showActivityToFriends: boolean;
  allowNudges: boolean;
  showNearbyAvailability: boolean;
}

export interface PaymentService {
  getPaymentMethods(): PaymentMethodOption[];
  calculateShare(basePrice: number, groupSize: number): ShareBreakdown;
  processSimulatedPayment(request: PaymentRequest): Promise<PaymentResult>;
}

export interface BookingService {
  listBookings(): BookingRecord[];
  getBookingByReference(reference: string): BookingRecord | undefined;
  createConfirmedBooking(params: {
    planId: string;
    planTitle: string;
    experienceId: string;
    experienceTitle: string;
    venue: string;
    platform: ExperiencePlatform;
    dateLabel: string;
    imageUrl: string;
    amountPaid: number;
    paymentMethodLabel: string;
    members: Array<Pick<Friend, 'id' | 'name' | 'avatarUrl'> & { paid: boolean }>;
  }): BookingRecord;
  toggleDinnerAddon(reference: string): BookingRecord | undefined;
  resetDemoBookings(): BookingRecord[];
}
