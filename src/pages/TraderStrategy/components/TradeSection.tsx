/* eslint-disable @typescript-eslint/no-explicit-any */
import { FC, useEffect, useState } from 'react';
import { Box, Typography, Select, MenuItem, SelectChangeEvent } from '@mui/material';
import { styled } from '@mui/material/styles';
import { IoIosArrowDown } from '@/components/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import { ClosePositionData, Market } from '../TraderStrategy';
import { TRUST_API, type Order, type Position, type AuthPayload, type AuthResponse, type AuthCheckPayload, type AuthCheckResponse } from '@/api/trustApi';
import usdtIcon from '@/assets/images/usdt.png';
import { OrderCard, PositionCard, CountIndicator } from '.';
import { formatNumber, getCookie, setCookie } from '@/utils';
import { getMarketByBaseAsset, getUnrealizedPnL } from '@/utils/createPosition';
import { AmmState, getFundingPremium } from '@storm-trade/dex-math';
import { AmmSettings, Position as DexPosition } from '@storm-trade/dex-math';
import { ORACLE_API } from '@/api/oracleApi';
import { useMutation, useQuery } from '@tanstack/react-query';
// import { useTonConnectLogin } from '@/hooks/useTonConnectLogin';
import { useTonAddress, useTonConnectUI, useTonWallet } from '@tonconnect/ui-react';
import { retrieveLaunchParams } from "@telegram-apps/sdk-react";
import { toast } from 'react-hot-toast';
import { LocalStorageKeys } from '@/constants/localStorage';

const PairSelector = styled(Select)({
  backgroundColor: '#282825',
  padding: '12px 16px',
  marginBottom: '20px',
  borderRadius: '8px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  cursor: 'pointer',
  '& .MuiSelect-select': {
    padding: 0,
  },
  '& .MuiSelect-icon': {
    color: '#fff',
    opacity: 0.7
  },
  '& .MuiPaper-root': {
    backgroundColor: '#282825',
    maxHeight: '500px',
    marginTop: '8px',
  },
  '& .MuiMenu-list': {
    padding: 0,
  },
  '& .MuiMenuItem-root': {
    padding: '12px 16px',
    '&:hover': {
      backgroundColor: 'rgba(255, 255, 255, 0.05)'
    }
  },
  '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
    border: '1px solid #323232 !important',
    boxShadow: 'none !important'
  },
  '& .MuiOutlinedInput-root.Mui-focused': {
    outline: 'none !important',
    boxShadow: 'none !important'
  },
  '&:focus-visible': {
    outline: 'none !important'
  }
});

const ActionButtons = styled(Box)({
  display: 'flex',
  gap: '5px',
  marginBottom: '30px',
});

const LongButton = styled(Box)({
  flex: 1,
  height: '49px',
  backgroundColor: '#16A34A',
  color: 'white',
  borderRadius: '10px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  '&:hover': {
    backgroundColor: '#388E3C'
  }
});

const ShortButton = styled(Box)({
  flex: 1,
  height: '49px',
  backgroundColor: '#E01B3C',
  color: 'white',
  borderRadius: '10px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  '&:hover': {
    backgroundColor: '#d32f2f'
  }
});

const TradeTabsWrapper = styled(Box)({
  display: 'flex',
  position: 'relative',
  borderRadius: '5px',
});

const TradeTab = styled(Typography)(({ active }: { active?: boolean }) => ({
  color: active ? '#FFFFFF' : "#CFD1D3",
  background: active ? '#4B5563' : 'transparent',
  position: 'relative',
  textTransform: 'none',
  fontSize: '15px',
  fontWeight: 500,
  cursor: 'pointer',
  padding: '6px 0px',
  alignItems: 'center',
  justifyContent: 'center',
  display: 'flex',
  flex: 1,
  height: '26px',
}));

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
  // const { connectWallet } = useTonConnectLogin(false);
  const walletAddress = useTonAddress();
  const [clickedType, setClickedType] = useState<'long' | 'short' | null>(null);
  const { initData } = retrieveLaunchParams();
  const wallet = useTonWallet();
  const [tonConnectUI] = useTonConnectUI();

    // Auth mutation
    const authMutation = useMutation<AuthResponse, Error, AuthPayload>({
      mutationFn: (payload) => TRUST_API.auth(payload),
      onSuccess: (data) => {
        console.log('Auth success:', data);
        // TODO: Handle successful auth, e.g., store token, trigger authCheck
      },
      onError: (error) => {
        console.error('Auth error:', error);
        // TODO: Handle auth error
      },
    });
  
    // AuthCheck mutation
    const authCheckMutation = useMutation<AuthCheckResponse, Error, AuthCheckPayload>({
      mutationFn: (payload) => TRUST_API.authCheck(payload),
      onSuccess: (data) => {
        console.log('AuthCheck success:', data);
        // TODO: Handle successful auth check
      },
      onError: (error) => {
        console.error('AuthCheck error:', error);
        // TODO: Handle auth check error
      },
    });

  // Извлекаем id из URL search params
  const searchParams = new URLSearchParams(location.search);
  const strategyId = searchParams.get('id');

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
    }  else {
      setClickedType(type);
      (async () => {
 
        tonConnectUI.setConnectRequestParameters({ state: 'loading' });
        const proof = await authMutation.mutateAsync({ strategy_id: Number(strategyId), user_id: Number(initData?.user?.id)});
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

  useEffect(() => {
    if (wallet && wallet.connectItems && wallet.connectItems.tonProof && !('error' in wallet.connectItems.tonProof) && clickedType && wallet.connectItems.tonProof.proof) {
      const proofObject = wallet.connectItems.tonProof.proof;

      (async () => {
        const { auth_token } = await authCheckMutation.mutateAsync(proofObject as any);
        console.log('auth_token', auth_token);
        if (auth_token) {
          setClickedType(null);
          setCookie('trust_api_token', auth_token, 7);
          handlePositionOpen(clickedType);
        } else {
          toast.error('Please try another wallet');
          tonConnectUI.disconnect();
          localStorage.removeItem(LocalStorageKeys.tonConnectStorageBridgeConnection);
          localStorage.removeItem(LocalStorageKeys.tonConnectUIPreferredWallet);
        }
      })();
    }
}, [wallet, clickedType]);

      // Fetch TON price from Oracle API
  const { data: tonPriceData } = useQuery<number>({
      queryKey: ['oraclePrice', 'TON'],
      queryFn: () => ORACLE_API.getAssetPrice('TON'),
      staleTime: 3 * 60 * 1000, // 3 minutes cache
      refetchInterval: 3 * 60 * 1000, // Optional: Refetch every 3 minutes
      refetchOnWindowFocus: true, // Optional: Refetch on window focus
  });


  const handleChange = (event: SelectChangeEvent<unknown>) => {
    const marketName = event.target.value as string;
    const selected = filteredMarkets.find(market => market.config.name === marketName);
    if(selected) {
      setSelectedMarket({name: selected.config.name, config: selected.config, label: selected.config.name, market: selected.market, amm: selected.amm, settings: selected.settings});
    }
  };

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
  };


  // Example usage (you'll need to call these, e.g., on a button click or an event)
  // const handleAuth = () => {
  //   if (strategyId && initData?.user?.id) {
  //     authMutation.mutate({ strategy_id: Number(strategyId), user_id: initData.user.id });
  //   } else {
  //     console.error('Missing strategyId or userId for auth');
  //   }
  // };

  // const handleAuthCheck = (token: string) => {
  //   authCheckMutation.mutate({ token });
  // };

  console.log('positions', positions, filteredMarkets.filter(market => market.config.name === 'ADA'));

  return (
    <Box>
      {isCreator && (
        <>
          <PairSelector 
            value={selectedMarket?.name || ''}
            onChange={handleChange}
            displayEmpty
            IconComponent={() => <IoIosArrowDown color='#fff' />}
            MenuProps={{
              PaperProps: {
                sx: {
                  backgroundColor: '#282825',
                  maxHeight: 400,
                  '& .MuiMenuItem-root': {
                    padding: '12px 16px'
                  }
                }
              }
            }}
          >
            {(filteredMarkets ?? []).map((market) => (
              <MenuItem key={market.config.address} value={market.config.name}>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <img 
                    src={market.config.imageLink} 
                    width={29} 
                    height={29} 
                    alt={market.config.name} 
                    style={{ marginRight: 8 }} 
                  />
                  <Box>
                    <Typography 
                      sx={{ 
                        fontSize: '15px',
                        fontWeight: 600,
                        lineHeight: '18px',
                        color: '#fff'
                      }}
                    >
                      {market.config.name}
                    </Typography>
                    <Typography 
                      sx={{ 
                        fontSize: '12px',
                        fontWeight: 400,
                        opacity: 0.7,
                        lineHeight: '15px',
                        color: '#fff'
                      }}
                    >
                      {market.config.description}
                    </Typography>
                  </Box>
                </Box>
              </MenuItem>
            ))}
          </PairSelector>
          <ActionButtons>
            <LongButton onClick={() => handlePositionOpen('long')}>LONG</LongButton>
            <ShortButton onClick={() => handlePositionOpen('short')}>SHORT</ShortButton>
          </ActionButtons>
        </>
      )}
      <TradeTabsWrapper>
        <Box sx={{ display: 'flex', alignItems: 'center', border: '1px solid #4B5563', flex: 1, borderTopLeftRadius: '5px', borderBottomLeftRadius: '5px'}}>
          <TradeTab active={activeTab === 'positions'} onClick={() => handleTabChange('positions')}>
            Positions
            <CountIndicator count={positions.filter(position => Number(position.entry_price) > 0).length} />
          </TradeTab>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', border: '1px solid #4B5563', flex: 1, borderTopRightRadius: '5px', borderBottomRightRadius: '5px'}}>
          <TradeTab active={activeTab === 'orders'} onClick={() => handleTabChange('orders')}>
            Orders
            <CountIndicator count={orders.length} />
          </TradeTab>
        </Box>
      </TradeTabsWrapper>

      {activeTab === 'orders' ? (
        (orders ?? []).map((order) => (
          <OrderCard
            key={`${order.trigger_price}-${order.created_at}`}
            type={order.direction === 'long' ? 'Long' : 'Short'}
            orderType={order.order_type}
            status='ACTIVE'
            pair={{name: `${order.asset.toUpperCase()}/USD`, collateral: 'TON', baseAsset: order.asset, icons: {first: `https://app.storm.tg/markets/${order.asset.toLowerCase()}.png`, second: usdtIcon}}}
            amount={formatNumber(Number(order.size) / 1e9 || 0)}
            triggerPrice={formatNumber(order.trigger_price / 1e9 || 0)}
            marginIn="TON"
            date={order.created_at} 
            isCreator={isCreator}
          />
        ))
      ) : (
        <Box>
          {positions.filter(position => Number(position.entry_price) > 0).length > 0 ? (
            (positions ?? [])
              .filter((position) => Number(position.entry_price) >= 0)
              .map((position) => {
                const market = getMarketByBaseAsset(filteredMarkets, position.asset);

                const { unrealizedPnl: pnl, position: dexPosition } = getUnrealizedPnL({
                  ammState: market?.amm as AmmState,
                  ammSettings: market?.settings as AmmSettings,
                  price: Number(position.entry_price),
                  direction: position.direction,
                  leverage: Number(position.leverage),
                  amount: Number(position.sync_amount) / Number(position.leverage) / 1e9,
                });

                const tonPrice = tonPriceData ?? 0;
                const unrealizedPnL = Number((pnl / 1e9 * tonPrice).toFixed(6));
                const unrealizedPnLPercent = (Number(pnl) / Number(position.sync_margin)) * 100;

                const realizedPnLPercent = Number(position.sync_amount_ton) && tonPriceData ? 
                  ((Number(position.sync_pnl) / 1e9) / (Number(position.sync_amount_ton))) * 100  : 0;
                const fundingRate = Number(getFundingPremium(dexPosition, market?.amm as AmmState)) ?? 0;

                return (
                    <PositionCard
                      key={position.id}
                      type={position.direction === 'long' ? "Long" : "Short"}
                      profit={{
                      amount: Number(((Number(position.sync_pnl) / 1e9) * tonPrice - fundingRate || 0).toFixed(6)), 
                      percentage: realizedPnLPercent
                    }}
                    pair={{
                      name: `${position.asset}/USD`,
                      icons: {
                        first: `https://app.storm.tg/markets/${position.asset.toLowerCase()}.png`,
                        second: `https://app.storm.tg/markets/usdt.png`,
                      }
                    }}
                    amount={`${formatNumber(Number(position.sync_amount) / 1e9 || 0)} ${position.asset.toUpperCase()}`}
                    entryPrice={position.entry_price?.toString() ?? '0'}
                    estLiqPrice={position.el_price?.toString() ?? '0'}
                    unrealizedPnL={{ amount: Number.isFinite(unrealizedPnL) ? unrealizedPnL : 0, percentage: Number.isFinite(unrealizedPnLPercent) ? unrealizedPnLPercent : 0 }}
                    realizedPnL={{ amount: Number(((Number(position.sync_pnl) / 1e9) * tonPrice || 0).toFixed(6)), percentage: realizedPnLPercent }}
                    margin={formatNumber(Number(position.sync_margin) / 1e9 || 0)}
                    leverage={`x${position.leverage}`}
                    onClosePosition={() => setClosePositionData({
                      isOpen: true,
                      position,
                      dexPosition: dexPosition as DexPosition,
                      market: market as Market,
                      unrealizedPnL: unrealizedPnL,
                      amount: Number(position.sync_amount) / 1e9,
                      id: position.id,
                    })}
                    onAddMargin={() => setIsAddMarginOpen(true)}
                    onRemoveMargin={() => setIsRemoveMarginOpen(true)}
                    isCreator={!isCreator}
                  />
                )
              })
          ) : (
            <Typography sx={{ textAlign: 'center', mt: 2, color: '#fff', opacity: 0.7 }}>
              No open positions.
            </Typography>
          )}
        </Box>
      )}
    </Box>
  );
}; 