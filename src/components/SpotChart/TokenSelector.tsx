import React, { useRef, useState } from 'react';
import { Box, Typography, TextField, InputAdornment, Menu } from '@mui/material';
import { IoIosArrowDown, SearchIcon } from '@/components/icons';
import { CustomSelectorInput } from './styles';
import { Token } from './types';
import { useTokenFilter } from './hooks';

interface TokenSelectorProps {
  selectedToken: Token | null;
  inputDisplayValue: string;
  onTokenSelect: (token: Token) => void;
  onSearchChange: (value: string) => void;
  onInputDisplayChange: (value: string) => void;
}

export const TokenSelector: React.FC<TokenSelectorProps> = ({
  selectedToken,
  inputDisplayValue,
  onTokenSelect,
  onSearchChange,
  onInputDisplayChange,
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const anchorRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const filteredTokens = useTokenFilter(searchTerm);

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setSearchTerm(value);
    onSearchChange(value);
    onInputDisplayChange(value);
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
    onTokenSelect(token);
    onInputDisplayChange(token.symbol.toUpperCase());
    setSearchTerm('');
    setIsDropdownOpen(false);
    setAnchorEl(null);
  };

  return (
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
  );
};

