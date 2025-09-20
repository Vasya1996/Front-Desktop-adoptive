/* eslint-disable @typescript-eslint/no-explicit-any */
import { FC, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MyStrategiesIcon } from '@/components/icons';
import { WarningIcon } from '@/components/icons';
import { LeaderboardCard } from './Leaderboard/LeaderboardCard';
import { Box, Button, IconButton, Typography } from '@mui/material';
import { useSmallScreen } from '@/hooks';
import { useTonConnectLogin } from '@/hooks/useTonConnectLogin';
import { useQuery } from '@tanstack/react-query';
import { TRUST_API } from '@/api/trustApi';
import { CACHE_OPTIONS_FAST } from '@/constants';
import { retrieveLaunchParams } from '@telegram-apps/sdk-react';
import { FixedSizeList, ListChildComponentProps, FixedSizeListProps } from "react-window";
import { useLocalStorageSubscription, setLocalStorageWithEvent } from '@/hooks/useLocalStorageSubscription';
import { LocalStorageKeys } from '@/constants/localStorage';
import DollarWithWingsIcon from '@/assets/images/dollarWithWings.png';
import { CloseIcon } from '@/components/icons';
import { StyledBottomSheet } from '@/components/ui/StyledBottomSheet';
import { getStrategyUrl } from '@/utils';
const ListComponent = FixedSizeList as unknown as React.ComponentType<FixedSizeListProps<any>>;

export const MyStrategy: FC = () => {
    const navigate = useNavigate();
    const { isConnected, connectWallet } = useTonConnectLogin(false);
    const isSmallScreen = useSmallScreen();
    const [hasClickedCreate, setHasClickedCreate] = useState(false);

    const { data: investorData, isLoading: isInvestorDataLoading } = useQuery({
        queryKey: ['investorData'],
        queryFn: () => TRUST_API.getInvestor({ id: userId }),
        refetchOnWindowFocus: true,
        ...CACHE_OPTIONS_FAST
    });

    const { initData } = retrieveLaunchParams();
    const userId = initData?.user?.id as number;

    const { data: userStrategies, isLoading: isUserStrategiesLoading } = useQuery({
        queryKey: ['userStrategies', userId],
        queryFn: () => TRUST_API.getUserStrategies(userId),
        refetchOnWindowFocus: true,
        refetchInterval: 10000,
        ...CACHE_OPTIONS_FAST
    });

    const handleCreateStrategy = () => {
        if (isConnected) {
            navigate('/trader-code');
          } else {
            setHasClickedCreate(true);
            connectWallet();
          }
    };

    // Эффект для отслеживания подключения кошелька
    useEffect(() => {
        if (isConnected && hasClickedCreate) {
            navigate('/trader-code');
        }
    }, [isConnected, hasClickedCreate, navigate]);

    const rowRenderer = ({ index, style }: ListChildComponentProps) => {
        const item = [...userStrategies ?? [], ...userStrategies ?? [], ...userStrategies ?? [], ...userStrategies ?? [], ...userStrategies ?? [], ...userStrategies ?? [], ...userStrategies ?? [], ...userStrategies ?? [], ...userStrategies ?? [], ...userStrategies ?? []][index];
        const isCreator = item.creator_id === userId;

        return (
            <div style={{ ...style, padding: "0 20px 20px", marginTop: "16px" }}>
                <LeaderboardCard
                    trader={item}
                    isCreator={true}
                    // isCreator={isCreator}
                    handleMyStrategyClick={() => navigate(getStrategyUrl(item.id, isCreator))}
                    index={index}
                />
            </div>
        );
    };

    if((userStrategies?.length === 0 || !userStrategies) && !isUserStrategiesLoading && !isInvestorDataLoading) {
        return (
            <div className="flex flex-col items-center px-5 text-center">
                <div>
                    <MyStrategiesIcon
                        size={98}
                        isActive={false}
                        className={`${isSmallScreen ? 'my-[16px]' : 'my-[20px]'}`}
                    />
                </div>
                <h2 className={`text-white text-[26px] font-bold px-2 ${isSmallScreen ? 'mb-[16px]' : 'mb-10'}`}>
                    Hi! You haven&apos;t started using trader strategies yet
                </h2>
                <div className={`text-left w-full px-2 ${isSmallScreen ? 'mb-[32px]' : 'mb-10'}`}>
                    <h3 className="text-white text-[15px] bold mb-[16px]">
                        Experienced trader?
                    </h3>
                    <div className="text-white mb-[16px] flex ml-[10px]">
                        <span className="mr-2">•</span>
                        <p className='text-[15px] leading-[22px]'>Create a strategy and earn from fees for profitably managing others&apos; capital.</p>
                    </div>
                    <div className="rounded-lg py-1 px-[10px] h-[38px] flex items-center">
                        <WarningIcon size={18} />
                        <p className="text-[#FFD235] text-[10px] leading-[15px] ml-[5px]">
                            Once a strategy is created, a trader will not be able to follow other strategies
                        </p>
                    </div>
                </div>
                <button 
                    className="w-full bg-[#E0E0E0] text-black py-2 rounded-[15px] font-medium h-[48px]"
                    onClick={handleCreateStrategy}
                >
                    Create strategy
                </button>
            </div>
        );
    }

    return (
        <Box
            className="relative h-full w-full touch-none"
            sx={{
                overflow: "hidden",
                WebkitOverflowScrolling: "touch",
                touchAction: "pan-y pinch-zoom",
                "&::-webkit-scrollbar-thumb": {
                    background: "#FFD235",
                    borderRadius: "4px",
                },
                "&::-webkit-scrollbar": {
                    width: "4px",
                },
            }}
        >  
            <Box className="h-[calc(100vh-148px)] w-full">
                <ListComponent 
                    width="100%" 
                    height={investorData?.is_trader ? window.innerHeight - 220 : window.innerHeight - 150}  
                    itemCount={userStrategies?.length ? 10 : 0} 
                    itemSize={136}
                >
                    {rowRenderer}
                </ListComponent>
            </Box>
            {/* {!investorData?.is_trader && !isInvestorDataLoading && ( */}
                <Box
                    className="absolute bottom-[20px] left-1/2 -translate-x-1/2 max-w-[350px] w-[90%] flex justify-center"
                    sx={{
                        background: 'transparent !important',
                        backdropFilter: 'none'
                    }}
                >
                <button
                    className="w-full bg-[#E0E0E0] text-black py-2 rounded-[15px] font-medium h-[48px]"
                    onClick={handleCreateStrategy}
                >
                    Create new strategy
                </button>
                </Box>
            {/* )} */}
        </Box>
    )
};
 
export const WithdrawSuccessDrawer: FC = () => {
    const [isOpen, setIsOpen] = useState(true);
    const paymentId = useLocalStorageSubscription(LocalStorageKeys.paymentCreated);

    const { data: paymentStatus } = useQuery({
        queryKey: ['paymentStatus', paymentId],
        queryFn: () => TRUST_API.getPaymentStatus(paymentId || ''),
        enabled: !!paymentId,
        refetchInterval: 10000,
        staleTime: 0,
    });

    useEffect(() => {
        if (paymentStatus?.status === 'confirmed') {
            setIsOpen(true);
        }
    }, [paymentStatus]);

    useEffect(() => {
        if (isOpen) {
            setLocalStorageWithEvent(LocalStorageKeys.paymentCreated, '');
        }
    }, [isOpen]);

    const handleClose = () => {
        setIsOpen(false);
        setLocalStorageWithEvent(LocalStorageKeys.paymentCreated, '');
    };

    if (!paymentId) return null;

    return (
        <StyledBottomSheet
            open={isOpen}
            onClose={handleClose}
        >
        <Box sx={{ p: 5, maxHeight: '85vh', overflowY: 'auto', overscrollBehavior: 'none' }}>
            <Box className="relative flex flex-col items-center mb-4">
                <img 
                    src={DollarWithWingsIcon}
                    alt="Dollar" 
                    width={100} 
                    height={100}
                    className="mb-[10px]"
                />
                <IconButton 
                    onClick={handleClose} 
                    sx={{ 
                        p: 0, 
                        color: 'white',
                        position: 'absolute',
                        right: "12px",
                        top: "-4px",
                    }}
                >
                    <CloseIcon color="#A6A9AE" withCircle={false} />
                </IconButton>
            </Box>

            <Box className="mb-[50px]">
                <Typography 
                    sx={{ 
                        color: 'white',
                        fontSize: '15px',
                        textAlign: 'center',
                        fontWeight: 500,
                        fontFamily: 'Roboto, sans-serif'
                    }}
                >
                    You have successfully withdrawn funds<br/>from the voxdecaelo strategy
                </Typography>
            </Box>
                <Button 
                    sx={{
                        width: '100%',
                        height: '40px',
                        backgroundColor: '#FFD235',
                        color: '#1F2937',
                        borderRadius: '10px',
                        fontSize: '15px',
                        marginBottom: '20px',
                        textTransform: 'none',
                        fontWeight: 500,
                    }}
                    onClick={handleClose}
                >
                    Okay
                </Button>
            </Box>
        </StyledBottomSheet>
    );
}; 