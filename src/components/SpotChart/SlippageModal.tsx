import React from 'react';
import { Box, Typography, IconButton } from '@mui/material';
import { CloseIconSimple } from '@/components/icons';
import { SlippageButton, CustomSlippageInput, SaveButton } from './styles';
import { SLIPPAGE_OPTIONS } from './constants';

interface SlippageModalProps {
  open: boolean;
  onClose: () => void;
  slippage: number;
  customSlippage: string;
  onSlippageChange: (value: number) => void;
  onCustomSlippageChange: (value: string) => void;
}

export const SlippageModal: React.FC<SlippageModalProps> = ({
  open,
  onClose,
  slippage,
  customSlippage,
  onSlippageChange,
  onCustomSlippageChange,
}) => {
  if (!open) return null;

  const handleSlippageSelect = (value: number) => {
    onSlippageChange(value);
    onCustomSlippageChange('');
  };

  const handleCustomChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    onCustomSlippageChange(value);
    if (value) {
      onSlippageChange(Number(value));
    }
  };

  return (
    <Box
      sx={{
        backgroundColor: '#101010',
        color: '#fff',
        borderRadius: '15px 15px 0 0',
        marginHorizontal: '16px',
        marginTop: '16px',
      }}
    >
      <Box sx={{ 
        color: '#fff', 
        fontSize: '15px', 
        fontWeight: 700,
        marginBottom: '24px',
        position: 'relative',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        Slippage settings
        <IconButton
          onClick={onClose}
          sx={{
            padding: 0,
            color: '#fff',
            '&:hover': {
              backgroundColor: 'transparent',
            }
          }}
        >
          <CloseIconSimple size={13} color="#fff" strokeWidth={2.5} />
        </IconButton>
      </Box>
      
      <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100%' }}>
        <Typography sx={{ 
          color: '#757E8A', 
          fontSize: '15px', 
          marginBottom: '16px',
          lineHeight: '22px'
        }}>
          Your transaction will revert if the price chages unfavorably by more than this percentage.
        </Typography>
        
        <Box sx={{ display: 'flex', gap: '24px', marginBottom: '16px' }}>
          {SLIPPAGE_OPTIONS.map((option) => (
            <SlippageButton
              key={option}
              className={slippage === option && !customSlippage ? 'selected' : ''}
              onClick={() => handleSlippageSelect(option)}
            >
              {option}%
            </SlippageButton>
          ))}
        </Box>
        
        <CustomSlippageInput
          type="number"
          placeholder="Custom %"
          value={customSlippage}
          onChange={handleCustomChange}
          fullWidth
        />
        
        <Box sx={{ marginTop: 'auto', minHeight: '24px', paddingTop: '24px' }}>
          <SaveButton onClick={onClose}>
            Save
          </SaveButton>
        </Box>
      </Box>
    </Box>
  );
};

