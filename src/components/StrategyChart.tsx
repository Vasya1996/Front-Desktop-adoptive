import React, { useState, useRef, useMemo } from 'react';
import { Box, Typography, TextField, InputAdornment, Menu } from '@mui/material';
import { styled } from '@mui/material/styles';
import { IoIosArrowDown, SearchIcon } from '@/components/icons';
import { useNavigate } from 'react-router-dom';
import { Market } from '@/pages/TraderStrategy/TraderStrategy';
import { useQuery } from '@tanstack/react-query';
import { TradingViewChart } from '@/components/TradingViewChart';

interface StrategyChartProps {}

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

export const StrategyChart: React.FC<StrategyChartProps> = () => {
  const navigate = useNavigate();
  
  // Market selection state
  const [selectedMarket, setSelectedMarket] = useState<Market | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [inputDisplayValue, setInputDisplayValue] = useState('');
  
  // Refs
  const anchorRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Markets list query
  const { data: markets = [] } = useQuery<Market[]>({
    queryKey: ['markets'],
    queryFn: async () => {
      const response = await fetch('https://api5.storm.tg/api/markets');
      return response.json();
    },
    refetchInterval: 15000,
    refetchOnMount: true,
  });

  // Initialize default market when markets load
  React.useEffect(() => {
    if (markets.length && !selectedMarket) {
      // Try to find TON/USD first
      let defaultMarket = markets.find(m => 
        m.config?.baseAsset === 'TON' && 
        m.config?.quoteAsset === 'USD' &&
        m.config.settlementToken === 'TON'
      );
      
      // If not found, take any TON market
      if (!defaultMarket) {
        defaultMarket = markets.find(m => 
          m.config?.baseAsset === 'TON' &&
          m.config.settlementToken === 'TON'
        );
      }
      
      // If still not found, take any market
      if (!defaultMarket) {
        defaultMarket = markets.find(m => m.config.settlementToken === 'TON');
      }
      
      if (defaultMarket) {
        setSelectedMarket(defaultMarket);
        setInputDisplayValue(`${defaultMarket.config.baseAsset} ${defaultMarket.config.quoteAsset}`);
      }
    }
  }, [markets, selectedMarket]);

  // Don't force re-render on market change, let TradingViewChart handle it internally

  // Filter markets based on search term
  const searchFilteredMarkets = useMemo(() => {
    if (!searchTerm.trim()) {
      return markets.filter(m => m.config.settlementToken === 'TON');
    }
    
    return markets.filter(market => 
      market.config.settlementToken === 'TON' && (
        market.config.baseAsset.toLowerCase().includes(searchTerm.toLowerCase()) ||
        market.config.quoteAsset.toLowerCase().includes(searchTerm.toLowerCase()) ||
        market.config.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        market.config.description.toLowerCase().includes(searchTerm.toLowerCase())
      )
    );
  }, [markets, searchTerm]);

  // Market data query
  const { data: marketData } = useQuery({
    queryKey: ['marketData', selectedMarket?.config.address],
    queryFn: async () => {
      if (!selectedMarket) return null;
      const response = await fetch(`https://api5.storm.tg/api/markets/${selectedMarket.config.address}`);
      const data = await response.json();
      
      console.log('Market API response:', data);
      console.log('AMM data:', data.amm);
      console.log('Change data:', data.change);
      console.log('Incentive data:', data.incentive);
      console.log('Index price from amm:', data.amm?.indexPrice);
      console.log('Index price direct:', data.indexPrice);
      
      let rawVolume = data.change?.quoteVolume || data.change?.baseVolume || 0;
      rawVolume = rawVolume / 1e9;
      const volume = isNaN(rawVolume) ? 0 : rawVolume;
      
      // Parse price from amm.indexPrice (convert from nano units)
      const price = data.amm?.indexPrice ? data.amm.indexPrice / 1e9 : 
                   data.indexPrice ? data.indexPrice / 1e9 : 
                   data.price ? data.price : 0;
      
      // Parse funding rate from incentive section (convert from basis points to percentage)
      const funding = data.incentive?.longFundingRate ? data.incentive.longFundingRate / 10000000 : 
                     data.amm?.longFundingRate ? data.amm.longFundingRate / 10000000 :
                     data.amm?.shortFundingRate ? data.amm.shortFundingRate / 10000000 : 0;
      
      // Parse next funding time
      const nextFundingTime = data.amm?.nextFundingBlock ? 
        Math.floor(new Date(data.amm.nextFundingBlock).getTime() / 1000) : 0;
      
      console.log('Parsed market data:', { price, volume, funding, nextFundingTime });
      
      return {
        price: price,
        volume: volume,
        funding: funding,
        nextFundingTime: nextFundingTime
      };
    },
    enabled: !!selectedMarket,
    refetchInterval: 5000,
    staleTime: 2000,
  });


  // Market selection handlers
  const handleMarketSelect = (market: Market) => {
    setSelectedMarket(market);
    setInputDisplayValue(`${market.config.baseAsset} ${market.config.quoteAsset}`);
    setSearchTerm('');
    setIsDropdownOpen(false);
    setAnchorEl(null);
  };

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

  // Position handlers
  const handlePositionOpen = (side: 'long' | 'short') => {
    if (!selectedMarket) return;
    navigate('/social-trade/open-position', { 
      state: { 
        type: side,
        market: selectedMarket, 
        isCreator: true 
      } 
    });
  };


  return (
    <div id="chart-container"  className="mt-auto relative p-[16px] pb-0 bg-[#222222]">
      {/* Market Selector */}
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
          {/* Search input inside menu */}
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
                  </Box>
                );
              })
            )}
          </Box>
        </Menu>
      </Box>

      {/* TradingViewChart */}
      <Box sx={{ marginBottom: '16px' }}>
        {selectedMarket ? (
          <TradingViewChart 
            symbol={selectedMarket.config.baseAsset} 
            height={307}
            marketData={marketData ? {
              price: marketData.price || 0,
              volume: marketData.volume || 0,
              funding: marketData.funding || 0,
              nextFundingTime: marketData.nextFundingTime || 0
            } : {
              price: 0,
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
            <Typography sx={{ color: '#A3A3A3' }}>Loading chart...</Typography>
          </Box>
        )}
      </Box>

      {/* Action Buttons */}
      <ActionButtons>
        <LongButton onClick={() => handlePositionOpen('long')}>LONG</LongButton>
        <ShortButton onClick={() => handlePositionOpen('short')}>SHORT</ShortButton>
      </ActionButtons>

    </div>
  );
};
