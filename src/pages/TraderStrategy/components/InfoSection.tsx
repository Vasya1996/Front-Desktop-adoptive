import React, { useMemo } from 'react';
import { Box, Typography, Button } from '@mui/material';
import { styled } from '@mui/material/styles';
import tonIcon from '@/assets/images/ton.png';
import stormTradeLogo from "@/pages/IndexPage/stormTradeLogo.png";
import { InfoIcon, ShareIcon, WarningIcon } from '@/components/icons';
import { useTelegramShare } from '@/hooks';
import { retrieveLaunchParams } from '@telegram-apps/sdk-react';
import { useQuery } from '@tanstack/react-query';
import { useTonAddress } from '@tonconnect/ui-react';
import { UserResponse } from '@/types/user';
import { UserServiceApi } from '@/api/userServiceApi';
import { formatNumber } from '@/utils';
import { ORACLE_API } from '@/api/oracleApi';

const Card = styled(Box)({
    background: 'linear-gradient(60deg, #494433 15%,rgb(43, 40, 37) 100%)',
    borderRadius: '10px',
    padding: '20px 10px',
    border: 'none',
});

const ProgressBar = styled(Box)({
    height: '24px',
    borderRadius: '20px',
    overflow: 'hidden',
    display: 'flex',
    marginBottom: '20px',
});

const ProgressSection = styled(Box)<{ color: string }>(({ color }) => ({
    height: '24px',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    color: 'white', fontSize: 15,
    fontWeight: 'bold',
    backgroundColor: color,
    border: 'none',
    borderRight: 'none',
    borderLeft: 'none',
    margin: 0,
    padding: 0,
    minWidth: '25px',
}));

const InfoRow = styled(Box)({
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '15px',
});

const InfoColumn = styled(Box)({
    display: 'flex',
    flexDirection: 'column',
    marginBottom: '15px',
});

const InfoLabel = styled(Box)({
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
    position: 'relative',
});

const InfoValue = styled(Typography)({
    color: 'white',
    fontSize: 15,
    fontWeight: 'medium',
});

const ActionButton = styled(Button)({
    width: '100%',
    height: '40px',
    borderRadius: '10px',
    border: '1px solid #AFAFAF',
    color: '#AFAFAF',
    textTransform: 'none',
    fontSize: '15px',
    '&:hover': {
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
    }
});

const StrategyDescription = styled(Typography)({
    color: '#CFD1D3',
    fontSize: '10px',
    marginBottom: '20px',
    lineHeight: '22px',
    maxWidth: 302
});

interface InfoSectionProps {
    traderFunds: number;
    aum: number;
    tradingProtocol?: string;
    collateral?: string;
    totalWinRate: number;
    tradingFrequency: number;
    tradingDays: number;
    strategyDescription: string;
    onWithdraw: () => void;
    strategyId: string;
    isLoading?: boolean;
    isCreator: boolean;
    investorDeposit?: number;
    availableProfit?: number;
}

export const InfoSection: React.FC<InfoSectionProps> = ({
    traderFunds,
    aum,
    totalWinRate,
    tradingFrequency,
    tradingDays,
    strategyDescription,
    onWithdraw,
    strategyId,
    isLoading = false,
    isCreator,
    investorDeposit,
    availableProfit
}) => {
    const { initData } = retrieveLaunchParams();
	const { shareContent } = useTelegramShare();

    const userFriendlyAddress = useTonAddress();

    // Fetch TON price from Oracle API
    const { data: tonPriceData } = useQuery<number>({
        queryKey: ['oraclePrice', 'TON'],
        queryFn: () => ORACLE_API.getAssetPrice('TON'),
        staleTime: 3 * 60 * 1000, // 3 minutes cache
        refetchInterval: 3 * 60 * 1000, // Optional: Refetch every 3 minutes
        refetchOnWindowFocus: true, // Optional: Refetch on window focus
    });

    // You can now use tonPriceData where needed, e.g., for converting profit
    // console.log("Current TON Price:", tonPriceData);

    const { data: userData } = useQuery<UserResponse>({
        queryKey: ["userData", userFriendlyAddress],
        queryFn: () => UserServiceApi.getUser(userFriendlyAddress),
        retry: false,
        refetchOnWindowFocus: false,
        staleTime: Infinity,
        enabled: !!userFriendlyAddress,
    });

    const languageCode = initData?.user?.languageCode || 'en';
    
    const progressData = useMemo(() => {
        const primaryFunds = isCreator ? traderFunds : (investorDeposit ?? 0);
        const totalPool = primaryFunds + aum;

        const primaryPercentage = totalPool > 0 ? Math.round((primaryFunds / totalPool) * 100) : 0;
        const aumPercentage = 100 - primaryPercentage;

        let displayPrimaryPercentage = primaryPercentage;
        let displayAumPercentage = aumPercentage;
        
        if (primaryPercentage >= 0 && primaryPercentage < 6 && aumPercentage > 6) {
            displayPrimaryPercentage = 6;
            displayAumPercentage = 94;
        } else if (aumPercentage >= 0 && aumPercentage < 6 && primaryPercentage > 6) {
            displayAumPercentage = 6;
            displayPrimaryPercentage = 94;
        } else if (primaryPercentage === 0 && aumPercentage === 0) {
            displayPrimaryPercentage = 50;
            displayAumPercentage = 50;
        } else if (primaryPercentage < 6 && aumPercentage < 6) {
            // Optional: handle case where both are small, maybe distribute proportionally to 12% total?
            // Or just let them be small if that makes sense.
            // Example: Keep original small values if both < 6
        }

        const formattedPrimaryFunds = formatNumber(primaryFunds);
        const formattedAum = formatNumber(aum);
        const formattedWinRate = totalWinRate.toFixed(2);
        const formattedTradingFrequency = tradingFrequency;
        const formattedTradingDays = tradingDays;
        const formattedAvailableProfit = formatNumber(availableProfit ?? 0);

        return {
            primaryPercentage,
            aumPercentage,
            displayPrimaryPercentage,
            displayAumPercentage,
            formattedPrimaryFunds,
            formattedAum,
            formattedWinRate,
            formattedTradingFrequency,
            formattedTradingDays,
            formattedAvailableProfit,
            primaryLabel: isCreator ? 'Trader funds' : 'Your deposit'
        };
    }, [isCreator, traderFunds, investorDeposit, aum, totalWinRate, tradingFrequency, tradingDays, availableProfit]);

    if (isLoading) {
        return <Box sx={{ p: 2, color: 'white' }}>Loading strategy data...</Box>;
    }

    return (
        <>
        <Card>
            <Box sx={{ 
                display: 'flex', 
                flexDirection: 'row', 
                alignItems: 'center', 
                mb: 2, 
                minHeight: '35px', 
                padding: '4px 4px 8px 12px', 
                fontSize: '10px', 
                border: "1px solid #FFD235", 
                borderRadius: "4px", 
                color: "#FFD235",
                '@media (max-width: 390px)': {
                    fontSize: '8px',
                }
            }}>
                <WarningIcon size={24} className="mr-[10px]" />
                This pool will be unavailable to new users if your balance falls below 10% of the total assets under your management.
            </Box>
            <ProgressBar>
                <ProgressSection
                    color="#53BC4C" 
                    sx={{ 
                        width: `${progressData.displayPrimaryPercentage}%`, 
                        fontSize: 12,
                        background: 'linear-gradient(90deg, #53BC4C 0%, #265623 100%)'
                    }}
                >
                    {progressData.primaryPercentage}%
                </ProgressSection>
                <ProgressSection 
                    color="#D4AF37" 
                    sx={{ 
                        width: `${progressData.displayAumPercentage}%`, 
                        fontSize: 12,
                        background: 'linear-gradient(90deg, #FFD235 0%, #997E20 100%)'
                    }}
                >
                    {progressData.aumPercentage}%
                </ProgressSection>
            </ProgressBar>

            <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <InfoColumn>
                    <InfoLabel>
                        <Box sx={{ width: 7, height: 7, background: 'linear-gradient(180deg, #53BC4C 0%, #265623 100%)',  borderRadius: '2px' }} />
                        <Box sx={{ position: 'relative' }}>
                            <Typography sx={{ color: 'white', fontSize: 12 }}>{progressData.primaryLabel}</Typography>
                            <Box sx={{ position: 'absolute', right: '-14px', bottom: '10px' }}>
                                <InfoIcon withFill={false} />
                            </Box>
                        </Box>
                    </InfoLabel>
                    <InfoValue sx={{ marginLeft: '12px', fontSize: 10 }}>${progressData.formattedPrimaryFunds}</InfoValue>
                </InfoColumn>

                <InfoColumn sx={{ marginLeft: '52px' }}>
                    <InfoLabel>
                        <Box sx={{ width: 7, height: 7, background: 'linear-gradient(180deg, #FFD235 0%, #997E20 100%)', borderRadius: '2px' }} />
                        <Box sx={{ position: 'relative' }}>
                            <Typography sx={{ color: 'white', fontSize: 12 }}>AUM</Typography>
                            <Box sx={{ position: 'absolute', right: '-14px', bottom: '10px' }}>
                                <InfoIcon withFill={false} />
                            </Box>
                        </Box>
                    </InfoLabel>
                    <InfoValue sx={{ marginLeft: '12px', fontSize: 10 }}>${progressData.formattedAum}</InfoValue>
                </InfoColumn>
            </Box>

            <InfoRow>
                <InfoLabel>
                    <Typography sx={{ color: 'white', fontSize: 15 }}>Trading protocol</Typography>
                    <Box sx={{ position: 'absolute', right: '-15px', bottom: '10px' }}>
                        <InfoIcon withFill={false} />
                    </Box>
                </InfoLabel>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <img className='rounded-[6px]' src={stormTradeLogo} alt="Protocol" width={24} height={24} />
                </Box>
            </InfoRow>

            <InfoRow>
                <InfoLabel>
                    <Typography sx={{ color: 'white', fontSize: 15 }}>Collateral</Typography>
                    <Box sx={{ position: 'absolute', right: '-15px', bottom: '10px' }}>
                        <InfoIcon withFill={false} />
                    </Box>
                </InfoLabel>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <img className='rounded-full' src={tonIcon} alt="TON" width={24} height={24} />
                </Box>
            </InfoRow>

            <InfoRow>
                <InfoLabel>
                    <Typography sx={{ color: 'white', fontSize: 15 }}>Total Win Rate</Typography>
                    <Box sx={{ position: 'absolute', right: '-15px', bottom: '10px' }}>
                        <InfoIcon withFill={false} />
                    </Box>
                </InfoLabel>
                <InfoValue>{progressData.formattedWinRate}%</InfoValue>
            </InfoRow>

            <InfoRow>
                <InfoLabel>
                    <Typography sx={{ color: 'white', fontSize: 15 }}>Trading Frequency</Typography>
                    <Box sx={{ position: 'absolute', right: '-15px', bottom: '10px' }}>
                        <InfoIcon withFill={false} />
                    </Box>
                </InfoLabel>
                <InfoValue>{progressData.formattedTradingFrequency}</InfoValue>
            </InfoRow>

            <InfoRow>
                <InfoLabel>
                    <Typography sx={{ color: 'white', fontSize: 15 }}>Trading Days</Typography>
                    <Box sx={{ position: 'absolute', right: '-15px', bottom: '10px' }}>
                        <InfoIcon withFill={false} />
                    </Box>
                </InfoLabel>
                <InfoValue>{progressData.formattedTradingDays}</InfoValue>
            </InfoRow>

            <Typography sx={{ color: 'white', fontSize: 15,  mb: 1 }}>
                Strategy description
            </Typography>
            
            <StrategyDescription>
                {strategyDescription}
            </StrategyDescription>

            <Box className="flex gap-[10px]">
                <ActionButton 	
                    onClick={() => {
                    shareContent(
                        `https://t.me/TractionEyebot/app?startapp=${userData?.referral_link}__strategyId=${strategyId}`,
                        languageCode === 'ru' ? "Умные деньги здесь — залетай в наш пул и зарабатывай на трейдерской альфе в 3 клика 🥷" : "Smart money here — join our pool and earn on alpha trader's edge effortlessly in just 3 clicks 🥷",
                    );
                }}>
                    <ShareIcon size={18} color="#AFAFAF" className="mr-[5px]"/> Share strategy
                </ActionButton>
                <ActionButton onClick={onWithdraw}>
                    Withdraw
                </ActionButton>
            </Box>
        </Card>
        <Typography sx={{ color: 'white', fontSize: 15, mt: "20px", marginBottom: '10px' }}>
            Rewards
        </Typography>
        <Card sx={{ padding: '20px' }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <Box sx={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'space-between' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <img 
                            src={tonIcon}
                            alt="TON" 
                            className='rounded-full h-[24px] w-[24px] mr-[6px]'
                        />
                        <Typography sx={{ color: 'white', fontSize: 15, fontWeight: 500, lineHeight: '22px' }}>
                            TON
                        </Typography>
                    </Box>
                    <Typography sx={{ color: 'white', fontSize: 15 }}>
                        {availableProfit ? formatNumber(availableProfit) : 0} TON
                    </Typography>
                </Box>
                <Box sx={{ textAlign: 'right' }}>
                    <Typography sx={{ color: '#A6A9AE', fontSize: 10 }}>
                        ${availableProfit ? formatNumber(availableProfit * (tonPriceData ?? 0)) : 0}
                    </Typography>
                </Box>
            </Box>
            
            <Button 
                sx={{ 
                    width: '100%', 
                    height: 40, 
                    backgroundColor: '#FFD235', 
                    color: 'black', 
                    borderRadius: '10px',
                    fontSize: '15px',
                    fontWeight: 'bold',
                    marginTop: '20px',
                    '&:hover': {
                        backgroundColor: '#E5BD30'
                    },
                    textTransform: 'none'
                }}
            >
                Claim
            </Button>
        </Card>
        </>
    );
};