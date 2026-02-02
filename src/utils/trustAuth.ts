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
    // Check if we have a valid token
    const existingToken = getCookie(TRUST_AUTH_TOKEN_KEY);
    const expiryTime = localStorage.getItem(TRUST_AUTH_TOKEN_EXPIRY_KEY);
    
    if (existingToken && expiryTime) {
      const now = Date.now();
      if (now < parseInt(expiryTime, 10)) {
        console.log('✅ Using cached Trust API token');
        return existingToken;
      }
    }

    console.log('🔐 Starting Trust API authentication flow...');
    console.log('Request params:', { user_id: userId, strategy_id: strategyId });
    
    // ===== STEP 1: Get payload token from /auth =====
    const authResponse = await TRUST_API.auth({
      user_id: userId,
      strategy_id: strategyId,
    });

    console.log('📥 Auth response:', authResponse);

    if (!authResponse || !authResponse.token) {
      console.error('❌ Invalid auth response');
      throw new Error('Failed to get payload token from Trust API');
    }

    const payloadToken = authResponse.token;
    console.log('✅ Received payload token:', payloadToken.substring(0, 50) + '...');

    // ===== STEP 2: Get TON Connect proof from wallet =====
    console.log('🔍 Checking wallet for TON proof...');
    const wallet = tonConnectUI.wallet;
    
    if (!wallet) {
      throw new Error('Wallet not connected');
    }

    const connectItems = (wallet as any).connectItems;
    console.log('🔍 connectItems:', connectItems);
    console.log('🔍 connectItems?.tonProof:', connectItems?.tonProof);
    console.log('🔍 connectItems?.tonProof?.proof:', connectItems?.tonProof?.proof);
    
    if (!connectItems?.tonProof?.proof) {
      console.error('❌ No ton_proof in wallet!');
      console.error('Wallet keys:', Object.keys(wallet));
      console.error('Wallet was connected WITHOUT proof request');
      console.error('Please disconnect and reconnect your wallet (payload was set before modal opened)');
      throw new Error('Wallet does not have ton_proof. Please disconnect and reconnect your wallet.');
    }
    
    console.log('✅ ton_proof found in wallet!');

    // Extract REAL TON proof data
    const tonProof = connectItems.tonProof.proof;
    const timestamp = tonProof.timestamp;
    const domain = tonProof.domain;
    const signature = tonProof.signature;

    console.log('✅ Found TON proof in wallet:');
    console.log('- timestamp:', timestamp);
    console.log('- domain.value:', domain.value);
    console.log('- domain.lengthBytes:', domain.lengthBytes);
    console.log('- signature:', signature.substring(0, 50) + '...');

    // ===== STEP 3: Send to /auth/check =====
    const authCheckPayload = {
      timestamp: timestamp,
      domain: {
        lengthBytes: domain.lengthBytes,
        value: domain.value,
      },
      signature: signature,
      payload: payloadToken, // Token from step 1
    };
    
    console.log('📤 Calling /auth/check...');
    
    let checkResponse;
    try {
      checkResponse = await TRUST_API.authCheck(authCheckPayload);
    } catch (err: any) {
      // Log backend error (e.g. 401 - often due to domain: localhost in dev)
      const msg = err?.response?.data?.error ?? err?.message;
      const code = err?.response?.data?.error_code ?? err?.response?.status;
      console.error('❌ /auth/check failed:', msg, 'code:', code);
      console.error('Tip: If domain is "localhost:5173", backend may reject. Deploy to prod domain or allow localhost on backend.');
      throw err;
    }

    console.log('📥 Auth check response:', checkResponse);

    if (!checkResponse || !checkResponse.auth_token) {
      console.error('❌ Invalid auth check response');
      
      if ((checkResponse as any)?.error) {
        console.error('Backend error:', (checkResponse as any).error);
        console.error('Backend error code:', (checkResponse as any).error_code);
        throw new Error(`Trust API error: ${(checkResponse as any).error || 'Auth check failed'}`);
      }
      
      throw new Error('Failed to get auth token from Trust API');
    }

    const auth_token = checkResponse.auth_token;
    console.log('✅ Received auth_token:', auth_token.substring(0, 50) + '...');

    // ===== STEP 4: Store token =====
    console.log('💾 Storing token in cookie...');
    
    setCookie(TRUST_AUTH_TOKEN_KEY, auth_token, 1); // 1 day cookie expiry
    
    // Verify cookie was set
    const verifyToken = getCookie(TRUST_AUTH_TOKEN_KEY);
    if (verifyToken) {
      console.log('✅ Cookie stored successfully!');
    } else {
      console.error('❌ Failed to store cookie!');
    }
    
    const expiryTimestamp = Date.now() + TOKEN_LIFETIME_MS;
    localStorage.setItem(TRUST_AUTH_TOKEN_EXPIRY_KEY, expiryTimestamp.toString());

    console.log('🎉 Trust API authentication completed!');
    return auth_token;

  } catch (error) {
    console.error('💥 Trust API authentication error:', error);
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
