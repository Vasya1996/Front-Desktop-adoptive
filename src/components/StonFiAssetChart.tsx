import React, { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import { Box, Typography, TextField, InputAdornment, Menu, Button, ToggleButtonGroup, ToggleButton, IconButton } from '@mui/material';
import { styled } from '@mui/material/styles';
import copy from 'clipboard-copy';
import { postEvent } from '@telegram-apps/sdk';
import { IoIosArrowDown, SearchIcon, FaRegCopy } from '@/components/icons';
import { useQuery } from '@tanstack/react-query';
import { TradingViewChart } from '@/components/TradingViewChart';
import { ORACLE_API } from '@/api/oracleApi';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { useTonAddress } from '@tonconnect/ui-react';
import { TRUST_API } from '@/api/trustApi';
import { CACHE_OPTIONS_FAST } from '@/constants';
import { formatNumber, formatPrice } from '@/utils';
import tonIcon from '@/assets/images/ton.png';
import toast from 'react-hot-toast';

interface Token {
  id: string;
  symbol: string;
  name: string;
  icon: string;
  address: string;
}

const MOCK_TOKENS: Token[] = [
  {
    id: '1',
    symbol: 'TON',
    name: 'Toncoin',
    icon: 'https://static.storm.tg/ton.png',
    address: 'EQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c'
  },
  {
    id: '2',
    symbol: 'REDO',
    name: 'Redo',
    icon: 'https://static.storm.tg/redo.png',
    address: 'EQD0vdSA_NedR9uvbgN9EikRX-suesDxGeFg69XQMavfLqIo'
  },
  {
    id: '3',
    symbol: 'USDT',
    name: 'Tether USD',
    icon: 'https://static.storm.tg/usdt.png',
    address: 'EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs'
  },
  {
    id: '4',
    symbol: 'USDC',
    name: 'USD Coin',
    icon: 'https://static.storm.tg/usdc.png',
    address: 'EQBynBO23ywHy_CgarY9NK9FTz0yDsG82fqJlR8kYETiu5A4'
  },
  {
    id: '5',
    symbol: 'JUSDT',
    name: 'JetTon USDT',
    icon: 'https://static.storm.tg/jusdt.png',
    address: 'EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs'
  },
  {
    id: '6',
    symbol: 'JUSDC',
    name: 'JetTon USDC',
    icon: 'https://static.storm.tg/jusdc.png',
    address: 'EQBynBO23ywHy_CgarY9NK9FTz0yDsG82fqJlR8kYETiu5A4'
  },
  {
    id: '7',
    symbol: 'PUMP',
    name: 'Pump Fun',
    icon: 'https://static.storm.tg/c1f7557d63ddfc05f5d5cb09424e3ff6.png',
    address: 'EQD0vdSA_NedR9uvbgN9EikRX-suesDxGeFg69XQMavfLqIo'
  },
  {
    id: '8',
    symbol: 'NOT',
    name: 'Notcoin',
    icon: 'https://static.storm.tg/not.png',
    address: 'EQD0vdSA_NedR9uvbgN9EikRX-suesDxGeFg69XQMavfLqIo'
  },
  {
    id: '9',
    symbol: 'STON',
    name: 'STON',
    icon: 'https://static.storm.tg/ston.png',
    address: 'EQD0vdSA_NedR9uvbgN9EikRX-suesDxGeFg69XQMavfLqIo'
  },
  {
    id: '10',
    symbol: 'BTC',
    name: 'Bitcoin',
    icon: 'https://static.storm.tg/btc.png',
    address: 'EQD0vdSA_NedR9uvbgN9EikRX-suesDxGeFg69XQMavfLqIo'
  },
  {
    id: '11',
    symbol: 'ETH',
    name: 'Ethereum',
    icon: 'https://static.storm.tg/eth.png',
    address: 'EQD0vdSA_NedR9uvbgN9EikRX-suesDxGeFg69XQMavfLqIo'
  },
  {
    id: '12',
    symbol: 'DOGE',
    name: 'Dogecoin',
    icon: 'https://static.storm.tg/doge.png',
    address: 'EQD0vdSA_NedR9uvbgN9EikRX-suesDxGeFg69XQMavfLqIo'
  }
];

const CustomSelectorInput = styled(TextField)(({ open }: { open?: boolean }) => ({
  backgroundColor: '#454545',
  borderRadius: open ? '8px 8px 0 0' : '8px',
  marginBottom: 0,
  '& .MuiOutlinedInput-root': {
    backgroundColor: '#454545',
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

const StyledToggleButtonGroup = styled(ToggleButtonGroup)({
  width: '100%',
  background: '#2A2A2A',
  borderRadius: '12px',
  border: 'none',
  height: '43px',
  marginBottom: '24px',
  marginTop: '20px',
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
  height: '43px',
  fontSize: '16px',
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

const ActionButtonsContainer = styled(Box)({
  display: 'flex',
  alignItems: 'center',
  gap: '12px',
  marginBottom: '24px',
  marginTop: '20px',
});

const AmountInput = styled(TextField)({
  '& .MuiOutlinedInput-root': {
    backgroundColor: '#222222',
    borderRadius: '15px',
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
    fontSize: '16px',
    padding: '12px 16px',
    '&[type=number]': {
      MozAppearance: 'textfield',
    },
    '&[type=number]::-webkit-outer-spin-button': {
      WebkitAppearance: 'none',
      margin: 0,
    },
    '&[type=number]::-webkit-inner-spin-button': {
      WebkitAppearance: 'none',
      margin: 0,
    },
  },
});

const SubmitButton = styled(Button)({
  width: '100%',
  height: '43px',
  backgroundColor: '#454545',
  color: '#fff',
  borderRadius: '15px',
  textTransform: 'none',
  fontSize: '16px',
  fontWeight: 600,
  marginTop: '16px',
  '&:hover': {
    backgroundColor: '#555555',
  },
});

export const SpotChart: React.FC = () => {
  const { tokenSymbol } = useParams<{ tokenSymbol: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const searchParams = new URLSearchParams(location.search);
  const userFriendlyAddress = useTonAddress();
  const [selectedToken, setSelectedToken] = useState<Token | null>(() => {
    if (tokenSymbol) {
      return MOCK_TOKENS.find(t => t.symbol.toLowerCase() === tokenSymbol.toLowerCase()) || null;
    }
    return null;
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [inputDisplayValue, setInputDisplayValue] = useState(selectedToken?.symbol.toUpperCase() || '');
  const [tradeType, setTradeType] = useState<'buy' | 'sell'>('buy');
  const [amount, setAmount] = useState('');
  const [simulationData, setSimulationData] = useState<any>(null);
  const [slippage] = useState(1);
  const [customSlippage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const anchorRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const amountInputRef = useRef<HTMLInputElement>(null);
  const amountInputContainerRef = useRef<HTMLDivElement>(null);

  const handleAmountInputFocus = useCallback(() => {
    if (!amountInputRef.current) return;
    
    const scrollToInput = () => {
      const input = amountInputRef.current;
      if (!input) return;
      
      const scrollContainer = document.getElementById('chart-container');
      const visualViewport = window.visualViewport;
      
      const viewportHeight = visualViewport ? visualViewport.height : window.innerHeight;
      const keyboardHeight = visualViewport 
        ? (window.innerHeight - visualViewport.height) 
        : viewportHeight * 0.4;
      const availableHeight = viewportHeight - keyboardHeight;
      
      if (scrollContainer) {
        const inputRect = input.getBoundingClientRect();
        const containerRect = scrollContainer.getBoundingClientRect();
        
        if (inputRect.bottom > availableHeight || inputRect.top < containerRect.top) {
          const inputTopRelative = inputRect.top - containerRect.top + scrollContainer.scrollTop;
          const targetScroll = inputTopRelative - (availableHeight / 3);
          
          scrollContainer.scrollTo({
            top: Math.max(0, targetScroll),
            behavior: 'smooth',
          });
        }
      } else {
        input.scrollIntoView({ 
          behavior: 'smooth', 
          block: 'center',
          inline: 'nearest'
        });
      }
    };
    
    requestAnimationFrame(() => {
      setTimeout(scrollToInput, 150);
      setTimeout(scrollToInput, 400);
    });
    
    if (window.visualViewport) {
      const handleResize = () => {
        setTimeout(scrollToInput, 50);
      };
      window.visualViewport.addEventListener('resize', handleResize);
      setTimeout(() => {
        window.visualViewport?.removeEventListener('resize', handleResize);
      }, 1000);
    }
  }, []);

  React.useEffect(() => {
    if (tokenSymbol && !selectedToken) {
      const token = MOCK_TOKENS.find(t => t.symbol.toLowerCase() === tokenSymbol.toLowerCase());
      if (token) {
        setSelectedToken(token);
        setInputDisplayValue(token.symbol.toUpperCase());
      }
    }
  }, [tokenSymbol, selectedToken]);

  const { data: tokenPriceData } = useQuery<number>({
    queryKey: ['oraclePrice', selectedToken?.symbol],
    queryFn: () => ORACLE_API.getAssetPrice(selectedToken?.symbol || 'TON'),
    enabled: !!selectedToken,
    staleTime: 3 * 60 * 1000,
    refetchInterval: 3 * 60 * 1000,
    refetchOnWindowFocus: true,
  });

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

  const filteredTokens = useMemo(() => {
    if (!searchTerm.trim()) {
      return MOCK_TOKENS;
    }
    
    return MOCK_TOKENS.filter(token => 
      token.symbol.toLowerCase().includes(searchTerm.toLowerCase()) ||
      token.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      token.address.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [searchTerm]);

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setSearchTerm(value);
    setInputDisplayValue(value);
  };

  const handleInputFocus = () => {
    setIsDropdownOpen(true);
    setAnchorEl(anchorRef.current);
  };

  const handleInputClick = () => {
    setIsDropdownOpen(true);
    setAnchorEl(anchorRef.current);
  };

  const handleArrowClick = () => {
    setIsDropdownOpen(!isDropdownOpen);
    setAnchorEl(isDropdownOpen ? null : anchorRef.current);
  };

  const handleTokenSelect = (token: Token) => {
    setSelectedToken(token);
    setInputDisplayValue(token.symbol.toUpperCase());
    setSearchTerm('');
    setIsDropdownOpen(false);
    setAnchorEl(null);
    // Update URL with token name in lowercase
    navigate(`/spot?token=${token.symbol.toLowerCase()}`, { replace: true });
  };

  const copyToClipboard = (text: string) => {
    copy(text);
    postEvent("web_app_trigger_haptic_feedback", {
      type: "impact",
      impact_style: "medium",
    });
  };

  const shortenAddress = (
    address: string,
    startLength: number = 4,
    endLength: number = 4
  ): string => {
    if (address.length <= startLength + endLength) return address;
    const start = address.substring(0, startLength);
    const end = address.substring(address.length - endLength);
    return `${start}...${end}`;
  };

  // Mock data for token prices, volumes, and 24h changes
  const getTokenMarketData = (tokenSymbol: string) => {
    const mockData: Record<string, { price: number; priceChange24h: number; volume: number; volumeChange24h: number }> = {
      'TON': { price: 2.5, priceChange24h: 1.23, volume: 1000000, volumeChange24h: 5.67 },
      'REDO': { price: 0.15, priceChange24h: -2.88, volume: 26850, volumeChange24h: 120.67 },
      'USDT': { price: 1.0, priceChange24h: 0.01, volume: 5000000, volumeChange24h: 2.34 },
      'USDC': { price: 1.0, priceChange24h: 0.02, volume: 3000000, volumeChange24h: 1.56 },
      'JUSDT': { price: 1.0, priceChange24h: 0.01, volume: 2000000, volumeChange24h: 3.45 },
      'JUSDC': { price: 1.0, priceChange24h: 0.02, volume: 1500000, volumeChange24h: 2.78 },
      'PUMP': { price: 0.05, priceChange24h: -5.12, volume: 50000, volumeChange24h: -15.23 },
      'NOT': { price: 0.008, priceChange24h: 3.45, volume: 800000, volumeChange24h: 8.90 },
      'STON': { price: 0.12, priceChange24h: -1.23, volume: 120000, volumeChange24h: 4.56 },
      'BTC': { price: 45000, priceChange24h: 2.34, volume: 50000000, volumeChange24h: 6.78 },
      'ETH': { price: 2800, priceChange24h: 1.89, volume: 30000000, volumeChange24h: 5.12 },
      'DOGE': { price: 0.08, priceChange24h: -3.21, volume: 500000, volumeChange24h: -8.45 },
    };
    return mockData[tokenSymbol.toUpperCase()] || { price: 0, priceChange24h: 0, volume: 0, volumeChange24h: 0 };
  };

  const tokenPrice = tokenPriceData ?? 0;

  const amountNumber = useMemo(() => {
    const num = parseFloat(amount);
    return isNaN(num) ? 0 : num;
  }, [amount]);

  const toNano = (amount: number, decimals: number = 9): string => {
    return (amount * Math.pow(10, decimals)).toFixed(0);
  };

  const fromNano = (amount: string, decimals: number = 9): number => {
    return parseInt(amount) / Math.pow(10, decimals);
  };

  const getTokenDecimals = (token: Token | null): number => {
    if (!token) return 9;
    if (token.symbol.toUpperCase() === 'USDT' || token.symbol.toUpperCase() === 'USDC') {
      return 6;
    }
    return 9;
  };

  const getOfferAddress = (): string => {
    if (tradeType === 'buy') {
      return 'native';
    }
    return selectedToken?.address || 'native';
  };

  const getAskAddress = (): string => {
    if (tradeType === 'buy') {
      return selectedToken?.address || 'native';
    }
    return 'native';
  };

  const handleSimulate = useCallback(async () => {
    if (!selectedToken || !amountNumber || amountNumber <= 0) {
      setSimulationData(null);
      return;
    }

    const strategyId = 
      (location.state as { strategyId?: string } | null)?.strategyId ||
      searchParams.get('strategyId') ||
      null;
    
    if (!strategyId) {
      console.warn('Strategy ID not found. Cannot simulate swap. Check location.state or URL query params.');
      return;
    }

    try {
      const offerAddress = getOfferAddress();
      const askAddress = getAskAddress();
      const decimals = tradeType === 'buy' ? 9 : getTokenDecimals(selectedToken);
      const offerAmount = toNano(amountNumber, decimals);

      console.log('Simulating swap:', { strategyId, offerAddress, askAddress, offerAmount, tradeType });

      const result = await TRUST_API.simulateSwap(strategyId, {
        offer_address: offerAddress,
        ask_address: askAddress,
        offer_amount: offerAmount
      });

      console.log('Simulation result:', result);

      if (result.success) {
        setSimulationData(result);
      } else {
        console.error('Simulation failed:', result.error);
        setSimulationData(null);
      }
    } catch (error: any) {
      console.error('Failed to simulate swap:', error);
      setSimulationData(null);
    }
  }, [selectedToken, amountNumber, tradeType, location.state, location.search]);

  useEffect(() => {
    if (amountNumber > 0 && selectedToken && !isLoading) {
      const timeoutId = setTimeout(() => {
        handleSimulate();
      }, 500);
      return () => clearTimeout(timeoutId);
    } else {
      setSimulationData(null);
    }
  }, [amountNumber, selectedToken, tradeType, slippage, customSlippage, isLoading, handleSimulate]);

  const minReceive = useMemo(() => {
    if (!simulationData?.min_ask_units) return 0;
    const decimals = tradeType === 'buy' ? getTokenDecimals(selectedToken) : 9;
    return fromNano(simulationData.min_ask_units, decimals);
  }, [simulationData, tradeType, selectedToken]);

  const valueUsd = useMemo(() => {
    if (!simulationData?.ask_units || !tokenPrice) return 0;
    const decimals = tradeType === 'buy' ? getTokenDecimals(selectedToken) : 9;
    const amount = fromNano(simulationData.ask_units, decimals);
    return amount * tokenPrice;
  }, [simulationData, tokenPrice, tradeType, selectedToken]);

  const hasInsufficientBalance = amountNumber > tonBalance;
  const hasInsufficientFee = tonBalance < 0.25;
  const isButtonDisabled = !selectedToken || amountNumber <= 0 || hasInsufficientBalance || hasInsufficientFee || isLoading;

  return (
    <Box sx={{ minHeight: '100vh', backgroundColor: '#222222' }}>
      <div id="chart-container" className="mt-auto relative p-[16px] pb-[16px] bg-[#222222] h-[100vh] overflow-y-auto">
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
            startAdornment: selectedToken ? (
              <InputAdornment position="start">
                <img
                  src={selectedToken.icon}
                  width={24}
                  height={24}
                  alt={selectedToken.symbol}
                  style={{ marginRight: 8, borderRadius: '50%' }}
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
          <Box sx={{ 
            flex: 1, 
            overflow: 'auto',
            maxHeight: 'calc(400px - 60px)',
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
            {filteredTokens.length === 0 ? (
              <Box sx={{ padding: '16px', textAlign: 'center' }}>
                <Typography sx={{ color: '#A3A3A3' }}>
                  No tokens found
                </Typography>
              </Box>
            ) : (
              filteredTokens.map((token) => {
                const marketData = getTokenMarketData(token.symbol);
                const isPricePositive = marketData.priceChange24h >= 0;
                const isVolumePositive = marketData.volumeChange24h >= 0;
                
                return (
                  <Box
                    key={token.id}
                    onClick={() => handleTokenSelect(token)}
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
                        src={tonIcon}
                        width={30}
                        height={30}
                        alt={token.symbol}
                        style={{ borderRadius: '50%' }}
                      />
                    </Box>
                    <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Box sx={{ flex: 1 }}>
                        <Typography
                          sx={{
                            fontSize: '15px',
                            lineHeight: '18px',
                            color: '#FFFFFF',
                            fontWeight: 600,
                          }}
                        >
                          {token.symbol.toUpperCase()}
                        </Typography>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Typography
                            sx={{
                              fontSize: '12px',
                              fontWeight: 400,
                              color: '#A3A3A3'
                            }}
                          >
                            {shortenAddress(token.address)}
                          </Typography>
                          <IconButton
                            onClick={(e) => {
                              e.stopPropagation();
                              copyToClipboard(token.address);
                            }}
                            sx={{
                              padding: '2px',
                              color: '#A3A3A3',
                              '&:hover': {
                                backgroundColor: 'transparent',
                                color: '#fff',
                              }
                            }}
                          >
                            <FaRegCopy size={12} />
                          </IconButton>
                        </Box>
                      </Box>
                      <Box sx={{ textAlign: 'right', marginLeft: '16px' }}>
                        <Box sx={{ height: '16px', display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }} >
                          <Typography
                            component="span"
                            sx={{
                              fontFamily: 'Roboto',
                              fontSize: '12px',
                              lineHeight: '15px',
                              letterSpacing: '0%',
                              color: '#FFFFFF',
                              fontWeight: 300
                            }}
                          >
                            <span style={{ color: '#A3A3A3', }}>Price:</span> ${formatNumber(marketData.price, true, 6)}
                          </Typography>
                          <Typography
                            component="span"
                            sx={{
                              fontFamily: 'Roboto',
                              fontSize: '12px',
                              letterSpacing: '0%',
                              lineHeight: '15px',
                              color: isPricePositive ? '#00B92D' : '#FF3333',
                              fontWeight: 300,
                              marginLeft: '4px'
                            }}
                          >
                            {isPricePositive ? '+' : ''}{formatNumber(marketData.priceChange24h, false)}% <span style={{ color: '#A3A3A3', }}>24h</span>
                          </Typography>
                        </Box>
                        <Box>
                          <Typography
                            component="span"
                            sx={{
                              fontFamily: 'Roboto',
                              fontSize: '12px',
                              lineHeight: '15px',
                              height: '15px',
                              letterSpacing: '0%',
                              color: '#FFFFFF',
                              fontWeight: 300
                            }}
                          >
                            <span style={{ color: '#A3A3A3', }}>Vol:</span> ${formatNumber(marketData.volume, true, 2)}
                          </Typography>
                          <Typography
                            component="span"
                            sx={{
                              fontFamily: 'Roboto',
                              fontSize: '12px',
                              lineHeight: '100%',
                              letterSpacing: '0%',
                              color: isVolumePositive ? '#00B92D' : '#FF3333',
                              fontWeight: 300,
                              marginLeft: '4px'
                            }}
                          >
                            {isVolumePositive ? '+' : ''}{formatNumber(marketData.volumeChange24h, false)}% <span style={{ color: '#A3A3A3', }}>24h</span>
                          </Typography>
                        </Box>
                      </Box>
                    </Box>
                  </Box>
                );
              })
            )}
          </Box>
        </Menu>
      </Box>

      <Box sx={{ marginBottom: '16px' }}>
        {selectedToken ? (
          <TradingViewChart 
            symbol={selectedToken.symbol} 
            height={307}
            marketData={{
              price: tokenPrice || 0,
              volume: 0,
              funding: 0,
              nextFundingTime: 0
            }}
          />
        ) : (
          <Box 
            sx={{ 
              height: 307, 
              backgroundColor: '#1a1a1a',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Typography sx={{ color: '#A3A3A3' }}>Select a token to view chart</Typography>
          </Box>
        )}
      </Box>

      <ActionButtonsContainer>
        <StyledToggleButtonGroup
          exclusive
          value={tradeType}
          onChange={(_, newValue) => {
            if (newValue !== null) {
              setTradeType(newValue);
            }
          }}
        >
          <StyledToggleButton value="buy">
            Buy
          </StyledToggleButton>
          <StyledToggleButton value="sell">
            Sell
          </StyledToggleButton>
        </StyledToggleButtonGroup>
        <IconButton
          sx={{
            width: '43px',
            height: '43px',
            backgroundColor: '#2A2A2A',
            borderRadius: '12px',
            border: '1px solid #454545',
            color: '#fff',
            '&:hover': {
              backgroundColor: '#363636',
            },
          }}
          onClick={() => {
            console.log('Settings clicked');
          }}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="3" />
            <path d="M12 1v6m0 6v6M5.64 5.64l4.24 4.24m4.24 4.24l4.24 4.24M1 12h6m6 0h6M5.64 18.36l4.24-4.24m4.24-4.24l4.24-4.24" />
          </svg>
        </IconButton>
      </ActionButtonsContainer>

      <Box ref={amountInputContainerRef} sx={{ marginBottom: '16px' }}>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px', marginBottom: '8px' }}>
          Amount
        </Typography>
        <AmountInput
          inputRef={amountInputRef}
          type="text"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          onFocus={handleAmountInputFocus}
          placeholder="0"
          fullWidth
          inputProps={{
            inputMode: 'numeric',
            pattern: '[0-9]*',
          }}
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <Typography sx={{ color: '#fff', fontSize: '15px', marginRight: '16px' }}>
                  TON
                </Typography>
              </InputAdornment>
            ),
          }}
        />
        <Box sx={{ display: 'flex', justifyContent: hasInsufficientBalance ? 'space-between' : 'flex-end', alignItems: 'center', marginTop: '8px' }}>
          {hasInsufficientBalance && (
            <Typography sx={{ color: '#FF4444', fontSize: '12px' }}>
              Insufficient balance — change the amount
            </Typography>
          )}
          <Typography sx={{ color: '#A3A3A3', fontSize: '12px' }}>
            On balance {formatNumber(tonBalance)} TON
          </Typography>
        </Box>
      </Box>

      {amountNumber > 0 && (
        <Box sx={{ marginBottom: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography sx={{ color: '#A3A3A3', fontSize: '15px', fontFamily: 'Roboto', fontWeight: 400 }}>
              Min. receive
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <Typography sx={{ color: '#FFFFFF', fontSize: '15px', fontFamily: 'Roboto', fontWeight: 400 }}>
                {simulationData ? formatNumber(minReceive, false, 6) : '0'}
              </Typography>
              <img src={tonIcon} alt="TON" width={18} height={18} style={{ borderRadius: '50%' }} />
            </Box>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography sx={{ color: '#A3A3A3', fontSize: '15px', fontFamily: 'Roboto', fontWeight: 400 }}>
              Value
            </Typography>
            <Typography sx={{ color: '#FFFFFF', fontSize: '15px', fontFamily: 'Roboto', fontWeight: 400 }}>
              ${formatNumber(valueUsd, true, 2)}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography sx={{ color: '#A3A3A3', fontSize: '15px', fontFamily: 'Roboto', fontWeight: 400 }}>
              Slippage
            </Typography>
            <Typography sx={{ color: '#FFFFFF', fontSize: '15px', fontFamily: 'Roboto', fontWeight: 400 }}>
              {customSlippage ? `${customSlippage}%` : `${slippage}%`}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography sx={{ color: '#A3A3A3', fontSize: '15px', fontFamily: 'Roboto', fontWeight: 400 }}>
              Fee
            </Typography>
            <Typography sx={{ color: '#FFFFFF', fontSize: '15px', fontFamily: 'Roboto', fontWeight: 400 }}>
              ~ 0,25 TON
            </Typography>
          </Box>
          {hasInsufficientFee && (
            <Typography sx={{ color: '#FF4444', fontSize: '12px', marginTop: '-8px' }}>
              Not enough funds — you need 0.25 TON to pay the fee
            </Typography>
          )}
        </Box>
      )}

      <SubmitButton 
        onClick={async () => {
          if (!selectedToken || !amountNumber || amountNumber <= 0) {
            toast.error('Please enter a valid amount');
            return;
          }

          const strategyId = 
            (location.state as { strategyId?: string } | null)?.strategyId ||
            searchParams.get('strategyId') ||
            null;
          
          if (!strategyId) {
            toast.error('Strategy ID is required for swap');
            return;
          }

          setIsLoading(true);

          try {
            const offerAddress = getOfferAddress();
            const askAddress = getAskAddress();
            const decimals = tradeType === 'buy' ? 9 : getTokenDecimals(selectedToken);
            const offerAmount = toNano(amountNumber, decimals);
            const slippageTolerance = customSlippage 
              ? (parseFloat(customSlippage) / 100).toFixed(4)
              : (slippage / 100).toFixed(4);

            const result = await TRUST_API.executeSwap(strategyId, {
              offer_address: offerAddress,
              ask_address: askAddress,
              offer_amount: offerAmount,
              slippage_tolerance: slippageTolerance
            });

            if (result.success) {
              if (result.deal_id) {
                const getSuccessMessage = (txHash: string | undefined) => {
                  const tokenFrom = tradeType === 'buy' ? 'TON' : (selectedToken?.symbol.toUpperCase() || 'TON');
                  const tokenTo = tradeType === 'buy' ? (selectedToken?.symbol.toUpperCase() || 'TOKEN') : 'TON';
                  const amountFrom = formatPrice(amountNumber);
                  
                  let amountTo = '0';
                  if (simulationData?.ask_units) {
                    const decimals = tradeType === 'buy' ? getTokenDecimals(selectedToken) : 9;
                    const askUnitsStr = typeof simulationData.ask_units === 'string' 
                      ? simulationData.ask_units 
                      : String(simulationData.ask_units);
                    const amountToNumber = fromNano(askUnitsStr, decimals);
                    amountTo = formatPrice(amountToNumber);
                  }

                  const action = tradeType === 'buy' ? 'Bought' : 'Sold';
                  const message = tradeType === 'buy' 
                    ? `${action} ${amountTo} ${tokenTo} for ${amountFrom} ${tokenFrom}`
                    : `${action} ${amountFrom} ${tokenFrom} for ${amountTo} ${tokenTo}`;
                  
                  if (txHash) {
                    const tonscanUrl = `https://tonscan.org/tx/${txHash}`;
                    return React.createElement(
                      'div',
                      { style: { whiteSpace: 'pre-line' } },
                      message,
                      '\n',
                      React.createElement(
                        'a',
                        {
                          href: tonscanUrl,
                          target: '_blank',
                          rel: 'noopener noreferrer',
                          style: { color: '#4A9EFF', textDecoration: 'underline' }
                        },
                        'Tonscan'
                      )
                    );
                  }
                  
                  return message;
                };

                toast.success(
                  getSuccessMessage(result.tx_hash) || `Swap completed successfully! Deal ID: ${result.deal_id}${result.tx_hash ? `\nTransaction: ${result.tx_hash}` : ''}`
                );
                setAmount('');
                setSimulationData(null);
              } else if (result.tx_hash?.startsWith('seqno:')) {
                toast.success('Transaction sent, waiting for confirmation...');
                setTimeout(async () => {
                  try {
                    const checkResult = await TRUST_API.checkSwap(strategyId, {
                      tx_hash: result.tx_hash!
                    });
                    if (checkResult.success) {
                      const getSuccessMessage = (txHash: string | undefined) => {
                        const tokenFrom = tradeType === 'buy' ? 'TON' : (selectedToken?.symbol.toUpperCase() || 'TON');
                        const tokenTo = tradeType === 'buy' ? (selectedToken?.symbol.toUpperCase() || 'TOKEN') : 'TON';
                        const amountFrom = formatPrice(amountNumber);
                        
                        let amountTo = '0';
                        if (simulationData?.ask_units) {
                          const decimals = tradeType === 'buy' ? getTokenDecimals(selectedToken) : 9;
                          const askUnitsStr = typeof simulationData.ask_units === 'string' 
                            ? simulationData.ask_units 
                            : String(simulationData.ask_units);
                          const amountToNumber = fromNano(askUnitsStr, decimals);
                          amountTo = formatPrice(amountToNumber);
                        }

                        const action = tradeType === 'buy' ? 'Bought' : 'Sold';
                        const message = tradeType === 'buy' 
                          ? `${action} ${amountTo} ${tokenTo} for ${amountFrom} ${tokenFrom}`
                          : `${action} ${amountFrom} ${tokenFrom} for ${amountTo} ${tokenTo}`;
                        
                        if (txHash) {
                          const tonscanUrl = `https://tonscan.org/tx/${txHash}`;
                          return React.createElement(
                            'div',
                            { style: { whiteSpace: 'pre-line' } },
                            message,
                            '\n',
                            React.createElement(
                              'a',
                              {
                                href: tonscanUrl,
                                target: '_blank',
                                rel: 'noopener noreferrer',
                                style: { color: '#4A9EFF', textDecoration: 'underline' }
                              },
                              'Tonscan'
                            )
                          );
                        }
                        
                        return message;
                      };
                      toast.success(getSuccessMessage(result.tx_hash) || `Deal registered: ${checkResult.deal_id}`);
                      setAmount('');
                      setSimulationData(null);
                    }
                  } catch (error: any) {
                    console.error('Failed to check swap status:', error);
                  }
                }, 60000);
              } else if (result.deal_warning) {
                toast.error(`Swap executed, but deal registration failed: ${result.deal_warning}`, {
                  duration: 5000
                });
                if (result.tx_hash) {
                  setTimeout(async () => {
                    try {
                      const checkResult = await TRUST_API.checkSwap(strategyId, {
                        tx_hash: result.tx_hash!
                      });
                      if (checkResult.success) {
                        const getSuccessMessage = (txHash: string | undefined) => {
                          const tokenFrom = tradeType === 'buy' ? 'TON' : (selectedToken?.symbol.toUpperCase() || 'TON');
                          const tokenTo = tradeType === 'buy' ? (selectedToken?.symbol.toUpperCase() || 'TOKEN') : 'TON';
                          const amountFrom = formatPrice(amountNumber);
                          
                          let amountTo = '0';
                          if (simulationData?.ask_units) {
                            const decimals = tradeType === 'buy' ? getTokenDecimals(selectedToken) : 9;
                            const askUnitsStr = typeof simulationData.ask_units === 'string' 
                              ? simulationData.ask_units 
                              : String(simulationData.ask_units);
                            const amountToNumber = fromNano(askUnitsStr, decimals);
                            amountTo = formatPrice(amountToNumber);
                          }

                          const action = tradeType === 'buy' ? 'Bought' : 'Sold';
                          const message = tradeType === 'buy' 
                            ? `${action} ${amountTo} ${tokenTo} for ${amountFrom} ${tokenFrom}`
                            : `${action} ${amountFrom} ${tokenFrom} for ${amountTo} ${tokenTo}`;
                          
                          if (txHash) {
                            const tonscanUrl = `https://tonscan.org/tx/${txHash}`;
                            return React.createElement(
                              'div',
                              { style: { whiteSpace: 'pre-line' } },
                              message,
                              '\n',
                              React.createElement(
                                'a',
                                {
                                  href: tonscanUrl,
                                  target: '_blank',
                                  rel: 'noopener noreferrer',
                                  style: { color: '#4A9EFF', textDecoration: 'underline' }
                                },
                                'Tonscan'
                              )
                            );
                          }
                          
                          return message;
                        };
                        toast.success(getSuccessMessage(result.tx_hash) || `Deal registered: ${checkResult.deal_id}`);
                        setAmount('');
                        setSimulationData(null);
                      }
                    } catch (error: any) {
                      console.error('Failed to retry deal registration:', error);
                    }
                  }, 5000);
                }
              } else {
                toast.success('Swap executed successfully');
                setAmount('');
                setSimulationData(null);
              }
            } else {
              const errorMessage = result.error || 'Swap failed';
              toast.error(
                React.createElement(
                  'div',
                  { style: { whiteSpace: 'pre-line' } },
                  errorMessage.includes('transaction') || errorMessage.includes('Transaction') 
                    ? 'Transaction failed. Please try again or check your balance.'
                    : errorMessage
                )
              );
            }
          } catch (error: any) {
            const errorMessage = error?.message || 'Failed to execute swap';
            toast.error(
              React.createElement(
                'div',
                { style: { whiteSpace: 'pre-line' } },
                errorMessage.includes('transaction') || errorMessage.includes('Transaction')
                  ? 'Transaction failed. Please try again or check your balance.'
                  : errorMessage
              )
            );
          } finally {
            setIsLoading(false);
          }
        }}
        disabled={isButtonDisabled}
      >
        {isLoading ? 'Processing...' : tradeType.toUpperCase()}
      </SubmitButton>
      </div>
    </Box>
  );
};

