import React, { useState } from 'react';
import { 
  Box, 
  Button, 
  Typography, 
  Drawer, 
  Slider, 
  TextField, 
  ToggleButtonGroup, 
  ToggleButton 
} from '@mui/material';
import { styled } from '@mui/material/styles';
import tonIcon from '@/assets/images/ton.png';
import { LongPositionArrow } from '@/components/icons';

const StyledToggleButtonGroup = styled(ToggleButtonGroup)({
  width: '100%',
  background: '#2A2A2A',
  borderRadius: '12px',
  border: 'none',
  height: '35px',
  '& .MuiToggleButtonGroup-grouped': {
    margin: 0,
    border: 0,
    borderRadius: '8px !important',
    '&:not(:first-of-type)': {
      borderRadius: '8px !important',
    },
    '&:first-of-type': {
      borderRadius: '8px !important',
    },
  },
});

const StyledModeToggleButtonGroup = styled(ToggleButtonGroup)({
  width: '100%',
  border: 'none',
  gap: '12px',
  '& .MuiToggleButtonGroup-grouped': {
    margin: 0,
    border: 0,
    borderRadius: '8px',
  },
});

const StyledToggleButton = styled(ToggleButton)({
  flex: 1,
  height: '35px',
  fontSize: '15px',
  textTransform: 'none',
  color: '#A3A3A3',
  backgroundColor: 'transparent',
  border: 'none',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '6px',
  '&.Mui-selected': {
    color: '#fff',
    backgroundColor: '#454545',
    '&[data-value="Long"]': {
      '& .MuiSvgIcon-root, & svg': {
        fill: '#00B92D',
      },
    },
    '&[data-value="Short"]': {
      '& .MuiSvgIcon-root, & svg': {
        fill: '#EF4444',
      },
    },
  },
  '@media (hover: hover)': {
  '&:hover': {
      backgroundColor: '#363636',
    },
  },
});

const StyledModeToggleButton = styled(ToggleButton)({
  flex: 1,
  height: '36px',
  fontSize: '15px',
  textTransform: 'none',
  color: '#A3A3A3',
  backgroundColor: '#222222',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: '8px',
  border: '1px solid #454545 !important',
  '&.Mui-selected': {
    color: '#fff',
    border: 'none !important',
  },
  '@media (hover: hover)': {
  '&:hover': {
      backgroundColor: '#2A2A2A',
    },
  },
});

const PriceField = styled(TextField)({
  '& .MuiOutlinedInput-root': {
    backgroundColor: '#1F1F1F',
    borderRadius: '12px',
    height: '48px',
    border: '1px solid #333',
    outline: 'none',
  },
  '& .MuiOutlinedInput-input': {
    color: '#fff',
    fontSize: '16px',
    textAlign: 'right',
    padding: '12px 16px',
    outline: 'none'
  },
});

const CustomSlider = styled(Slider)({
  color: '#A3A3A3',
  height: 1,
  '& .MuiSlider-track': {
    border: 'none',
    backgroundColor: '#A3A3A3',
  },
  '& .MuiSlider-rail': {
    backgroundColor: '#333',
  },
  '& .MuiSlider-mark': {
    height: 4,
    width: 4,
    borderRadius: '50%',
  },
  '& .MuiSlider-thumb': {
    height: 10,
    width: 10,
    backgroundColor: '#FFD235',
    border: '1px solid #FFD235',
    '&:focus, &:hover, &.Mui-active, &.Mui-focusVisible': {
      boxShadow: '0 0 0 8px rgba(163, 163, 163, 0.16)',
    },
    '&:before': {
      display: 'none',
    },
  },
  '& .MuiSlider-valueLabel': {
    backgroundColor: '#A3A3A3',
    color: '#fff',
    fontSize: '12px',
    padding: '4px 8px',
    borderRadius: '4px',
    '&:before': {
      color: '#A3A3A3',
    },
  },
});

interface CreateOrderDrawerProps {
  open: boolean;
  onClose: () => void;
  initialType?: 'Long' | 'Short';
  userBalance?: number;
}

export const CreateOrderDrawer: React.FC<CreateOrderDrawerProps> = ({
  open,
  onClose,
  initialType = 'Long',
  userBalance = 1000
}) => {
  const [orderType, setOrderType] = useState<'Long' | 'Short'>(initialType);
  const [orderMode, setOrderMode] = useState<'Take Profit' | 'Stop Loss'>('Take Profit');
  const [triggerPrice, setTriggerPrice] = useState('0');
  const [balancePercent, setBalancePercent] = useState(17);
  
  // Calculate balance amount based on percentage
  const balance = (userBalance * balancePercent) / 100;

  const handleCreateOrder = () => {
    onClose();
  };

  return (
    <Drawer
      anchor="bottom"
      open={open}
      onClose={onClose}
      sx={{
        '& .MuiDrawer-paper': {
          backgroundColor: '#161616',
          borderTopLeftRadius: '20px',
          borderTopRightRadius: '20px',
          padding: '20px 20px 30px',
          maxHeight: '75vh',
          border: 'none',
        }
      }}
    >
      <Box sx={{ position: 'relative' }}>
        {/* Header */}
        <Box sx={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          marginBottom: '32px' 
        }}>
          <Typography sx={{ 
            color: '#fff', 
            fontSize: '20px', 
          }}>
            Create order
          </Typography>
          <Button
            onClick={onClose}
            sx={{ 
              minWidth: 'auto', 
              padding: '4px',
              color: '#A3A3A3',
              fontSize: '24px',
              lineHeight: 1,
              '&:hover': {
                backgroundColor: '#2A2A2A',
                color: '#fff',
              }
            }}
          >
            ×
          </Button>
        </Box>

        {/* Order Type Buttons */}
        <Box sx={{ marginBottom: '16px' }}>
          <StyledToggleButtonGroup
            value={orderType}
            exclusive
            onChange={(_, newOrderType) => {
              if (newOrderType !== null) {
                setOrderType(newOrderType);
              }
            }}
          >
            <StyledToggleButton sx={{ backgroundColor: orderType === 'Long' ? '#454545 !important' : 'transparent' }} value="Long" data-value="Long">
              <LongPositionArrow size={14} />
              <Typography sx={{ fontSize: '15px', fontWeight: 500 }}>
                Long
              </Typography>
            </StyledToggleButton>
            <StyledToggleButton sx={{ backgroundColor: orderType === 'Short' ? '#454545 !important' : 'transparent' }} value="Short" data-value="Short">
              <LongPositionArrow 
                size={14} 
                fill="#EF4444"
                style={{ transform: 'rotate(90deg)' }} 
              />
              <Typography sx={{ fontSize: '15px', fontWeight: 500 }}>
                Short
              </Typography>
            </StyledToggleButton>
          </StyledToggleButtonGroup>
        </Box>

        {/* Order Mode Buttons */}
        <Box sx={{ marginBottom: '16px' }}>
          <StyledModeToggleButtonGroup
            value={orderMode}
            exclusive
            onChange={(_, newOrderMode) => {
              if (newOrderMode !== null) {
                setOrderMode(newOrderMode);
              }
            }}
          >
            <StyledModeToggleButton sx={{ backgroundColor: orderMode === 'Take Profit' ? '#454545 !important' : 'transparent' }} value="Take Profit">
              Take Profit
            </StyledModeToggleButton>
            <StyledModeToggleButton sx={{ backgroundColor: orderMode === 'Stop Loss' ? '#454545 !important' : 'transparent' }} value="Stop Loss" >
              Stop Loss
            </StyledModeToggleButton>
          </StyledModeToggleButtonGroup>
        </Box>

        {/* Trigger Price */}
        <Box sx={{ marginBottom: '16px' }}>
          <PriceField
            fullWidth
            value={triggerPrice}
            onChange={(e) => setTriggerPrice(e.target.value)}
            placeholder="0"
            InputProps={{
              startAdornment: (
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      <Box sx={{ 
                        width: 29, 
                        height: 29, 
                        borderRadius: '50%', 
                        backgroundColor: '#0FC8A8', 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center',
                        marginRight: '8px'
                      }}>
                        <Typography sx={{ 
                          color: '#fff', 
                          fontSize: '15px', 
                        }}>
                          $
                        </Typography>
                      </Box>
                      <Typography sx={{ fontSize: '15px', whiteSpace: 'nowrap', color: '#A3A3A3' }}>
                          Trigger price
                      </Typography>
                  </Box>
              ),
          }}
          />
        </Box>

        {/* Balance */}
        <Box sx={{ marginBottom: '20px' }}>
          <PriceField
              fullWidth
              value={balance.toFixed(2)}
              onChange={() => {}} // Read-only field
              placeholder="0"
              InputProps={{
                readOnly: true,
                startAdornment: (
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <Box
                          component="img"
                          src={tonIcon}
                          sx={{ width: 29, height: 29, borderRadius: '50%', mr: "20px" }}
                        />
                        <Typography sx={{ fontSize: '15px', whiteSpace: 'nowrap', color: '#A3A3A3' }}>
                            Balance
                        </Typography>
                    </Box>
                ),
            }}
          />
          <CustomSlider
            value={balancePercent}
            onChange={(_, newValue) => setBalancePercent(newValue as number)}
            min={0}
            max={100}
            step={1}
            marks={[
              { value: 25, label: '' },
              { value: 50, label: '' },
              { value: 75, label: '' },
          ]}
            valueLabelDisplay="auto"
            valueLabelFormat={(value) => `${value}%`}
          />
        </Box>

        {/* Fee and Create Button */}
        <Box sx={{ display: 'flex', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: '32px' }}>
          <Box sx={{ 
            display: 'flex', 
            flexDirection: 'row',
            justifyContent: 'flex-start', 
            alignItems: 'center', 
          }}>
            <Typography sx={{ 
              color: '#fff',
              opacity: 0.3,
              fontSize: '15px',
              whiteSpace: 'nowrap'
            }}>
              Fee 0 USDT
            </Typography>
          </Box>
          
          <Button
            fullWidth
            variant="outlined"
            onClick={handleCreateOrder}
            sx={{
              color: '#161616',
              fontSize: '16px',
              height: 43,
              backgroundColor: '#E0E0E0',
              borderWidth: 0,
              borderRadius: '15px',
              textTransform: 'none',
              '&:hover': {
                backgroundColor: '#D0D0D0',
              }
            }}
          >
            Create
          </Button>
        </Box>
      </Box>
    </Drawer>
  );
};
