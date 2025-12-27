import { useQuery, useQueryClient } from '@tanstack/react-query';

export interface DyorTokenInfo {
  price: number;
  change24h: number;
  mcap?: number;
  fdv?: number;
  rawData?: any;
}

// Validate TON address format (basic check)
const isValidTonAddress = (address: string): boolean => {
  if (!address || address.length < 10) return false;
  // TON addresses typically start with EQ and are base64-like
  return /^[A-Za-z0-9_-]+$/.test(address);
};

const fetchDyorTokenInfo = async (tokenAddress: string, retryCount = 0): Promise<DyorTokenInfo> => {
  // Validate address before making request
  if (!isValidTonAddress(tokenAddress)) {
    console.error('Invalid token address format:', tokenAddress);
    return {
      price: 0,
      change24h: 0,
      mcap: 0,
      fdv: 0,
    };
  }

  try {
    const response = await fetch(`https://api.dyor.io/v1/jettons/${tokenAddress}`);
    
    // Handle rate limiting (429) - retry with delay
    if (response.status === 429 && retryCount < 3) {
      console.log(`Dyor API 429 error, retrying in 20 seconds... (attempt ${retryCount + 1}/3)`);
      await new Promise(resolve => setTimeout(resolve, 20000));
      return fetchDyorTokenInfo(tokenAddress, retryCount + 1);
    }
    
    // Don't retry for any errors except 429 (rate limit)
    if (!response.ok) {
      const status = response.status;
      if (status >= 400 && status < 500 && status !== 429) {
        console.error(`Dyor API client error (${status}): Bad Request - token address may be invalid:`, tokenAddress);
        // Return empty data instead of throwing to prevent retries
        return {
          price: 0,
          change24h: 0,
          mcap: 0,
          fdv: 0,
        };
      }
      // For 5xx server errors, don't retry - just return empty data
      if (status >= 500) {
        console.error(`Dyor API server error (${status}): Server error - returning empty data`);
        return {
          price: 0,
          change24h: 0,
          mcap: 0,
          fdv: 0,
        };
      }
      throw new Error(`API error: ${status}`);
    }
    
    const data = await response.json();
    
    let price = 0;
    let change24h = 0;
    let mcap = 0;
    let fdv = 0;
    
    if (data?.price) {
      const priceValue = parseFloat(data.price.value || '0');
      const priceDecimals = data.price.decimals || 6;
      price = priceValue / Math.pow(10, priceDecimals);
    }
    
    if (data?.price_change_24h) {
      change24h = parseFloat(data.price_change_24h);
    }
    
    if (data?.details?.mcap) {
      const mcapValue = parseFloat(data.details.mcap.value || '0');
      const mcapDecimals = data.details.mcap.decimals || 6;
      mcap = mcapValue / Math.pow(10, mcapDecimals);
    }
    
    if (data?.details?.fdmc) {
      const fdmcValue = parseFloat(data.details.fdmc.value || '0');
      const fdmcDecimals = data.details.fdmc.decimals || 6;
      fdv = fdmcValue / Math.pow(10, fdmcDecimals);
    }
    
    return {
      price,
      change24h,
      mcap,
      fdv,
      rawData: data,
    };
  } catch (error) {
    // Don't retry network errors - only retry 429 (handled above)
    console.error('Dyor API error:', error);
    // Return empty data instead of throwing
    return {
      price: 0,
      change24h: 0,
      mcap: 0,
      fdv: 0,
    };
  }
};

export const useDyorTokenInfo = (tokenAddress: string | null) => {
  const queryClient = useQueryClient();
  
  return useQuery<DyorTokenInfo>({
    queryKey: ['dyorTokenInfo', tokenAddress],
    queryFn: async () => {
      // Check if data is already in cache and fresh
      const cachedData = queryClient.getQueryData<DyorTokenInfo>(['dyorTokenInfo', tokenAddress]);
      const queryState = queryClient.getQueryState(['dyorTokenInfo', tokenAddress]);
      
      // If we have cached data and it was updated less than 60 seconds ago, return it
      // This prevents duplicate requests when multiple components call this hook simultaneously
      if (cachedData && queryState?.dataUpdatedAt) {
        const timeSinceUpdate = Date.now() - queryState.dataUpdatedAt;
        if (timeSinceUpdate < 60 * 1000) {
          return cachedData;
        }
      }
      
      // Otherwise, fetch new data
      return fetchDyorTokenInfo(tokenAddress!);
    },
    enabled: !!tokenAddress,
    // React Query automatically respects staleTime, so refetchInterval will only trigger
    // when data is stale (older than staleTime). Setting to 60s ensures we check every minute.
    refetchInterval: 60 * 1000, // 1 minute - React Query will only refetch if data is stale
    staleTime: 60 * 1000, // 1 minute - data is fresh for 1 minute after successful response
    gcTime: 5 * 60 * 1000, // 5 minutes - keep in cache for 5 minutes
    retry: false, // No retry in React Query - only manual retry for 429 in fetchDyorTokenInfo
    refetchOnWindowFocus: false, // Don't refetch on window focus
    refetchOnMount: false, // Don't refetch on component mount if data is fresh
    refetchOnReconnect: false, // Don't refetch on reconnect if data is fresh
    // Ensure React Query deduplicates requests - if multiple components call this hook
    // with the same tokenAddress simultaneously, only one request will be made
    networkMode: 'online',
    structuralSharing: true, // Share data structure between queries to prevent unnecessary re-renders
  });
};

