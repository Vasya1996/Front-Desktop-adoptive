import React, { useMemo, useState, useEffect } from 'react';
import { Box, Typography, Button } from '@mui/material';
import { styled } from '@mui/material/styles';
import tonIcon from '@/assets/images/ton.png';
import stormTradeLogo from "@/pages/IndexPage/stormTradeLogo.png";
import omnistonIcon from '@/assets/images/omniston-icon.svg';
import { InfoIcon, ShareIcon, WarningIcon, UserIcon, FollowersIcon } from '@/components/icons';
import { useTelegramShare } from '@/hooks';
import { retrieveLaunchParams } from '@telegram-apps/sdk-react';
import { useQuery } from '@tanstack/react-query';
import { UserResponse } from '@/types/user';
import { UserServiceApi } from '@/api/userServiceApi';
import { formatNumber } from '@/utils';
import { Strategy, TRUST_API } from '@/api/trustApi';
import { ClaimSuccessModal } from './ClaimSuccessModal';
import { ToastNotification, getToastStyle } from '@/components/ui/ToastNotification';
import { toast } from 'react-hot-toast';
import { useTonConnectLogin } from '@/hooks/useTonConnectLogin';

const Card = styled(Box)({
    background: '#222222',
    borderRadius: '10px',
    padding: '20px 10px',
    border: 'none',
});

const ProgressBar = styled(Box)({
    height: '24px',
    borderRadius: '20px',
    overflow: 'hidden',
    display: 'flex',
    marginBottom: '8px',
});

const ProgressSection = styled(Box)<{ color: string }>(({ color }) => ({
    height: '24px',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    color: 'white',
    fontWeight: 'bold',
    backgroundColor: color,
    border: 'none',
    borderRight: 'none',
    borderLeft: 'none',
    margin: 0,
    padding: 0,
    minWidth: '25px',
    fontSize: 12,
}));

const InfoRow = styled(Box)({
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '16px',
});

const InfoColumn = styled(Box)({
    display: 'flex',
    flexDirection: 'column',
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
    height: '43px',
    borderRadius: '15px',
    color: '#FFFFFF',
    padding: '13px 24px',
    textTransform: 'none',
    fontSize: '16px',
    backgroundColor: '#454545',
    '&:disabled': {
        backgroundColor: '#454545',
        color: '#898989',
    },
    '@media (hover: hover)': {
        '&:hover': {
            backgroundColor: 'rgba(255, 255, 255, 0.1)',
        }
    },

});

const StrategyDescription = styled(Typography)({
    color: '#CFD1D3',
    fontSize: '14px',
    marginBottom: '24px',
    lineHeight: '22px',
    whiteSpace: 'pre-wrap',
    wordWrap: 'break-word',
    overflowWrap: 'break-word',
    wordBreak: 'break-word',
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
}) => {
    const { initData } = retrieveLaunchParams();
	const { shareContent } = useTelegramShare();
    const { connectWallet, isConnected } = useTonConnectLogin(false);
    const [activeTooltip, setActiveTooltip] = useState<string | null>(null);
    const [tooltipPosition, setTooltipPosition] = useState({ top: 0 });
    const [isClaimModalOpen, setIsClaimModalOpen] = useState(false);
    const [isClaimLoading, setIsClaimLoading] = useState(false);

    const TON_ADDRESS = 'EQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c';
    
    // Fetch TON price from StonFi API
    const { data: tonPriceData } = useQuery<number | undefined>({
        queryKey: ['stonfiAssetPrice', TON_ADDRESS],
        queryFn: async () => {
            try {
                const response = await fetch(`https://api.ston.fi/v1/assets/${TON_ADDRESS}`);
                if (!response.ok) return undefined;
                const data = await response.json();
                const price = parseFloat(data.asset?.dex_price_usd || data.asset?.dex_usd_price || '0');
                return price > 0 ? price : undefined;
            } catch (error) {
                console.error('Error fetching TON price:', error);
                return undefined;
            }
        },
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
        if (!isConnected) {
            toast.success(
                <ToastNotification title="Connect your wallet to claim rewards" />,
                { style: getToastStyle(), icon: <></> }
            );
            connectWallet();
            return;
        }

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
                amount: availableProfit * 1e9,
                investor_id: userId,
                strategy_id: Number(strategyId)
            });

            if (response.success === true || response.success === undefined || response.error_code === 200) {
                toast.success(
                    <ToastNotification 
                        title="Claim successful" 
                        description={"Rewards have been claimed successfully."} 
                    />,
                    { style: getToastStyle(), icon: <></> }
                );
                setIsClaimModalOpen(true);
            } else {
                toast.error(
                    <ToastNotification 
                        title="Claim failed" 
                        description={"Temporary issue with the TON provider. Please try again later."} 
                    />,
                    { style: getToastStyle(), icon: <></> }
                );
            }
        } catch (error: any) {
            toast.error(
                <ToastNotification 
                    title="Claim failed" 
                    description={"Temporary issue with the TON provider. Please try again later."} 
                />,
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
            formattedTraderFunds: formatNumber(tf, false, 2),
            formattedInvestorDeposit: formatNumber(myFunds, false, 2),
            formattedAum: formatNumber(otherAum, false, 2), // This is "Other Investors AUM" value
            formattedWinRate: !isNaN(numericWinRate) ? numericWinRate.toFixed(2) : '0',
            formattedAvailableProfit: formatNumber(availableProfit ?? 0, false, 2),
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
            color: "#99AAB5",
            label: `${progressData.traderFundsPerc}%`,
        },
        {
            id: 'aum',
            percentage: progressData.otherInvestorsPerc,
            color: "#6480FF",
            label: `${progressData.otherInvestorsPerc}%`,
        }
    ];

    // Add investor section conditionally
    if (progressData.investorDepositPerc > 0) {
        progressSections.push({
            id: 'investor',
            percentage: progressData.investorDepositPerc,
            color: "#00ACA9",
            label: `${progressData.investorDepositPerc}%`,
        });
    }

    // Sort sections by percentage (width) in decreasing order
    progressSections.sort((a, b) => b.percentage - a.percentage);

    const isStonFi = strategyData?.protocol?.toLowerCase() === 'stonfi';
    
    // Texts for tooltips - you can centralize or manage them as needed
    const tooltipTexts: Record<string, string> = {
        totalWinRate: "The percentage of profitable trades over all time",
        traderFunds: "Trader's total assets",
        aum: "Assets Under Management",
        myFunds: "Your total assets",
        tradingProtocol: "Protocol through which trading is conducted",
        collateral: "Deposit token",
        tradingFrequency: "Number of trades executed in 7 days",
        tradesPerWeek: "Number of trades executed in 7 days",
        maxDrawdown: "Maximum percentage decline from a peak to a trough",
        tradingDays: "Number of days in the service since the first trade"
    };

    if (isLoading) {
        return <Box sx={{ p: 2, color: 'white' }}>Loading strategy data...</Box>;
    }

    return (
        <>
        <Card style={{ marginBottom: '24px' }}>
            {isCreator && (<Box sx={{ 
                display: 'flex', 
                flexDirection: 'row', 
                alignItems: 'center', 
                mb: 3, 
                minHeight: '35px', 
                color: "#FFD235",
                '@media (max-width: 390px)': {
                    fontSize: '8px',
                }
            }}>
                <WarningIcon size={24} className="mr-[10px]" />
                <Typography sx={{ fontSize: 12 }}>This pool will be unavailable to new users if your balance falls below 10% of the total assets under your management.</Typography>
            </Box>)}
            <Typography sx={{ color: 'white', fontSize: 15, fontWeight: 'medium', mb: '8px' }}>Capital distribution</Typography>
            <ProgressBar>
                 {/* Render sections in decreasing width order */}
                 {progressSections.map(section => (
                     <ProgressSection
                         key={section.id}
                         color={section.color}
                         sx={{ width: `${section.percentage}%`, fontSize: 12, fontFamily: 'Roboto' }}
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

            <Box sx={{ display: 'flex', alignItems: 'center', mb: '24px' }}>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <UserIcon size={24} color="#99AAB5" />
                    <InfoColumn>
                        <Typography sx={{ color: 'white', fontSize: 12 }}>Trader&apos;s</Typography>
                        <InfoValue sx={{ fontSize: 10 }}>{progressData.formattedTraderFunds} TON</InfoValue>
                    </InfoColumn>
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', ml: '36px' }}>
                    <FollowersIcon size={24} color="#6480FF" />
                    <InfoColumn>
                        <Typography sx={{ color: 'white', fontSize: 12 }}>Followers</Typography>
                        <InfoValue sx={{ fontSize: 10 }}>{progressData.formattedAum} TON</InfoValue>
                    </InfoColumn>
                </Box>

                {!isCreator && progressData.investorDepositPerc > 0 && ( 
                    <Box sx={{ display: 'flex', alignItems: 'center', ml: '36px' }}>
                        <UserIcon size={24} color="#00ACA9" />
                        <InfoColumn>
                            <Typography sx={{ color: 'white', fontSize: 12 }}>My</Typography>
                            <InfoValue sx={{ fontSize: 10 }}>{progressData.formattedInvestorDeposit} TON</InfoValue>
                        </InfoColumn>
                    </Box>
                )}
            </Box>

            {(() => {
                const fieldsToShow = isStonFi 
                    ? ['totalWinRate', 'tradesPerWeek', 'maxDrawdown', 'tradingProtocol', 'collateral']
                    : ['totalWinRate', 'tradingDays', 'tradingFrequency', 'tradingProtocol', 'collateral'];
                
                return fieldsToShow.map((key) => {
                    let label = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
                    if (key === 'tradesPerWeek') {
                        label = 'Trades per week';
                    } else if (key === 'maxDrawdown') {
                        label = 'Max drawdown';
                    } else if (key === 'totalWinRate') {
                        label = 'Total Win Rate';
                    } else if (key === 'tradingProtocol') {
                        label = 'Trading protocol';
                    }
                    let valueComponent;
                    if (key === 'tradingProtocol') {
                        const protocol = strategyData?.protocol?.toLowerCase();
                        const protocolIcon = protocol === 'stonfi' ? omnistonIcon : stormTradeLogo;
                        const protocolAlt = protocol === 'stonfi' ? 'StonFi' : 'Storm Trade';
                        valueComponent = (
                            <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                <img className='rounded-[6px]' src={protocolIcon} alt={protocolAlt} width={24} height={24} />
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
                    } else if (key === 'tradesPerWeek') {
                        valueComponent = <InfoValue>{strategyData?.trades_per_week ?? 0}</InfoValue>;
                    } else if (key === 'maxDrawdown') {
                        const maxDrawdown = strategyData?.max_drawdown ?? 0;
                        valueComponent = <InfoValue>{maxDrawdown.toFixed(2)}%</InfoValue>;
                    } else if (key === 'tradingFrequency') {
                        valueComponent = <InfoValue>{tradingFrequency}</InfoValue>;
                    } else if (key === 'tradingDays') {
                        valueComponent = <InfoValue>{tradingDays}</InfoValue>;
                    }

                    return (
                        <InfoRow key={key}>
                            <InfoLabel>
                                <Typography sx={{ color: '#A3A3A3', fontSize: 15, fontWeight: 400 }}>{label}</Typography>
                                <Box sx={{ position: 'absolute', right: '-12px', bottom: '5px' }}>
                                    <Box 
                                        onClick={(e) => toggleTooltip(key, e)} 
                                        sx={{ cursor: 'pointer', position: 'relative', display: 'inline-block' }} 
                                        data-tooltip-trigger="true"
                                    >
                                        <InfoIcon withFill={false} size={10} color="#616B84"/>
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
                });
            })()}

            <Typography sx={{ color: 'white', fontSize: 15,  mb: 1, marginTop: '24px', fontWeight: 'medium' }}>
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
                    // PnL from strategy/get: roi (absolute in TON), roi_percentage (in %)
                    const roiAbs = parseFloat(strategyData.roi ?? '0');
                    const isPositive = roiAbs > 0;
                    const profitFormatted = `${isPositive ? '+' : '-'}${formatNumber(Math.abs(roiAbs), false, 2)} TON`;
                    const roiPct = parseFloat(strategyData.roi_percentage ?? '0');
                    const roiFormatted = `${roiPct >= 0 ? '+' : ''}${formatNumber(roiPct, false, 2)}%`;
                    // Updated text format
                    const poolListText = `\n${poolName}:\n📊 PnL ${profitFormatted} / ROI ${roiFormatted}`;

                    // Construct the full share texts
                    const ruIntro = "Умные деньги здесь — залетай в наши пулы и зарабатывай на трейдерской альфе в 3 клика 🥷\n";
                    const enIntro = "Smart money here — join our pools and earn on alpha trader's edge effortlessly in just 3 clicks 🥷\n";

                    const ruText = `${ruIntro}\n${poolListText}`;
                    const enText = `${enIntro}\n${poolListText}`;

                    // console.log('referralLink', referralLink,'ruText',ruText); // Kept for potential debugging
                    // Use the URL of the current strategy page as the primary share URL
                    const primaryShareUrl = `https://t.me/TractionEyebot/app?startapp=${referralLink}__strategyId=${currentStrategyId}`;

                    shareContent(
                        primaryShareUrl, // Primary URL to share
                        languageCode === 'ru' ? ruText : enText // Full text including the list
                    );
                }}>
                    <ShareIcon size={24} color="#FFFFFF" className="mr-[5px]"/>
                </ActionButton>
                    <ActionButton disabled={!isInvestor && !isCreator} style={{width: '100%'}} onClick={onWithdraw}>
                        Withdraw
                    </ActionButton>
            </Box>
        </Card>
        {isInvestor && (
            <>
            
     
        <Card sx={{ padding: '16px' }}>
        <Typography sx={{ color: 'white', fontSize: 15, marginBottom: '24px' }}>
            Rewards
        </Typography>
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
            
            <ActionButton 
                onClick={handleClaim}
                disabled={isClaimLoading || !availableProfit || availableProfit <= 0}
                sx={{ 
                    width: '100%', 
                    marginTop: '20px',
                    backgroundColor: '#454545',
                    color: '#fff',
                    '&:disabled': {
                        backgroundColor: '#454545',
                        color: '#898989',
                        cursor: 'not-allowed'
                    },
                    textTransform: 'none'
                }}
            >
                {isClaimLoading ? 'Claiming...' : 'Claim'}
            </ActionButton>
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