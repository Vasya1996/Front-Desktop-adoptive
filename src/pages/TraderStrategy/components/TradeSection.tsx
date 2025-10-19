/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { FC, useEffect, useState, useMemo, useCallback, useRef } from 'react';
import { Box, Typography, ToggleButtonGroup, ToggleButton, TextField, InputAdornment, Menu } from '@mui/material';
import { styled } from '@mui/material/styles';
import { IoIosArrowDown, SearchIcon } from '@/components/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import { ClosePositionData, Market } from '../TraderStrategy';
import { TRUST_API, type Order, type Position, type AuthCheckPayload, type AuthCheckResponse } from '@/api/trustApi';
import usdtIcon from '@/assets/images/usdt.png';
import { OrderCard } from './OrderCard';
import { PositionCard } from './PositionCard';
import { CountIndicator } from './CountIndicator';
import { formatNumber, getCookie, setCookie } from '@/utils';
import { getMarketByBaseAsset, getUnrealizedPnlWithFunding } from '@/utils/createPosition';
import { Position as DexPosition } from '@storm-trade/dex-math';
import { ORACLE_API } from '@/api/oracleApi';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useTonAddress, useTonConnectUI, useTonWallet } from '@tonconnect/ui-react';
import { toast } from 'react-hot-toast';
import { LocalStorageKeys } from '@/constants/localStorage';
import { ToastNotification, getToastStyle } from '@/components/ui/ToastNotification';
import { retrieveLaunchParams } from '@telegram-apps/sdk-react';
import { TradingViewChart } from '@/components/TradingViewChart';


const CustomSelectorInput = styled(TextField)(({ open }: { open?: boolean }) => ({
  backgroundColor: '#222222',
  borderRadius: open ? '8px 8px 0 0' : '8px',
  marginBottom: 0,
  '& .MuiOutlinedInput-root': {
    backgroundColor: '#222222',
    borderRadius: open ? '8px 8px 0 0' : '8px',
    border: 'none',
    padding: '8px 16px',
    minHeight: '46px',
    '& fieldset': {
      border: 'none',
    },
    '&:hover fieldset': {
      border: 'none',
    },
    '&.Mui-focused fieldset': {
      border: 'none',
    },
  },
  '& .MuiOutlinedInput-input': {
    color: '#fff',
    fontSize: '15px',
    padding: 0,
    height: '30px',
    '&::placeholder': {
      color: '#A3A3A3',
      opacity: 1,
    },
  },
}));


const ActionButtons = styled(Box)({
  display: 'flex',
  gap: '16px',
  marginBottom: '24px',
  marginTop: '20px',
});

const LongButton = styled(Box)({
  flex: 1,
  height: '43px',
  backgroundColor: '#00B92D',
  color: 'white',
  borderRadius: '15px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  fontSize: '16px',
  '@media (hover: hover)': {
    '&:hover': {
      backgroundColor: '#388E3C'
    }
  }
});

const ShortButton = styled(Box)({
  flex: 1,
  height: '43px',
  backgroundColor: '#FF3333',
  color: 'white',
  borderRadius: '15px',
  display: 'flex',
  fontSize: '16px',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  '@media (hover: hover)': {
    '&:hover': {
      backgroundColor: '#d32f2f'
    }
  }
});



const StyledToggleButtonGroup = styled(ToggleButtonGroup)({
  width: '100%',
  background: '#2A2A2A',
  borderRadius: '12px',
  border: 'none',
  height: '35px',
  marginBottom: '8px',
  '& .MuiToggleButtonGroup-grouped': {
    margin: 0,
    border: 0,
    borderRadius: '12px !important',
    '&:not(:first-of-type)': {
      borderRadius: '12px !important',
    },
    '&:first-of-type': {
      borderRadius: '12px !important',
    },
  },
});

const StyledToggleButton = styled(ToggleButton)({
  flex: 1,
  height: '35px',
  fontSize: '15px',
  textTransform: 'none',
  color: '#A3A3A3',
  backgroundColor: 'transparent',
  border: 'none',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '6px',
  borderRadius: '12px !important',
  '&.Mui-selected': {
    color: '#fff',
    backgroundColor: '#454545',
  },
  '@media (hover: hover)': {
    '&:hover': {
      backgroundColor: '#363636',
    },
  },
});

interface TradeSectionProps {
  filteredMarkets: Market[];
  selectedMarket: Market | null;
  setSelectedMarket: (market: Market) => void;
  setClosePositionData: (closePositionData: ClosePositionData) => void;
  setIsAddMarginOpen: (isOpen: boolean) => void;
  setIsRemoveMarginOpen: (isOpen: boolean) => void;
  positions: Position[];
  orders: Order[];
  isCreator: boolean;
}

export const TradeSection: FC<TradeSectionProps> = ({
  filteredMarkets,
  selectedMarket,
  setSelectedMarket,
  setClosePositionData,
  setIsAddMarginOpen,
  setIsRemoveMarginOpen,
  positions,
  orders,
  isCreator
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState('positions');
  const [clickedType, setClickedType] = useState<'long' | 'short' | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const wallet = useTonWallet();
  const walletAddress = useTonAddress();

  // Memoized count of open positions per market for performance
  const openPositionsByMarket = useMemo(() => {
    const countMap = new Map<string, number>();

    positions.forEach(position => {
      if (position.closed_at === null) {
        const currentCount = countMap.get(position.asset) || 0;
        countMap.set(position.asset, currentCount + 1);
      }
    });

    return countMap;
  }, [positions]);

  // Memoized counts to prevent unnecessary re-renders
  const positionsCount = useMemo(() =>
    positions.filter(position => Number(position.entry_price) > 0).length,
    [positions]
  );

  const ordersCount = useMemo(() =>
    orders.length,
    [orders]
  );

  // Optimized handler to prevent unnecessary re-renders
  const handleTabChange = useCallback((_: React.MouseEvent<HTMLElement>, newTab: string | null) => {
    if (newTab !== null) {
      setActiveTab(newTab);
    }
  }, []);

  // Optimized function to get open positions count
  const getOpenPositionsCount = (market: Market): number => {
    return openPositionsByMarket.get(market.config.baseAsset) || 0;
  };

  // Filter markets based on search term
  const searchFilteredMarkets = useMemo(() => {
    if (!searchTerm.trim()) {
      return filteredMarkets;
    }
    
    return filteredMarkets.filter(market => 
      market.config.baseAsset.toLowerCase().includes(searchTerm.toLowerCase()) ||
      market.config.quoteAsset.toLowerCase().includes(searchTerm.toLowerCase()) ||
      market.config.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      market.config.description.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [filteredMarkets, searchTerm]);

  // Handler for search input
  const handleSearchChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(event.target.value);
  }, []);

  // Handler for input focus - open dropdown
  const handleInputFocus = useCallback((event: React.FocusEvent<HTMLInputElement>) => {
    setAnchorEl(event.currentTarget);
    setIsDropdownOpen(true);
  }, []);

  // Handler for input click - open dropdown
  const handleInputClick = useCallback((event: React.MouseEvent<HTMLInputElement>) => {
    setAnchorEl(event.currentTarget);
    setIsDropdownOpen(true);
    // Focus the input inside menu after opening dropdown
    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus();
      }
    }, 100);
  }, []);


  // Handler for arrow click - toggle dropdown
  const handleArrowClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isDropdownOpen) {
      // If opening dropdown, set anchor element using anchorRef
      setAnchorEl(anchorRef.current);
    }
    setIsDropdownOpen(!isDropdownOpen);
  }, [isDropdownOpen]);


  // Handler for market selection
  const handleMarketSelect = useCallback((market: Market) => {
    setSelectedMarket({
      name: market.config.name, 
      config: market.config, 
      label: market.config.name, 
      market: market.market, 
      amm: market.amm, 
      settings: market.settings
    });
    console.log('--market',market);
    setSearchTerm('');
    setIsDropdownOpen(false);
    setAnchorEl(null);
  }, [setSelectedMarket]);

  // Display value for input field
  const inputDisplayValue = useMemo(() => {
    return selectedMarket ? `${selectedMarket.config.baseAsset} ${selectedMarket.config.quoteAsset}` : '';
  }, [selectedMarket]);
  const [tonConnectUI] = useTonConnectUI();
  const [positionPnlData, setPositionPnlData] = useState<Record<string, { unrealizedPnl: number; remainMargin: number; fundingPayment: number, position: DexPosition }>>({});
  const { initData } = retrieveLaunchParams();

  // Mock data for orders - memoized to prevent re-renders
  const mockOrders = useMemo(() => [
    {
      id: '1',
      asset: 'TON',
      created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
      size: 1000000000, // 1 TON
      trigger_price: 6500000000, // 6.5 USD
      status: 'active',
      direction: 'long' as const,
      order_type: 'limit' as const
    },
    {
      id: '2',
      asset: 'NOT',
      created_at: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(), // 4 hours ago
      size: 500000000, // 0.5 NOT
      trigger_price: 15000000, // 0.015 USD
      status: 'active',
      direction: 'short' as const,
      order_type: 'stop' as const
    },
    {
      id: '3',
      asset: 'DOGS',
      created_at: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(), // 1 hour ago
      size: 2000000000, // 2 DOGS
      trigger_price: 8000000, // 0.008 USD
      status: 'active',
      direction: 'long' as const,
      order_type: 'take' as const
    },
    {
      id: '4',
      asset: 'TON',
      created_at: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(), // 6 hours ago
      size: 750000000, // 0.75 TON
      trigger_price: 7000000000, // 7.0 USD
      status: 'active',
      direction: 'short' as const,
      order_type: 'market' as const
    }
  ], []); // Empty dependency array since this is static mock data



  // AuthCheck mutation
  const authCheckMutation = useMutation<AuthCheckResponse, Error, AuthCheckPayload>({
    mutationFn: (payload) => TRUST_API.authCheck(payload),
    onSuccess: (data) => {
      console.log('AuthCheck success:', data);
    },
    onError: (error) => {
      console.error('AuthCheck error:', error);
      toast.error(
        <ToastNotification title="Looks like the TON Connect is having temporary issues. Please try again shortly" />,
        { style: getToastStyle(), icon: <></> }
      );
    },
  });

  // Auth mutation
  const authMutation = useMutation({
    mutationFn: (payload: { strategy_id: number; user_id: number }) => TRUST_API.auth(payload),
    onSuccess: (data) => {
      console.log('Auth success:', data);
    },
    onError: (error) => {
      console.error('Auth error:', error);
      toast.error(
        <ToastNotification title="Authentication failed. Please try again." />,
        { style: getToastStyle(), icon: <></> }
      );
    },
  });

  // Извлекаем id из URL search params
  const searchParams = new URLSearchParams(location.search);
  const strategyId = searchParams.get('id');

  // Fetch TON price from Oracle API
  const { data: tonPriceData } = useQuery<number>({
    queryKey: ['oraclePrice', 'TON'],
    queryFn: () => ORACLE_API.getAssetPrice('TON'),
    staleTime: 3 * 60 * 1000,
    refetchInterval: 3 * 60 * 1000,
    refetchOnWindowFocus: true,
  });

  // Fetch market data for selected market
  const { data: marketData } = useQuery({
    queryKey: ['marketData', selectedMarket?.config.baseAsset],
    queryFn: async () => {
      if (!selectedMarket) return null;
      
      try {
        // Get market data from Storm API
        const response = await fetch(`https://api5.storm.tg/api/markets/${selectedMarket.config.address}`);
        const data = await response.json();
        
        console.log('Market API response:', data);
        console.log('AMM data:', data.amm);
        console.log('Change data:', data.change);
        console.log('Incentive data:', data.incentive);
        
        // Parse price from indexPrice (convert from nano units)
        const price = data.amm?.indexPrice ? data.amm.indexPrice / 1e9 : 0;
        
        // Parse volume from change section (try multiple fields)
        let rawVolume = data.change?.quoteVolume ? parseFloat(data.change.quoteVolume) : 
                       data.change?.baseVolume ? parseFloat(data.change.baseVolume) :
                       data.amm?.volume24h ? data.amm.volume24h / 1e9 : 0;
        
        // ALWAYS convert from nano units to normal units (divide by 1e9)
        rawVolume = rawVolume / 1e9;
        
        // Ensure volume is a valid number
        const volume = isNaN(rawVolume) ? 0 : rawVolume;
        
        // Parse funding rate from incentive section (convert from basis points to percentage)
        const funding = data.incentive?.longFundingRate ? parseFloat(data.incentive.longFundingRate) / 10000000 : 
                       data.amm?.longFundingRate ? parseFloat(data.amm.longFundingRate) / 10000000 :
                       data.amm?.shortFundingRate ? parseFloat(data.amm.shortFundingRate) / 10000000 : 0;
        
        console.log('Raw funding value:', data.incentive?.longFundingRate);
        console.log('Raw volume values:', { quoteVolume: data.change?.quoteVolume, baseVolume: data.change?.baseVolume });
        console.log('Raw volume before conversion:', rawVolume);
        console.log('Volume after conversion:', volume);
        
        // Parse next funding time
        const nextFundingTime = data.amm?.nextFundingBlock ? 
          Math.floor(new Date(data.amm.nextFundingBlock).getTime() / 1000) : 0;
        
        console.log('Parsed market data:', { price, volume, funding, nextFundingTime });
        
        return {
          price,
          volume,
          funding,
          nextFundingTime,
        };
      } catch (error) {
        console.error('Error fetching market data:', error);
        return null;
      }
    },
    enabled: !!selectedMarket,
    refetchInterval: 2000, // Refetch every 2 seconds for real-time updates
    staleTime: 1000, // Consider data stale after 1 second
    refetchOnWindowFocus: true, // Refetch when window gains focus
    refetchOnMount: true, // Refetch when component mounts
  });

  // Загружаем PnL данные для всех позиций
  useEffect(() => {
    const loadPositionPnlData = async () => {
      const validPositions = positions.filter(p => Number(p.entry_price) > 0 && !!p.idx);
      
      if (validPositions.length === 0) {
        setPositionPnlData({});
        return;
      }

      try {
        const pnlPromises = validPositions.map(async (position) => {
          if (!position.idx) return null;
          
          try {
            const result = await getUnrealizedPnlWithFunding(String(position.idx), position.entry_price);
            return { positionId: position.id, data: result };
          } catch (error) {
            return { positionId: position.id, data: { unrealizedPnl: 0, remainMargin: 0, fundingPayment: 0, position: {} as DexPosition } };
          }
        });

        const results = await Promise.all(pnlPromises);
        
        const pnlData: Record<string, { unrealizedPnl: number; remainMargin: number; fundingPayment: number, position: DexPosition }> = {};
        results.forEach(result => {
          if (result) {
            pnlData[result.positionId] = result.data;
          }
        });
        
        setPositionPnlData(pnlData);
      } catch (error) {
        console.error('Error loading position PnL data:', error);
        setPositionPnlData({});
      }
    };

    if (positions.length > 0) {
      loadPositionPnlData();
    }
  }, [positions, filteredMarkets]);

  const handlePositionOpen = async (type: 'long' | 'short') => {
    const token = getCookie('trust_api_token');
    if(walletAddress && token) {
      navigate('/social-trade/open-position', {
        state: {
          type,
          market: selectedMarket,
          id: strategyId
        }
      });
    } else {
      setClickedType(type);
      (async () => {
        tonConnectUI.setConnectRequestParameters({ state: 'loading' });
        const proof = await authMutation.mutateAsync({ strategy_id: Number(strategyId), user_id: Number(initData?.user?.id || 0)});
        tonConnectUI.connector.disconnect();
        localStorage.removeItem(LocalStorageKeys.tonConnectStorageBridgeConnection);
        localStorage.removeItem(LocalStorageKeys.tonConnectUIPreferredWallet);
        if (!proof) {
          tonConnectUI.setConnectRequestParameters(null);
        } else {
          tonConnectUI.setConnectRequestParameters({ state: 'ready', value: {tonProof: proof.token}});
          tonConnectUI.openModal();
        }
      })();
    }
  };


  const handlePositionOpenWithoutAuth = async (type: 'long' | 'short') => {
    navigate('/social-trade/open-position', {
      state: {
        type,
        market: selectedMarket,
        id: strategyId
      }
    });
  };

  useEffect(() => {
    if (wallet && wallet.connectItems && wallet.connectItems.tonProof && !('error' in wallet.connectItems.tonProof) && clickedType && wallet.connectItems.tonProof.proof) {
      const proofObject = wallet.connectItems.tonProof.proof;

      (async () => {
        const { auth_token } = await authCheckMutation.mutateAsync(proofObject as any);
        if (auth_token) {
          setClickedType(null);
          setCookie('trust_api_token', auth_token, 7);
          handlePositionOpen(clickedType);
        } else {
          toast.error(
              <ToastNotification title="Please try another wallet" />,
              { style: getToastStyle(), icon: <></> }
          );
          tonConnectUI.disconnect();
          localStorage.removeItem(LocalStorageKeys.tonConnectStorageBridgeConnection);
          localStorage.removeItem(LocalStorageKeys.tonConnectUIPreferredWallet);
        }
      })();
    }
  }, [wallet, clickedType]);


  // Auto-focus input when dropdown opens
  useEffect(() => {
    if (isDropdownOpen && inputRef.current) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 0);
    }
  }, [isDropdownOpen]);

  return (
    <Box>
      
      {isCreator && (
        <>
          <Box 
            ref={anchorRef} 
            data-anchor
            sx={{ 
              position: 'relative',
              marginBottom: 0,
              zIndex: 1
            }}
          >
              <CustomSelectorInput
                value={inputDisplayValue}
                onChange={handleSearchChange}
                onFocus={handleInputFocus}
                onClick={handleInputClick}
                placeholder="Token name or ticker"
                fullWidth
                open={isDropdownOpen}
                InputProps={{
                  startAdornment: selectedMarket ? (
                    <InputAdornment position="start">
                      <img
                        src={selectedMarket.config.imageLink}
                        width={24}
                        height={24}
                        alt={selectedMarket.config.name}
                        style={{ marginRight: 8 }}
                      />
                    </InputAdornment>
                  ) : (
                    <InputAdornment position="start">
                      <SearchIcon style={{ color: '#A3A3A3', fontSize: '18px' }} />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <Box
                        onClick={handleArrowClick}
                        sx={{
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: '4px',
                          '&:hover': {
                            opacity: 0.7
                          }
                        }}
                      >
                        <IoIosArrowDown 
                          color='#fff' 
                          style={{ 
                            transform: isDropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                            transition: 'transform 0.2s ease'
                          }} 
                        />
                      </Box>
                    </InputAdornment>
                  ),
                }}
              />
              <Menu
                anchorEl={anchorEl}
                open={isDropdownOpen}
                onClose={() => {
                  setIsDropdownOpen(false);
                  setAnchorEl(null);
                }}
                disablePortal={false}
                disableScrollLock={true}
                autoFocus={false}
                disableAutoFocusItem={true}
                disableRestoreFocus={true}
                PaperProps={{
                  sx: {
                    backgroundColor: '#222222',
                    borderRadius: '0 0 8px 8px',
                    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)',
                    marginTop: '0px',
                    height: '400px',
                    width: '100%',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    right: 0,
                    zIndex: 1300,
                    '& .MuiList-root': {
                      padding: 0,
                      maxHeight: 'none',
                      overflow: 'visible'
                    }
                  }
                }}
                transformOrigin={{
                  vertical: 'top',
                  horizontal: 'left',
                }}
                anchorOrigin={{
                  vertical: 'bottom',
                  horizontal: 'left',
                }}
              >
                {/* Search input inside menu - fixed at top */}
                <Box sx={{ padding: '8px 16px', flexShrink: 0 }}>
                  <TextField
                    ref={inputRef}
                    value={searchTerm}
                    onChange={handleSearchChange}
                    placeholder="Token name or ticker"
                    fullWidth
                    variant="outlined"
                    size="small"
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        backgroundColor: '#333333',
                        borderRadius: '6px',
                        border: 'none',
                        '& fieldset': {
                          border: 'none',
                        },
                        '&:hover fieldset': {
                          border: 'none',
                        },
                        '&.Mui-focused fieldset': {
                          border: 'none',
                        },
                      },
                      '& .MuiOutlinedInput-input': {
                        color: '#fff',
                        fontSize: '14px',
                        padding: '8px 12px',
                        '&::placeholder': {
                          color: '#A3A3A3',
                          opacity: 1,
                        },
                      },
                    }}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <SearchIcon style={{ color: '#A3A3A3', fontSize: '16px' }} />
                        </InputAdornment>
                      ),
                    }}
                  />
                </Box>
                {/* Scrollable results container */}
                <Box sx={{ 
                  flex: 1, 
                  overflow: 'auto',
                  maxHeight: 'calc(400px - 60px)', // Subtract search input height
                  '&::-webkit-scrollbar': {
                    width: '6px',
                  },
                  '&::-webkit-scrollbar-track': {
                    background: '#333333',
                  },
                  '&::-webkit-scrollbar-thumb': {
                    background: '#666666',
                    borderRadius: '3px',
                  },
                  '&::-webkit-scrollbar-thumb:hover': {
                    background: '#888888',
                  },
                }}>
                  {searchFilteredMarkets.length === 0 ? (
                    <Box sx={{ padding: '16px', textAlign: 'center' }}>
                      <Typography sx={{ color: '#A3A3A3' }}>
                        No tokens found
                      </Typography>
                    </Box>
                  ) : (
                    searchFilteredMarkets.map((market) => {
                      const openPositionsCount = getOpenPositionsCount(market);
                      return (
                        <Box
                          key={market.config.address}
                          onClick={() => handleMarketSelect(market)}
                          sx={{
                            padding: '8px 16px',
                            display: 'flex',
                            alignItems: 'center',
                            cursor: 'pointer',
                            '&:hover': {
                              backgroundColor: '#333333'
                            }
                          }}
                        >
                          <Box sx={{ minWidth: 'auto', marginRight: '8px' }}>
                            <img
                              src={market.config.imageLink}
                              width={29}
                              height={29}
                              alt={market.config.name}
                            />
                          </Box>
                          <Box sx={{ flex: 1 }}>
                            <Typography
                              sx={{
                                fontSize: '15px',
                                lineHeight: '18px',
                                color: '#B6B7B9'
                              }}
                            >
                              <span style={{ fontWeight: 600, color: '#FFFFFF' }}>{market.config.baseAsset}</span> {market.config.quoteAsset}
                            </Typography>
                            <Typography
                              sx={{
                                fontSize: '12px',
                                fontWeight: 400,
                                color: '#A3A3A3'
                              }}
                            >
                              {market.config.description}
                            </Typography>
                          </Box>
                          {openPositionsCount > 0 && (
                            <Box
                              sx={{
                                width: 18,
                                height: 18,
                                borderRadius: '50%',
                                backgroundColor: '#FFD235',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                marginLeft: 1
                              }}
                            >
                              <Typography
                                sx={{
                                  fontSize: '11px',
                                  fontWeight: 'bold',
                                  color: '#000000',
                                  lineHeight: 1
                                }}
                              >
                                {openPositionsCount}
                              </Typography>
                            </Box>
                          )}
                        </Box>
                      );
                    })
                  )}
                </Box>
              </Menu>
            </Box>
            <Box sx={{ marginBottom: '16px' }}>
            <TradingViewChart 
              symbol={selectedMarket?.config.baseAsset || 'TON'} 
              height={300}
              marketData={marketData ? {
                price: marketData.price,
                volume: marketData.volume,
                funding: marketData.funding,
                nextFundingTime: marketData.nextFundingTime
              } : undefined}
            />
          </Box>
          <ActionButtons>
            <LongButton onClick={() => handlePositionOpen('long')}>LONG</LongButton>
            <ShortButton onClick={() => handlePositionOpen('short')}>SHORT</ShortButton>
          </ActionButtons>
          <ActionButtons>
            <LongButton onClick={() => handlePositionOpenWithoutAuth('long')}>LONG</LongButton>
            <ShortButton onClick={() => handlePositionOpenWithoutAuth('short')}>SHORT</ShortButton>
          </ActionButtons>
        </>
      )}
      <StyledToggleButtonGroup
        exclusive
        onChange={handleTabChange}
      >
        <StyledToggleButton
          value="positions"
          sx={{
            backgroundColor: activeTab === 'positions' ? '#454545 !important' : 'transparent',
            color: activeTab === 'positions' ? '#fff !important' : '#A3A3A3'
          }}
        >
          Positions
            <CountIndicator count={positionsCount} isActive={activeTab === 'positions'} />
        </StyledToggleButton>
        <StyledToggleButton
          value="orders"
          sx={{
            backgroundColor: activeTab === 'orders' ? '#454545 !important' : 'transparent',
            color: activeTab === 'orders' ? '#fff !important' : '#A3A3A3'
          }}
        >
          Orders
             <CountIndicator count={ordersCount} isActive={activeTab === 'orders'} />
        </StyledToggleButton>
      </StyledToggleButtonGroup>
      {activeTab === 'orders' ? (
        <Box minHeight={300}>
          {mockOrders.map((order) => (
            <OrderCard
              key={`${order.trigger_price}-${order.created_at}`}
              type={order.direction === 'long' ? 'Long' : 'Short'}
              orderType={order.order_type}
              status='ACTIVE'
              statusColor={order.direction === 'long' ? '#00B92D' : '#FF3333'}
              pair={{name: `${order.asset.toUpperCase()}/USD`, collateral: 'TON', baseAsset: order.asset, icons: {first: `https://app.storm.tg/markets/${order.asset.toLowerCase()}.png`, second: usdtIcon}}}
              amount={formatNumber(Number(order.size) / 1e9 || 0)}
              triggerPrice={formatNumber(order.trigger_price / 1e9 || 0)}
              marginIn="TON"
              date={order.created_at}
              isCreator={isCreator}
            />
          ))}
        </Box>
      ) : (
        <Box minHeight={300}>
          {positions.filter(position => Number(position.entry_price) > 0).length > 0 ? (
            (positions ?? [])
              .filter((position) => Number(position.entry_price) > 0 && !!position.idx)
              .map((position) => {
                const market = getMarketByBaseAsset(filteredMarkets, position.asset);

                if (!market) {
                  return null;
                }

                // Используем данные из асинхронного запроса
                const pnlData = positionPnlData[position.id] || { unrealizedPnl: 0, remainMargin: 0, fundingPayment: 0 };
                const { unrealizedPnl, fundingPayment, position: positionData } = pnlData;

                const entryPrice = Number((positionPnlData[position.id]?.position as unknown as { order: { indexPrice: string } })?.order?.indexPrice) / 1e9;

                const tonPrice = tonPriceData ?? 0;
                const unrealizedPnLUSD = Number((unrealizedPnl * tonPrice).toFixed(6));
                const fundingPaymentUSD = Number((fundingPayment * tonPrice).toFixed(6));
                const unrealizedPnLPercent = Number(position.sync_margin) ? 
                  (unrealizedPnLUSD / (Number(position.sync_margin) * tonPrice / 1e9)) * 100 : 0;

                const realizedPnLPercent = Number(position.sync_amount_ton) && tonPriceData ? 
                  ((Number(position.sync_pnl) / 1e9) / (Number(position.sync_amount_ton))) * 100  : 0;

                // Расчет процента профита от изначальной маржи
                const totalProfitUSD = Number(((Number(position.sync_pnl) / 1e9) * tonPrice - fundingPaymentUSD || 0).toFixed(6));
                const initialMarginUSD = (Number(position.sync_margin) / 1e9) * tonPrice;
                const profitPercentage = initialMarginUSD > 0 ? (totalProfitUSD / initialMarginUSD) * 100 : 0;

                return (
                  <PositionCard
                    key={position.id}
                    type={position.direction === 'long' ? "Long" : "Short"}
                    profit={{
                      amount: totalProfitUSD, 
                      percentage: profitPercentage
                    }}
                    pair={{
                      name: `${position.asset}/USD`,
                      icons: {
                        first: `https://app.storm.tg/markets/${position.asset.toLowerCase()}.png`,
                        second: `https://app.storm.tg/markets/usdt.png`,
                      }
                    }}
                    amount={`${formatNumber(Number(position.sync_amount) / 1e9 || 0)} ${position.asset.toUpperCase()}`}
                    entryPrice={(entryPrice || position.entry_price).toString() ?? '0'}
                    estLiqPrice={position.el_price?.toString() ?? '0'}
                    unrealizedPnL={{ amount: Number.isFinite(unrealizedPnLUSD) ? unrealizedPnLUSD : 0, percentage: Number.isFinite(unrealizedPnLPercent) ? unrealizedPnLPercent : 0 }}
                    realizedPnL={{ amount: Number(((Number(position.sync_pnl) / 1e9) * tonPrice || 0).toFixed(6)), percentage: realizedPnLPercent }}
                    margin={formatNumber(Number(position.sync_margin) / 1e9 || 0)}
                    leverage={`x${position.leverage}`}
                    onClosePosition={() => setClosePositionData({
                      isOpen: true,
                      position,
                      dexPosition: positionData as DexPosition, // Не используем старые данные
                      market: market as Market,
                      unrealizedPnL: unrealizedPnLUSD / tonPrice,
                      amount: Number(position.sync_amount) / 1e9,
                      id: position.id,
                    })}
                    onAddMargin={() => setIsAddMarginOpen(true)}
                    onRemoveMargin={() => setIsRemoveMarginOpen(true)}
                    isCreator={isCreator}
                    createdAt={new Date(position.opened_at)}
                  />
                )
              })
          ) : (
            <Box height={400} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Typography sx={{ textAlign: 'center', mt: 2, color: '#fff', opacity: 0.7 }}>
                No open positions.
              </Typography>
              </Box>
          )}
        </Box>
      )}
    </Box>
  );
}; 