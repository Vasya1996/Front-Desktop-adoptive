import { testSmartApiClient } from "./apiClient";
import { smartContractEndpoints } from './endpoints';

export interface CreateAddressResponse {
  userId: string;
  address: string;
}

export interface CreateStrategyPayload {
  address: string;
  trader_name: string;
  investor_id: string;
  description: string;
  collateral: string;
  protocol: string;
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
    const { data } = await testSmartApiClient.post(`${smartContractEndpoints.createStrategy}`, payload);
    return data;
  },

  getPaymentStatus: async (id: string): Promise<PaymentStatusResponse> => {
    const { data } = await testSmartApiClient.post(`${smartContractEndpoints.getPaymentStatus}`, {
      id
    });
    return data;
  }
};
