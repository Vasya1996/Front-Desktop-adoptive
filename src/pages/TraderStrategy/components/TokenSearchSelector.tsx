import React, { useRef, useState, useEffect, useMemo } from 'react';
import { Box, Typography, InputAdornment, IconButton } from '@mui/material';
import copy from 'clipboard-copy';
import { postEvent } from '@telegram-apps/sdk';
import toast from 'react-hot-toast';
import { IoIosArrowDown, SearchIcon, FaRegCopy } from '@/components/icons';
import { CustomSelectorInput } from '@/components/SpotChart/styles';
import { Token } from '@/components/SpotChart/types';
import { useTokenFilter } from '@/components/SpotChart/hooks';
import { formatNumber, formatPrice, formatVolume } from '@/utils';
import tonIcon from '@/assets/images/ton.png';

interface TokenSearchSelectorProps {
  selectedToken: Token | null;
  inputDisplayValue: string;
  onTokenSelect: (token: Token) => void;
  onSearchChange: (value: string) => void;
  onInputDisplayChange: (value: string) => void;
  placeholder?: string;
}

export const TokenSearchSelector: React.FC<TokenSearchSelectorProps> = ({
  selectedToken,
  inputDisplayValue,
  onTokenSelect,
  onSearchChange,
  onInputDisplayChange,
  placeholder = 'Search by token name or address',
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const previousValueRef = useRef<string>(inputDisplayValue);
  const searchValue = inputDisplayValue.trim();
  const isSearchEmpty = searchValue === '' || searchValue === selectedToken?.symbol.toUpperCase();
  const actualSearchValue = isSearchEmpty ? '' : searchValue;
  const { filteredTokens, isLoading } = useTokenFilter(actualSearchValue);

  useEffect(() => {
    if (selectedToken) {
      previousValueRef.current = selectedToken.symbol.toUpperCase();
    }
  }, [selectedToken]);

  const scrollToInput = React.useCallback(() => {
    const input = inputRef.current;
    if (!input) return;
    
    const visualViewport = window.visualViewport;
    const viewportHeight = visualViewport ? visualViewport.height : window.innerHeight;
    const keyboardHeight = visualViewport 
      ? (window.innerHeight - visualViewport.height) 
      : viewportHeight * 0.4;
    const availableHeight = viewportHeight - keyboardHeight;
    
    const inputRect = input.getBoundingClientRect();
    
    if (inputRect.bottom > availableHeight || inputRect.top < 0) {
      const inputTop = inputRect.top + window.scrollY;
      const targetScroll = inputTop - (availableHeight / 3);
      
      window.scrollTo({
        top: Math.max(0, targetScroll),
        behavior: 'smooth',
      });
    }
  }, []);

  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;

    const handleFocus = () => {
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
    };

    input.addEventListener('focus', handleFocus);

    return () => {
      input.removeEventListener('focus', handleFocus);
    };
  }, [scrollToInput]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target)
      ) {
        if (!selectedToken || inputDisplayValue !== selectedToken.symbol.toUpperCase()) {
          onInputDisplayChange(previousValueRef.current || selectedToken?.symbol.toUpperCase() || '');
        }
        if (inputRef.current && document.activeElement === inputRef.current) {
          inputRef.current.blur();
        }
        setIsDropdownOpen(false);
      }
    };

    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isDropdownOpen, selectedToken, inputDisplayValue, onInputDisplayChange]);

  const menuHeight = useMemo(() => {
    if (isLoading) return 60;
    if (filteredTokens.length === 0) return 60;
    const itemHeight = 60;
    const maxHeight = 400;
    const calculatedHeight = filteredTokens.length * itemHeight;
    const finalHeight = Math.min(calculatedHeight, maxHeight);
    return finalHeight;
  }, [isLoading, filteredTokens.length]);

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    onSearchChange(value);
    onInputDisplayChange(value);
    if (value.trim() === '' && selectedToken && !isDropdownOpen) {
      openDropdown();
    }
  };

  const openDropdown = () => {
    previousValueRef.current = inputDisplayValue;
    setIsDropdownOpen(true);
  };

  const closeDropdown = () => {
    setIsDropdownOpen(false);
    if (inputRef.current && document.activeElement === inputRef.current) {
      inputRef.current.blur();
    }
  };

  const handleInputFocus = () => {
    if (!isDropdownOpen) {
      openDropdown();
    }
    requestAnimationFrame(() => {
      setTimeout(scrollToInput, 150);
      setTimeout(scrollToInput, 400);
    });
  };

  const handleInputClick = (e: React.MouseEvent<HTMLInputElement>) => {
    if (!isDropdownOpen) {
      e.preventDefault();
      openDropdown();
    } else {
      if (inputRef.current && document.activeElement !== inputRef.current) {
        inputRef.current.focus();
      }
      requestAnimationFrame(() => {
        setTimeout(scrollToInput, 150);
        setTimeout(scrollToInput, 400);
      });
    }
  };

  const handleArrowClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    
    if (isDropdownOpen) {
      if (inputRef.current && document.activeElement === inputRef.current) {
        inputRef.current.blur();
      }
      closeDropdown();
    } else {
      openDropdown();
    }
  };

  const handleTokenSelect = (token: Token) => {
    onTokenSelect(token);
    onInputDisplayChange(token.symbol.toUpperCase());
    previousValueRef.current = token.symbol.toUpperCase();
    closeDropdown();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      if (!selectedToken || inputDisplayValue !== selectedToken.symbol.toUpperCase()) {
        onInputDisplayChange(previousValueRef.current || selectedToken?.symbol.toUpperCase() || '');
      }
      closeDropdown();
    }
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

  return (
    <Box 
      ref={containerRef}
      sx={{ 
        position: 'relative',
        marginBottom: '16px',
        zIndex: isDropdownOpen ? 10000 : 1,
      }}
    >
      <CustomSelectorInput
        inputRef={inputRef}
        value={inputDisplayValue}
        onChange={handleSearchChange}
        onFocus={handleInputFocus}
        onClick={handleInputClick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === 'ArrowDown') {
            e.preventDefault();
            if (!isDropdownOpen) {
              openDropdown();
            }
          } else {
            handleKeyDown(e);
          }
        }}
        placeholder={placeholder}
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
                onError={(e) => {
                  (e.target as HTMLImageElement).src = tonIcon;
                }}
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
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            backgroundColor: '#222222',
            borderRadius: '0 0 8px 8px',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)',
            maxHeight: '400px',
            height: `${menuHeight}px`,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            zIndex: 10001,
            marginTop: '-1px',
          }}
          onKeyDown={handleKeyDown}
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
            onMouseDown={(e) => {
              e.stopPropagation();
            }}
          >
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
        </Box>
      )}
    </Box>
  );
};
