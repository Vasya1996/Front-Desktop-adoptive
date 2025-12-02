import React, { useState, useRef, useMemo } from 'react';
import { Box, Typography, TextField, InputAdornment, Menu, IconButton } from '@mui/material';
import { styled } from '@mui/material/styles';
import copy from 'clipboard-copy';
import { postEvent } from '@telegram-apps/sdk';
import { IoIosArrowDown, SearchIcon, FaRegCopy } from '@/components/icons';
import { Position } from '@/api/trustApi';
import { ORACLE_API } from '@/api/oracleApi';
import { useQuery } from '@tanstack/react-query';
import { AssetCard } from './AssetCard';
import { useNavigate } from 'react-router-dom';
import { formatNumber } from '@/utils';
import tonIcon from '@/assets/images/ton.png';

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


interface StonFiAssetsSectionProps {
  positions: Position[];
}

export const StonFiAssetsSection: React.FC<StonFiAssetsSectionProps> = ({ positions }) => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [inputDisplayValue, setInputDisplayValue] = useState('');
  const [selectedToken, setSelectedToken] = useState<Token | null>(null);
  
  const anchorRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { data: tonPriceData } = useQuery<number>({
    queryKey: ['oraclePrice', 'TON'],
    queryFn: () => ORACLE_API.getAssetPrice('TON'),
    staleTime: 3 * 60 * 1000,
    refetchInterval: 3 * 60 * 1000,
    refetchOnWindowFocus: true,
  });

  const tonPrice = tonPriceData ?? 2.5;

  const uniqueAssets = useMemo(() => {
    const assetMap = new Map<string, Position>();
    positions.forEach(position => {
      if (!assetMap.has(position.asset) || Number(position.entry_price) > 0) {
        assetMap.set(position.asset, position);
      }
    });
    return Array.from(assetMap.values());
  }, [positions]);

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
    
    navigate(`/spot/${token.symbol.toLowerCase()}`);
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

  const calculateAssetData = (position: Position) => {
    const amount = position.sync_amount ? Number(position.sync_amount) / 1e9 : 0;
    const realizedPnl = position.sync_pnl ? Number(position.sync_pnl) / 1e9 : 0;
    const initialMargin = position.sync_margin ? Number(position.sync_margin) / 1e9 : 0;
    const entryPrice = Number(position.entry_price) / 1e9 || 0;
    
    const unrealizedPnl = 0;
    const totalPnl = realizedPnl;
    const profitPercentage = initialMargin > 0 ? (totalPnl / initialMargin) * 100 : 0;
    
    const currentValue = amount * entryPrice;
    const currentValueUSD = currentValue * tonPrice;
    
    return {
      amount,
      realizedPnl,
      unrealizedPnl,
      initialMargin,
      entryPrice,
      profitPercentage,
      currentValue,
      currentValueUSD,
      totalPnl,
    };
  };

  const mockAsset: Position = {
    amount: '1000000000',
    asset: 'TON',
    closed_at: null,
    direction: 'long',
    id: 1,
    idx: null,
    leverage: 1,
    limit_price: 0,
    opened_at: new Date().toISOString(),
    participants: '1',
    profit_or_loss: 0.5,
    stop_trigger_price: 0,
    strategy_id: 1,
    el_price: 2500000000,
    entry_price: 2500000000,
    margin: 1000000000,
    sync_amount: '1000000000',
    sync_pnl: '50000000',
    sync_margin: '1000000000',
    sync_amount_ton: '1000000000',
    icon_first: 'https://static.storm.tg/ton.png',
    icon_second: 'https://static.storm.tg/ton.png',
  };

  const displayedAsset = uniqueAssets.length > 0 ? uniqueAssets[0] : mockAsset;

  return (
    <Box>
      <Box 
        ref={anchorRef} 
        data-anchor
        sx={{ 
          position: 'relative',
          marginBottom: '16px',
          zIndex: 1
        }}
      >
        <CustomSelectorInput
          value={inputDisplayValue}
          onChange={handleSearchChange}
          onFocus={handleInputFocus}
          onClick={handleInputClick}
          placeholder="Search by token name or address"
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
                  style={{ borderRadius: '50%', marginRight: 8 }}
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

      <Typography sx={{ color: '#fff', fontSize: '26px', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center' }}>
        Assets <span style={{ color: '#A3A3A3', fontSize: '15px', fontWeight: 500, marginLeft: '4px' }}>({uniqueAssets.length || 1})</span>
      </Typography>

      <AssetCard
        asset={displayedAsset}
        assetData={calculateAssetData(displayedAsset)}
        tonPrice={tonPrice}
      />
    </Box>
  );
};

