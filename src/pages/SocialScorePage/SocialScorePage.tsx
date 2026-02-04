/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react/no-unescaped-entities */
import { Box, Button, Typography } from "@mui/material";
// import { SocialScoreDrawer } from "./components";
import tonIcon from '@/assets/images/ton.png';
import socialAvatarHeader from '@/assets/images/socialAvatarV2.png';
import { useQuery } from "@tanstack/react-query";
import { UserServiceApi } from "@/api/userServiceApi";
import { UserResponse } from "@/types";
import { useTelegramShare } from "@/hooks";
import { GoogleAnalytics } from "@/services";
import { styled } from '@mui/material/styles';
import { AvatarWithPlace, PLACE_VARIANTS } from "@/components/AvatarWithPlace";
import { formatNumber } from "@/utils/formatNumber";
import { UserStrategy, TRUST_API, ReferralCommissionsResponse } from "@/api/trustApi";
import { retrieveLaunchParams } from "@telegram-apps/sdk-react";
import { CACHE_OPTIONS_FAST } from "@/constants";
import { useTonConnectLogin } from "@/hooks/useTonConnectLogin";
import { LogoutIcon } from "@/components/icons";
import { useTonConnectUI, useTonAddress } from '@tonconnect/ui-react';
import { LocalStorageKeys } from "@/constants/localStorage";
import { removeCookie } from "@/utils/cookie";
import { postEvent } from "@telegram-apps/sdk-react";
import ticketImg from './ticket.png';
import { Spinner } from "@/components/ui/spinner";
import { useState } from "react";

const UserHeader = styled(Box)({
    top: 0,
    zIndex: 1000,
    padding: '8px 16px',
    marginBottom: '16px',
    display: 'flex',
    background: '#161616',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    position: 'fixed',
  });
  
  const UserInfo = styled(Box)({
    display: 'flex',
    alignItems: 'center',
  });
  
  

export const SocialScorePage: React.FC = () => {
    const { shareContent } = useTelegramShare();
    const { connectWallet, isConnected, isConnectionInitialized } = useTonConnectLogin(false);
    const [tonConnectUI] = useTonConnectUI();
    const userFriendlyAddress = useTonAddress();

    const { data: userData } = useQuery<UserResponse>({
        queryKey: ["userData-referrals"],
        queryFn: () => UserServiceApi.getUser(),
        retry: false,
        refetchOnWindowFocus: false,
        staleTime: Infinity,
    });


    const { initData, initDataRaw } = retrieveLaunchParams();
    const userId = initData?.user?.id;

    const languageCode = initData?.user?.languageCode || 'en';

    const [copyInitDataOk, setCopyInitDataOk] = useState(false);
    const handleCopyInitDataRaw = () => {
        if (initDataRaw) {
            navigator.clipboard.writeText(initDataRaw).then(() => {
                setCopyInitDataOk(true);
                setTimeout(() => setCopyInitDataOk(false), 2000);
            });
        }
    };

    const handleLogout = async () => {
        try {
            localStorage.removeItem(LocalStorageKeys.userServiceToken);
            localStorage.removeItem(LocalStorageKeys.user_service_wallet_address);
            removeCookie('trust_api_token');
            await tonConnectUI.disconnect();
            localStorage.removeItem(LocalStorageKeys.tonConnectStorageBridgeConnection);
            localStorage.removeItem(LocalStorageKeys.tonConnectUIPreferredWallet);
            postEvent('web_app_trigger_haptic_feedback', { type: 'notification', notification_type: 'success' });
        } catch (error) {
            console.error('Logout error:', error);
        }
    };

    const formatWalletAddress = (address: string | null) => {
        if (!address) return '';
        if (address.length <= 8) return address;
        return `${address.slice(0, 4)}...${address.slice(-4)}`;
    };

    const { data: userStrategies } = useQuery<UserStrategy[]>({
        queryKey: ['userStrategies', userId],
        queryFn: () => TRUST_API.getUserStrategies(userId ?? 0),
        refetchOnWindowFocus: false,
        ...CACHE_OPTIONS_FAST
    });

    const { data: referralCommissions } = useQuery<ReferralCommissionsResponse>({
        queryKey: ['referralCommissions', userId],
        queryFn: () => TRUST_API.getReferralCommissions({ user_id: userId ?? 0 }),
        refetchOnWindowFocus: false,
        enabled: !!userId,
        ...CACHE_OPTIONS_FAST
    });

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
        staleTime: 3 * 60 * 1000,
        refetchInterval: 3 * 60 * 1000,
        refetchOnWindowFocus: true,
    });


    // const [isDrawerOpen, setIsDrawerOpen] = useState(false);

    // const handleDrawerOpen = () => {
    //     setIsDrawerOpen(true);
    // };

    // const handleDrawerClose = () => {
    //     setIsDrawerOpen(false);
    // };

    return (
        <Box sx={{
            height: '100vh', 
            background: '#000000',
            backgroundAttachment: 'scroll',
            backgroundSize: '100% 100vh',
            overflowY: 'auto' 
          }}>
            <Box
                sx={{
                    width: "100%",
                    maxWidth: "100%",
                    minHeight: "calc(100dvh + 120px)", // Ensure content is taller than viewport
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    background: '#000000',
                    paddingBottom: "120px",
                    position: 'relative',
                }}
            >
                <UserHeader>
                    <UserInfo>
                        <div 
                            style={{ 
                                height: "50px", 
                                width: "50px", 
                                marginRight: "8px", 
                                position: 'relative',
                            }}
                        >
                            <svg 
                                width="50" 
                                height="50" 
                                style={{ position: 'absolute', top: 0, left: 0 }}
                            >
                                <defs>
                                    <clipPath id="hexagon">
                                        <polygon points="25,0 46.65,12.5 46.65,37.5 25,50 3.35,37.5 3.35,12.5" />
                                    </clipPath>
                                </defs>
                                <image 
                                    href={initData?.user?.photoUrl || socialAvatarHeader} 
                                    width="50" 
                                    height="50" 
                                    clipPath="url(#hexagon)"
                                />
                                <polygon 
                                    points="25,0 46.65,12.5 46.65,37.5 25,50 3.35,37.5 3.35,12.5" 
                                    fill="none" 
                                    stroke="#9CA3AF" 
                                    strokeWidth="1"
                                />
                            </svg>
                        </div>
                        <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                            <Typography sx={{ color: 'white', fontSize: '15px', fontWeight: 700 }}>
                                {initData?.user?.username || 'voxdecaelo'}
                            </Typography>
                            {isConnectionInitialized && isConnected && userFriendlyAddress && (
                                <Typography sx={{ color: '#A6A9AE', fontSize: '15px', fontWeight: 300 }}>
                                    {formatWalletAddress(userFriendlyAddress)}
                                </Typography>
                            )}
                        </Box>
                    </UserInfo>
                    
                    {/* Wallet Connection/Logout */}
                    {!isConnectionInitialized ? (
                        <Box
                            sx={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: '171px',
                                height: '43px',
                            }}
                        >
                            <Spinner size="6" />
                        </Box>
                    ) : isConnected ? (
                        <Box
                            sx={{
                                cursor: 'pointer',
                                padding: '8px',
                                borderRadius: '8px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                '&:hover': {
                                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                                }
                            }}
                            onClick={handleLogout}
                        >
                            <LogoutIcon size={20} color="#E0E0E0" />
                        </Box>
                    ) : (
                        <Button
                            onClick={connectWallet}
                            sx={{
                                backgroundColor: '#E0E0E0',
                                color: '#161616',
                                padding: '8px 16px',
                                fontSize: '16px',
                                width: '171px',
                                fontWeight: 500,
                                textTransform: 'none',
                                borderRadius: '15px',
                                minWidth: 'auto',
                                height: '43px',
                                '&:hover': {
                                    backgroundColor: '#FFFFFF',
                                }
                            }}
                        >
                            Connect wallet
                        </Button>
                    )}
                </UserHeader>
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '0 20px', width: '100%', marginTop: '82px' }}>

                    <Box sx={{
                        width: '100%',
                        borderRadius: '16px',
                        background: '#222222',
                        padding: '16px',
                        marginBottom: '24px',
                    }}>
                        <img src={ticketImg} alt="Ticket" style={{ width: '100%', height: 162, objectFit: 'contain' }} />

                        <Button
                            fullWidth
                            sx={{
                                height: '43px',
                                borderRadius: '15px',
                                backgroundColor: '#E0E0E0',
                                color: '#161616',
                                textTransform: 'none',
                                fontSize: '16px',
                                fontWeight: 500,
                                marginTop: '24px',
                                '&.Mui-disabled': {
                                    backgroundColor: '#454545',
                                    color: '#898989',
                                }
                            }}
                            onClick={() => {
                                GoogleAnalytics.inviteFriend();
                                const strategies = userStrategies ?? []; // Use the fetched data
                                const referralLink = userData?.referral_link || '';
            
                                let primaryShareUrl = '';
                                let shareBodyText = ''; 
            
                                // Define intro texts
                                const ruIntro = "Умные деньги здесь — залетай в наш пул и зарабатывай на трейдерской альфе в 3 клика 🥷\n";
                                const enIntro = "Smart money here — join our pool and earn on alpha trader's edge effortlessly in just 3 clicks 🥷\n";
                                const introText = languageCode === 'ru' ? ruIntro : enIntro;
            
                                if (strategies.length === 0 || !strategies) {
                                    // Case: No strategies
                                    primaryShareUrl = `https://t.me/TractionEyeTestBot/app?startapp=${referralLink}__leaderboard=true`;
                                    // shareBodyText remains empty
                                } else {
                                    // Case: Has strategies
                                    primaryShareUrl = `https://t.me/TractionEyeTestBot/app?startapp=${referralLink}`;
            
                                    // Generate the list of pools text
                                    shareBodyText = strategies.map((strategy: UserStrategy, index) => { 
                                        const poolName = `Pool №${index + 1} (7d)`; 
                                        // Use placeholder for missing PnL
                
                                        const isPositive = parseFloat(strategy.roi) > 0;
                                        const profitFormatted = (isPositive ? '+' : '-') + new Intl.NumberFormat('en-US', {
                                          style: 'currency',
                                          currency: 'USD'
                                        }).format(Math.abs(1000)); // TODO: Replace 1000 with actual profit data if available
                                        const roiNum = parseFloat(strategy.roi_percentage) / 100;
                                        const roiFormatted = `${roiNum >= 0 ? '+' : ''}${formatNumber(roiNum, false, 2)}%`;
                                        // Strategy URL now only included within the list text, not as the primary share URL
                                        const strategyUrl = `https://t.me/TractionEyeTestBot/app?startapp=${referralLink}__strategyId=${strategy.id}`; 
                                        
                                        return `${poolName}:\n📊 PnL ${profitFormatted} / ROI ${roiFormatted}\n${strategyUrl}`;
                                    }).join('\n\n'); 
                                }
            
                                // Construct the full share text
                                // Append body text only if it's not empty (i.e., if strategies exist)
                                const fullShareText = shareBodyText ? `${introText}\n${shareBodyText}` : introText;
            
                                // Use the dynamically determined primaryShareUrl and fullShareText
                                shareContent(
                                    primaryShareUrl, 
                                    fullShareText 
                                );
                            }}
                        >
                            Invite
                        </Button>
                    </Box>

                    {/* Referral rewards section */}
                    <Box sx={{
                        width: '100%',
                        borderRadius: '16px',
                        background: '#222222',
                        padding: '16px',
                        marginBottom: '24px',
                    }}>
                        <Typography sx={{ 
                            color: '#FFFFFF', 
                            fontSize: '15px', 
                            fontWeight: 500,
                            marginBottom: '24px'
                        }}>
                            Referral rewards
                        </Typography>
                        
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', height: 33 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', height: '24px', marginBottom: '9px' }}>
                                <Box 
                                    component="img" 
                                    src={tonIcon} 
                                    sx={{ width: 24, height: 24, borderRadius: '50%', marginRight: '8px' }}
                                />
                                <Typography sx={{ color: '#FFFFFF', fontSize: '15px', fontWeight: 500 }}>
                                    TON
                                </Typography>
                            </Box>
                            <Box sx={{ textAlign: 'right' }}>
                                <Typography sx={{ color: '#FFFFFF', fontSize: '15px', fontWeight: 500, marginTop: '10px' }}>
                                    {referralCommissions?.amount ? formatNumber(referralCommissions.amount, false, 2) : '0.00'}
                                </Typography>
                                <Typography sx={{ color: '#A3A3A3', fontSize: '10px', lineHeight: '22px' }}>
                                    ${referralCommissions?.amount && tonPriceData ? formatNumber(referralCommissions.amount * tonPriceData, false, 2) : '0.00'}
                                </Typography>
                            </Box>
                        </Box>

                        <Button
                            fullWidth
                            disabled={!referralCommissions?.amount || referralCommissions.amount <= 0}
                            sx={{
                                height: '43px',
                                borderRadius: '15px',
                                backgroundColor: referralCommissions?.amount && referralCommissions.amount > 0 ? '#E0E0E0' : '#454545',
                                color: referralCommissions?.amount && referralCommissions.amount > 0 ? '#161616' : '#fff',
                                textTransform: 'none',
                                fontSize: '16px',
                                fontWeight: 500,
                                '&.Mui-disabled': {
                                    backgroundColor: '#454545',
                                    color: '#898989',
                                }
                            }}
                        >
                            Claim
                        </Button>
                    </Box>

                    {/* Referrals Section */}
                    <Box sx={{
                        width: '100%',
                        borderRadius: '16px',
                        background: '#222222',
                        padding: '16px',
                        marginBottom: '24px',
                    }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <Typography sx={{ color: "#FFFFFF", fontSize: "15px", fontWeight: 500 }}>
                                Referrals
                            </Typography>
                            <Typography sx={{ color: "#FFFFFF", fontSize: "15px", fontWeight: 500 }}>
                                Your rewards
                            </Typography>
                        </Box>

                        {/* Show message if no referrals */}
                        {(!userData?.referrals_made || userData?.referrals_made?.length === 0) ? (
                            <Box sx={{ 
                                textAlign: 'center', 
                                padding: '4px 16px 24px 0px',
                                color: 'rgba(255, 255, 255, 0.5)',
                            }}>
                                <Typography sx={{ fontSize: '16px', fontWeight: 400, textAlign: 'left' }}>
                                    You don't have any referrals
                                </Typography>
                            </Box>
                        ) : (
                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                {(userData?.referrals_made ?? []).map(({ referral_id, referred_username }, index) => (
                                    <Box key={referral_id} sx={{ 
                                        display: 'flex', 
                                        alignItems: 'center', 
                                        justifyContent: 'space-between',
                                        padding: '0px 0px 12px',
                                        borderBottom: index < (userData?.referrals_made?.length ?? 0) - 1 ? '1px solid rgba(255, 255, 255, 0.1)' : 'none'
                                    }}>
                                        <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                            <AvatarWithPlace size={38} place={index} variant={PLACE_VARIANTS.SOCIAL_SCORE} marginRight='6px'/>
                                            <Typography sx={{ 
                                                color: '#FFFFFF', 
                                                fontSize: '15px', 
                                                fontWeight: 500
                                            }}>
                                                {referred_username}
                                            </Typography>
                                        </Box>
                                        
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: '5px'}}>
                                            <Typography sx={{ 
                                                color: '#FFFFFF', 
                                                fontSize: '15px', 
                                                fontWeight: 500
                                            }}>
                                                0.00
                                            </Typography>
                                            <Box 
                                                component="img" 
                                                src={tonIcon} 
                                                sx={{ width: 20, height: 20, borderRadius: '50%' }}
                                            />
                                        </Box>
                                    </Box>
                                ))}
                            </Box>
                        )}
                    </Box>

                    {/* initDataRaw for copy */}
                    <Box sx={{
                        width: '100%',
                        borderRadius: '16px',
                        background: '#222222',
                        padding: '16px',
                        marginBottom: '24px',
                    }}>
                        <Typography sx={{ color: '#A3A3A3', fontSize: '12px', fontWeight: 500, marginBottom: '8px' }}>
                            initDataRaw
                        </Typography>
                        <Typography
                            component="pre"
                            sx={{
                                color: '#E0E0E0',
                                fontSize: '11px',
                                wordBreak: 'break-all',
                                whiteSpace: 'pre-wrap',
                                maxHeight: 80,
                                overflow: 'auto',
                                fontFamily: 'monospace',
                            }}
                        >
                            {initDataRaw || '—'}
                        </Typography>
                        <Button
                            size="small"
                            onClick={handleCopyInitDataRaw}
                            disabled={!initDataRaw}
                            sx={{
                                marginTop: '8px',
                                textTransform: 'none',
                                fontSize: '12px',
                                color: '#E0E0E0',
                            }}
                        >
                            {copyInitDataOk ? 'Copied!' : 'Copy'}
                        </Button>
                    </Box>
                </Box>
                {/* <SocialScoreDrawer
                    open={isDrawerOpen}
                    onClose={handleDrawerClose}
                    referral_link={`${userData?.referral_link}__wallet=${userFriendlyAddress}`}
                /> */}
            </Box>
        </Box>
    );
};
