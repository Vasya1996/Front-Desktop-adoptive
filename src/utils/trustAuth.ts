import { TonConnectUI } from '@tonconnect/ui-react';
import { TRUST_API } from '@/api/trustApi';
import { setCookie, getCookie } from './cookie';

const TRUST_AUTH_TOKEN_KEY = 'trust_api_token';
const TRUST_AUTH_TOKEN_EXPIRY_KEY = 'trust_api_token_expiry';
const TOKEN_LIFETIME_MS = 15 * 60 * 1000; // 15 minutes as per documentation

interface TrustAuthParams {
  userId: number;
  strategyId: number;
  tonConnectUI: TonConnectUI;
}

/**
 * Authenticates with Trust API using TON Connect signing flow
 * Step 1: Get payload token from /auth
 * Step 2: Get TON proof from wallet (timestamp, domain, signature)
 * Step 3: Send to /auth/check with payload from step 1
 */
export const authenticateWithTrust = async ({
  userId,
  strategyId,
  tonConnectUI,
}: TrustAuthParams): Promise<string> => {
  try {
    const existingToken = getCookie(TRUST_AUTH_TOKEN_KEY);
    const expiryTime = localStorage.getItem(TRUST_AUTH_TOKEN_EXPIRY_KEY);

    if (existingToken && expiryTime) {
      const now = Date.now();
      if (now < parseInt(expiryTime, 10)) {
        return existingToken;
      }
    }

    // Step 1: Get payload token from /auth
    const authResponse = await TRUST_API.auth({
      user_id: userId,
      strategy_id: strategyId,
    });

    if (!authResponse || !authResponse.token) {
      throw new Error('Failed to get payload token from Trust API');
    }

    const payloadToken = authResponse.token;

    // Step 2: Get TON Connect proof from wallet
    const wallet = tonConnectUI.wallet;

    if (!wallet) {
      throw new Error('Wallet not connected');
    }

    const connectItems = (wallet as any).connectItems;

    if (!connectItems?.tonProof?.proof) {
      throw new Error('Wallet does not have ton_proof. Please disconnect and reconnect your wallet.');
    }

    const tonProof = connectItems.tonProof.proof;
    const timestamp = tonProof.timestamp;
    const domain = tonProof.domain;
    const signature = tonProof.signature;

    // Step 3: Send to /auth/check
    const authCheckPayload = {
      timestamp: timestamp,
      domain: {
        lengthBytes: domain.lengthBytes,
        value: domain.value,
      },
      signature: signature,
      payload: payloadToken,
    };

    let checkResponse;
    try {
      checkResponse = await TRUST_API.authCheck(authCheckPayload);
    } catch (err: any) {
      throw err;
    }

    if (!checkResponse || !checkResponse.auth_token) {
      if ((checkResponse as any)?.error) {
        throw new Error(`Trust API error: ${(checkResponse as any).error || 'Auth check failed'}`);
      }
      throw new Error('Failed to get auth token from Trust API');
    }

    const auth_token = checkResponse.auth_token;

    // Step 4: Store token
    setCookie(TRUST_AUTH_TOKEN_KEY, auth_token, 1);
    const expiryTimestamp = Date.now() + TOKEN_LIFETIME_MS;
    localStorage.setItem(TRUST_AUTH_TOKEN_EXPIRY_KEY, expiryTimestamp.toString());

    return auth_token;
  } catch (error) {
    throw error;
  }
};

/**
 * Gets the current Trust API token if valid, otherwise returns null
 */
export const getTrustAuthToken = (): string | null => {
  const token = getCookie(TRUST_AUTH_TOKEN_KEY);
  const expiryTime = localStorage.getItem(TRUST_AUTH_TOKEN_EXPIRY_KEY);

  if (!token || !expiryTime) {
    return null;
  }

  const now = Date.now();
  if (now >= parseInt(expiryTime, 10)) {
    clearTrustAuthToken();
    return null;
  }

  return token;
};

/**
 * Clears the Trust API auth token
 */
export const clearTrustAuthToken = (): void => {
  document.cookie = `${TRUST_AUTH_TOKEN_KEY}=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT; Secure`;
  localStorage.removeItem(TRUST_AUTH_TOKEN_EXPIRY_KEY);
};
