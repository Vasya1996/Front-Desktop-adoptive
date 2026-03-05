/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { FC, useEffect, useState, useMemo, useCallback } from 'react';
import { Box, Typography, ToggleButtonGroup, ToggleButton } from '@mui/material';
import { styled } from '@mui/material/styles';
import { useNavigate, useLocation } from 'react-router-dom';
import { ClosePositionData, Market } from '../TraderStrategy';
import { TRUST_API, type Order, type Position, type AuthCheckPayload, type AuthCheckResponse } from '@/api/trustApi';
import usdtIcon from '@/assets/images/usdt.png';
import { OrderCard } from './OrderCard';
import { PositionCard } from './PositionCard';
import { CountIndicator } from './CountIndicator';
import { formatNumber, formatPosition, getCookie, setCookie } from '@/utils';
import { getMarketByBaseAsset, getUnrealizedPnlWithFunding } from '@/utils/createPosition';
import { Position as DexPosition } from '@storm-trade/dex-math';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useTonAddress, useTonConnectUI, useTonWallet } from '@tonconnect/ui-react';
import { toast } from 'react-hot-toast';
import { LocalStorageKeys } from '@/constants/localStorage';
import { ToastNotification, getToastStyle } from '@/components/ui/ToastNotification';
import { safeRetrieveLaunchParams as retrieveLaunchParams } from '@/utils/launchParams';
import { useStonFiAssetsData } from '@/components/SpotChart/hooks';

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
  setClosePositionData: (closePositionData: ClosePositionData) => void;
  setIsAddMarginOpen: (isOpen: boolean) => void;
  setIsRemoveMarginOpen: (isOpen: boolean) => void;
  positions: Position[];
  orders: Order[];
  isCreator: boolean;
  protocol?: string;
}

export const TradeSection: FC<TradeSectionProps> = ({
  filteredMarkets,
  selectedMarket,
  setClosePositionData,
  setIsAddMarginOpen,
  setIsRemoveMarginOpen,
  positions,
  orders,
  isCreator,
  protocol = 'storm'
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState('positions');
  const [clickedType, setClickedType] = useState<'long' | 'short' | null>(null);
  const wallet = useTonWallet();
  const walletAddress = useTonAddress();

  const { data: stonFiAssetsData } = useStonFiAssetsData();
  const getContractAddressBySymbol = useCallback((symbol: string): string | null => {
    if (!stonFiAssetsData?.asset_list) return null;
    const asset = stonFiAssetsData.asset_list.find(
      (a: any) => a.symbol?.toLowerCase() === symbol.toLowerCase()
    );
    return asset?.contract_address || null;
  }, [stonFiAssetsData]);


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


  const [tonConnectUI] = useTonConnectUI();
  const [positionPnlData, setPositionPnlData] = useState<Record<string, { unrealizedPnl: number; remainMargin: number; fundingPayment: number, position: DexPosition }>>({});
  const { initData } = retrieveLaunchParams();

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

  const searchParams = new URLSearchParams(location.search);
  const strategyId = searchParams.get('id');

  const TON_ADDRESS = 'EQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c';
  
  // Fetch TON price from StonFi API
  const { data: tonPriceData } = useQuery<number | undefined>({
    queryKey: ['stonfiAssetPrice', TON_ADDRESS],
    queryFn: async () => {
      try {
        const response = await fetch(`https://api.ston.fi/v1/assets/${TON_ADDRESS}`);
        if (!response.ok) return undefined;
        const data = await response.json();
        const price = parseFloat(data.asset?.dex_price_usd || data.asset?.dex_usd_price || '0');
        return price > 0 ? price : undefined;
      } catch (error) {
        console.error('Error fetching TON price:', error);
        return undefined;
      }
    },
    staleTime: 3 * 60 * 1000,
    refetchInterval: 3 * 60 * 1000,
    refetchOnWindowFocus: true,
  });


  // Загружаем PnL данные для всех позиций
  useEffect(() => {
    const loadPositionPnlData = async () => {
      const validPositions = positions.filter(p => Number(p.entry_price) > 0);
      
      if (validPositions.length === 0) {
        setPositionPnlData({});
        return;
      }

      try {
        const pnlPromises = validPositions.map(async (position) => {
          // Если нет idx, возвращаем дефолтные значения
          if (!position.idx) {
            return { positionId: position.id, data: { unrealizedPnl: 0, remainMargin: 0, fundingPayment: 0, position: {} as DexPosition } };
          }
          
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

  // Принудительное обновление PnL данных каждые 5 секунд
  useEffect(() => {
    const interval = setInterval(() => {
      const validPositions = positions.filter(p => Number(p.entry_price) > 0);
      
      if (validPositions.length > 0) {
        validPositions.forEach(async (position) => {
          if (!position.idx) {
            // Для позиций без idx обновляем дефолтные значения
            setPositionPnlData(prev => ({
              ...prev,
              [position.id]: { unrealizedPnl: 0, remainMargin: 0, fundingPayment: 0, position: {} as DexPosition }
            }));
            return;
          }
          
          try {
            const result = await getUnrealizedPnlWithFunding(String(position.idx), position.entry_price);
            setPositionPnlData(prev => ({
              ...prev,
              [position.id]: result
            }));
          } catch (error) {
            console.error('Error updating PnL for position:', position.id, error);
          }
        });
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [positions]);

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



  return (
    <Box>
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
          {orders.map((order) => (
            <OrderCard
              key={`${order.trigger_price}-${order.created_at}`}
              type={order.direction === 'long' ? 'Long' : 'Short'}
              orderType={order.order_type}
              status='ACTIVE'
              statusColor={order.direction === 'long' ? '#00B92D' : '#FF3333'}
              pair={{name: `${order.asset.toUpperCase()}/USD`, collateral: 'TON', baseAsset: order.asset, icons: {first: order.asset.toLocaleLowerCase() === 'pump' ? 'https://static.storm.tg/c1f7557d63ddfc05f5d5cb09424e3ff6.png' : `https://app.storm.tg/markets/${order.asset.toLowerCase()}.png`, second: usdtIcon}}}
              amount={order.size ? formatPosition(Number(order.size) / 1e9) : '0'}
              triggerPrice={formatPosition(order.trigger_price / 1e9 || 0)}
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
              .filter((position) => Number(position.entry_price) > 0)
              .map((position) => {
                const market = getMarketByBaseAsset(filteredMarkets, position.asset);

                if (!market) {
                  return null;
                }

                // Используем данные из асинхронного запроса
                const pnlData = positionPnlData[position.id] || { unrealizedPnl: 0, remainMargin: 0, fundingPayment: 0 };
                const { unrealizedPnl, fundingPayment, position: positionData } = pnlData;

                const entryPrice = Number((positionPnlData[position.id]?.position as unknown as { order: { indexPrice: string } })?.order?.indexPrice) / 1e9;

                const tonPrice = tonPriceData;
                const unrealizedPnLUSD = (tonPrice && Number.isFinite(unrealizedPnl * tonPrice)) ? Number((unrealizedPnl * tonPrice).toFixed(6)) : 0;
                const fundingPaymentUSD = (tonPrice && Number.isFinite(fundingPayment * tonPrice)) ? Number((fundingPayment * tonPrice).toFixed(6)) : 0;
                const unrealizedPnLPercent = (position.sync_margin && Number(position.sync_margin) > 0 && tonPrice && tonPrice > 0) ? 
                  (unrealizedPnLUSD / (Number(position.sync_margin) * tonPrice / 1e9)) * 100 : 0;
                const realizedPnLPercent = (position.sync_amount_ton && position.sync_pnl && Number(position.sync_amount_ton) > 0 && tonPriceData) ? 
                  ((Number(position.sync_pnl) / 1e9) / (Number(position.sync_amount_ton) / 1e9)) * 100  : 0; // Convert both from nanoTON


                // Расчет процента профита от изначальной маржи
                const totalProfitUSD = (position.sync_pnl && tonPrice && tonPrice > 0) ? 
                  Number(((Number(position.sync_pnl) / 1e9) * tonPrice - fundingPaymentUSD || 0).toFixed(6)) : 0;
                const initialMarginUSD = (position.sync_margin && tonPrice && tonPrice > 0) ? 
                  (Number(position.sync_margin) / 1e9) * tonPrice : 0;
                const profitPercentage = (initialMarginUSD > 0 && Number.isFinite(totalProfitUSD)) ? (totalProfitUSD / initialMarginUSD) * 100 : 0;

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
                        first: position.icon_first,
                        second: position.icon_second,
                      }
                    }}
                    amount={`${formatNumber(position.sync_amount ? Number(position.sync_amount) / 1e9 : 0)} ${position.asset.toUpperCase()}`}
                    entryPrice={(entryPrice || position.entry_price).toString() ?? '0'}
                    estLiqPrice={position.el_price?.toString() ?? '0'}
                    unrealizedPnL={{ amount: Number.isFinite(unrealizedPnLUSD) ? unrealizedPnLUSD : 0, percentage: Number.isFinite(unrealizedPnLPercent) ? unrealizedPnLPercent : 0 }}
                    realizedPnL={{ 
                      amount: (position.sync_pnl && tonPrice && tonPrice > 0) ? Number(((Number(position.sync_pnl) / 1e9) * tonPrice || 0).toFixed(2)) : 0, 
                      percentage: realizedPnLPercent 
                    }}
                    margin={formatNumber(position.sync_margin ? Number(position.sync_margin) / 1e9 : 0)}
                    leverage={`x${position.leverage}`}
                    onClosePosition={() => setClosePositionData({
                      isOpen: true,
                      position,
                      dexPosition: positionData as DexPosition, // Не используем старые данные
                      market: market as Market,
                      unrealizedPnL: (tonPrice && tonPrice > 0) ? unrealizedPnLUSD / tonPrice : 0,
                      amount: position.sync_amount ? Number(position.sync_amount) / 1e9 : 0,
                      id: position.id,
                    })}
                    onAddMargin={() => setIsAddMarginOpen(true)}
                    onRemoveMargin={() => setIsRemoveMarginOpen(true)}
                    isCreator={isCreator}
                    createdAt={new Date(position.opened_at)}
                    protocol={protocol}
                    assetSymbol={position.asset}
                    contractAddress={getContractAddressBySymbol(position.asset)}
                    strategyId={strategyId}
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