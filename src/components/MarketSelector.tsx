import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Box, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import { IoIosArrowDown, SearchIcon } from '@/components/icons';
import { Market } from '@/pages/TraderStrategy/TraderStrategy';
import { TextField, InputAdornment } from '@mui/material';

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

interface MarketSelectorProps {
  selectedMarket: Market | null;
  inputDisplayValue: string;
  markets: Market[];
  onMarketSelect: (market: Market) => void;
  onSearchChange: (value: string) => void;
  onInputDisplayChange: (value: string) => void;
  placeholder?: string;
}

export const MarketSelector: React.FC<MarketSelectorProps> = ({
  selectedMarket,
  inputDisplayValue,
  markets,
  onMarketSelect,
  onSearchChange,
  onInputDisplayChange,
  placeholder = 'Token name or ticker',
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0, width: 0 });
  const anchorRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const previousValueRef = useRef<string>(inputDisplayValue);

  useEffect(() => {
    if (selectedMarket) {
      previousValueRef.current = `${selectedMarket.config.baseAsset} ${selectedMarket.config.quoteAsset}`;
    }
  }, [selectedMarket]);

  const updateDropdownPosition = () => {
    if (anchorRef.current) {
      const rect = anchorRef.current.getBoundingClientRect();
      setDropdownPosition({
        top: rect.bottom,
        left: rect.left,
        width: rect.width,
      });
    }
  };

  useEffect(() => {
    if (isDropdownOpen) {
      updateDropdownPosition();
      
      const handleResize = () => {
        updateDropdownPosition();
      };
      
      const handleScroll = () => {
        updateDropdownPosition();
      };

      window.addEventListener('resize', handleResize);
      window.addEventListener('scroll', handleScroll, true);
      
      const intervalId = setInterval(updateDropdownPosition, 100);

      return () => {
        window.removeEventListener('resize', handleResize);
        window.removeEventListener('scroll', handleScroll, true);
        clearInterval(intervalId);
      };
    }
  }, [isDropdownOpen]);

  const searchFilteredMarkets = useMemo(() => {
    const searchValue = inputDisplayValue.trim();
    const expectedValue = selectedMarket 
      ? `${selectedMarket.config.baseAsset} ${selectedMarket.config.quoteAsset}`
      : '';
    
    if (!searchValue || searchValue === expectedValue) {
      return markets.filter(m => m.config.settlementToken === 'TON');
    }
    
    const searchValueLower = searchValue.toLowerCase();
    return markets.filter(market => 
      market.config.settlementToken === 'TON' && (
        market.config.baseAsset.toLowerCase().includes(searchValueLower) ||
        market.config.quoteAsset.toLowerCase().includes(searchValueLower) ||
        market.config.name.toLowerCase().includes(searchValueLower) ||
        market.config.description.toLowerCase().includes(searchValueLower)
      )
    );
  }, [markets, inputDisplayValue, selectedMarket]);

  const menuHeight = useMemo(() => {
    if (searchFilteredMarkets.length === 0) return 60;
    const itemHeight = 60;
    const maxHeight = 400;
    const calculatedHeight = searchFilteredMarkets.length * itemHeight;
    const finalHeight = Math.min(calculatedHeight, maxHeight);
    return finalHeight;
  }, [searchFilteredMarkets.length]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        anchorRef.current &&
        !anchorRef.current.contains(event.target as Node) &&
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        const expectedValue = selectedMarket 
          ? `${selectedMarket.config.baseAsset} ${selectedMarket.config.quoteAsset}`
          : '';
        if (inputDisplayValue !== expectedValue) {
          onInputDisplayChange(previousValueRef.current || expectedValue);
        }
        setIsDropdownOpen(false);
      }
    };

    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isDropdownOpen, selectedMarket, inputDisplayValue, onInputDisplayChange]);

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    onSearchChange(value);
    onInputDisplayChange(value);
    if (value.trim() === '' && selectedMarket) {
      setIsDropdownOpen(true);
    }
  };

  const handleInputFocus = () => {
    previousValueRef.current = inputDisplayValue;
    setIsDropdownOpen(true);
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  const handleInputClick = () => {
    previousValueRef.current = inputDisplayValue;
    setIsDropdownOpen(true);
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  const handleArrowClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isDropdownOpen) {
      previousValueRef.current = inputDisplayValue;
    }
    setIsDropdownOpen(!isDropdownOpen);
  };

  const handleMarketSelect = (market: Market) => {
    onMarketSelect(market);
    const displayValue = `${market.config.baseAsset} ${market.config.quoteAsset}`;
    onInputDisplayChange(displayValue);
    previousValueRef.current = displayValue;
    setIsDropdownOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      const expectedValue = selectedMarket 
        ? `${selectedMarket.config.baseAsset} ${selectedMarket.config.quoteAsset}`
        : '';
      if (inputDisplayValue !== expectedValue) {
        onInputDisplayChange(previousValueRef.current || expectedValue);
      }
      setIsDropdownOpen(false);
    }
  };

  const getDisplayValue = () => {
    if (inputDisplayValue.trim()) {
      return inputDisplayValue;
    }
    if (selectedMarket) {
      return `${selectedMarket.config.baseAsset} ${selectedMarket.config.quoteAsset}`;
    }
    return '';
  };

  return (
    <Box 
      ref={anchorRef} 
      data-anchor
      sx={{ 
        position: 'relative',
        marginBottom: 0,
        zIndex: isDropdownOpen ? 10000 : 1,
        overflow: 'visible'
      }}
    >
      <CustomSelectorInput
        inputRef={inputRef}
        value={getDisplayValue()}
        onChange={handleSearchChange}
        onFocus={handleInputFocus}
        onClick={handleInputClick}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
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
      {isDropdownOpen && (
        <Box
          ref={dropdownRef}
          sx={{
            position: 'fixed',
            top: `${dropdownPosition.top}px`,
            left: `${dropdownPosition.left}px`,
            width: `${dropdownPosition.width}px`,
            backgroundColor: '#222222',
            borderRadius: '0 0 8px 8px',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)',
            zIndex: 10000,
            isolation: 'isolate',
            maxHeight: '400px',
            height: `${menuHeight}px`,
            overflow: 'hidden',
          }}
          style={{
            height: `${menuHeight}px`,
            maxHeight: '400px',
            position: 'fixed',
            top: `${dropdownPosition.top}px`,
            left: `${dropdownPosition.left}px`,
            width: `${dropdownPosition.width}px`,
          }}
        >
          <Box
            sx={{
              overflowY: 'auto',
              overflowX: 'hidden',
              width: '100%',
              flex: 1,
              minHeight: 0,
              height: '100%',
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
            }}
          >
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
        </Box>
      )}
    </Box>
  );
};
