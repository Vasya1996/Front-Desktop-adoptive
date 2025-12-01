import React, { useState, useRef, useMemo } from 'react';
import { Box, Typography, TextField, InputAdornment, Menu, Button, ToggleButtonGroup, ToggleButton, IconButton } from '@mui/material';
import { styled } from '@mui/material/styles';
import { IoIosArrowDown, SearchIcon } from '@/components/icons';
import { useQuery } from '@tanstack/react-query';
import { TradingViewChart } from '@/components/TradingViewChart';
import { ORACLE_API } from '@/api/oracleApi';
import { useParams } from 'react-router-dom';
import { useTonAddress } from '@tonconnect/ui-react';
import { TRUST_API } from '@/api/trustApi';
import { CACHE_OPTIONS_FAST } from '@/constants';
import { formatNumber } from '@/utils';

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
  gap: '16px',
  margin: '16px 0px 24px',
});

const AmountInput = styled(TextField)({
  height: '48px',
  '& .MuiOutlinedInput-root': {
    backgroundColor: '#222222',
    borderRadius: '15px',
    border: 'none',
    paddingRight: 0,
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
    padding: '12px 0px',
  },
});

const SubmitButton = styled(Button)({
  width: '100%',
  height: '43px',
  backgroundColor: '#00B92D',
  color: '#fff',
  borderRadius: '15px',
  textTransform: 'none',
  fontSize: '16px',
  fontWeight: 500,
  '&:hover': {
    backgroundColor: '#009924',
  },
  '&:disabled': {
    backgroundColor: '#898989',
    color: '#454545',
  },
});

export const SpotChart: React.FC = () => {
  const { tokenSymbol } = useParams<{ tokenSymbol: string }>();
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
  
  const anchorRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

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
    return Number(balanceData.balance);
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
  };

  const tokenPrice = tokenPriceData ?? 0;

  const amountNumber = Number(amount) || 0;
  const feeAmount = 0.25;
  const hasInsufficientBalance = amountNumber > 0 && amountNumber > tonBalance;
  const hasInsufficientFee = amountNumber > 0 && tonBalance < feeAmount;
  const isButtonDisabled = !amount || amountNumber <= 0 || hasInsufficientBalance || hasInsufficientFee;

  return (
    <Box sx={{ 
      minHeight: '100vh', 
      backgroundColor: '#222222',
      overflowY: 'auto',
      WebkitOverflowScrolling: 'touch',
      touchAction: 'pan-y pinch-zoom'
    }}>
      <div id="chart-container" className="mt-auto relative p-[16px] pb-[120px] bg-[#222222]">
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
              filteredTokens.map((token) => (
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
                      src={token.icon}
                      width={29}
                      height={29}
                      alt={token.symbol}
                      style={{ borderRadius: '50%' }}
                    />
                  </Box>
                  <Box sx={{ flex: 1 }}>
                    <Typography
                      sx={{
                        fontSize: '15px',
                        lineHeight: '18px',
                        color: '#FFFFFF',
                        fontWeight: 600
                      }}
                    >
                      {token.symbol.toUpperCase()}
                    </Typography>
                    <Typography
                      sx={{
                        fontSize: '12px',
                        fontWeight: 400,
                        color: '#A3A3A3'
                      }}
                    >
                      {token.name}
                    </Typography>
                  </Box>
                </Box>
              ))
            )}
          </Box>
        </Menu>
      </Box>

      <Box>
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

      <Box sx={{ marginBottom: '24px' }}>
        <Typography sx={{ color: '#A3A3A3', fontSize: '12px' }}>
          Amount
        </Typography>
        <AmountInput
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0"
          fullWidth
          error={hasInsufficientBalance}
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <Typography sx={{ color: hasInsufficientBalance ? '#FF4444' : '#fff', fontSize: '15px' }}>
                  TON
                </Typography>
              </InputAdornment>
            ),
          }}
          sx={{
            '& .MuiOutlinedInput-input': {
              color: hasInsufficientBalance ? '#FF4444' : '#fff',
            },
          }}
        />
        <Box sx={{ display: 'flex', justifyContent: hasInsufficientBalance ? 'space-between' : 'flex-end', alignItems: 'center'}}>
          {hasInsufficientBalance && (
            <Typography sx={{ color: '#FF4444', fontSize: '12px' }}>
              Insufficient balance — change the amount
            </Typography>
          )}
          <Typography sx={{ color: 'rgba(255, 255, 255, 0.5)', fontSize: '10px' }}>
            On balance {formatNumber(tonBalance)} TON
          </Typography>
        </Box>
      </Box>

      {amount && Number(amount) > 0 && (
        <Box sx={{ marginBottom: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography sx={{ color: '#A3A3A3', fontSize: '15px', fontFamily: 'Roboto', fontWeight: 400 }}>
              Min. receive
            </Typography>
            <Typography sx={{ color: '#FFFFFF', fontSize: '15px', fontFamily: 'Roboto', fontWeight: 400 }}>
              86.0068
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography sx={{ color: '#A3A3A3', fontSize: '15px', fontFamily: 'Roboto', fontWeight: 400 }}>
              Value
            </Typography>
            <Typography sx={{ color: '#FFFFFF', fontSize: '15px', fontFamily: 'Roboto', fontWeight: 400 }}>
              $143
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography sx={{ color: '#A3A3A3', fontSize: '15px', fontFamily: 'Roboto', fontWeight: 400 }}>
              Slippage
            </Typography>
            <Typography sx={{ color: '#FFFFFF', fontSize: '15px', fontFamily: 'Roboto', fontWeight: 400 }}>
              1%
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

      <SubmitButton onClick={() => {
        console.log(`${tradeType.toUpperCase()} ${amount} TON of ${selectedToken?.symbol}`);
      }}
      disabled={isButtonDisabled}
      >
        {tradeType.toUpperCase()}
      </SubmitButton>
      </div>
    </Box>
  );
};

