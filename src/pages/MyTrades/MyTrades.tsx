/* eslint-disable @typescript-eslint/no-explicit-any */
import { AvatarWithPlace } from '@/components/AvatarWithPlace';
import { Box, Button, Typography, Select, MenuItem, SelectChangeEvent } from '@mui/material';
import { styled } from '@mui/material/styles';
import { IoIosArrowDown, PlusWithBorder } from '@/components/icons';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CACHE_OPTIONS_FAST } from '@/constants';
import { CountIndicator, PositionCard, OrderCard, ClosePositionDrawer, AddMarginDrawer, RemoveMarginDrawer } from './components';
import tonIcon from '@/assets/images/ton.png';
import usdtIcon from '@/assets/images/usdt.png';


const UserHeader = styled(Box)({
  padding: '12px 16px',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  background: 'linear-gradient(90deg, #494433 0%, #33332E 50%, #2E2E2E 100%)',
});

const UserInfo = styled(Box)({
  display: 'flex',
  alignItems: 'center',
  gap: '8px'
});

const Balance = styled(Box)({
  display: 'flex',
  alignItems: 'center',
  gap: '4px',
  padding: '4px 12px',
  borderRadius: '20px',
  border: '1px solid #FFD700',
  color: '#FFD700'
});


const StyledBox = styled(Box)({
  backgroundColor: '#1C1C1E',
  borderTopLeftRadius: '30px',
  borderTopRightRadius: '30px',
  borderTop: '1px solid #FFD700',
  height: 'calc(100vh - 110px)',
  overflowY: 'auto'
});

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
  }
});

const ActionButtons = styled(Box)({
  display: 'flex',
  gap: '5px',
  marginBottom: '30px',
});

const LongButton = styled(Button)({
  flex: 1,
  height: '49px',
  backgroundColor: '#4CAF50',
  color: 'white',
  borderRadius: '10px',
  '&:hover': {
    backgroundColor: '#388E3C'
  }
});

const ShortButton = styled(Button)({
  flex: 1,
  height: '49px',
  backgroundColor: '#f44336',
  color: 'white',
  borderRadius: '10px',
  '&:hover': {
    backgroundColor: '#d32f2f'
  }
});

const TabsContainer = styled(Box)({
    display: 'flex',
    justifyContent: 'center',
    gap: '24px',
    position: 'relative',
    padding: '12px 0',
    '&:after': {
      content: '""',
      position: 'absolute',
      bottom: 11,
      left: 0,
      right: 0,
      height: '2px',
      background: '#FFD700',
      opacity: 0.3
    }
  });
  
  const TabButton = styled(Typography)(({ active }: { active?: boolean }) => ({
    color: active ? '#FFD700' : '#FFFFFF',
    opacity: active ? 1 : 0.7,
    position: 'relative',
    display: 'inline-block',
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

interface Market {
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
    };
    market?: any;
  }
  

export const MyTrades = () => {
  const navigate = useNavigate();

    const [selectedMarket, setSelectedMarket] = useState<Market | null>(null);
    const [filteredMarkets, setFilteredMarkets] = useState<Market[]>([]);
    const [activeTab, setActiveTab] = useState('positions');
    const [isClosePositionOpen, setIsClosePositionOpen] = useState(false);
    const [isAddMarginOpen, setIsAddMarginOpen] = useState(false);
    const [isRemoveMarginOpen, setIsRemoveMarginOpen] = useState(false);
    const { data: markets = [] } = useQuery<Market[]>({
      queryKey: ['markets'],
      queryFn: async () => {
        const response = await fetch('https://api5.storm.tg/api/markets');
        return response.json();
      },
      ...CACHE_OPTIONS_FAST
    });

    useEffect(() => {
      if (markets.length) {
        const filteredMarkets = markets.filter(m => m.config.settlementToken === 'USD');
        const market = filteredMarkets.find(m => 
          m.config?.baseAsset === 'TON' && 
          m.config?.quoteAsset === 'USD'
        );
        setFilteredMarkets(filteredMarkets);
      
        if(market) {
          setSelectedMarket({name: market.config.ticker, config: market.config, label: market.config.ticker, market: market});
        }
      }
    }, [markets]);

    const handleChange = (event: SelectChangeEvent<unknown>) => {
      const marketName = event.target.value as string;
      const selected = filteredMarkets.find(market => market.config.ticker === marketName);
      console.log('--selected',selected, '--marketName',marketName)
      if(selected) {
        setSelectedMarket({name: selected.config.ticker, config: selected.config, label: selected.config.ticker, market: selected});
      }
    };

    const handlePositionOpen = (type: 'long' | 'short') => {
      navigate(`/social-trade/open-position?type=${type}`, {
        state: {
          market: selectedMarket?.market
        }
      });
    };


  return (
    <Box sx={{height: '100vh', background: 'linear-gradient(60deg, #494433 0%, #000 35%, #000 65%, #494433 100%)', overflowY: 'auto' }}>
      <UserHeader>
        <UserInfo>
          <AvatarWithPlace place={1}/>
          <Typography sx={{ color: 'white' }}>voxdecaelo</Typography>
        </UserInfo>
        <Balance>
          <PlusWithBorder />
          <Typography>4,437.13</Typography>
          <img src={usdtIcon} alt="Diamond" style={{ width: 16, height: 16 }} />
        </Balance>
      </UserHeader>

      <StyledBox>
        <Box sx={{ p: 2, overflowY: 'auto', marginBottom: '50px'}}>

        <TabsContainer>
            <TabButton>Information</TabButton>
            <TabButton active>My Trades</TabButton>
          </TabsContainer>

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
            {filteredMarkets.map((market) => (
              <MenuItem key={market.config.address} value={market.config.ticker}>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <img 
                    src={market.config.imageLink} 
                    width={29} 
                    height={29} 
                    alt={market.config.ticker} 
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
                      {market.config.ticker}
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

          <TradeTabsWrapper>
            <Box sx={{ display: 'flex', alignItems: 'center', border: '1px solid #4B5563', flex: 1, borderTopLeftRadius: '5px', borderBottomLeftRadius: '5px'}}>
              <TradeTab active={activeTab === 'positions'} onClick={() => setActiveTab('positions')}>
                Positions
                <CountIndicator count={1} />
              </TradeTab>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', border: '1px solid #4B5563', flex: 1, borderTopRightRadius: '5px', borderBottomRightRadius: '5px'}}>
              <TradeTab active={activeTab === 'orders'} onClick={() => setActiveTab('orders')}>
                Orders
                <CountIndicator count={1} />
              </TradeTab>
            </Box>
          </TradeTabsWrapper>

          {/* <CreateOrderButton fullWidth>
            CREATE ORDER
          </CreateOrderButton> */}
          {activeTab === 'orders' ? (
            <OrderCard
            type='Long'
            status='ACTIVE'
            pair={{name: 'TON/USD', collateral: 'USDT', icons: {first: tonIcon, second: usdtIcon}}}
            amount='1000'
            triggerPrice='2.45'
            marginIn='1000'
            date='12.03.2024 12:45' />
          ) : (
            <PositionCard
              type="Long"
              profit={{ amount: -0.1, percentage: "-10.48%" }}
              pair={{
                name: "TON/USD",
                icons: {
                  first: tonIcon,
                  second: usdtIcon
                }
              }}
              amount="0.186305 TON"
              entryPrice="5.36165"
              estLiqPrice="0.026866"
              unrealizedPnL={{ amount: -0.05, percentage: -4.89 }}
              realizedPnL={{ amount: -0.06, percentage: -5.52 }}
              margin="1.00 USDT"
              leverage="x1"
              onClosePosition={() => setIsClosePositionOpen(true)}
              onAddMargin={() => setIsAddMarginOpen(true)}
              onRemoveMargin={() => setIsRemoveMarginOpen(true)}
            />
          )}
        </Box>
      </StyledBox>
      <ClosePositionDrawer open={isClosePositionOpen} onClose={() => setIsClosePositionOpen(false)} />
      <AddMarginDrawer open={isAddMarginOpen} onClose={() => setIsAddMarginOpen(false)} />
      <RemoveMarginDrawer open={isRemoveMarginOpen} onClose={() => setIsRemoveMarginOpen(false)} />
    </Box>
  );
};
