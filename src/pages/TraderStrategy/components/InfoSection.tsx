import React, { useMemo } from 'react';
import { Box, Typography, Button } from '@mui/material';
import { styled } from '@mui/material/styles';
import tonIcon from '@/assets/images/ton.png';
import stormTradeLogo from "@/pages/IndexPage/stormTradeLogo.png";
import { InfoIcon, ShareIcon, WarningIcon } from '@/components/icons';
import { useTelegramShare } from '@/hooks';
import { retrieveLaunchParams } from '@telegram-apps/sdk-react';
import { useQuery } from '@tanstack/react-query';
import { UserResponse } from '@/types/user';
import { UserServiceApi } from '@/api/userServiceApi';
import { formatNumber } from '@/utils';
import { ORACLE_API } from '@/api/oracleApi';
import { Strategy } from '@/api/trustApi';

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
    strategyData?: Strategy;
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
    availableProfit,
    strategyData,
}) => {
    const { initData } = retrieveLaunchParams();
	const { shareContent } = useTelegramShare();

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
        queryKey: ["userData-referrals"],
        queryFn: () => UserServiceApi.getUser(),
        retry: false,
        refetchOnWindowFocus: false,
        staleTime: Infinity,
    });

    const languageCode = initData?.user?.languageCode || 'en';
    
    const progressData = useMemo(() => {
        // --- New Calculation Logic for 3 Segments --- 
        const currentInvestorDeposit = investorDeposit ?? 0;
        
        // Calculate adjusted AUM (вычитаем инвесторский депозит, если он есть)
        const adjustedAum = Math.max(0, aum - currentInvestorDeposit);
        
        // Calculate total sum - это 100%
        const totalSum = traderFunds + aum;
        
        // Calculate percentages based on totalSum
        const traderFundsPerc = totalSum > 0 
            ? Math.round((traderFunds / totalSum) * 100) 
            : 0;
        // Calculate investor % only if they have a deposit and are not the creator
        const investorDepositPerc = !isCreator && currentInvestorDeposit > 0 && totalSum > 0 
            ? Math.round((currentInvestorDeposit / totalSum) * 100) 
            : 0;
        // Calculate adjusted AUM percentage (representing other investors, без текущего инвестора)
        const aumPerc = totalSum > 0 
            ? Math.round((adjustedAum / totalSum) * 100) 
            : 0;
        
        // Ensure percentages sum to 100%
        const sumPerc = traderFundsPerc + investorDepositPerc + aumPerc;
        let finalTraderFundsPerc = traderFundsPerc;
        let finalInvestorDepositPerc = investorDepositPerc;
        let finalAumPerc = aumPerc;
        
        // Adjust if sum is not 100 due to rounding
        if (sumPerc !== 100 && sumPerc !== 0) {
            // Find largest percentage and adjust it
            if (traderFundsPerc >= investorDepositPerc && traderFundsPerc >= aumPerc) {
                finalTraderFundsPerc += (100 - sumPerc);
            } else if (investorDepositPerc >= traderFundsPerc && investorDepositPerc >= aumPerc) {
                finalInvestorDepositPerc += (100 - sumPerc);
            } else {
                finalAumPerc += (100 - sumPerc);
            }
        }

        // Format values
        const formattedTraderFunds = formatNumber(traderFunds, false);
        const formattedInvestorDeposit = formatNumber(currentInvestorDeposit, false);
        const formattedAdjustedAum = formatNumber(adjustedAum, false);
        // Ensure totalWinRate is a number before calling toFixed
        const numericWinRate = Number(totalWinRate);
        const formattedWinRate = !isNaN(numericWinRate) ? numericWinRate.toFixed(2) : 0; // Provide a fallback like '0.00' or 'N/A'
        const formattedAvailableProfit = formatNumber(availableProfit ?? 0, false);

        return {
            formattedTraderFunds,
            formattedInvestorDeposit,
            formattedAum: formattedAdjustedAum, // Возвращаем adjusted AUM
            formattedWinRate,
            formattedAvailableProfit,
            traderFundsPerc: finalTraderFundsPerc,
            investorDepositPerc: finalInvestorDepositPerc,
            otherInvestorsPerc: finalAumPerc // Используем скорректированные проценты
        };
    }, [isCreator, traderFunds, investorDeposit, aum, totalWinRate, tradingFrequency, tradingDays, availableProfit]);

    // Create array of sections to sort them by width (decreasing order)
    const progressSections = [
        {
            id: 'trader',
            percentage: progressData.traderFundsPerc,
            color: "#53BC4C",
            label: `${progressData.traderFundsPerc}%`,
            gradient: 'linear-gradient(90deg, #53BC4C 0%, #265623 100%)'
        },
        {
            id: 'aum',
            percentage: progressData.otherInvestorsPerc,
            color: "#D4AF37",
            label: `${progressData.otherInvestorsPerc}%`,
            gradient: 'linear-gradient(90deg, #FFD235 0%, #997E20 100%)'
        }
    ];

    // Add investor section conditionally
    if (progressData.investorDepositPerc > 0) {
        progressSections.push({
            id: 'investor',
            percentage: progressData.investorDepositPerc,
            color: "#4A90E2",
            label: `${progressData.investorDepositPerc}%`,
            gradient: 'linear-gradient(90deg, #FF5D00 0%, #993800 100%)'
        });
    }

    // Sort sections by percentage (width) in decreasing order
    progressSections.sort((a, b) => b.percentage - a.percentage);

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
                 {/* Render sections in decreasing width order */}
                 {progressSections.map(section => (
                     <ProgressSection
                         key={section.id}
                         color={section.color}
                         sx={{ width: `${section.percentage}%`, fontSize: 12, background: section.gradient }}
                     >
                          {section.label}
                     </ProgressSection>
                 ))}
                 
                 {/* Simplified fallback for 0 total */} 
                 {(traderFunds + aum + (investorDeposit ?? 0)) === 0 && (
                     <ProgressSection
                         color="#888" // Placeholder color
                         sx={{ width: `100%`, fontSize: 12 }}
                     >
                         0%
                     </ProgressSection>
                 )}
            </ProgressBar>

            <Box sx={{ display: 'flex', alignItems: 'center' }}>
                {/* Column 1: Trader Funds (Always visible) */}
                <InfoColumn>
                    <InfoLabel>
                        <Box sx={{ width: 7, height: 7, background: 'linear-gradient(180deg, #53BC4C 0%, #265623 100%)',  borderRadius: '2px' }} />
                        <Box sx={{ position: 'relative' }}>
                            <Typography sx={{ color: 'white', fontSize: 12 }}>Trader Funds</Typography>
                            <Box sx={{ position: 'absolute', right: '-14px', bottom: '10px' }}>
                                <InfoIcon withFill={false} />
                            </Box>
                        </Box>
                    </InfoLabel>
                    <InfoValue sx={{ marginLeft: '12px', fontSize: 10 }}>{progressData.formattedTraderFunds} TON</InfoValue>
                </InfoColumn>

                 {/* Column 2: AUM (Other Investors) (Always visible) */} 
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
                    <InfoValue sx={{ marginLeft: '12px', fontSize: 10 }}>{progressData.formattedAum} TON</InfoValue>
                </InfoColumn>

                {/* Column 3: Your Deposit (conditional) */} 
                {!isCreator && progressData.investorDepositPerc > 0 && ( 
                    <InfoColumn sx={{ marginLeft: '52px' }}>
                        <InfoLabel>
                            <Box sx={{ width: 7, height: 7, background: 'linear-gradient(180deg, #FF5D00 0%, #993800 100%)', borderRadius: '2px' }} />
                            <Box sx={{ position: 'relative' }}>
                                <Typography sx={{ color: 'white', fontSize: 12 }}>My Funds</Typography>
                                <Box sx={{ position: 'absolute', right: '-14px', bottom: '10px' }}>
                                    <InfoIcon withFill={false} />
                                </Box>
                            </Box>
                        </InfoLabel>
                        <InfoValue sx={{ marginLeft: '12px', fontSize: 10 }}>{progressData.formattedInvestorDeposit} TON</InfoValue>
                    </InfoColumn>
                )}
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
                <InfoValue>{tradingFrequency}</InfoValue>
            </InfoRow>

            <InfoRow>
                <InfoLabel>
                    <Typography sx={{ color: 'white', fontSize: 15 }}>Trading Days</Typography>
                    <Box sx={{ position: 'absolute', right: '-15px', bottom: '10px' }}>
                        <InfoIcon withFill={false} />
                    </Box>
                </InfoLabel>
                <InfoValue>{tradingDays}</InfoValue>
            </InfoRow>

            <Typography sx={{ color: 'white', fontSize: 15,  mb: 1 }}>
                Strategy description
            </Typography>
            
            <StrategyDescription>
                {strategyDescription}
            </StrategyDescription>

            <Box className="flex gap-[10px]">
                <ActionButton onClick={() => {
                    if (!strategyData) {
                        console.error("Strategy data is not available.");
                        return;
                    }

                    const referralLink = userData?.referral_link || '';
                    const currentStrategyId = strategyId; // ID of the page we are currently on

                    // Generate the list of pools text
                    const poolName = `Pool №1 (7d)`; // Keep user's edit
                    // Use placeholder for missing PnL

                    const isPositive = parseFloat(strategyData.roi) > 0;
                    const profitFormatted = (isPositive ? '+' : '-') + new Intl.NumberFormat('en-US', {
                        style: 'currency',
                        currency: 'USD'
                    }).format(Math.abs(1000));
                    const roiNum = parseFloat(strategyData.roi_percentage) / 100;
                    const roiFormatted = `${roiNum >= 0 ? '+' : ''}${formatNumber(roiNum, false, 2)}%`;
                    // Updated text format
                    const poolListText = `\n${poolName}:\n📊 PnL ${profitFormatted} / ROI ${roiFormatted}`;

                    // Construct the full share texts
                    const ruIntro = "Умные деньги здесь — залетай в наши пулы и зарабатывай на трейдерской альфе в 3 клика 🥷\n";
                    const enIntro = "Smart money here — join our pools and earn on alpha trader's edge effortlessly in just 3 clicks 🥷\n";

                    const ruText = `${ruIntro}\n${poolListText}`;
                    const enText = `${enIntro}\n${poolListText}`;

                    console.log('referralLink', referralLink,'ruText',ruText);
                    // Use the URL of the current strategy page as the primary share URL
                    const primaryShareUrl = `https://t.me/TractionEyeTestBot/app?startapp=${referralLink}__strategyId=${currentStrategyId}`;

                    shareContent(
                        primaryShareUrl, // Primary URL to share
                        languageCode === 'ru' ? ruText : enText // Full text including the list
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