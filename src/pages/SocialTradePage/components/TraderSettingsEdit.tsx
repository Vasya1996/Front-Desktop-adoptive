import { FC, useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Select, MenuItem, TextField, Box } from '@mui/material';
import { IoIosArrowDown, LinkIcon } from '@/components/icons';
import { useSmallScreen } from '@/hooks';
import tonIcon from '@/assets/images/ton.png';
import stormTradeLogo from "@/pages/IndexPage/stormTradeLogo.png";
import omnistonIcon from '@/assets/images/omniston-icon.svg';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Strategy, TRUST_API, UpdateStrategyPayload } from '@/api/trustApi';
import { CACHE_OPTIONS_FAST } from '@/constants/cache';
import toast from 'react-hot-toast';
import { ToastNotification, getToastStyle } from '@/components/ui/ToastNotification';
import { safeRetrieveLaunchParams as retrieveLaunchParams } from '@/utils/launchParams';

interface CollateralToken {
    value: string;
    name: string;
    ticker: string;
    icon: JSX.Element;
}

const collateralTokens: CollateralToken[] = [
    {
        value: 'TON',
        name: 'Toncoin',
        ticker: 'TON',
        icon: (
            <img
                src={tonIcon}
                alt="Toncoin"
                width="26"
                height="26"
                style={{ borderRadius: '50%' }}
            />
        )
    }
];

export const TraderSettingsEdit: FC = () => {
    const { strategyId } = useParams<{ strategyId: string }>();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { initData } = retrieveLaunchParams();
    const userId = initData?.user?.id as number;

    if (!strategyId) {
        return (
            <div className="flex flex-col min-h-screen bg-[#060606] overflow-y-auto">
                <div className="h-[60px] flex items-center justify-center border-b border-gray-800">
                    <h1 className="text-white text-[17px] font-normal">
                        Error
                    </h1>
                </div>
                <div className="flex flex-col flex-1 px-5 pt-[16px] overflow-y-auto">
                    <div className="flex justify-center items-center h-64">
                        <div className="text-red-500">Strategy ID is required</div>
                    </div>
                </div>
            </div>
        );
    }
    const isSmallScreen = useSmallScreen();

    const [collateral, setCollateral] = useState('TON');
    const [protocol, setProtocol] = useState('storm');
    const [strategyName, setStrategyName] = useState('');
    const [strategyNameError, setStrategyNameError] = useState(false);
    const [strategyDescription, setStrategyDescription] = useState('');
    const [descriptionError, setDescriptionError] = useState(false);
    const [telegramChannel, setTelegramChannel] = useState('');
    const [telegramChannelError, setTelegramChannelError] = useState(false);

    // API call to get strategy data
    const { data: strategyData, isLoading } = useQuery<Strategy>({
        queryKey: ['strategy', strategyId],
        queryFn: () => TRUST_API.getStrategy(strategyId),
        refetchOnWindowFocus: true,
        enabled: !!strategyId,
        ...CACHE_OPTIONS_FAST
    });

    // Mutation for updating strategy
    const updateStrategyMutation = useMutation({
        mutationFn: (payload: UpdateStrategyPayload) => TRUST_API.updateStrategy(payload),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['userStrategies', userId] });
            queryClient.invalidateQueries({ queryKey: ['strategy', strategyId] });
            toast.success(
                <ToastNotification title="Strategy updated successfully" />,
                { style: getToastStyle(), icon: <></> }
            );
            navigate('/my-strategies');
        },
        onError: (error) => {
            console.error('Error updating strategy:', error);
            toast.error(
                <ToastNotification title="Failed to update strategy" />,
                { style: getToastStyle(), icon: <></> }
            );
        },
    });

    // Fill initial data when strategyData is loaded
    useEffect(() => {
        if (strategyData) {
            setStrategyName(strategyData.name || strategyData.trader_name || '');
            setStrategyDescription(strategyData.description || '');
            setTelegramChannel(strategyData.tg_channel || '');
            setCollateral(strategyData.collateral || 'TON');
            setProtocol(strategyData.protocol?.toLowerCase() || 'storm');
        }
    }, [strategyData]);

    const handleStrategyNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setStrategyName(e.target.value);
        if (strategyNameError) {
            setStrategyNameError(false);
        }
    };

    const handleTelegramChannelChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setTelegramChannel(e.target.value);
        if (telegramChannelError) {
            setTelegramChannelError(false);
        }
    };

    const validateTelegramChannel = (channel: string): boolean => {
        if (!channel.trim()) {
            return true; // Поле не обязательное
        }
        // Все ссылки t.me: username (https://t.me/username) или инвайт (https://t.me/+U0r5gbhVnYY0OWMy)
        const telegramRegex = /^https:\/\/t\.me\/[^\s]+$/;
        return telegramRegex.test(channel.trim());
    };

    const handleUpdateStrategy = () => {
        let hasErrors = false;

        if (!strategyName.trim()) {
            setStrategyNameError(true);
            hasErrors = true;
        }

        if (!strategyDescription.trim()) {
            setDescriptionError(true);
            hasErrors = true;
        }

        if (telegramChannel.trim() && !validateTelegramChannel(telegramChannel)) {
            setTelegramChannelError(true);
            hasErrors = true;
        }

        if (hasErrors) {
            return;
        }

        // Call update strategy API
        updateStrategyMutation.mutate({
            id: Number(strategyId),
            description: strategyDescription,
            name: strategyName,
            tg_channel: telegramChannel
        });
    };


    const handleDescriptionChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setStrategyDescription(e.target.value);
        if (e.target.value.trim()) {
            setDescriptionError(false);
        }
    };

    const selectStyles = {
        height: '48px',
        backgroundColor: '#222222',
        borderRadius: '15px',
        color: 'white',
        '& .MuiOutlinedInput-notchedOutline': {
            border: 'none'
        },
        '& .MuiPaper-root': {
            backgroundColor: '#222222'
        }
    };

    const selectStylesDisabled = {
        height: '48px',
        backgroundColor: '#454545',
        borderRadius: '15px',
        color: 'white',
        '& .MuiOutlinedInput-notchedOutline': {
            border: 'none'
        },
        '& .MuiPaper-root': {
            backgroundColor: '#454545'
        }
    };

    const menuProps = {
        PaperProps: {
            sx: {
                bgcolor: '#222222',
                marginTop: '4px',
                borderRadius: '15px',
                '& .MuiMenuItem-root': {
                    color: 'white',
                    '&:hover': {
                        backgroundColor: 'rgba(255, 255, 255, 0.05)'
                    },
                    '&.Mui-selected': {
                        backgroundColor: 'rgba(255, 255, 255, 0.1)',
                        '&:hover': {
                            backgroundColor: 'rgba(255, 255, 255, 0.15)'
                        }
                    }
                }
            }
        }
    };

    if (isLoading) {
        return (
            <div className="flex flex-col min-h-screen bg-[#060606] overflow-y-auto">
                <div className="h-[60px] flex items-center justify-center border-b border-gray-800">
                    <h1 className="text-white text-[17px] font-normal">
                        Edit strategy
                    </h1>
                </div>
                <div className="flex flex-col flex-1 px-5 pt-[16px] overflow-y-auto">
                    <div className="flex justify-center items-center h-64">
                        <div className="text-white">Loading...</div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col min-h-screen bg-[#060606] overflow-y-auto">
            <div className="h-[60px] flex items-center justify-center border-b border-gray-800">
                <h1 className="text-white text-[17px] font-normal">
                    Edit strategy
                </h1>
            </div>

            <div className="flex flex-col flex-1 px-5 pt-[16px] overflow-y-auto">

            <div className="mb-[16px]">
                    <div className="flex items-center justify-between mb-[8px]">
                        <span className="text-white text-[15px] whitespace-nowrap">
                            Strategy name<span className="text-red-500 ml-1">*</span>
                        </span>
                    </div>
                    <TextField
                        value={strategyName}
                        onChange={handleStrategyNameChange}
                        placeholder="Give a name to your strategy"
                        error={strategyNameError}
                        variant="outlined"
                        fullWidth
                        sx={{
                            '& .MuiOutlinedInput-root': {
                                height: '48px',
                                backgroundColor: '#222222',
                                color: 'white',
                                fontSize: '12px',
                                lineHeight: '22px',
                                borderRadius: '15px',
                                '&:hover': {
                                    '& .MuiOutlinedInput-notchedOutline': {
                                        border: 'none'
                                    }
                                },
                                '&.Mui-focused': {
                                    '& .MuiOutlinedInput-notchedOutline': {
                                        border: 'none'
                                    }
                                },
                                '& .MuiInputBase-input': {
                                    padding: '12px 12px 12px 0',
                                    color: 'white',
                                    fontSize: '12px',
                                    marginLeft: '12px',
                                    '&::placeholder': {
                                        color: '#AFAFAF',
                                        opacity: 1
                                    }
                                }
                            },
                            '& .MuiOutlinedInput-notchedOutline': {
                                border: 'none'
                            }
                        }}
                    />
                    {strategyNameError && (
                        <div className="text-red-500 text-[13px] mt-1">
                            This field is required
                        </div>
                    )}
                </div>
                <div className="mb-[14px]">
                    <div className="flex flex-col">
                        <span className="text-white text-[15px] mb-[4px] whitespace-nowrap">
                            Strategy description<span className="text-red-500 ml-1">*</span>
                        </span>
                        <span className="text-[#AFAFAF] text-[12px] mb-[8px] whitespace-nowrap">
                            Boost followers&apos; trust
                        </span>
                    </div>
                    <div className="relative">
                        <textarea
                            value={strategyDescription}
                            onChange={handleDescriptionChange}
                            className={`w-full h-[134px] bg-[#222222] rounded-[15px] p-3 text-white text-[12px] placeholder:text-[#AFAFAF] focus:outline-none pr-12`}
                            placeholder={`Specify:
• recommended deposit and maximum leverage
• maximum daily losses
• minimum / maximum trade duration and trading pairs`}
                            maxLength={300}
                        />
                        <div className="absolute bottom-3 right-3 text-[#AFAFAF] text-[12px]">
                            {strategyDescription.length}/300
                        </div>
                    </div>
                    {descriptionError && (
                        <div className="flex justify-between text-[13px] mt-1">
                            <div className="text-red-500">This field is required</div>
                        </div>
                    )}
                </div>
                <div className="mb-[16px]">
                    <div className="flex flex-col">
                        <span className="text-white text-[15px] mb-[4px] whitespace-nowrap">
                            Telegram channel
                        </span>
                        <span className="text-[#AFAFAF] text-[12px] mb-[8px] whitespace-nowrap">
                            All strategy viewers will see the channel link
                        </span>
                    </div>
                    <TextField
                        value={telegramChannel}
                        onChange={handleTelegramChannelChange}
                        placeholder="Add a link to your telegram channel or chat"
                        error={telegramChannelError}
                        variant="outlined"
                        fullWidth
                        InputProps={{
                            startAdornment: (
                                <Box sx={{ display: 'flex', alignItems: 'center', mr: '10px', ml: '0px' }}>
                                    <LinkIcon size={15} color="#AFAFAF" />
                                </Box>
                            ),
                        }}
                        sx={{
                            '& .MuiOutlinedInput-root': {
                                height: '48px',
                                backgroundColor: '#222222',
                                color: 'white',
                                fontSize: '12px',
                                lineHeight: '22px',
                                borderRadius: '15px',
                                '&:hover': {
                                    '& .MuiOutlinedInput-notchedOutline': {
                                        border: 'none'
                                    }
                                },
                                '&.Mui-focused': {
                                    '& .MuiOutlinedInput-notchedOutline': {
                                        border: 'none'
                                    }
                                },
                                '& .MuiInputBase-input': {
                                    padding: '12px 12px 12px 0',
                                    color: 'white',
                                    fontSize: '12px',
                                    '&::placeholder': {
                                        color: '#AFAFAF',
                                        opacity: 1
                                    }
                                }
                            },
                            '& .MuiOutlinedInput-notchedOutline': {
                                border: 'none'
                            }
                        }}
                    />
                    {telegramChannelError && (
                        <div className="text-red-500 text-[13px] mt-1">
                            Invalid format. Use: https://t.me/username
                        </div>
                    )}
                </div>

                <div className="mb-[16px]">
                    <label className="text-white text-[15px] block mb-2">
                        Select collateral
                    </label>
                    <Select
                        value={collateral}
                        onChange={(e) => setCollateral(e.target.value)}
                        fullWidth
                        IconComponent={() => <IoIosArrowDown className="text-[#E0E0E0] mr-2" size={20} />}
                        sx={selectStyles}
                        MenuProps={menuProps}
                    >
                        {collateralTokens.map((token) => (
                            <MenuItem key={token.value} value={token.value}>
                                <div className="flex items-center gap-2">
                                    {token.icon}
                                    <span className='text-[12px]'>{token.name} ({token.ticker})</span>
                                </div>
                            </MenuItem>
                        ))}
                    </Select>
                </div>


                <div className="mb-[32px]">
                    <label className="text-white text-[15px] block mb-2">
                        Select a trading protocol
                    </label>
                    <Select
                        value={protocol}
                        onChange={(e) => setProtocol(e.target.value)}
                        fullWidth
                        disabled
                        IconComponent={() => <></>}
                        sx={{
                            ...selectStylesDisabled,
                            '& .Mui-disabled': {
                                color: '#898989',
                                WebkitTextFillColor: '#898989',
                            },
                            '& .MuiOutlinedInput-notchedOutline': {
                                border: 'none'
                            }
                        }}
                        MenuProps={menuProps}
                    >
                        {protocol === 'stonfi' ? (
                            <MenuItem value="stonfi" disabled>
                                <div className="flex items-center gap-2">
                                    <img src={omnistonIcon} alt="Omniston" width="26" height="26" className='rounded-[6px]' />
                                    <span className='text-[12px]'>Spot trading any token via Omniston</span>
                                </div>
                            </MenuItem>
                        ) : (
                            <MenuItem value="storm" disabled>
                                <div className="flex items-center gap-2">
                                    <img src={stormTradeLogo} alt="Storm Trade DEX" width="26" height="26" className='rounded-full' />
                                    <span className='text-[12px]'>Storm Trade DEX</span>
                                </div>
                            </MenuItem>
                        )}
                    </Select>
                </div>

                {!isSmallScreen && <div className="flex-1" />}

                <div className="mb-[143px]">
                    <button
                        className="w-full py-2 rounded-[15px] font-medium h-[48px] bg-[#E0E0E0] text-black disabled:opacity-50"
                        onClick={handleUpdateStrategy}
                        disabled={updateStrategyMutation.isPending}
                    >
                        {updateStrategyMutation.isPending ? 'Saving...' : 'Save'}
                    </button>
                </div>
            </div>

        </div>
    );
};
