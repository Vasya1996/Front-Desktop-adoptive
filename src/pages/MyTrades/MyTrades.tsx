import { AvatarWithPlace } from '@/components/AvatarWithPlace';
import { Box, Button, Tab, Tabs, Typography, Paper, Drawer, Select, MenuItem, SelectChangeEvent } from '@mui/material';
import { styled } from '@mui/material/styles';
import usdtIcon from '@/assets/images/usdt.png';
import { PlusWithBorder } from '@/components/icons';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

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


const StyledDrawer = styled(Drawer)({
  '& .MuiPaper-root': {
    backgroundColor: '#1C1C1E',
    borderTopLeftRadius: '30px',
    borderTopRightRadius: '30px',
    borderTop: '1px solid #FFD700',
    height: 'calc(100vh - 110px)',
    overflow: 'hidden'
  }
});

const PairSelector = styled(Select)({
  backgroundColor: 'rgba(255,255,255,0.1)',
  padding: '12px 16px',
  margin: '16px',
  borderRadius: '8px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  cursor: 'pointer'
});

const ActionButtons = styled(Box)({
  display: 'flex',
  gap: '12px',
  padding: '0 16px'
});

const LongButton = styled(Button)({
  flex: 1,
  backgroundColor: '#4CAF50',
  color: 'white',
  '&:hover': {
    backgroundColor: '#388E3C'
  }
});

const ShortButton = styled(Button)({
  flex: 1,
  backgroundColor: '#f44336',
  color: 'white',
  '&:hover': {
    backgroundColor: '#d32f2f'
  }
});

const StyledTabs = styled(Tabs)({
  '& .MuiTabs-indicator': {
    backgroundColor: '#FFD700'
  },
  '& .MuiTab-root': {
    color: '#fff',
    opacity: 0.7,
    '&.Mui-selected': {
      color: '#FFD700',
      opacity: 1
    }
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

const CreateOrderButton = styled(Button)({
  margin: '16px',
  border: '1px solid rgba(255,255,255,0.3)',
  color: '#fff',
  '&:hover': {
    border: '1px solid rgba(255,255,255,0.5)'
  }
});

const OrderCard = styled(Paper)({
  backgroundColor: 'rgba(255,255,255,0.05)',
  margin: '16px',
  padding: '16px',
  borderRadius: '8px'
});

const OrderRow = styled(Box)({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: '8px 0',
  color: 'rgba(255,255,255,0.7)'
});

interface Market {
    name: string;
    config: {
      imageLink: string;
      description: string;
    };
  }
  

export const MyTrades = () => {
    const [markets, setMarkets] = useState<Market[]>([]);
    const [selectedMarket, setSelectedMarket] = useState('');
    const navigate = useNavigate();

    useEffect(() => {
      const fetchMarkets = async () => {
        try {
          const response = await fetch('https://api5.storm.tg/api/markets');
          const data = await response.json();
          setMarkets(data);
        } catch (error) {
          console.error('Error fetching markets:', error);
        }
      };
  
      fetchMarkets();
    }, []); 

    const handleChange = (event: SelectChangeEvent<unknown>) => {
      setSelectedMarket(event.target.value as string);
    };

    const handlePositionOpen = (type: 'long' | 'short') => {
      navigate(`/social-trade/open-position?type=${type}`);
    };

    console.log(markets);


  return (
    <Box sx={{height: '100vh', background: 'linear-gradient(60deg, #494433 0%, #000 35%, #000 65%, #494433 100%)', }}>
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

      <StyledDrawer
        anchor="bottom"
        open={true}
        disableScrollLock
      >
        <Box sx={{ p: 2 }}>

        <TabsContainer>
            <TabButton>Information</TabButton>
            <TabButton active>My Trades</TabButton>
          </TabsContainer>

          <PairSelector value={selectedMarket} onChange={handleChange} displayEmpty>
            {markets.map((market, index) => (
              <MenuItem key={index} value={market.name}>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <img src={market.config.imageLink} width={24} height={24} alt={market.name} style={{ marginRight: 8 }} />
                  <Box>
                    <Typography variant="subtitle1">{market.name}</Typography>
                    <Typography variant="caption" sx={{ opacity: 0.7 }}>{market.config.description}</Typography>
                  </Box>
                </Box>
              </MenuItem>
            ))}
          </PairSelector>

          <ActionButtons>
            <LongButton onClick={() => handlePositionOpen('long')}>LONG</LongButton>
            <ShortButton onClick={() => handlePositionOpen('short')}>SHORT</ShortButton>
          </ActionButtons>

          <StyledTabs value={0}>
            <Tab label="Positions (1)" />
            <Tab label="Orders (2)" />
          </StyledTabs>

          <CreateOrderButton fullWidth>
            CREATE ORDER
          </CreateOrderButton>

          <OrderCard>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Typography>Long</Typography>
              </Box>
              <Typography sx={{ color: '#4CAF50' }}>ACTIVE</Typography>
            </Box>

            <Typography sx={{ opacity: 0.7, mb: 2 }}>Stop loss</Typography>

            <OrderRow>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <img src="/ton-logo.png" width={20} height={20} alt="TON" style={{ marginRight: 8 }} />
                <Typography>TON/USD</Typography>
              </Box>
              <Typography>0.186305 TON</Typography>
            </OrderRow>

            <OrderRow>
              <Typography>Trigger price:</Typography>
              <Typography>2.68414</Typography>
            </OrderRow>

            <OrderRow>
              <Typography>Margin in:</Typography>
              <Typography>USDT</Typography>
            </OrderRow>

            <OrderRow>
              <Typography>Date:</Typography>
              <Typography>15.11.2024, 15:17:31</Typography>
            </OrderRow>

            <Button 
              fullWidth 
              variant="outlined"
              sx={{ 
                mt: 2,
                color: '#f44336',
                borderColor: '#f44336',
                '&:hover': {
                  borderColor: '#d32f2f'
                }
              }}
            >
              CANCEL
            </Button>
          </OrderCard>
        </Box>
      </StyledDrawer>
    </Box>
  );
};
