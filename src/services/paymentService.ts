import type {
  PaymentMethodOption,
  PaymentRequest,
  PaymentResult,
  ShareBreakdown,
} from '@/types/booking';
import { apiClient, shouldUseMockServices } from './apiClient';
import type { PaymentService } from './contracts';

const PAYMENT_METHODS: PaymentMethodOption[] = [
  {
    id: 'upi-demo',
    label: 'UPI · Demo Sandbox',
    subtitle: 'Simulated Google Pay / PhonePe flow',
    badge: 'No real charge',
  },
  {
    id: 'card-demo',
    label: 'Card · Demo Sandbox',
    subtitle: 'Simulated debit or credit confirmation',
    badge: 'No card needed',
  },
  {
    id: 'wallet-demo',
    label: 'Swiggy Money · Demo',
    subtitle: 'Simulated wallet balance deduction',
    badge: 'Demo balance',
  },
];

const delay = (ms: number) => new Promise((resolve) => globalThis.setTimeout(resolve, ms));
const processedByKey = new Map<string, PaymentResult>();

interface PaymentIntentResponse {
  transactionId: string;
  status: string;
  amount: number;
  methodId: PaymentRequest['methodId'];
  paidAt: string;
  planId: string;
  simulated?: true;
}

/**
 * PaymentService supporting live REST endpoints and mock idempotency fallback.
 */
export const paymentService: PaymentService = {
  getPaymentMethods(): PaymentMethodOption[] {
    return PAYMENT_METHODS;
  },

  async fetchPaymentMethods(): Promise<PaymentMethodOption[]> {
    if (!shouldUseMockServices()) {
      return apiClient.get<PaymentMethodOption[]>('/payments/methods');
    }
    return PAYMENT_METHODS;
  },

  calculateShare(basePrice: number, groupSize: number): ShareBreakdown {
    const groupDiscount = groupSize >= 3 ? 50 : groupSize >= 2 ? 25 : 0;
    const convenienceFee = 0;
    const totalAmount = Math.max(0, basePrice - groupDiscount + convenienceFee);
    return {
      basePrice,
      groupDiscount,
      convenienceFee,
      totalAmount,
    };
  },

  async getQuote(params: {
    planId?: string;
    experienceId?: string;
    baseAmount?: number;
    groupSize?: number;
  }): Promise<ShareBreakdown> {
    if (!shouldUseMockServices()) {
      return apiClient.post<ShareBreakdown>('/payments/quote', params);
    }
    return this.calculateShare(params.baseAmount ?? 499, params.groupSize ?? 1);
  },

  async processSimulatedPayment(
    request: PaymentRequest & { idempotencyKey?: string }
  ): Promise<PaymentResult> {
    if (!shouldUseMockServices()) {
      const response = await apiClient.post<PaymentIntentResponse>(
        '/payments/intent',
        {
          planId: request.planId,
          methodId: request.methodId,
          amount: request.amount,
        },
        { idempotencyKey: request.idempotencyKey }
      );
      return {
        transactionId: response.transactionId,
        methodId: response.methodId,
        amountPaid: response.amount,
        paidAt: response.paidAt,
        simulated: true,
      };
    }

    if (request.idempotencyKey && processedByKey.has(request.idempotencyKey)) {
      return processedByKey.get(request.idempotencyKey)!;
    }
    await delay(450);
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const result: PaymentResult = {
      transactionId: `SIM-TXN-${randomSuffix}`,
      methodId: request.methodId,
      amountPaid: request.amount,
      paidAt: new Date().toISOString(),
      simulated: true,
    };
    if (request.idempotencyKey) {
      processedByKey.set(request.idempotencyKey, result);
    }
    return result;
  },
};
