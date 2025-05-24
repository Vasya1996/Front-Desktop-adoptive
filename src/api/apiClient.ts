import { LocalStorageKeys } from '@/constants/localStorage';
import { getCookie, removeCookie } from '@/utils';
import axios from 'axios';
import { toast } from 'react-hot-toast';

const apiClient = axios.create({
  baseURL: 'https://test.tractioneye.ru/backend_api/',
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    if (error.response) {
      console.log('Request error status---:', error.response.status);
      console.log('Request error response---:', error.response);
      if (error.response.status === 401) {
        console.error('Unauthorized request (401):', error.response.data);
        // Potentially add a toast notification here for 401 errors
        // toast.error('Unauthorized: Please log in again.');
      }
    } else {
      console.log('Request error---:', error);
    }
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
    // Any status codes that falls outside the range of 2xx cause this function to trigger
    // Do something with response error
    if (error.response) {
      console.log('Response error status---:', error.response.status);
      console.log('Response error data---:', error.response.data);
      console.log('Response error headers---:', error.response.headers);
      if (error.response.status === 401) {
        console.error('INTERCEPTOR: Unauthorized request (401):', error.response.data);
        // Potentially add a toast notification here for 401 errors
        // toast.error('Unauthorized: Please log in again.');
      }
    } else if (error.request) {
      // The request was made but no response was received
      // `error.request` is an instance of XMLHttpRequest in the browser and an instance of
      // http.ClientRequest in node.js
      console.log('Response error: No response received ---', error.request);
    } else {
      // Something happened in setting up the request that triggered an Error
      console.log('Response error: Request setup error ---', error.message);
    }
    console.log('Full response error object (interceptor)---:', error.config);
    return Promise.reject(error);
  }
);

export const newApiClient = axios.create({
  baseURL: 'https://test.tractioneye.ru/',
  headers: {
    'Content-Type': 'application/json',
  },
});

newApiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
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

export const tonCenterApi = axios.create({
  baseURL: 'https://toncenter.com/api/v3/',
  headers: {
    'Content-Type': 'application/json',
  },
});

export const userServiceClient = axios.create({
  baseURL: 'https://test.tractioneye.ru/referral/',
  headers: {
    'Content-Type': 'application/json',
  },
});

userServiceClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(LocalStorageKeys.userServiceToken);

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
  baseURL: 'https://test.tractioneye.ru/settleton_api/',
  headers: {
    'Content-Type': 'application/json',
  },
});

export const stormTonClient = axios.create({
  baseURL: 'https://test.tractioneye.ru/stormtrade_api/',
  headers: {
    'Content-Type': 'application/json',
  },
});

export const testTrustApiClient = axios.create({
  baseURL: 'https://test.tractioneye.ru/trust_api/',
  headers: {
    'Content-Type': 'application/json',
  },
});

testTrustApiClient.interceptors.request.use(
  (config) => {
    const token = getCookie('trust_api_token');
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

// Add a response interceptor to testTrustApiClient
testTrustApiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response) {
      console.log('TRUST API Response error status---:', error.response.status);
      console.log('TRUST API Response error data---:', error.response.data);
      console.log('TRUST API Response error headers---:', error.response.headers);
      if (error.response.status === 401) {
        console.error('TRUST API INTERCEPTOR: Unauthorized request (401):', error.response.data);
        removeCookie('trust_api_token');
        console.log('TRUST API INTERCEPTOR: trust_api_token cookie cleared.');
        // toast.error('TRUST API Unauthorized: Please log in again.');
      }
    } else if (error.request) {
      console.log('TRUST API Response error: No response received ---', error.request);
    } else {
      console.log('TRUST API Response error: Request setup error ---', error.message);
    }
    console.log('TRUST API Full response error object (interceptor)---:', error.config);
    return Promise.reject(error);
  }
);

export const testSmartApiClient = axios.create({
  baseURL: 'https://test.tractioneye.ru/trust_smart/',
  headers: {
    'Content-Type': 'application/json',
  },
});

testSmartApiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    toast.error(`Request error: ${JSON.stringify(error)}`);
    console.error('Request error:', error);
    return Promise.reject(error);
  }
);

// Add Oracle API client instance
export const oracleApiClient = axios.create({
  baseURL: 'https://oracle.stage.stormtrade.dev/',
  headers: {
    'Content-Type': 'application/json',
  },
});
// Note: Oracle API might not need auth interceptors, skipping them for now.

export default apiClient;