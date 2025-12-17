import { useState, useMemo, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { useTonAddress } from '@tonconnect/ui-react';
import { ORACLE_API } from '@/api/oracleApi';
import { TRUST_API } from '@/api/trustApi';
import { API } from '@/api/api';
import { CACHE_OPTIONS_FAST } from '@/constants';
import { Token, StonFiAsset } from './types';
import { MOCK_TOKENS } from './constants';

export const useTokenSelection = () => {
  const { tokenSymbol } = useParams<{ tokenSymbol: string }>();
  const { data: stonFiData } = useStonFiAssetsData();
  const [selectedToken, setSelectedToken] = useState<Token | null>(null);

  // Get volumes for all tokens
  const assetList = useMemo(() => {
    if (stonFiData?.asset_list && Array.isArray(stonFiData.asset_list)) {
      return stonFiData.asset_list;
    }
    return [];
  }, [stonFiData]);

  const volumeQueries = assetList
    .map((asset: StonFiAsset) => ({
      queryFn: async (): Promise<{ address: string; volume: number }> => {
        // If asset is TON, use USDT instead of TON for the pair
        const asset0Address = TON_ADDRESS;
        const asset1Address = asset.contract_address === TON_ADDRESS ? USDT_ADDRESS : asset.contract_address;
        
        try {
          const poolsData = await TRUST_API.getStonfiPools(asset0Address, asset1Address);
          return { address: asset.contract_address, volume: parseFloat(poolsData.total_volume_24h_usd) || 0 };
        } catch (error) {
          try {
            const poolsData = await TRUST_API.getStonfiPools(asset1Address, asset0Address);
            return { address: asset.contract_address, volume: parseFloat(poolsData.total_volume_24h_usd) || 0 };
          } catch (reverseError) {
            return { address: asset.contract_address, volume: 0 };
          }
        }
      },
    }));

  const { data: volumeMap } = useQuery({
    queryKey: ['stonfi-pools-volumes-selection', assetList.map((a: StonFiAsset) => a.contract_address).join(',')],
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
    enabled: assetList.length > 0,
    refetchOnWindowFocus: false,
    staleTime: 10 * 60 * 1000,
    refetchInterval: 10 * 60 * 1000,
  });

  const tokens = useMemo(() => {
    if (assetList.length === 0) {
      return MOCK_TOKENS;
    }
    return assetList.map((asset: StonFiAsset, index: number) => 
      transformStonFiAssetToToken(asset, index, volumeMap)
    );
  }, [assetList, volumeMap]);

  useEffect(() => {
    if (tokenSymbol) {
      const token = tokens.find((t: Token) => t.symbol.toLowerCase() === tokenSymbol.toLowerCase());
      if (token) {
        setSelectedToken(token);
      }
    }
  }, [tokenSymbol, tokens]);

  return { selectedToken, setSelectedToken };
};

export const useTokenPrice = (selectedToken: Token | null) => {
  const { data: tokenPriceData } = useQuery<number>({
    queryKey: ['oraclePrice', selectedToken?.symbol],
    queryFn: () => ORACLE_API.getAssetPrice(selectedToken?.symbol || 'TON'),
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
    queryFn: () => API.getStonfiAssets(30, 0),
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
        const poolsData = await TRUST_API.getStonfiPools(TON_ADDRESS, tokenAddress);
        return parseFloat(poolsData.total_volume_24h_usd) || 0;
      } catch (error) {
        try {
          const poolsData = await TRUST_API.getStonfiPools(tokenAddress, TON_ADDRESS);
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
      
      let mcap = 0;
      let fdv = 0;
      let liquidity = 0;
      let volume24h = 0;
      
      const fetchDyorData = async (retryCount = 0): Promise<void> => {
        try {
          const dyorResponse = await fetch(`https://api.dyor.io/v1/jettons/${selectedToken.address}`);
          
          if (dyorResponse.status === 429 && retryCount < 3) {
            console.log(`Dyor API 429 error, retrying in 20 seconds... (attempt ${retryCount + 1}/3)`);
            await new Promise(resolve => setTimeout(resolve, 20000));
            return fetchDyorData(retryCount + 1);
          }
          
          if (dyorResponse.ok) {
            const dyorData = await dyorResponse.json();
            if (dyorData?.details?.mcap) {
              const mcapValue = parseFloat(dyorData.details.mcap.value || '0');
              const mcapDecimals = dyorData.details.mcap.decimals || 6;
              mcap = mcapValue / Math.pow(10, mcapDecimals);
            }
            if (dyorData?.details?.fdmc) {
              const fdmcValue = parseFloat(dyorData.details.fdmc.value || '0');
              const fdmcDecimals = dyorData.details.fdmc.decimals || 6;
              fdv = fdmcValue / Math.pow(10, fdmcDecimals);
            }
            console.log('Dyor API data:', { mcap, fdv, dyorData });
          } else if (dyorResponse.status !== 429) {
            console.log('Dyor API error:', dyorResponse.status, dyorResponse.statusText);
          }
        } catch (dyorError) {
          if (retryCount < 3) {
            console.log(`Dyor API error, retrying in 20 seconds... (attempt ${retryCount + 1}/3):`, dyorError);
            await new Promise(resolve => setTimeout(resolve, 20000));
            return fetchDyorData(retryCount + 1);
          } else {
            console.log('Dyor API error after 3 retries:', dyorError);
          }
        }
      };
      
      await fetchDyorData();
      
      try {
        console.log('Fetching pools for:', asset0Address, asset1Address);
        const poolsData = await TRUST_API.getStonfiPools(asset0Address, asset1Address);
        console.log('Pools data received:', poolsData);
        
        liquidity = parseFloat(poolsData?.total_lp_supply_usd || '0') || 0;
        volume24h = parseFloat(poolsData?.total_volume_24h_usd || '0') || 0;
      } catch (error) {
        console.log('First attempt failed, trying reverse order:', error);
        try {
          const reverseAsset0 = selectedToken.address === TON_ADDRESS ? USDT_ADDRESS : selectedToken.address;
          const reverseAsset1 = selectedToken.address === TON_ADDRESS ? TON_ADDRESS : TON_ADDRESS;
          const poolsData = await TRUST_API.getStonfiPools(reverseAsset0, reverseAsset1);
          console.log('Pools data (reverse) received:', poolsData);
          
          liquidity = parseFloat(poolsData?.total_lp_supply_usd || '0') || 0;
          volume24h = parseFloat(poolsData?.total_volume_24h_usd || '0') || 0;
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
    enabled: !!selectedToken && !!selectedToken.address,
    refetchInterval: 10 * 60 * 1000,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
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
        // If asset is TON, use USDT instead of TON for the pair
        const asset0Address = TON_ADDRESS;
        const asset1Address = asset.contract_address === TON_ADDRESS ? USDT_ADDRESS : asset.contract_address;
        
        try {
          const poolsData = await TRUST_API.getStonfiPools(asset0Address, asset1Address);
          return { address: asset.contract_address, volume: parseFloat(poolsData.total_volume_24h_usd) || 0 };
        } catch (error) {
          try {
            const poolsData = await TRUST_API.getStonfiPools(asset1Address, asset0Address);
            return { address: asset.contract_address, volume: parseFloat(poolsData.total_volume_24h_usd) || 0 };
          } catch (reverseError) {
            return { address: asset.contract_address, volume: 0 };
          }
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
    // If there's an active search and no results, return empty array
    if (assetList.length === 0) {
      // Only show MOCK_TOKENS if there's no active search (initial state)
      if (!debouncedSearchTerm) {
        return MOCK_TOKENS;
      }
      // Active search with no results - return empty array
      return [];
    }
    
    const volumeMap = volumeResults.data || new Map<string, number>();
    return assetList.map((asset: StonFiAsset, index: number) => 
      transformStonFiAssetToToken(asset, index, volumeMap)
    );
  }, [assetList, volumeResults.data, debouncedSearchTerm]);

  const isLoading = isLoadingList || (!!debouncedSearchTerm && isLoadingSearch) || volumeResults.isLoading;

  return { filteredTokens: tokens, isLoading };
};

export const useTransactionValidation = (
  amount: string, 
  tonBalance: number, 
  tokenBalance: number,
  tradeType: 'buy' | 'sell',
  userTonBalance?: number
) => {
  const amountNumber = Number(amount) || 0;
  const feeAmount = 0.25;

  const currentBalance = tradeType === 'buy' ? tonBalance : tokenBalance;
  const epsilon = 0.0001;
  const hasInsufficientBalance = amountNumber > 0 && amountNumber > currentBalance + epsilon;
  const hasInsufficientFee = amountNumber > 0 && tonBalance < feeAmount;
  const isButtonDisabled = !amount || amountNumber <= 0 || hasInsufficientBalance || hasInsufficientFee;

  return {
    amountNumber,
    feeAmount,
    hasInsufficientBalance,
    hasInsufficientFee,
    isButtonDisabled,
    currentBalance,
  };
};

