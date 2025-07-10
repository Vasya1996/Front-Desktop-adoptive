import React, { useMemo, useState, useEffect } from 'react';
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
import { Strategy, TRUST_API } from '@/api/trustApi';
import { ClaimSuccessModal } from './ClaimSuccessModal';
import { ToastNotification, getToastStyle } from '@/components/ui/ToastNotification';
import { toast } from 'react-hot-toast';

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
    isInvestor: boolean;
    isTraderButNotCreator: boolean;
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
    isInvestor,
    isTraderButNotCreator
}) => {
    const { initData } = retrieveLaunchParams();
	const { shareContent } = useTelegramShare();
    const [activeTooltip, setActiveTooltip] = useState<string | null>(null);
    const [tooltipPosition, setTooltipPosition] = useState({ top: 0 });
    const [isClaimModalOpen, setIsClaimModalOpen] = useState(false);
    const [isClaimLoading, setIsClaimLoading] = useState(false);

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
    
    const handleClaim = async () => {
        if (!availableProfit || availableProfit <= 0) {
            toast.error(
                <ToastNotification title="No rewards available to claim" />,
                { style: getToastStyle(), icon: <></> }
            );
            return;
        }

        const userId = initData?.user?.id;
        if (!userId) {
            toast.error(
                <ToastNotification title="User ID not found" />,
                { style: getToastStyle(), icon: <></> }
            );
            return;
        }

        setIsClaimLoading(true);
        try {
            const response = await TRUST_API.claimInvestorStrategy({
                amount: availableProfit,
                investor_id: userId,
                strategy_id: Number(strategyId)
            });

            if (response.success) {
                setIsClaimModalOpen(true);
            } else {
                toast.error(
                    <ToastNotification title="Temporary issue with the TON provider. Please try again later." />,
                    { style: getToastStyle(), icon: <></> }
                );
            }
        } catch (error) {
            console.error('Error claiming rewards:', error);
            toast.error(
                <ToastNotification title="Temporary issue with the TON provider. Please try again later." />,
                { style: getToastStyle(), icon: <></> }
            );
        } finally {
            setIsClaimLoading(false);
        }
    };
    
    const toggleTooltip = (key: string, event: React.MouseEvent) => {
        const target = event.currentTarget;
        const rect = target.getBoundingClientRect();
        setActiveTooltip(prev => {
            if (prev === key) {
                return null;
            }
            setTooltipPosition({
                top: rect.top + rect.height / 2
            });
            return key;
        });
    };

    // Add useEffect to handle clicks outside the tooltip
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent | TouchEvent) => {
            const target = event.target as HTMLElement;

            // If no tooltip is active, do nothing.
            if (!activeTooltip) {
                return;
            }

            // Check if the click was on any element that triggers a tooltip
            // or within the content of any tooltip.
            const clickedOnTrigger = target.closest('[data-tooltip-trigger="true"]');
            const clickedOnContent = target.closest('[data-tooltip-content="true"]');

            if (clickedOnTrigger || clickedOnContent) {
                // If the click is on a trigger, its own onClick handler (`toggleTooltip`) will manage the state.
                // If the click is on the content of an active tooltip, it should remain open.
                return;
            }

            // If the click is outside of any trigger and any tooltip content,
            // and a tooltip is active, then close it.
            setActiveTooltip(null);
        };

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('touchstart', handleClickOutside); // Add touchstart listener
        
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('touchstart', handleClickOutside); // Remove touchstart listener
        };
    }, [activeTooltip]); // Re-subscribe if activeTooltip changes to ensure the closure has the latest value for activeTooltip.

    const progressData = useMemo(() => {
        const tf = Number(traderFunds ?? 0);
        const currentTotalAum = Number(aum ?? 0);
        const myFunds = (!isCreator && investorDeposit) ? Number(investorDeposit ?? 0) : 0;

        // AUM of other investors
        const otherAum = Math.max(0, currentTotalAum - myFunds);

        // Denominator for percentage calculation based on the formula:
        // traderFunds + AUM (currentTotalAum from props).
        const denominator = tf + currentTotalAum;

        let tfPerc = 0;
        let myFundsPerc = 0;
        let otherAumPerc = 0;

        if (denominator > 0) {
            tfPerc = (tf / denominator) * 100;
            myFundsPerc = (myFunds / denominator) * 100;
            otherAumPerc = (otherAum / denominator) * 100;
        }

        // Round percentages
        let rTfPerc = Math.round(tfPerc);
        let rMyFundsPerc = Math.round(myFundsPerc);
        let rOtherAumPerc = Math.round(otherAumPerc);

        // Adjust for rounding errors to sum to 100%
        const roundedSum = rTfPerc + rMyFundsPerc + rOtherAumPerc;
        if (denominator > 0 && roundedSum !== 100) {
            const diff = 100 - roundedSum;
            // Add difference to the largest component (based on raw percentage)
            if (tfPerc >= myFundsPerc && tfPerc >= otherAumPerc) {
                rTfPerc += diff;
            } else if (myFundsPerc >= tfPerc && myFundsPerc >= otherAumPerc) {
                rMyFundsPerc += diff;
            } else {
                rOtherAumPerc += diff;
            }
        }
        
        // Ensure no percentage is negative after adjustment (e.g. if diff was large and negative)
        rTfPerc = Math.max(0, rTfPerc);
        rMyFundsPerc = Math.max(0, rMyFundsPerc);
        rOtherAumPerc = Math.max(0, rOtherAumPerc);

        // Final clamping to ensure individual percentages don't exceed 100 and sum is 100
        // This step is crucial if one component is very dominant or due to prior adjustments.
        if (denominator > 0) {
            const finalSumCheck = rTfPerc + rMyFundsPerc + rOtherAumPerc;
            if (finalSumCheck !== 100) {
                // If sum is off, try to normalize. This simple re-distribution might be needed for edge cases.
                if (rTfPerc + rMyFundsPerc + rOtherAumPerc > 100 ) { // if > 100, reduce largest
                    if (rTfPerc >= rMyFundsPerc && rTfPerc >= rOtherAumPerc) rTfPerc = 100 - rMyFundsPerc - rOtherAumPerc;
                    else if (rMyFundsPerc >= rTfPerc && rMyFundsPerc >= rOtherAumPerc) rMyFundsPerc = 100 - rTfPerc - rOtherAumPerc;
                    else rOtherAumPerc = 100 - rTfPerc - rMyFundsPerc;
                } // if < 100, was handled by adding diff to largest, but can re-check
            }
        }

        const numericWinRate = Number(totalWinRate);

        return {
            formattedTraderFunds: formatNumber(tf, false),
            formattedInvestorDeposit: formatNumber(myFunds, false),
            formattedAum: formatNumber(otherAum, false), // This is "Other Investors AUM" value
            formattedWinRate: !isNaN(numericWinRate) ? numericWinRate.toFixed(2) : '0',
            formattedAvailableProfit: formatNumber(availableProfit ?? 0, false),
            traderFundsPerc: rTfPerc,
            investorDepositPerc: rMyFundsPerc,
            otherInvestorsPerc: rOtherAumPerc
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

    // Texts for tooltips - you can centralize or manage them as needed
    const tooltipTexts: Record<string, string> = {
        traderFunds: "Trader's total assets",
        aum: "Assets Under Management",
        myFunds: "Your total assets",
        tradingProtocol: "Protocol through which trading is conducted",
        collateral: "Deposit token",
        totalWinRate: "The percentage of profitable trades over all time",
        tradingFrequency: "Number of trades executed in 7 days",
        tradingDays: "Number of days in the service since the first trade"
    };

    if (isLoading) {
        return <Box sx={{ p: 2, color: 'white' }}>Loading strategy data...</Box>;
    }

    return (
        <>
        <Card>
            {!isTraderButNotCreator && (<Box sx={{ 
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
            </Box>)}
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
                <InfoColumn>
                    <InfoLabel>
                        <Box sx={{ width: 7, height: 7, background: 'linear-gradient(180deg, #53BC4C 0%, #265623 100%)',  borderRadius: '2px' }} />
                        <Typography sx={{ color: 'white', fontSize: 12 }}>Trader Funds</Typography>
                        <Box sx={{ position: 'absolute', right: '-16px', bottom: '5px' }}>
                            <Box 
                                onClick={(e) => toggleTooltip('traderFunds', e)} 
                                sx={{ cursor: 'pointer', position: 'relative', display: 'inline-block' }} 
                                data-tooltip-trigger="true"
                            >
                                <InfoIcon withFill={false} size={14}/>
                                {activeTooltip === 'traderFunds' && (
                                    <Typography 
                                        sx={{
                                            ...tooltipStyles,
                                            position: 'fixed',
                                            left: 30,
                                            top: `${tooltipPosition.top}px`,
                                            transform: 'translateY(-50%)',
                                        }} 
                                        data-tooltip-content="true"
                                    >
                                        {tooltipTexts.traderFunds}
                                    </Typography>
                                )}
                            </Box>
                        </Box>
                    </InfoLabel>
                    <InfoValue sx={{ marginLeft: '12px', fontSize: 10 }}>{progressData.formattedTraderFunds} TON</InfoValue>
                </InfoColumn>

                <InfoColumn sx={{ marginLeft: '52px' }}> 
                    <InfoLabel>
                        <Box sx={{ width: 7, height: 7, background: 'linear-gradient(180deg, #FFD235 0%, #997E20 100%)', borderRadius: '2px' }} />
                        <Typography sx={{ color: 'white', fontSize: 12 }}>AUM</Typography>
                        <Box sx={{ position: 'absolute', right: '6px', bottom: '5px' }}>
                            <Box 
                                onClick={(e) => toggleTooltip('aum', e)} 
                                sx={{ cursor: 'pointer', position: 'relative', display: 'inline-block' }} 
                                data-tooltip-trigger="true"
                            >
                                <InfoIcon withFill={false} size={14} />
                                {activeTooltip === 'aum' && (
                                    <Typography 
                                        sx={{
                                            ...tooltipStyles,
                                            position: 'fixed',
                                            left: 30,
                                            top: `${tooltipPosition.top}px`,
                                            transform: 'translateY(-50%)',
                                        }} 
                                        data-tooltip-content="true"
                                    >
                                        {tooltipTexts.aum}
                                    </Typography>
                                )}
                            </Box>
                        </Box>
                    </InfoLabel>
                    <InfoValue sx={{ marginLeft: '12px', fontSize: 10 }}>{progressData.formattedAum} TON</InfoValue>
                </InfoColumn>

                {!isCreator && progressData.investorDepositPerc > 0 && ( 
                    <InfoColumn sx={{ marginLeft: '52px' }}>
                        <InfoLabel>
                            <Box sx={{ width: 7, height: 7, background: 'linear-gradient(180deg, #FF5D00 0%, #993800 100%)', borderRadius: '2px' }} />
                            <Typography sx={{ color: 'white', fontSize: 12 }}>My Funds</Typography>
                            <Box sx={{ position: 'absolute', right: '-14px', bottom: '5px' }}>
                                <Box 
                                    onClick={(e) => toggleTooltip('myFunds', e)} 
                                    sx={{ cursor: 'pointer', position: 'relative', display: 'inline-block' }} 
                                    data-tooltip-trigger="true"
                                >
                                    <InfoIcon withFill={false} size={14}/>
                                    {activeTooltip === 'myFunds' && (
                                        <Typography 
                                            sx={{
                                                ...tooltipStyles,
                                                position: 'fixed',
                                                left: 30,
                                                top: `${tooltipPosition.top}px`,
                                                transform: 'translateY(-50%)',
                                            }} 
                                            data-tooltip-content="true"
                                        >
                                            {tooltipTexts.myFunds}
                                        </Typography>
                                    )}
                                </Box>
                            </Box>
                        </InfoLabel>
                        <InfoValue sx={{ marginLeft: '12px', fontSize: 10 }}>{progressData.formattedInvestorDeposit} TON</InfoValue>
                    </InfoColumn>
                )}
            </Box>

            {(Object.keys(tooltipTexts) as Array<keyof typeof tooltipTexts>).slice(3).map((key) => {
                const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
                 let valueComponent;
                 if (key === 'tradingProtocol') {
                    valueComponent = (
                        <Box sx={{ display: 'flex', alignItems: 'center' }}>
                            <img className='rounded-[6px]' src={stormTradeLogo} alt="Protocol" width={24} height={24} />
                        </Box>
                    );
                 } else if (key === 'collateral') {
                    valueComponent = (
                        <Box sx={{ display: 'flex', alignItems: 'center' }}>
                            <img className='rounded-full' src={tonIcon} alt="TON" width={24} height={24} />
                        </Box>
                    );
                 } else if (key === 'totalWinRate') {
                    valueComponent = <InfoValue>{progressData.formattedWinRate}%</InfoValue>;
                 } else if (key === 'tradingFrequency') {
                    valueComponent = <InfoValue>{tradingFrequency}</InfoValue>;
                 } else if (key === 'tradingDays') {
                    valueComponent = <InfoValue>{tradingDays}</InfoValue>;
                 }

                return (
                    <InfoRow key={key}>
                        <InfoLabel>
                            <Typography sx={{ color: 'white', fontSize: 15 }}>{label}</Typography>
                            <Box sx={{ position: 'absolute', right: '-18px', bottom: '5px' }}>
                                <Box 
                                    onClick={(e) => toggleTooltip(key, e)} 
                                    sx={{ cursor: 'pointer', position: 'relative', display: 'inline-block' }} 
                                    data-tooltip-trigger="true"
                                >
                                    <InfoIcon withFill={false} size={16}/>
                                    {activeTooltip === key && (
                                        <Typography 
                                            sx={{
                                                ...tooltipStyles,
                                                position: 'fixed',
                                                left: 30,
                                                top: `${tooltipPosition.top}px`,
                                                transform: 'translateY(-50%)',
                                            }} 
                                            data-tooltip-content="true"
                                        >
                                            {tooltipTexts[key]}
                                        </Typography>
                                    )}
                                </Box>
                            </Box>
                        </InfoLabel>
                        {valueComponent}
                    </InfoRow>
                );
            })}

            <Typography sx={{ color: 'white', fontSize: 15,  mb: 1 }}>
                Strategy Description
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

                    // console.log('referralLink', referralLink,'ruText',ruText); // Kept for potential debugging
                    // Use the URL of the current strategy page as the primary share URL
                    const primaryShareUrl = `https://t.me/TractionEyeTestBot/app?startapp=${referralLink}__strategyId=${currentStrategyId}`;

                    shareContent(
                        primaryShareUrl, // Primary URL to share
                        languageCode === 'ru' ? ruText : enText // Full text including the list
                    );
                }}>
                    <ShareIcon size={18} color="#AFAFAF" className="mr-[5px]"/> Share strategy
                </ActionButton>
                {isCreator && (
                    <ActionButton onClick={onWithdraw}>
                        Withdraw
                    </ActionButton>
                )}
            </Box>
        </Card>
        { isInvestor && (
            <>
            
     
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
                onClick={handleClaim}
                disabled={isClaimLoading || !availableProfit || availableProfit <= 0}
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
                    '&:disabled': {
                        backgroundColor: '#A6A9AE',
                        color: '#666',
                        cursor: 'not-allowed'
                    },
                    textTransform: 'none'
                }}
            >
                {isClaimLoading ? 'Claiming...' : 'Claim'}
            </Button>
        </Card>
        </>
        )}
        
        <ClaimSuccessModal 
            isOpen={isClaimModalOpen}
            onClose={() => setIsClaimModalOpen(false)}
        />
        </>
    );
};

const tooltipStyles = {
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    backdropFilter: 'blur(5px)',
    color: 'white',
    padding: '8px 12px',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: 'normal',
    zIndex: 1000,
    width: 'calc(100% - 60px)',
    boxShadow: '0px 2px 10px rgba(0,0,0,0.3)',
    textAlign: 'left',
    whiteSpace: 'normal',
};