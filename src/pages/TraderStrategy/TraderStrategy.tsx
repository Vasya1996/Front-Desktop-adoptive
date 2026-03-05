/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useMemo, useRef } from 'react';
import { AvatarWithPlace, PLACE_VARIANTS } from '@/components/AvatarWithPlace';
import { Box, Link, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import { useQuery } from '@tanstack/react-query';
import { CACHE_OPTIONS_FAST, TimelineKeys, TIMELINES_INTERVALS_SECONDS } from "@/constants";
import { TradeSection } from './components/TradeSection';
import { StonFiAssetsSection } from './components/StonFiAssetsSection';
import { InfoSection } from './components/InfoSection';
import { AddLiquidityDrawer } from './components/AddLiquidityDrawer';
import { AddMarginDrawer } from './components/AddMarginDrawer';
import { ClosePositionDrawer } from './components/ClosePositionDrawer';
import { RemoveMarginDrawer } from './components/RemoveMarginDrawer';
import { WithdrawDrawer } from './components/WithdrawDrawer';
import { useTonConnectLogin } from "@/hooks/useTonConnectLogin";
import { StrategyChart } from '@/components/StrategyChart';
import { TimelineToolbar } from '@/components/TImelineToolbar';
import { ChartStrategy } from '@/components/ChartStrategy';
import { TIMELINES_STRATEGY } from '@/constants';
import { useSearchParams } from 'react-router-dom';
import { AmmSettings, AmmState, Position as DexPosition } from '@storm-trade/dex-math';
import { TRUST_API } from '@/api/trustApi';
import type { Order, Position, Strategy } from '@/api/trustApi';
import { useUtils } from '@telegram-apps/sdk-react';
import { safeRetrieveLaunchParams as retrieveLaunchParams } from '@/utils/launchParams';
import type { InvestorStrategyData } from '@/api/trustApi';
import telegramPng from './telegram.png';
import { TradersIcon, UserIcon, FollowersIcon } from '@/components/icons';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import tonIcon from '@/assets/images/ton.png';
import stormTradeLogo from "@/pages/IndexPage/stormTradeLogo.png";
import omnistonIcon from '@/assets/images/omniston-icon.svg';
import { formatNumber } from '@/utils';

const UserHeader = styled(Box)({
  position: 'sticky',
  top: 0,
  padding: '12px 16px',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  background: '#161616',
  zIndex: 1000000
});

const UserInfo = styled(Box)({
  display: 'flex',
  alignItems: 'center',
  gap: '8px'
});

const Balance = styled(Box)({
  minHeight: 38,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '8px 16px',
  borderRadius: '10px',
  backgroundColor: '#E0E0E0',
  cursor: 'pointer'
});


const StyledBox = styled(Box)({
  borderTopLeftRadius: '30px',
  borderTopRightRadius: '30px',
  overflowY: 'auto',
  backgroundColor: '#101010'
});

const TabsContainer = styled(Box)({
  display: 'flex',
  justifyContent: 'center',
  gap: '64px',
  position: 'relative',
  paddingTop: '16px',
  paddingBottom: '24px',
});
  
const TabButton = styled(Typography)(({ active }: { active?: boolean }) => ({
  color: active ? '#FFD700' : '#FFFFFF',
  opacity: active ? 1 : 0.7,
  position: 'relative',
  display: 'inline-block',
  paddingBottom: '5px',
  '&:after': {
    content: '""',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '2px',
    background: active ? '#FFD700' : 'transparent',
    width: '100%',
  }
}));

export interface Market {
    name: string;
    label: string;
    config: {
      address: string;
      ticker: string;
      imageLink: string;
      description: string;
      baseAsset: string;
      quoteAsset: string;
      settlementToken: string;
      name: string;
    };
    market?: any;
    amm?: AmmState;
    settings?: AmmSettings;
  }

export interface ClosePositionData {
  position: Position;
  dexPosition: DexPosition;
  market: Market;
  unrealizedPnL: number;
  isOpen: boolean;
  id: number;
  amount: number;
}

export const TraderStrategy = () => {
  const { isConnected, connectWallet } = useTonConnectLogin(false);
  const utils = useUtils(); // Initialize utilities

  const [closePositionData, setClosePositionData] = useState<ClosePositionData | null>(null);
  const [isAddMarginOpen, setIsAddMarginOpen] = useState(false);
  const [isRemoveMarginOpen, setIsRemoveMarginOpen] = useState(false);
  const [isAddLiquidityOpen, setIsAddLiquidityOpen] = useState(false);
  const [isWithdrawOpen, setIsWithdrawOpen] = useState(false);
  
  // Ref для контейнера табов
  const tabsContainerRef = useRef<HTMLDivElement>(null);
  // Ref для основного скроллируемого контейнера
  const mainScrollRef = useRef<HTMLDivElement>(null);
  // Флаг для отслеживания первой загрузки
  const [isFirstLoad, setIsFirstLoad] = useState(true);
  // Флаг для отслеживания полной загрузки всех данных
  const [isFullyLoaded, setIsFullyLoaded] = useState(false);

  const [searchParams] = useSearchParams();
  const strategyId = searchParams.get('id');

  const { initData } = retrieveLaunchParams();
  const userId = initData?.user?.id;

  // Запрос данных стратегии через react-query
  const { data: strategyData } = useQuery<Strategy>({
    queryKey: ['strategy', strategyId],
    queryFn: () => TRUST_API.getStrategy(strategyId as string),
    enabled: !!strategyId,
    refetchInterval: 300000
  });

  const { data: investorData } = useQuery({
    queryKey: ['investorData'],
    queryFn: () => TRUST_API.getInvestor({ id: userId as number }),
    refetchOnWindowFocus: true,
    enabled: !!userId,
    ...CACHE_OPTIONS_FAST
  });


  // Query for investor-specific strategy data
  const { data: investorStrategyData } = useQuery<InvestorStrategyData>({
    queryKey: ['investorStrategyData', userId, strategyId],
    queryFn: () => TRUST_API.getInvestorStrategy({ 
        investor_id: userId as number, 
        strategy_id: strategyId as string 
    }),
    enabled: !!userId && !!strategyId, // Enable only if both IDs are available
    ...CACHE_OPTIONS_FAST,
  });

  const { data: positionsData } = useQuery<Position[]>({
    queryKey: ['positions', strategyId, strategyData?.protocol],
    queryFn: () => TRUST_API.getPositions(strategyId as string, strategyData?.protocol),
    enabled: !!strategyId,
    ...CACHE_OPTIONS_FAST,
  });

  const { data: ordersData } = useQuery<Order[]>({ 
    queryKey: ['orders', strategyId],
    queryFn: () => TRUST_API.getOrders(strategyId as string),
    enabled: !!strategyId,
    ...CACHE_OPTIONS_FAST,
  });

  const { data: withdrawBalanceData } = useQuery({
    queryKey: ['withdrawBalance', userId, strategyId],
    queryFn: () => TRUST_API.getWithdrawBalance({
      strategy_id: Number(strategyId),
      investor_id: userId as number
    }),
    enabled: !!userId && !!strategyId,
    ...CACHE_OPTIONS_FAST,
  });

  const [selectedMarket, setSelectedMarket] = useState<Market | null>(null);
  const [filteredMarkets, setFilteredMarkets] = useState<Market[]>([]);
  
  // Читаем tab из URL параметров, по умолчанию 'info'
  const tabParam = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState(tabParam === 'positions' ? 'positions' : 'info');
  
  // State for selected timeline
  const [selectedTimeline, setSelectedTimeline] = useState<
    keyof typeof TIMELINES_INTERVALS_SECONDS
  >(TimelineKeys.Month);

  const handleTimelineSelect = (
    timeline: keyof typeof TIMELINES_INTERVALS_SECONDS
  ) => {
    setSelectedTimeline(timeline);
  };

  const handleTabChange = (tab: string) => {
    // Проверяем, нужно ли менять таб
    if (activeTab === tab) return;
    
    // Меняем активный таб
    setActiveTab(tab);
    
    // Обновляем хеш-часть URL
    const baseHash = '#social-trade/strategy';
    const strategyId = searchParams.get('id');
    const newHash = tab === 'info' 
      ? `${baseHash}?id=${strategyId}`
      : `${baseHash}?id=${strategyId}&tab=${tab}`;
    
    // Обновляем URL без перезагрузки страницы
    window.history.replaceState({}, '', newHash);
    
    // Скроллим к табам при переключении
    setTimeout(() => {
      if (tabsContainerRef.current && mainScrollRef.current) {

        const chartContainer = document.querySelector('#chart-container');
        const offsetPosition = chartContainer?.getBoundingClientRect().height; // Добавляем отступ 200px сверху
        
        // Скроллим внутри основного контейнера
        mainScrollRef.current.scrollTo({
          top: offsetPosition,
          behavior: 'smooth'
        });
      } else {
        // Fallback: скролл к стандартной позиции с отступом
        if (mainScrollRef.current) {
          mainScrollRef.current.scrollTo({ top: 331, behavior: 'smooth' });
        }
      }
    }, 100);
  };

  const { data: markets = [] } = useQuery<Market[]>({
    queryKey: ['markets'],
    queryFn: async () => {
      const response = await fetch('https://api5.storm.tg/api/markets');
      return response.json();
    },
    refetchInterval: 15000,
    refetchOnMount: true,
  });

  // Скроллим только при первой загрузке страницы
  useEffect(() => {
    if (isFirstLoad) {
      setTimeout(() => {
        if (tabsContainerRef.current && mainScrollRef.current) {
          const chartContainer = document.querySelector('#chart-container');
          const offsetPosition = chartContainer?.getBoundingClientRect().height; //бавляем отступ 200px сверху
          
          // Скроллим внутри основного контейнера
          mainScrollRef.current.scrollTo({
            top: offsetPosition,
            behavior: 'smooth'
          });
        } else {
          // Fallback: скролл к стандартной позиции с отступом
          if (mainScrollRef.current) {
            mainScrollRef.current.scrollTo({ top: 331, behavior: 'smooth' });
          }
        }
        setIsFirstLoad(false); // Помечаем, что первая загрузка прошла
      }, 100);
    }
  }, [isFirstLoad]);

  useEffect(() => {
    if (markets.length) {
      const filteredMarkets = markets.filter(m => m.config.settlementToken === 'TON');
      setFilteredMarkets(filteredMarkets);
      
      if (selectedMarket?.name) {
        // Если есть уже выбранный маркет, ищем его в новых данных и обновляем
        const updatedMarket = filteredMarkets.find(m => m.config.name === selectedMarket.name);
        if (updatedMarket) {
          setSelectedMarket({
            name: updatedMarket.config.name, 
            config: updatedMarket.config, 
            label: updatedMarket.config.name, 
            market: updatedMarket, 
            amm: updatedMarket.amm, 
            settings: updatedMarket.settings
          });
        }
      } else {
        // Если нет выбранного маркета, устанавливаем по умолчанию TON/USD
        const defaultMarket = filteredMarkets.find(m => 
          m.config?.baseAsset === 'TON' && 
          m.config?.quoteAsset === 'USD'
        );
        if (defaultMarket) {
          setSelectedMarket({
            name: defaultMarket.config.name, 
            config: defaultMarket.config, 
            label: defaultMarket.config.name, 
            market: defaultMarket, 
            amm: defaultMarket.amm, 
            settings: defaultMarket.settings
          });
        }
      }
    }
  }, [markets]);

  const handleWithdraw = () => {
    setIsWithdrawOpen(true);
  };

  // Вычисляем, является ли текущий пользователь создателем стратегии
  const isCurrentUserCreator = useMemo(() => {
    // Проверяем, что оба ID существуют и являются числами перед сравнением
    return !!strategyData?.creator_id && !!userId && strategyData.creator_id === userId;
  }, [strategyData, userId]);

  const shouldShowStrategyChart = useMemo(() => {
    if (strategyData?.protocol === 'stonfi') {
      return false;
    }
    return isCurrentUserCreator && activeTab === 'positions';
  }, [isCurrentUserCreator, activeTab, strategyData?.protocol]);

  // Check if all critical data is loaded
  useEffect(() => {
    const allDataLoaded = !!(
      strategyData && 
      userId && 
      markets.length > 0 && 
      filteredMarkets.length > 0
    );
    
    if (allDataLoaded && !isFullyLoaded) {
      setIsFullyLoaded(true);
    }
  }, [strategyData, userId, markets, filteredMarkets, isFullyLoaded]);

  const traderFunds = (Number(strategyData?.trader_funds) ?? 0) / 1e9;
  const aum = ((Number(strategyData?.aum) ?? 0) - (Number(strategyData?.trader_funds) ?? 0)) / 1e9;
  const investorDeposit = (Number(investorStrategyData?.investment_cost ?? investorStrategyData?.total_deposit) ?? 0) / 1e9;
  const withdrawableAmountForDrawer = withdrawBalanceData 
    ? (withdrawBalanceData.total / 1e9)
    : 0;

  const liquidAmountForDrawer = withdrawBalanceData 
    ? (withdrawBalanceData.liquid / 1e9)
    : 0;

  const handleTelegramClick = () => {
    utils.openTelegramLink(strategyData?.tg_channel || '');
  };

  const isDesktop = useIsDesktop();

  // Сбрасываем overflow на десктопе при маунте (мог остаться от предыдущих страниц)
  useEffect(() => {
    if (!isDesktop) return;
    document.body.style.overflow = 'auto';
    document.documentElement.style.overflow = 'auto';
    const root = document.getElementById('root');
    if (root) { root.style.height = 'auto'; root.style.overflow = 'visible'; }
  }, [isDesktop]);

  // ── Desktop layout ──────────────────────────────────────────────────────────
  if (isDesktop) {
    return (
      <Box sx={{ background: '#060606', minHeight: 'calc(100vh - 64px)' }}>
        {/* Strategy header */}
        <Box sx={{
          maxWidth: 1280,
          margin: '0 auto',
          padding: '24px 32px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <AvatarWithPlace variant={PLACE_VARIANTS.LEADERBOARD} place={1} />
            <Box>
              <Typography sx={{ color: '#fff', fontSize: 20, fontWeight: 700 }}>
                {strategyData?.name || strategyData?.trader_name || 'Unknown Trader'}
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                {strategyData?.tg_channel && (
                  <Link component="button" onClick={handleTelegramClick}
                    sx={{ color: '#0097EA', textDecoration: 'none', display: 'flex', alignItems: 'center', fontSize: 13, borderBottom: '1px solid #0097EA' }}>
                    channel
                    <img src={telegramPng} alt="Telegram" style={{ width: 12, height: 12, marginLeft: 4 }} />
                  </Link>
                )}
                <Box sx={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <TradersIcon />
                  <Typography sx={{ fontSize: 12, color: '#9CA3AF' }}>{strategyData?.followers_amount}</Typography>
                </Box>
              </Box>
            </Box>
          </Box>
          {!!investorStrategyData && (!investorData?.is_trader || investorData.is_trader && isCurrentUserCreator) && (
            <Balance onClick={() => { setIsAddLiquidityOpen(true); if (!isConnected) connectWallet(); }}>
              <Typography sx={{ color: '#494949', fontSize: 15, fontWeight: 500 }}>
                {investorDeposit === 0 ? 'Invest' : 'Add Liquidity'}
              </Typography>
            </Balance>
          )}
        </Box>

        {/* Two-column body */}
        <Box sx={{
          maxWidth: 1280,
          margin: '0 auto',
          padding: '0 32px 48px',
          display: 'grid',
          gridTemplateColumns: '1fr 380px',
          gap: '24px',
          alignItems: 'start',
        }}>
          {/* LEFT: Chart + Tabs */}
          <Box>
            {/* Chart */}
            {!isFullyLoaded ? (
              <Box sx={{ height: 320, background: '#161616', borderRadius: '12px' }} />
            ) : (
              <Box sx={{ height: 320, borderRadius: '12px', overflow: 'hidden', background: '#161616' }}>
                {shouldShowStrategyChart ? (
                  <StrategyChart strategyId={strategyId as string} />
                ) : (
                  <div id="chart-container" style={{ height: 320 }} className="relative bg-[#161616]">
                    <ChartStrategy timeline={selectedTimeline} strategyId={strategyId as string} />
                    <div ref={tabsContainerRef}>
                      <TimelineToolbar onTimelineSelect={handleTimelineSelect} timelines={TIMELINES_STRATEGY} />
                    </div>
                  </div>
                )}
              </Box>
            )}

            {/* Positions / Assets — no tabs on desktop */}
            <Box sx={{ mt: '16px', background: '#101010', borderRadius: '12px', p: '16px' }}>
              {strategyData?.protocol === 'stonfi' ? (
                <StonFiAssetsSection positions={positionsData || []} strategyId={strategyId} isCreator={isCurrentUserCreator} />
              ) : (
                <TradeSection
                  filteredMarkets={filteredMarkets}
                  selectedMarket={selectedMarket}
                  setClosePositionData={setClosePositionData}
                  setIsAddMarginOpen={setIsAddMarginOpen}
                  setIsRemoveMarginOpen={setIsRemoveMarginOpen}
                  positions={positionsData || []}
                  orders={ordersData || []}
                  isCreator={isCurrentUserCreator}
                  protocol={strategyData?.protocol}
                />
              )}
            </Box>
          </Box>

          {/* RIGHT: Sticky info sidebar */}
          {(() => {
            const isStonFi = strategyData?.protocol?.toLowerCase() === 'stonfi';
            const tf = Number(traderFunds ?? 0);
            const followersAum = Number(aum ?? 0);
            const denominator = tf + followersAum;
            const tfPerc = denominator > 0 ? Math.round((tf / denominator) * 100) : 0;
            const followersPerc = denominator > 0 ? 100 - tfPerc : 0;
            const protocolIcon = isStonFi ? omnistonIcon : stormTradeLogo;
            const protocolAlt = isStonFi ? 'StonFi' : 'Storm Trade';

            const metricRow = (label: string, value: React.ReactNode) => (
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: '16px' }}>
                <Typography sx={{ color: '#A3A3A3', fontSize: 15 }}>{label}</Typography>
                {value}
              </Box>
            );

            return (
              <Box sx={{ position: 'sticky', top: '80px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <Box sx={{ background: '#222222', borderRadius: '10px', padding: '20px' }}>

                  {/* Capital distribution */}
                  <Typography sx={{ color: '#fff', fontSize: 15, fontWeight: 500, mb: '8px' }}>Capital distribution</Typography>
                  <Box sx={{ height: 24, borderRadius: '20px', overflow: 'hidden', display: 'flex', mb: '8px' }}>
                    <Box sx={{ width: `${tfPerc}%`, background: '#99AAB5', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: '#fff', fontWeight: 700, minWidth: 25 }}>{tfPerc}%</Box>
                    <Box sx={{ width: `${followersPerc}%`, background: '#6480FF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: '#fff', fontWeight: 700, minWidth: 25 }}>{followersPerc}%</Box>
                  </Box>
                  <Box sx={{ display: 'flex', gap: '24px', mb: '24px' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <UserIcon size={20} color="#99AAB5" />
                      <Box>
                        <Typography sx={{ color: '#fff', fontSize: 12 }}>Trader's</Typography>
                        <Typography sx={{ color: '#fff', fontSize: 10 }}>{formatNumber(tf, false, 2)} TON</Typography>
                      </Box>
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <FollowersIcon size={20} color="#6480FF" />
                      <Box>
                        <Typography sx={{ color: '#fff', fontSize: 12 }}>Followers</Typography>
                        <Typography sx={{ color: '#fff', fontSize: 10 }}>{formatNumber(followersAum, false, 2)} TON</Typography>
                      </Box>
                    </Box>
                  </Box>

                  {/* Metrics */}
                  {metricRow('Total Win Rate', <Typography sx={{ color: '#fff', fontSize: 15 }}>{Number(strategyData?.win_rate || 0).toFixed(2)}%</Typography>)}
                  {isStonFi
                    ? metricRow('Trades per week', <Typography sx={{ color: '#fff', fontSize: 15 }}>{strategyData?.trades_per_week ?? 0}</Typography>)
                    : metricRow('Trading Days', <Typography sx={{ color: '#fff', fontSize: 15 }}>{strategyData?.trading_days ?? 0}</Typography>)
                  }
                  {isStonFi && metricRow('Max drawdown', <Typography sx={{ color: '#fff', fontSize: 15 }}>{Number(strategyData?.max_drawdown || 0).toFixed(2)}%</Typography>)}
                  {metricRow('Trading protocol', <img className="rounded-[6px]" src={protocolIcon} alt={protocolAlt} width={24} height={24} />)}
                  {metricRow('Collateral', <img className="rounded-full" src={tonIcon} alt="TON" width={24} height={24} />)}

                  {/* Strategy description */}
                  <Typography sx={{ color: '#fff', fontSize: 15, fontWeight: 500, mb: '8px' }}>Strategy description</Typography>
                  <Typography sx={{ color: '#CFD1D3', fontSize: 14, lineHeight: '22px', wordBreak: 'break-word' }}>
                    {strategyData?.description || 'No description available'}
                  </Typography>
                </Box>

                {/* Action buttons */}
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {!!investorStrategyData && (!investorData?.is_trader || isCurrentUserCreator) && (
                    <button onClick={() => { setIsAddLiquidityOpen(true); if (!isConnected) connectWallet(); }}
                      style={{ width: '100%', padding: '12px', borderRadius: '10px', background: 'linear-gradient(135deg, #FFD235 0%, #FF9500 100%)', border: 'none', color: '#000', fontSize: 15, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                      {investorDeposit === 0 ? 'Invest' : 'Add Liquidity'}
                    </button>
                  )}
                  {(investorDeposit > 0 || isCurrentUserCreator) && (
                    <button onClick={handleWithdraw}
                      style={{ width: '100%', padding: '12px', borderRadius: '10px', background: '#333', border: '1px solid #444', color: '#fff', fontSize: 15, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
                      Withdraw
                    </button>
                  )}
                </Box>
              </Box>
            );
          })()}
        </Box>

        {/* Drawers work on desktop too */}
        <AddLiquidityDrawer isOpen={isAddLiquidityOpen && isConnected} onClose={() => setIsAddLiquidityOpen(false)}
          collateral={strategyData?.collateral?.toString()?.toUpperCase() || 'TON'}
          strategyAddress={strategyData?.address} strategyId={strategyId as string}
          strategyName={strategyData?.name || strategyData?.trader_name || ''} isCreator={isCurrentUserCreator} />
        <ClosePositionDrawer open={closePositionData?.isOpen || false} strategyId={strategyId as string} data={closePositionData} onClose={() => setClosePositionData(null)} />
        <AddMarginDrawer open={isAddMarginOpen} onClose={() => setIsAddMarginOpen(false)} />
        <RemoveMarginDrawer open={isRemoveMarginOpen} onClose={() => setIsRemoveMarginOpen(false)} />
        <WithdrawDrawer isOpen={isWithdrawOpen} amount={withdrawableAmountForDrawer} liquid={liquidAmountForDrawer}
          strategyId={strategyId as string} isCreator={isCurrentUserCreator} onClose={() => setIsWithdrawOpen(false)}
          strategyName={strategyData?.trader_name || ''} />
      </Box>
    );
  }

  // ── Mobile layout (original) ────────────────────────────────────────────────
  return (
    <Box 
      ref={mainScrollRef}
      sx={{
        height: '100vh', 
        background: '#222222',
        backgroundAttachment: 'scroll',
        backgroundSize: '100% 100vh',
        overflowY: 'auto' 
      }}
    >
      <UserHeader>
        <UserInfo>
          <AvatarWithPlace variant={PLACE_VARIANTS.LEADERBOARD} place={1}/>
          <Box>
            <Box className="flex items-center">
              <Typography sx={{ color: 'white' }}>{strategyData?.name || strategyData?.trader_name || 'Unknown Trader'}</Typography>
            </Box>
            <Box className="flex items-center">
              {strategyData?.tg_channel && 
                <Link 
                    component="button" 
                    onClick={handleTelegramClick} 
                    sx={{ color: '#0097EA', textDecoration: 'none', display: 'flex', alignItems: 'center', fontSize: '15px', lineHeight: '22px', borderBottom: '1px solid #0097EA' }}
                  >
                    channel
                    <Box component="span" sx={{ ml: '5px', display: 'flex', alignItems: 'center' }}>
                      <img src={telegramPng} alt="Telegram" style={{ width: '14px', height: '14px'}} />
                    </Box>
                  </Link>
              }
              <Box className="flex h-[21px] items-center" style={{ marginLeft: strategyData?.tg_channel ? '8px' : '0px' }}>
                <TradersIcon/>
                <Typography sx={{ fontSize: 12, lineHeight: '22px', whiteSpace: 'nowrap', marginLeft: '5px', color: '#9CA3AF' }}>{strategyData?.followers_amount}</Typography>
              </Box>
            </Box>

          </Box>
        </UserInfo>
        {!!investorStrategyData && (!investorData?.is_trader || investorData.is_trader && isCurrentUserCreator) && 
          <Balance onClick={() => {
            if (isConnected) {
              setIsAddLiquidityOpen(true);
            } else {
              setIsAddLiquidityOpen(true);
              connectWallet();
            }
          }}>
            <Typography sx={{ color: '#494949', fontSize: 15, lineHeight: '22px', fontWeight: 500 }}>
              {investorDeposit === 0 ? "Invest" : "Add Liquidity"}
            </Typography>
          </Balance>
        }
      </UserHeader>

      {!isFullyLoaded ? (
        <Box 
          sx={{
            height: '400px', 
            background: '#222222',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          {/* Empty loading screen for chart area */}
        </Box>
      ) : (
        <>
          {/* StrategyChart - shown only when creator and positions tab, hidden for stonfi protocol */}
          {isCurrentUserCreator && strategyData?.protocol !== 'stonfi' && (
            <Box 
              sx={{ 
                display: shouldShowStrategyChart ? 'block' : 'none',
                visibility: shouldShowStrategyChart ? 'visible' : 'hidden',
                height: '360px',
                overflow: 'hidden'
              }}
            >
              <StrategyChart strategyId={strategyId as string} />
            </Box>
          )}
          
          {/* ChartStrategy - shown when not creator or not positions tab */}
          <Box 
            sx={{ 
              display: shouldShowStrategyChart ? 'none' : 'block',
              visibility: shouldShowStrategyChart ? 'hidden' : 'visible',
              height: '360px',
              overflow: 'hidden'
            }}
          >
            <div id="chart-container" style={{ touchAction: "none", height: '360px' }} className="mt-auto relative bg-[#222222]">
              <ChartStrategy timeline={selectedTimeline} strategyId={strategyId as string} />
              <div ref={tabsContainerRef} className='mb-[0px]' data-tabs-container="true">
                <TimelineToolbar onTimelineSelect={handleTimelineSelect} timelines={TIMELINES_STRATEGY} />
              </div>
            </div>
          </Box>
        </>
      )}

      <StyledBox>
        <Box sx={{ p: 2, pt: 0, overflowY: 'auto', marginBottom: '100px', overflowX: 'hidden'}}>
          <TabsContainer>
            <TabButton 
              active={activeTab === 'positions'} 
              onClick={() => handleTabChange('positions')}
            >
              Positions
            </TabButton>
            <TabButton 
              active={activeTab === 'info'} 
              onClick={() => handleTabChange('info')}
            >
              Information
            </TabButton>
          </TabsContainer>

          {activeTab === 'info' ? (
            <InfoSection 
              tradingDays={strategyData?.trading_days || 0}
              traderFunds={traderFunds}
              aum={aum}
              totalWinRate={strategyData?.win_rate || 0}
              tradingFrequency={strategyData?.trading_frequency || 0}
              strategyDescription={strategyData?.description || "No description available"}
              onWithdraw={handleWithdraw}
              strategyId={strategyId as string}
              isCreator={isCurrentUserCreator}
              investorDeposit={investorDeposit}
              availableProfit={(Number(investorStrategyData?.available_profit) ?? 0) / 1e9} // Convert from nanoTON
              strategyData={strategyData}
              isInvestor={investorDeposit > 0 || isCurrentUserCreator}
            />
          ) : strategyData?.protocol === 'stonfi' ? (
            <StonFiAssetsSection
              positions={positionsData || []}
              strategyId={strategyId}
              isCreator={isCurrentUserCreator}
            />
          ) : (
            <TradeSection
              filteredMarkets={filteredMarkets}
              selectedMarket={selectedMarket}
              setClosePositionData={setClosePositionData}
              setIsAddMarginOpen={setIsAddMarginOpen}
              setIsRemoveMarginOpen={setIsRemoveMarginOpen}
              positions={positionsData || []}
              orders={ordersData || []}
              isCreator={isCurrentUserCreator}
              protocol={strategyData?.protocol}
            />
          )}
          </Box>
        </StyledBox>
        <AddLiquidityDrawer           
          isOpen={isAddLiquidityOpen && isConnected} 
          onClose={() => setIsAddLiquidityOpen(false)}
          collateral={strategyData?.collateral?.toString()?.toUpperCase() || "TON"}
          strategyAddress={strategyData?.address}
          strategyId={strategyId as string}
          strategyName={strategyData?.name || strategyData?.trader_name || ''}
          isCreator={isCurrentUserCreator}
        />
        <ClosePositionDrawer open={closePositionData?.isOpen || false} strategyId={strategyId as string} data={closePositionData} onClose={() => setClosePositionData(null)} />
        <AddMarginDrawer open={isAddMarginOpen} onClose={() => setIsAddMarginOpen(false)} />
        <RemoveMarginDrawer open={isRemoveMarginOpen} onClose={() => setIsRemoveMarginOpen(false)} />
        <WithdrawDrawer 
          isOpen={isWithdrawOpen} 
          amount={withdrawableAmountForDrawer}
          liquid={liquidAmountForDrawer}
          strategyId={strategyId as string} 
          isCreator={isCurrentUserCreator} 
          onClose={() => setIsWithdrawOpen(false)} 
          strategyName={strategyData?.trader_name || ''}
        />
    </Box>
  );
};
