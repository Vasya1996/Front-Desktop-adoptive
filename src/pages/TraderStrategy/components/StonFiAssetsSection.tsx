import React, { useState, useRef, useMemo } from 'react';
import { Box, Typography, TextField, InputAdornment, Menu, IconButton } from '@mui/material';
import { styled } from '@mui/material/styles';
import copy from 'clipboard-copy';
import { postEvent } from '@telegram-apps/sdk';
import toast from 'react-hot-toast';
import { IoIosArrowDown, SearchIcon, FaRegCopy } from '@/components/icons';
import { Position } from '@/api/trustApi';
import { ORACLE_API } from '@/api/oracleApi';
import { useQuery } from '@tanstack/react-query';
import { AssetCard } from './AssetCard';
import { useNavigate } from 'react-router-dom';
import { formatNumber, formatPrice, formatVolume } from '@/utils';
import tonIcon from '@/assets/images/ton.png';
import { useTokenFilter } from '@/components/SpotChart/hooks';
import { Token } from '@/components/SpotChart/types';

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
  strategyId: string | null;
}

export const StonFiAssetsSection: React.FC<StonFiAssetsSectionProps> = ({ positions, strategyId }) => {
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

  const { filteredTokens, isLoading } = useTokenFilter(searchTerm);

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
    
    if (strategyId) {
      sessionStorage.setItem('currentStrategyId', strategyId);
    }
    
    navigate(`/spot/${token.symbol.toLowerCase()}`, {
      state: { strategyId: strategyId || undefined }
    });
  };

  const copyToClipboard = (text: string) => {
    copy(text);
    toast('Copied to clipboard');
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
            {isLoading ? (
              <Box sx={{ padding: '16px', textAlign: 'center' }}>
                <Typography sx={{ color: '#A3A3A3' }}>
                  Loading tokens...
                </Typography>
              </Box>
            ) : filteredTokens.length === 0 ? (
              <Box sx={{ padding: '16px', textAlign: 'center' }}>
                <Typography sx={{ color: '#A3A3A3' }}>
                  No tokens found
                </Typography>
              </Box>
            ) : (
              filteredTokens.map((token: Token) => {
                const price = token.price || 0;
                const priceChange24h = token.priceChange24h || 0;
                const volume = token.volume || 0;
                const volumeChange24h = token.volumeChange24h || 0;
                const isPricePositive = priceChange24h >= 0;
                const isVolumePositive = volumeChange24h >= 0;
                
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
                        src={token.icon || tonIcon}
                        width={30}
                        height={30}
                      alt={token.symbol}
                      style={{ borderRadius: '50%' }}
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = tonIcon;
                        }}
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
                      <Box sx={{ textAlign: 'left', marginLeft: '16px', minWidth: '120px' }}>
                        <Box sx={{ height: '16px', display: 'flex', alignItems: 'center', justifyContent: 'flex-start' }} >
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
                            <span style={{ color: '#A3A3A3', }}>Price:</span> ${formatPrice(price)}
                          </Typography>
                          {priceChange24h !== 0 && (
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
                              {isPricePositive ? '+' : ''}{formatNumber(priceChange24h, false)}% <span style={{ color: '#A3A3A3', }}>24h</span>
                            </Typography>
                          )}
                        </Box>
                        {volume > 0 && (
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
                              <span style={{ color: '#A3A3A3', }}>Vol:</span> ${formatVolume(volume)}
                            </Typography>
                            {volumeChange24h !== 0 && (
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
                                {isVolumePositive ? '+' : ''}{formatNumber(volumeChange24h, false)}% <span style={{ color: '#A3A3A3', }}>24h</span>
                    </Typography>
                            )}
                          </Box>
                        )}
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
          strategyId={strategyId}
        />
    </Box>
  );
};

