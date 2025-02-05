import { FC, useState } from 'react';
import { 
    Box,
    ToggleButtonGroup,
    ToggleButton,
    TextField,
    Typography,
    Button,
    ButtonGroup
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { IoIosArrowDown, WarningIcon } from '@/components/icons';
import tonIcon from '@/assets/images/ton.png';
import usdtIcon from '@/assets/images/usdt.png';
import Slider from '@mui/material/Slider';

const StyledToggleButtonGroup = styled(ToggleButtonGroup)(() => ({
    background: '#1A1A1A',
    borderRadius: '16px',
    width: '100%',
    height: '47px',
    border: '1px solid #30313D',
    '& .MuiToggleButtonGroup-grouped': {
        border: 'none',
        borderRadius: '12px !important',
        marginLeft: '0 !important',
        color: '#fff',
        padding: '8px 16px',
        '&.Mui-selected': {
            backgroundColor: '#4B5563 !important',
            color: '#fff',
        },
        '&:hover': {
            backgroundColor: 'rgba(255, 255, 255, 0.08)',
        },
    },
}));

const StyledToggleButton = styled(ToggleButton)({
    textTransform: 'none',
});

const StyledTextField = styled(TextField)({
    '& .MuiInputBase-root': {
        background: '#1E1E1E',
        border: '1px solid #30313D',
        borderRadius: '12px',
        color: '#fff',
        height: '47px',
        display: 'flex',
        alignItems: 'center',
        '&:before, &:after': {
            display: 'none'
        }
    },
    '& .MuiOutlinedInput-notchedOutline': {
        border: 'none'
    },
    '& .MuiInputBase-input': {
        padding: '10px 20px',
        textAlign: 'right',
        flex: 1
    }
});

const MaxButton = styled(Button)({
    color: '#fff',
    padding: '16px 20px',
    minWidth: 'unset',
    fontSize: '15px',
    borderLeft: '1px solid #30313D',
    borderRadius: 0,
    height: '100%',
    '&:hover': {
        background: 'transparent'
    }
});

const MiddleAdornment = styled('div')({
    position: 'absolute',
    left: '50%',
    top: '50%',
    transform: 'translate(-50%, -50%)',
    color: 'rgba(255, 255, 255, 0.5)',
    pointerEvents: 'none'
});

export const TradingForm: FC = () => {
    const [orderType, setOrderType] = useState('market');
    const [leverageValue, setLeverageValue] = useState(2);

    console.log(orderType, 'orderType');
    return (
        <Box sx={{ bgcolor: '#1E1E1E', p: 2, borderRadius: 2, color: '#fff' }}>
            <StyledToggleButtonGroup
                value={orderType}
                exclusive
                onChange={(_, newValue) => {
                    if (newValue !== null) {
                        setOrderType(newValue);
                    }
                }}
                sx={{ mb: 2 }}
            >
                <StyledToggleButton value="market" sx={{ flex: 1, fontSize: '15px', color: '#fff' }}>
                    Market
                </StyledToggleButton>
                <StyledToggleButton value="limit" sx={{ flex: 1, fontSize: '15px', color: '#fff' }}>
                    Limit
                </StyledToggleButton>
                <StyledToggleButton 
                    value="stop" 
                    sx={{ 
                        flex: 1, 
                        fontSize: '15px', 
                        color: '#fff',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1
                    }}
                >
                    Stop
                    <IoIosArrowDown 
                        style={{
                            transform: orderType === 'stop' ? 'rotate(180deg)' : 'none',
                            padding: '4px',
                            borderRadius: '50%',
                            marginLeft: '20px',
                            width: '24px',
                            height: '24px',
                            color: orderType === 'stop' ? "#fff" : "#FFD235",
                        }}
                    />
                </StyledToggleButton>
            </StyledToggleButtonGroup>

            {/* Limit Input */}
            <Box sx={{ mb: 2 }}>
                <StyledTextField
                    fullWidth
                    placeholder="Limit"
                    value="1"
                    variant="standard"
                    InputProps={{
                        startAdornment: (
                            <Box sx={{ display: 'flex', alignItems: 'center', ml: "20px" }}>
                                <Box 
                                    component="img" 
                                    src={usdtIcon} 
                                    sx={{ width: 29, height: 29, borderRadius: '50%', mr: "20px" }}
                                />
                                <Typography>USDT</Typography>
                            </Box>
                        ),
                    }}
                />
            </Box>

            {/* Warning */}
            <Box sx={{ display: 'flex', flexDirection: 'row', alignItems: 'center', mb: 2, height: '35px', padding: '9px 16px', fontSize: '14px', border: "1px solid #FFD235", borderRadius: "4px", color: "#FFD235" }}>
                <WarningIcon size={18} className="mr-[10px]" />
                The Limit price is too low. Min price 2.69
            </Box>

            {/* TON Input */}
            <Box sx={{ mb: "10px" }}>
                <StyledTextField
                    fullWidth
                    value="1"
                    variant="standard"
                    InputProps={{
                        startAdornment: (
                            <Box sx={{ display: 'flex', alignItems: 'center', ml: "20px" }}>
                                <Box 
                                    component="img" 
                                    src={tonIcon} 
                                    sx={{ width: 29, height: 29, borderRadius: '50%', mr: "20px" }}
                                />
                                <Typography>TON</Typography>
                            </Box>
                        ),
                        endAdornment: (
                            <MaxButton disableRipple>
                                MAX
                            </MaxButton>
                        )
                    }}
                />
                <Typography variant="caption" sx={{ color: 'rgba(255, 255, 255, 0.5)', fontSize: '10px', mt: '10px' }}>
                    On balance 970.692 TON
                </Typography>
            </Box>

            <Box sx={{ position: 'relative', mb: 4 }}>
                <StyledTextField
                    fullWidth
                    variant="standard"
                    value={`x${leverageValue}`}
                    InputProps={{
                        startAdornment: <Typography sx={{ ml: '20px', fontSize: '15px' }}>Leverage</Typography>,
                        endAdornment: (
                            <>
                                <Typography sx={{ 
                                    position: 'absolute', 
                                    left: '50%', 
                                    transform: 'translateX(-50%)',
                                    color: 'rgba(255, 255, 255, 0.5)'
                                }}>
                                    max x75
                                </Typography>
                            </>
                        )
                    }}
                    sx={{
                        '& .MuiInputBase-root': {
                            borderBottom: 'none',
                            borderBottomLeftRadius: '0',
                            borderBottomRightRadius: '0',
                        }
                    }}
                />
                <Box sx={{ position: 'absolute', bottom: -47, left: 0, right: 0 }}>
                    <Slider
                        value={leverageValue}
                        onChange={(_, newValue) => setLeverageValue(newValue as number)}
                        min={2}
                        max={75}
                        marks={[
                            { value: 2, label: 'x2' },
                            { value: 15, label: 'x15' },
                            { value: 30, label: 'x30' },
                            { value: 45, label: 'x45' },
                            { value: 60, label: 'x60' },
                            { value: 75, label: 'x75' },
                        ]}
                        sx={{
                            color: '#FFD235',
                            height: 2,
                            '& .MuiSlider-thumb': {
                                width: 12,
                                height: 12,
                                backgroundColor: '#FFD235',
                                '&:hover, &.Mui-focusVisible': {
                                    boxShadow: 'none'
                                }
                            },
                            '& .MuiSlider-rail': {
                                opacity: 0.5,
                                backgroundColor: '#30313D',
                            },
                            '& .MuiSlider-track': {
                                border: 'none',
                            },
                            '& .MuiSlider-mark': {
                                height: 6,
                                width: 2,
                                backgroundColor: '#FFD235',
                            },
                            '& .MuiSlider-markLabel': {
                                color: '#fff',
                                fontSize: '12px',
                                top: 30,
                                transform: 'translateX(-55%)',
                                fontWeight: 400,
                            }
                        }}
                    />
                </Box>
            </Box>

            <Box sx={{ mb: 2 }}>
                <Typography>Position size</Typography>
                <Typography variant="h6">1.9869 TON</Typography>
            </Box>

            <Box sx={{ mb: 2 }}>
                <Typography>Entry price</Typography>
                <Typography variant="h6">5.3596 USD</Typography>
            </Box>

            <Box sx={{ mb: 2 }}>
                <Typography>Est. Liq. Price</Typography>
                <Typography variant="h6">3.85501 USD</Typography>
            </Box>

            <Box sx={{ mb: 2 }}>
                <Typography>Stop loss 4.9581</Typography>
                <ButtonGroup fullWidth>
                    <Button>-15%</Button>
                    <Button>-25%</Button>
                    <Button>-50%</Button>
                </ButtonGroup>
                <Typography color="error">-0.15 TON (0.78$)</Typography>
            </Box>

            <Box sx={{ mb: 3 }}>
                <Typography>Take profit 6.01895</Typography>
                <ButtonGroup fullWidth>
                    <Button>25%</Button>
                    <Button>50%</Button>
                    <Button>100%</Button>
                    <Button>300%</Button>
                </ButtonGroup>
                <Typography color="success.main">+0.25 TON (1.36$)</Typography>
            </Box>

            <Button 
                variant="contained" 
                color="success"
                fullWidth
                size="large"
            >
                LIMIT LONG
            </Button>
        </Box>
    );
};
