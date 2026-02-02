import { testSmartApiClient, testTrustApiClient} from "./apiClient";
import { smartContractEndpoints, trustApiEndpoints } from './endpoints';

export interface CreateAddressResponse {
  userId: string;
  address: string;
}

export interface CreateStrategyPayload {
  address: string;
  collateral: string;
  description: string;
  investor_id: number;
  protocol: string;
  trader_funds: number;
  trader_name: string;
  name: string;
  tg_channel: string;
}

export interface CreateStrategyResponse {
  payment_id: string;
}

export interface PaymentStatusResponse {
  created: boolean;
  processed: boolean;
  status: 'pending' | 'confirmed' | 'failed';
  error_code?: string;
}

export const SMART_API = {
  createAddress: async (userId: string): Promise<CreateAddressResponse> => {
    const { data } = await testSmartApiClient.post(`${smartContractEndpoints.createAddress}`, {
      userId
    });
    return data;
  },

  createStrategy: async (payload: CreateStrategyPayload): Promise<CreateStrategyResponse> => {
    const { data } = await testTrustApiClient.post(`${trustApiEndpoints.createStrategy}`, payload);
    return data;
  },

  getPaymentStatus: async (id: string): Promise<PaymentStatusResponse> => {
    const { data } = await testTrustApiClient.post(`${trustApiEndpoints.getPaymentStatus}`, {
      id
    });
    return data;
  }
};
