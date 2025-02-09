import { FC, useState } from 'react';
import { 
    Box,
    ToggleButtonGroup,
    ToggleButton,
    TextField,
    Typography,
    Button,
    ButtonGroup,
    Divider,
    Menu,
    MenuItem
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { IoIosArrowDown, WarningIcon } from '@/components/icons';
import tonIcon from '@/assets/images/ton.png';
import Slider from '@mui/material/Slider';
import { useSearchParams } from 'react-router-dom';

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

const enum PositionType {
    LONG = 'long',
    SHORT = 'short'
}

export const TradingForm: FC = () => {
    const [searchParams] = useSearchParams();
    const type = searchParams.get('type'); // 'short' или 'long'
    console.log(type, 'type');

    const [orderType, setOrderType] = useState('market');
    const [leverageValue, setLeverageValue] = useState(2);
    const [stopLossValue, setStopLossValue] = useState('4.9581');
    const [takeProfitValue, setTakeProfitValue] = useState('6.01895');
    const [stopAnchorEl, setStopAnchorEl] = useState<null | HTMLElement>(null);
    const [selectedStopType, setSelectedStopType] = useState<string | null>(null);

    const handleStopClick = (event: React.MouseEvent<HTMLElement>) => {
        setStopAnchorEl(event.currentTarget);
    };

    const handleStopMenuClose = (option?: string) => {
        if (option) {
            setSelectedStopType(option);
            setOrderType('stop');
        }
        setStopAnchorEl(null);
    };

    return (
        <div 
            className="h-full overflow-y-auto overscroll-none"
            style={{ 
                WebkitOverflowScrolling: 'touch',
                touchAction: 'pan-y pinch-zoom',
                height: '100dvh',
                padding: 0,
                margin: 0
            }}
        >
            <Box 
                sx={{ 
                    bgcolor: '#1E1E1E', 
                    p: 2, 
                    color: '#fff', 
                    pb: '140px',
                }}
            >
                <StyledToggleButtonGroup
                    value={orderType}
                    exclusive
                    onChange={(_, newValue) => {
                        if (newValue !== null) {
                            setOrderType(newValue);
                            newValue !== 'stop' && setSelectedStopType(null);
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
                        onClick={(event: React.MouseEvent<HTMLElement>) => handleStopClick(event)}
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

                <Menu
                    anchorEl={stopAnchorEl}
                    open={Boolean(stopAnchorEl)}
                    onClose={() => handleStopMenuClose()}
                    PaperProps={{
                        sx: {
                            backgroundColor: '#4B5563',
                            color: '#fff',
                            mt: 1,
                            width: '259px',
                            '& .MuiList-root': {
                                padding: 0,
                                height: '76px',
                            },
                            '& .MuiMenuItem-root': {
                                fontSize: '15px',
                                minHeight: '38px',
                                color: '#fff',
                                padding: '0 16px'
                            }
                        }
                    }}
                >
                    <MenuItem onClick={() => handleStopMenuClose('Stop Market')}>
                        Stop Market
                    </MenuItem>
                    <MenuItem onClick={() => handleStopMenuClose('Stop Limit')}>
                        Stop Limit
                    </MenuItem>
                </Menu>

                {/* Price Input Section */}
                {orderType === 'stop' && selectedStopType === 'Stop Limit' ? (
                    <>
                        <Box sx={{ mb: 2 }}>
                            <StyledTextField
                                fullWidth
                                value="1"
                                variant="standard"
                                InputProps={{
                                    startAdornment: (
                                        <Box sx={{ display: 'flex', alignItems: 'center', ml: "20px" }}>
                                            <Typography>Stop</Typography>
                                        </Box>
                                    ),
                                }}
                            />
                        </Box>
                        <Box sx={{ mb: 2 }}>
                            <StyledTextField
                                fullWidth
                                value="1"
                                variant="standard"
                                InputProps={{
                                    startAdornment: (
                                        <Box sx={{ display: 'flex', alignItems: 'center', ml: "20px" }}>
                                            <Typography>Limit</Typography>
                                        </Box>
                                    ),
                                }}
                            />
                        </Box>
                    </>
                ) : (
                    <Box sx={{ mb: 2 }}>
                        <StyledTextField
                            fullWidth
                            value="1"
                            variant="standard"
                            InputProps={{
                                startAdornment: (
                                    <Box sx={{ display: 'flex', alignItems: 'center', ml: "20px" }}>
                                        <Typography>
                                            {orderType === 'market' ? 'Market Price' : 
                                            orderType === 'limit' ? 'Limit' : 'Stop'}
                                        </Typography>
                                    </Box>
                                ),
                            }}
                        />
                    </Box>
                )}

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

                <Box sx={{ position: 'relative', mb: "40px" }}>
                    <StyledTextField
                        fullWidth
                        variant="standard"
                        value={`x${leverageValue}`}
                        onChange={(e) => {
                            const value = e.target.value.replace('x', '');
                            const numValue = Number(value);
                            if (!isNaN(numValue) && numValue <= 75) {
                                setLeverageValue(numValue);
                            } else if (value === '') {
                                setLeverageValue(0);
                            }
                        }}
                        onBlur={() => {
                            if (leverageValue < 2) {
                                setLeverageValue(2);
                            }
                        }}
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

                <Box>
                    <Box sx={{ 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'center',
                        mb: '20px'
                    }}>
                        <Typography sx={{ fontSize: '15px' }}>Position size</Typography>
                        <Typography sx={{ fontSize: '15px' }}>1.9869 TON</Typography>
                    </Box>

                    <Box sx={{ 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'center',
                        mb: '20px'
                    }}>
                        <Typography sx={{ fontSize: '15px' }}>Entry price</Typography>
                        <Typography sx={{ fontSize: '15px' }}>5.3596 USD</Typography>
                    </Box>

                    <Box sx={{ 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'center',
                        mb: '20px'
                    }}>
                        <Typography sx={{ fontSize: '15px' }}>Est. Liq. Price</Typography>
                        <Typography sx={{ fontSize: '15px' }}>3.85501 USD</Typography>
                    </Box>
                    <Box sx={{ 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'center',
                        mb: '20px'
                    }}>
                        <Typography sx={{ fontSize: '15px' }}>Reward Points</Typography>
                        <Typography sx={{ fontSize: '15px' }}>0</Typography>
                    </Box>
                    <Box sx={{ 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'center',
                        mb: '20px'
                    }}>
                        <Typography sx={{ fontSize: '15px' }}>Price impact</Typography>
                        <Typography sx={{ fontSize: '15px' }}>0.00%</Typography>
                    </Box>
                </Box>

                <Box sx={{ position: 'relative', mx: -3 }}>
                    <Divider sx={{ 
                        backgroundColor: '#707579',
                    }}/>
                </Box>

                <Box sx={{ mb: 2, mt: "20px" }}>
                    <Box sx={{ 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'center', 
                        mb: 1 
                    }}>
                        <Typography sx={{ fontSize: '15px', fontWeight: 600 }}>
                            Stop loss {stopLossValue}
                        </Typography>
                        <Typography color="error" sx={{ fontSize: '15px' }}>-0.15 TON (0.78$)</Typography>
                    </Box>
                    <Box sx={{ 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'center' 
                    }}>
                        <ButtonGroup sx={{ gap: '15px' }}>
                            <Button sx={{ 
                                width: '47px',
                                maxWidth: '47px',
                                height: '26px', 
                                fontSize: '15px',
                                padding: 0,
                                color: "#686867",
                                border: '1px solid #686867',
                                textTransform: 'none',
                                borderRadius: '5px !important'
                            }}>None</Button>
                            <Button sx={{ 
                                width: '47px',
                                maxWidth: '47px',
                                height: '26px', 
                                fontSize: '15px',
                                color: "#686867",
                                border: '1px solid #686867',
                                padding: 0,
                                borderRadius: '5px !important'
                            }}>-15%</Button>
                            <Button sx={{ 
                                width: '47px',
                                maxWidth: '47px',
                                height: '26px', 
                                fontSize: '15px',
                                color: "#686867",
                                border: '1px solid #686867',
                                padding: 0,
                                borderRadius: '5px !important'
                            }}>-25%</Button>
                            <Button sx={{ 
                                width: '47px',
                                maxWidth: '47px',
                                height: '26px', 
                                fontSize: '15px',
                                color: "#686867",
                                border: '1px solid #686867',
                                padding: 0,
                                borderRadius: '5px !important'
                            }}>-50%</Button>
                        </ButtonGroup>
                        <TextField
                            variant="standard"
                            value={stopLossValue}
                            onChange={(e) => setStopLossValue(e.target.value)}
                            sx={{
                                width: '95px',
                                '& .MuiInputBase-input': {
                                    fontSize: '15px',
                                    textAlign: 'right',
                                    color: '#fff'
                                },
                                '& .MuiInput-underline:before': {
                                    borderBottomColor: '#707579'
                                },
                                '& .MuiInput-underline:hover:before': {
                                    borderBottomColor: '#707579'
                                },
                                '& .MuiInput-underline:after': {
                                    borderBottomColor: '#707579'
                                }
                            }}
                        />
                    </Box>
                </Box>

                <Box sx={{ mb: 3 }}>
                    <Box sx={{ 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'center', 
                        mb: 1 
                    }}>
                        <Typography sx={{ fontSize: '15px', fontWeight: 600 }}>
                            Take profit {takeProfitValue}
                        </Typography>
                        <Typography sx={{ fontSize: '15px', color: '#16A34A' }}>+0.25 TON (1.36$)</Typography>
                    </Box>
                    <Box sx={{ 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'center' 
                    }}>
                        <Box sx={{ display: 'flex', gap: '15px' }}>
                            <Button sx={{ 
                                width: '47px',
                                minWidth: '47px',
                                height: '26px', 
                                fontSize: '15px',
                                padding: 0,
                                color: "#686867",
                                border: '1px solid #686867',
                                textTransform: 'none',
                                borderRadius: '5px'
                            }}>25%</Button>
                            <Button sx={{ 
                                width: '47px',
                                minWidth: '47px',
                                height: '26px', 
                                fontSize: '15px',
                                color: "#686867",
                                border: '1px solid #686867',
                                padding: 0,
                                borderRadius: '5px'
                            }}>50%</Button>
                            <Button sx={{ 
                                width: '47px',
                                minWidth: '47px',
                                height: '26px', 
                                fontSize: '15px',
                                color: "#686867",
                                border: '1px solid #686867',
                                padding: 0,
                                borderRadius: '5px'
                            }}>100%</Button>
                            <Button sx={{ 
                                width: '47px',
                                minWidth: '47px',
                                height: '26px', 
                                fontSize: '15px',
                                color: "#686867",
                                border: '1px solid #686867',
                                padding: 0,
                                borderRadius: '5px'
                            }}>300%</Button>
                        </Box>
                        <TextField
                            variant="standard"
                            value={takeProfitValue}
                            onChange={(e) => setTakeProfitValue(e.target.value)}
                            sx={{
                                width: '95px',
                                '& .MuiInputBase-input': {
                                    fontSize: '15px',
                                    textAlign: 'right',
                                    color: '#fff'
                                },
                                '& .MuiInput-underline:before': {
                                    borderBottomColor: '#707579'
                                },
                                '& .MuiInput-underline:hover:before': {
                                    borderBottomColor: '#707579'
                                },
                                '& .MuiInput-underline:after': {
                                    borderBottomColor: '#707579'
                                }
                            }}
                        />
                    </Box>
                </Box>

                <Button 
                    variant="contained" 
                    color={type === PositionType.SHORT ? 'error' : 'success'}
                    fullWidth
                    size="large"
                >
                    {orderType === 'market' ? 'Market' : 
                     orderType === 'limit' ? 'Limit' : 
                     selectedStopType === 'Stop Limit' ? 'Stop Limit' : 'Stop Market'} {type?.toUpperCase()}
                </Button>
            </Box>
        </div>
    );
};
