import { LocalStorageKeys } from '@/constants/localStorage';
import { getCookie, removeCookie } from '@/utils';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { createElement } from 'react';
import { ToastNotification, getToastStyle } from '@/components/ui/ToastNotification';
import { retrieveLaunchParams } from '@telegram-apps/sdk-react';

const getTmaAuth = () => {
  try {
    const { initDataRaw } = retrieveLaunchParams();
    return initDataRaw ? `tma ${initDataRaw}` : null;
  } catch {
    return null;
  }
};

const apiClient = axios.create({
  baseURL: 'https://test.tractioneye.xyz/backend_api/',
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config) => {
    const tmaAuth = getTmaAuth();
    if (tmaAuth) {
      config.headers.Authorization = tmaAuth;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add a response interceptor to apiClient
apiClient.interceptors.response.use(
  (response) => {
    // Any status code that lie within the range of 2xx cause this function to trigger
    // Do something with response data
    return response;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export const newApiClient = axios.create({
  baseURL: 'https://test.tractioneye.xyz/',
  headers: {
    'Content-Type': 'application/json',
  },
});

//TODO: app.test.tractioneye.xyz
newApiClient.interceptors.request.use(
  (config) => {
    const tmaAuth = getTmaAuth();
    if (tmaAuth) {
      config.headers.Authorization = tmaAuth;
    }
    return config;
  },
  (error) => {
    console.error('Request error:', error);
    return Promise.reject(error);
  }
);

export const tonCenterApi = axios.create({
  baseURL: 'https://toncenter.com/api/v3/',
  headers: {
    'Content-Type': 'application/json',
  },
});

tonCenterApi.interceptors.request.use(
  (config) => {
    const tmaAuth = getTmaAuth();
    if (tmaAuth) {
      config.headers.Authorization = tmaAuth;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export const userServiceClient = axios.create({
  baseURL: 'https://test.tractioneye.xyz/referral/',
  headers: {
    'Content-Type': 'application/json',
  },
});

userServiceClient.interceptors.request.use(
  (config) => {
    // Try localStorage first (old token storage)
    let token = localStorage.getItem(LocalStorageKeys.userServiceToken);
    
    // Try cookie as backup (new token storage for referral service)
    if (!token) {
      token = getCookie('referral_api_token');
    }

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    console.error('Request error:', error);
    return Promise.reject(error);
  }
);
export const settleTonClient = axios.create({
  baseURL: 'https://test.tractioneye.xyz/settleton_api/',
  headers: {
    'Content-Type': 'application/json',
  },
});

settleTonClient.interceptors.request.use(
  (config) => {
    const tmaAuth = getTmaAuth();
    if (tmaAuth) {
      config.headers.Authorization = tmaAuth;
    }
    return config;
  },
  (error) => {
    console.error('Request error:', error);
    return Promise.reject(error);
  }
);

export const stormTonClient = axios.create({
  baseURL: 'https://test.tractioneye.xyz/stormtrade_api/',
  headers: {
    'Content-Type': 'application/json',
  },
});

stormTonClient.interceptors.request.use(
  (config) => {
    const tmaAuth = getTmaAuth();
    if (tmaAuth) {
      config.headers.Authorization = tmaAuth;
    }
    return config;
  },
  (error) => {
    console.error('Request error:', error);
    return Promise.reject(error);
  }
);

export const testTrustApiClient = axios.create({
  baseURL: 'https://test.tractioneye.xyz/trust_api/',
  headers: {
    'Content-Type': 'application/json',
  },
});

testTrustApiClient.interceptors.request.use(
  (config) => {
    const tmaAuth = getTmaAuth();
    if (tmaAuth) {
      config.headers.Authorization = tmaAuth;
    }
    return config;
  },
  (error) => {
    console.error('Request error:', error);
    return Promise.reject(error);
  }
);

// Add a response interceptor to testTrustApiClient
testTrustApiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      const isAuthEndpoint = error.config?.url?.includes('/auth');
      if (!isAuthEndpoint) {
        removeCookie('trust_api_token');
        localStorage.removeItem('trust_api_token_expiry');
      }
      // 401 from /auth or /auth/check: don't clear token (we're in the process of getting it)
    }
    return Promise.reject(error);
  }
);

export const testSmartApiClient = axios.create({
  baseURL: 'https://test.tractioneye.xyz/trust_smart/',
  headers: {
    'Content-Type': 'application/json',
  },
});

testSmartApiClient.interceptors.request.use(
  (config) => {
    const tmaAuth = getTmaAuth();
    if (tmaAuth) {
      config.headers.Authorization = tmaAuth;
    }
    return config;
  },
  (error) => {
    toast.error(
      createElement(ToastNotification, { title: `Request error: ${JSON.stringify(error)}` }),
      { style: getToastStyle(), icon: createElement('div') }
    );
    console.error('Request error:', error);
    return Promise.reject(error);
  }
);

// Add Oracle API client instance
export const oracleApiClient = axios.create({
  baseURL: 'https://oracle.storm.tg/',
  headers: {
    'Content-Type': 'application/json',
  },
});

oracleApiClient.interceptors.request.use(
  (config) => {
    const tmaAuth = getTmaAuth();
    if (tmaAuth) {
      config.headers.Authorization = tmaAuth;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default apiClient;