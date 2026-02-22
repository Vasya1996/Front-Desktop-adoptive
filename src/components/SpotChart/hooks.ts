import { useState, useMemo, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams, useLocation } from 'react-router-dom';
import { useTonAddress } from '@tonconnect/ui-react';
import { TRUST_API } from '@/api/trustApi';
import { API } from '@/api/api';
import { CACHE_OPTIONS_FAST } from '@/constants';
import { Token, StonFiAsset } from './types';
import { useDyorTokenInfo } from './hooks/useDyorTokenInfo';

export const useTokenSelection = () => {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const tokenParam = searchParams.get('token');
  const { data: stonFiData } = useStonFiAssetsData();
  const [selectedToken, setSelectedToken] = useState<Token | null>(null);

  const assetList = useMemo(() => {
    if (stonFiData?.asset_list && Array.isArray(stonFiData.asset_list)) {
      return stonFiData.asset_list;
    }
    return [];
  }, [stonFiData]);

  const { data: tokenByAddress } = useQuery<StonFiAsset | null>({
    queryKey: ['stonfi-asset-by-address', tokenParam],
    queryFn: async () => {
      if (!tokenParam) return null;
      
      try {
        const response = await fetch(`https://api.ston.fi/v1/assets/${tokenParam}`);
        if (!response.ok) return null;
        
        const data = await response.json();
        if (data.asset) {
          return {
            contract_address: data.asset.contract_address || tokenParam,
            symbol: data.asset.symbol || '',
            display_name: data.asset.name || data.asset.symbol || '',
            dex_usd_price: data.asset.dex_usd_price || data.asset.third_party_usd_price || null,
            image_url: data.asset.image_url || '',
            popularity_index: 0,
            third_party_usd_price: data.asset.third_party_usd_price || null,
          };
        }
        return null;
      } catch (error) {
        console.error('Error fetching asset by address:', error);
        return null;
      }
    },
    enabled: !!tokenParam && !assetList.find((a: StonFiAsset) => 
      a.contract_address.toLowerCase() === tokenParam.toLowerCase()
    ),
    staleTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const extendedAssetList = useMemo(() => {
    if (tokenByAddress && !assetList.find((a: StonFiAsset) => 
      a.contract_address.toLowerCase() === tokenByAddress.contract_address.toLowerCase()
    )) {
      return [...assetList, tokenByAddress];
    }
    return assetList;
  }, [assetList, tokenByAddress]);

  const volumeQueries = extendedAssetList
    .map((asset: StonFiAsset) => ({
      queryFn: async (): Promise<{ address: string; volume: number }> => {
        const asset0Address = TON_ADDRESS;
        const asset1Address = asset.contract_address === TON_ADDRESS ? USDT_ADDRESS : asset.contract_address;
        
        try {
          const response = await fetch(`https://api.ston.fi/v1/pools/by_market/${asset0Address}/${asset1Address}`);
          if (!response.ok) throw new Error('Failed to fetch pools');
          const poolsData = await response.json();
          return { address: asset.contract_address, volume: parseFloat(poolsData.total_volume_24h_usd) || 0 };
        } catch (error) {
          try {
            const response = await fetch(`https://api.ston.fi/v1/pools/by_market/${asset1Address}/${asset0Address}`);
            if (!response.ok) throw new Error('Failed to fetch pools');
            const poolsData = await response.json();
            return { address: asset.contract_address, volume: parseFloat(poolsData.total_volume_24h_usd) || 0 };
          } catch (reverseError) {
            return { address: asset.contract_address, volume: 0 };
          }
        }
      },
    }));

  const { data: volumeMap } = useQuery({
    queryKey: ['stonfi-pools-volumes-selection', extendedAssetList.map((a: StonFiAsset) => a.contract_address).join(',')],
    queryFn: async () => {
      const results = await Promise.allSettled(
        volumeQueries.map((query: { queryFn: () => Promise<{ address: string; volume: number }> }) => query.queryFn())
      );
      const volumeMapResult = new Map<string, number>();
      results.forEach((result) => {
        if (result.status === 'fulfilled' && result.value) {
          volumeMapResult.set(result.value.address, result.value.volume);
        }
      });
      return volumeMapResult;
    },
    enabled: extendedAssetList.length > 0,
    refetchOnWindowFocus: false,
    staleTime: 10 * 60 * 1000,
    refetchInterval: 10 * 60 * 1000,
  });

  const tokens = useMemo(() => {
    if (extendedAssetList.length === 0) {
      return [];
    }
    return extendedAssetList.map((asset: StonFiAsset, index: number) => 
      transformStonFiAssetToToken(asset, index, volumeMap)
    );
  }, [extendedAssetList, volumeMap]);

  useEffect(() => {
    if (!tokenParam) return;

    const token = tokens.find((t: Token) =>
      t.address.toLowerCase() === tokenParam.toLowerCase() ||
      t.name.toLowerCase() === tokenParam.toLowerCase() ||
      t.symbol.toLowerCase() === tokenParam.toLowerCase()
    );

    if (token) {
      setSelectedToken(token);
      return;
    }

    // Fallback: use token metadata from navigation state when StonFi doesn't know the token
    const preselected = location.state?.preselectedToken;
    if (preselected) {
      const addressMatch = preselected.address &&
        preselected.address.toLowerCase() === tokenParam.toLowerCase();
      const symbolMatch = preselected.symbol &&
        preselected.symbol.toLowerCase() === tokenParam.toLowerCase();
      if (addressMatch || symbolMatch) {
        setSelectedToken({
          id: `nav-${preselected.address || preselected.symbol}`,
          symbol: preselected.symbol || '',
          name: preselected.name || preselected.symbol || '',
          icon: preselected.icon || '',
          address: preselected.address || '',
          price: 0,
          priceChange24h: 0,
          volume: 0,
          volumeChange24h: 0,
        });
      }
    }
  }, [tokenParam, tokens, location.state]);

  return { selectedToken, setSelectedToken };
};

export const useTokenPrice = (selectedToken: Token | null) => {
  const TON_ADDRESS = 'EQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c';
  
  const { data: tokenPriceData } = useQuery<number | undefined>({
    queryKey: ['stonfiTokenPrice', selectedToken?.address || TON_ADDRESS],
    queryFn: async () => {
      const address = selectedToken?.address || TON_ADDRESS;
      
      // For TON, use assets API
      if (address === TON_ADDRESS) {
        try {
          const response = await fetch(`https://api.ston.fi/v1/assets/${address}`);
          if (!response.ok) return undefined;
          const data = await response.json();
          const price = parseFloat(data.asset?.dex_price_usd || data.asset?.dex_usd_price || '0');
          return price > 0 ? price : undefined;
        } catch (error) {
          console.error('Error fetching TON price:', error);
          return undefined;
        }
      }
      
      // For other tokens, use pools API and lp_price_usd
      try {
        const response = await fetch(`https://api.ston.fi/v1/pools/by_market/${address}/${TON_ADDRESS}`);
        if (!response.ok) {
          const reverseResponse = await fetch(`https://api.ston.fi/v1/pools/by_market/${TON_ADDRESS}/${address}`);
          if (!reverseResponse.ok) return undefined;
          const reverseData = await reverseResponse.json();
          const price = reverseData.pool_list?.[0]?.lp_price_usd ? parseFloat(reverseData.pool_list[0].lp_price_usd) : undefined;
          return price && price > 0 ? price : undefined;
        }
        const data = await response.json();
        const price = data.pool_list?.[0]?.lp_price_usd ? parseFloat(data.pool_list[0].lp_price_usd) : undefined;
        return price && price > 0 ? price : undefined;
      } catch (error) {
        console.error('Error fetching token price from pools:', error);
        return undefined;
      }
    },
    enabled: !!selectedToken,
    staleTime: 5 * 60 * 1000,
    refetchInterval: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  return tokenPriceData ?? 0;
};

export const useBalance = () => {
  const userFriendlyAddress = useTonAddress();

  const { data: balanceData } = useQuery({
    queryKey: ["balance", userFriendlyAddress],
    queryFn: () => TRUST_API.getBalance(userFriendlyAddress),
    enabled: !!userFriendlyAddress,
    ...CACHE_OPTIONS_FAST
  });

  const tonBalance = useMemo(() => {
    if (!balanceData?.balance) return 0;
    return Number(balanceData.balance) / 1e9; // Convert from nanoTON
  }, [balanceData?.balance]);

  return tonBalance;
};

export const useStonFiAssetsData = () => {
  return useQuery({
    queryKey: ['stonfi-assets-list'],
    queryFn: () => API.getStonfiAssets(1000, 0),
    refetchInterval: 10 * 60 * 1000,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};

const TON_ADDRESS = 'EQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c';
const USDT_ADDRESS = 'EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs';

export const useTokenVolume = (tokenAddress: string) => {
  return useQuery({
    queryKey: ['stonfi-pools-volume', tokenAddress],
    queryFn: async () => {
      try {
        const response = await fetch(`https://api.ston.fi/v1/pools/by_market/${TON_ADDRESS}/${tokenAddress}`);
        if (!response.ok) throw new Error('Failed to fetch pools');
        const poolsData = await response.json();
        return parseFloat(poolsData.total_volume_24h_usd) || 0;
      } catch (error) {
        try {
          const response = await fetch(`https://api.ston.fi/v1/pools/by_market/${tokenAddress}/${TON_ADDRESS}`);
          if (!response.ok) throw new Error('Failed to fetch pools');
          const poolsData = await response.json();
          return parseFloat(poolsData.total_volume_24h_usd) || 0;
        } catch (reverseError) {
          console.error("Error getting pools volume:", reverseError);
          return 0;
        }
      }
    },
    enabled: !!tokenAddress && tokenAddress !== TON_ADDRESS,
    refetchInterval: 10 * 60 * 1000,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};

export const useTokenVolumeData = (selectedToken: Token | null) => {
  const { data: volume } = useTokenVolume(selectedToken?.address || '');
  return volume ?? 0;
};

export const useMarketData = (tokenSymbol: string | null) => {
  return useQuery({
    queryKey: ['marketData', tokenSymbol],
    queryFn: async () => {
      if (!tokenSymbol) return null;
      
      try {
        const marketsResponse = await fetch('https://api5.storm.tg/api/markets');
        const markets = await marketsResponse.json();
        
        const market = markets.find((m: any) => 
          m.config?.baseAsset === tokenSymbol.toUpperCase() && 
          m.config?.settlementToken === 'TON'
        );
        
        if (!market) return null;
        
        const response = await fetch(`https://api5.storm.tg/api/markets/${market.config.address}`);
        const data = await response.json();
        
        let rawVolume = data.change?.quoteVolume || data.change?.baseVolume || 0;
        rawVolume = rawVolume / 1e9;
        const volume = isNaN(rawVolume) ? 0 : rawVolume;
        
        const price = data.amm?.indexPrice ? data.amm.indexPrice / 1e9 : 
                     data.indexPrice ? data.indexPrice / 1e9 : 
                     data.price ? data.price : 0;
        
        const funding = data.incentive?.longFundingRate ? data.incentive.longFundingRate / 10000000 : 
                     data.amm?.longFundingRate ? data.amm.longFundingRate / 10000000 :
                     data.amm?.shortFundingRate ? data.amm.shortFundingRate / 10000000 : 0;
        
        const nextFundingTime = data.amm?.nextFundingBlock ? 
          Math.floor(new Date(data.amm.nextFundingBlock).getTime() / 1000) : 0;
        
        return {
          price: price,
          volume: volume,
          funding: funding,
          nextFundingTime: nextFundingTime
        };
      } catch (error) {
        console.error('Error fetching market data:', error);
        return null;
      }
    },
    enabled: !!tokenSymbol,
    refetchInterval: 30 * 1000,
    staleTime: 15 * 1000,
    refetchOnWindowFocus: false,
  });
};

export const useTokenMetrics = (selectedToken: Token | null, tokenPrice?: number) => {
  const TON_ADDRESS = 'EQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c';
  const USDT_ADDRESS = 'EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs';
  
  const { data: dyorTokenInfo } = useDyorTokenInfo(selectedToken?.address || null);
  
  const [isDelayReady, setIsDelayReady] = useState(false);
  
  useEffect(() => {
    if (selectedToken && selectedToken.address && dyorTokenInfo) {
      setIsDelayReady(false);
      const timer = setTimeout(() => {
        setIsDelayReady(true);
      }, 5000);
      return () => clearTimeout(timer);
    } else {
      setIsDelayReady(false);
    }
  }, [selectedToken?.address, dyorTokenInfo]);
  
  return useQuery({
    queryKey: ['tokenMetrics', selectedToken?.address],
    queryFn: async () => {
      console.log('useTokenMetrics called with:', {
        selectedToken: selectedToken?.address,
        tokenPrice,
        symbol: selectedToken?.symbol
      });
      
      if (!selectedToken || !selectedToken.address) {
        console.log('No selectedToken or address');
        return {
          mcap: 0,
          fdv: 0,
          liquidity: 0,
          volume24h: 0,
        };
      }
      
      let asset0Address = TON_ADDRESS;
      let asset1Address = selectedToken.address;
      
      if (selectedToken.address === TON_ADDRESS) {
        asset0Address = TON_ADDRESS;
        asset1Address = USDT_ADDRESS;
        console.log('TON address, using USDT pair');
      }
      
      // Get mcap and fdv from cached DYOR token info
      const mcap = dyorTokenInfo?.mcap ?? 0;
      const fdv = dyorTokenInfo?.fdv ?? 0;
      let liquidity = 0;
      let volume24h = 0;
      
      try {
        console.log('Fetching pools for:', asset0Address, asset1Address);
        const response = await fetch(`https://api.ston.fi/v1/pools/by_market/${asset0Address}/${asset1Address}`);
        if (!response.ok) throw new Error('Failed to fetch pools');
        const poolsData = await response.json();
        console.log('Pools data received:', poolsData);
        
        if (poolsData?.total_lp_supply_usd != null || poolsData?.lp_total_supply_usd != null) {
          liquidity = parseFloat(poolsData?.total_lp_supply_usd || poolsData?.lp_total_supply_usd || '0') || 0;
        } else if (Array.isArray(poolsData?.pool_list)) {
          liquidity = poolsData.pool_list.reduce((sum: number, pool: { lp_total_supply_usd?: string | number }) => {
            const v = pool?.lp_total_supply_usd;
            return sum + (typeof v === 'number' ? v : parseFloat(v || '0') || 0);
          }, 0);
        }
        if (poolsData?.total_volume_24h_usd != null || poolsData?.volume_24h_usd != null) {
          volume24h = parseFloat(poolsData?.total_volume_24h_usd || poolsData?.volume_24h_usd || '0') || 0;
        } else if (Array.isArray(poolsData?.pool_list)) {
          volume24h = poolsData.pool_list.reduce((sum: number, pool: { volume_24h_usd?: string | number }) => {
            const v = pool?.volume_24h_usd;
            return sum + (typeof v === 'number' ? v : parseFloat(v || '0') || 0);
          }, 0);
        }
      } catch (error) {
        console.log('First attempt failed, trying reverse order:', error);
        try {
          const reverseAsset0 = selectedToken.address === TON_ADDRESS ? USDT_ADDRESS : selectedToken.address;
          const reverseAsset1 = selectedToken.address === TON_ADDRESS ? TON_ADDRESS : TON_ADDRESS;
          const response = await fetch(`https://api.ston.fi/v1/pools/by_market/${reverseAsset0}/${reverseAsset1}`);
          if (!response.ok) throw new Error('Failed to fetch pools');
          const poolsData = await response.json();
          console.log('Pools data (reverse) received:', poolsData);
          
          if (poolsData?.total_lp_supply_usd != null || poolsData?.lp_total_supply_usd != null || poolsData?.total_lp_supply_ton != null) {
            liquidity = parseFloat(poolsData?.total_lp_supply_usd || poolsData?.lp_total_supply_usd || poolsData?.total_lp_supply_ton || '0') || 0;
          } else if (Array.isArray(poolsData?.pool_list)) {
            liquidity = poolsData.pool_list.reduce((sum: number, pool: { lp_total_supply_usd?: string | number }) => {
              const v = pool?.lp_total_supply_usd;
              return sum + (typeof v === 'number' ? v : parseFloat(v || '0') || 0);
            }, 0);
          }
          if (poolsData?.total_volume_24h_usd != null || poolsData?.volume_24h_usd != null) {
            volume24h = parseFloat(poolsData?.total_volume_24h_usd || poolsData?.volume_24h_usd || '0') || 0;
          } else if (Array.isArray(poolsData?.pool_list)) {
            volume24h = poolsData.pool_list.reduce((sum: number, pool: { volume_24h_usd?: string | number }) => {
              const v = pool?.volume_24h_usd;
              return sum + (typeof v === 'number' ? v : parseFloat(v || '0') || 0);
            }, 0);
          }
        } catch (reverseError) {
          console.error('Error getting pools:', reverseError);
        }
      }
      
      const result = {
        mcap,
        fdv,
        liquidity,
        volume24h,
      };
      
      console.log('Token metrics final result:', result);
      
      return result;
    },
    enabled: !!selectedToken && !!selectedToken.address && !!dyorTokenInfo && isDelayReady,
    refetchInterval: 60 * 1000, // Update once per minute (same as DYOR token info)
    staleTime: 60 * 1000, // 1 minute - data is fresh for 1 minute after successful response
    gcTime: 5 * 60 * 1000, // 5 minutes - keep in cache for 5 minutes
    refetchOnWindowFocus: false, // Don't refetch on window focus
    refetchOnMount: false, // Don't refetch on component mount if data is fresh
    refetchOnReconnect: false, // Don't refetch on reconnect if data is fresh
  });
};

const transformStonFiAssetToToken = (asset: StonFiAsset, index: number, volumeMap?: Map<string, number>): Token => {
  const price = asset.dex_usd_price ? parseFloat(asset.dex_usd_price) : 0;
  const volume = volumeMap?.get(asset.contract_address) || 0;
  
  return {
    id: `${index}-${asset.contract_address}`,
    symbol: asset.symbol,
    name: asset.display_name,
    icon: asset.image_url,
    address: asset.contract_address,
    price,
    priceChange24h: 0,
    volume,
    volumeChange24h: 0,
  };
};

export const useTokenFilter = (searchTerm: string) => {
  const { data: stonFiData, isLoading: isLoadingList } = useStonFiAssetsData();
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const debounceTimeoutRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }

    const trimmedSearch = searchTerm.trim();
    if (trimmedSearch === '') {
      setDebouncedSearchTerm('');
    } else {
      debounceTimeoutRef.current = setTimeout(() => {
        setDebouncedSearchTerm(trimmedSearch);
      }, 300);
    }

    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
    };
  }, [searchTerm]);

  const { data: searchData, isLoading: isLoadingSearch } = useQuery({
    queryKey: ['stonfi-assets-search', debouncedSearchTerm],
    queryFn: () => TRUST_API.searchStonfiAssets(debouncedSearchTerm, 50),
    enabled: !!debouncedSearchTerm && debouncedSearchTerm.length > 0,
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
  });

  // Get volumes for all tokens in parallel
  const assetList = useMemo(() => {
    // If there's a search term, use search results (even if empty)
    if (debouncedSearchTerm) {
      // If search data is loaded (even if empty array), use it
      if (searchData !== undefined) {
        return Array.isArray(searchData?.asset_list) ? searchData.asset_list : [];
      }
      // If search is still loading, return empty array to avoid showing full list
      return [];
    }
    // No search term - use full list
    if (stonFiData?.asset_list && Array.isArray(stonFiData.asset_list)) {
      return stonFiData.asset_list;
    }
    return [];
  }, [stonFiData, searchData, debouncedSearchTerm]);

  // Fetch volumes for all tokens
  const volumeQueries = assetList
    .map((asset: StonFiAsset) => ({
      queryFn: async (): Promise<{ address: string; volume: number }> => {
        if (!asset.contract_address) {
          return { address: asset.contract_address, volume: 0 };
        }
        
        const parseVolume = (data: Record<string, unknown> | null): number => {
          if (!data) return 0;
          if (data.total_volume_24h_usd != null || data.volume_24h_usd != null) {
            return parseFloat(String(data.total_volume_24h_usd ?? data.volume_24h_usd ?? '0')) || 0;
          }
          if (Array.isArray(data.pool_list)) {
            return (data.pool_list as { volume_24h_usd?: string | number }[]).reduce((sum, pool) => {
              const v = pool?.volume_24h_usd;
              return sum + (typeof v === 'number' ? v : parseFloat(String(v ?? '0')) || 0);
            }, 0);
          }
          return 0;
        };
        
        try {
          const market0 = asset.contract_address === TON_ADDRESS ? TON_ADDRESS : asset.contract_address;
          const market1 = asset.contract_address === TON_ADDRESS ? USDT_ADDRESS : TON_ADDRESS;
          
          const response = await fetch(`https://api.ston.fi/v1/pools/by_market/${market0}/${market1}`);
          if (!response.ok) {
            const reverseResponse = await fetch(`https://api.ston.fi/v1/pools/by_market/${market1}/${market0}`);
            if (!reverseResponse.ok) {
              return { address: asset.contract_address, volume: 0 };
            }
            const reverseData = await reverseResponse.json();
            return { address: asset.contract_address, volume: parseVolume(reverseData) };
          }
          
          const poolsData = await response.json();
          return { address: asset.contract_address, volume: parseVolume(poolsData) };
        } catch (error) {
          return { address: asset.contract_address, volume: 0 };
        }
      },
    }));

  const volumeResults = useQuery({
    queryKey: ['stonfi-pools-volumes', assetList.map((a: StonFiAsset) => a.contract_address).join(',')],
    queryFn: async () => {
      const results = await Promise.allSettled(
        volumeQueries.map((query: { queryFn: () => Promise<{ address: string; volume: number }> }) => query.queryFn())
      );
      const volumeMap = new Map<string, number>();
      results.forEach((result) => {
        if (result.status === 'fulfilled' && result.value) {
          volumeMap.set(result.value.address, result.value.volume);
        }
      });
      return volumeMap;
    },
    enabled: assetList.length > 0,
    refetchOnWindowFocus: false,
    staleTime: 10 * 60 * 1000,
    refetchInterval: 10 * 60 * 1000,
  });

  const tokens = useMemo(() => {
    if (assetList.length === 0) {
      return [];
    }
    
    const volumeMap = volumeResults.data || new Map<string, number>();
    return assetList.map((asset: StonFiAsset, index: number) => 
      transformStonFiAssetToToken(asset, index, volumeMap)
    );
  }, [assetList, volumeResults.data]);

  const isLoading = isLoadingList || (!!debouncedSearchTerm && isLoadingSearch) || volumeResults.isLoading;

  return { filteredTokens: tokens, isLoading };
};

export const useTransactionValidation = (
  amount: string, 
  tonBalance: number, 
  tokenBalance: number,
  tradeType: 'buy' | 'sell'
) => {
  const normalizedAmount = amount.replace(',', '.');
  const amountNumber = Number(normalizedAmount) || 0;
  const feeAmount = 0.35;

  const currentBalance = tradeType === 'buy' ? tonBalance : tokenBalance;
  const epsilon = 0.0001;
  const hasInsufficientBalance = amountNumber > 0 && amountNumber > currentBalance + epsilon;
  const hasInsufficientFee = amountNumber > 0 && tonBalance < feeAmount;
  const hasExceedsBalanceWithFee = tradeType === 'buy' && amountNumber > 0 && tonBalance >= feeAmount && amountNumber > (tonBalance - feeAmount);
  const isButtonDisabled = !amount || amountNumber <= 0 || hasInsufficientBalance || hasInsufficientFee || hasExceedsBalanceWithFee;

  return {
    amountNumber,
    feeAmount,
    hasInsufficientBalance,
    hasInsufficientFee,
    hasExceedsBalanceWithFee,
    isButtonDisabled,
    currentBalance,
  };
};

