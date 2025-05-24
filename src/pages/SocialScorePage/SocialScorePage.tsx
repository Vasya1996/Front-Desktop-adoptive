/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react/no-unescaped-entities */
import { Box, Button, List, ListItem, ListItemAvatar, Typography, Divider } from "@mui/material";
// import { SocialScoreDrawer } from "./components";
import ticket_left from "./ticket_left.png";
import ticket_right from "./ticket_right.png";
import token_social from './token_social.png';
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
import { UserStrategy, TRUST_API } from "@/api/trustApi";
import { retrieveLaunchParams } from "@telegram-apps/sdk-react";
import { CACHE_OPTIONS_FAST } from "@/constants";

const UserHeader = styled(Box)({
    top: 0,
    zIndex: 1000,
    padding: '12px 16px 0px',
    marginBottom: '30px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
  });
  
  const UserInfo = styled(Box)({
    display: 'flex',
    alignItems: 'center',
  });
  
  const Balance = styled(Box)({
    width: 185,
    minHeight: 30,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '6px 13px',
    borderRadius: '20px',
    border: '1px solid #FFD700',
    color: '#FFD700',
    cursor: 'pointer'
  });

  const referrals: any[] = [
    {
      referral_id: "ref_123abc",
      net_worth: 1500.75,
      wallet: "0x1234567890abcdef1234567890abcdef12345678"
    },
    {
      referral_id: "ref_456def",
      net_worth: 2750.50,
      wallet: "0x9876543210fedcba9876543210fedcba98765432"
    },
    {
      referral_id: "ref_456def",
      net_worth: 2750.50,
      wallet: "0x9876543210fedcba9876543210fedcba98765432"
    },
    {
      referral_id: "ref_456def",
      net_worth: 2750.50,
      wallet: "0x9876543210fedcba9876543210fedcba98765432"
    },
    {
      referral_id: "ref_456def",
      net_worth: 2750.50,
      wallet: "0x9876543210fedcba9876543210fedcba98765432"
    },
    {
      referral_id: "ref_456def",
      net_worth: 2750.50,
      wallet: "0x9876543210fedcba9876543210fedcba98765432"
    },
    {
      referral_id: "ref_456def",
      net_worth: 2750.50,
      wallet: "0x9876543210fedcba9876543210fedcba98765432"
    },
    {
      referral_id: "ref_789ghi",
      net_worth: 950.25,
      wallet: "0xabcdef1234567890abcdef1234567890abcdef12"
    }
  ];
  

export const SocialScorePage: React.FC = () => {
    const { shareContent } = useTelegramShare();

    const { data: userData } = useQuery<UserResponse>({
        queryKey: ["userData-referrals"],
        queryFn: () => UserServiceApi.getUser(),
        retry: false,
        refetchOnWindowFocus: false,
        staleTime: Infinity,
    });

    console.log('--userData', userData);

    const { initData } = retrieveLaunchParams();
    const userId = initData?.user?.id;
    const languageCode = initData?.user?.languageCode || 'en';

    const { data: userStrategies, isLoading: isUserStrategiesLoading } = useQuery<UserStrategy[]>({
        queryKey: ['userStrategies', userId],
        queryFn: () => TRUST_API.getUserStrategies(userId ?? 0),
        refetchOnWindowFocus: false,
        ...CACHE_OPTIONS_FAST
    });


    // const [isDrawerOpen, setIsDrawerOpen] = useState(false);

    // const handleDrawerOpen = () => {
    //     setIsDrawerOpen(true);
    // };

    // const handleDrawerClose = () => {
    //     setIsDrawerOpen(false);
    // };

    return (
        <div 
            className="h-full overflow-y-auto overscroll-none"
            style={{ 
                WebkitOverflowScrolling: 'touch',
                touchAction: 'pan-y pinch-zoom',
                height: '100dvh',
            }}
        >
            <Box
                sx={{
                    width: "100%",
                    maxWidth: "100%",
                    minHeight: "100%",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    background: 'linear-gradient(60deg, #494433 15%, #000 35%, #000 65%, #494433 100%)',
                    paddingBottom: "120px",
                    position: 'relative',
                }}
            >
                <UserHeader>
                    <UserInfo>
                        <img src={socialAvatarHeader} alt="Avatar" style={{ height: "44px", width: "44px", marginRight: "10px", objectFit: 'contain' }} />
                        <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                            <Typography sx={{ color: 'white', fontSize: '15px', fontWeight: 700 }}>voxdecaelo</Typography>
                            <Box sx={{ display: 'flex', alignItems: 'center'}}>
                                {/* <TractionCoin size={13} /> */}
                                <Box 
                                    component="img" 
                                    src={token_social} 
                                    sx={{ width: 31, height: 31, marginLeft: '-7px' }}
                                />
                                <Typography sx={{ color: '#A6A9AE', fontSize: '15px', fontWeight: 300 }}>1874</Typography>
                            </Box>
                        </Box>
                    </UserInfo>
                    <Balance onClick={() =>{}}>
                        <Typography sx={{ color: '#fff', fontSize: 15, marginRight: '10px', whiteSpace: 'nowrap' }}>
                            Claim Reward
                        </Typography>
                        <Box 
                          component="img" 
                          src={tonIcon} 
                          sx={{ width: 19, height: 19, borderRadius: '50%', marginRight: '5px' }}
                        />
                        <Typography sx={{ color: '#fff', fontSize: 15 }}>
                            19.3
                        </Typography>
                    </Balance>
                </UserHeader>
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '0 20px'}}>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', gap: '10px'}}>
                        <Box sx={{ 
                            width: '100%',
                        }}>
                            <img 
                                src={ticket_left} 
                                alt="ticket_left" 
                                style={{ 
                                    width: '100%',
                                    height: 'auto',
                                    display: 'block' // Убираем возможные отступы снизу
                                }} 
                            />
                        </Box>
                        <Box sx={{ 
                            width: '100%',
                        }}>
                            <img 
                                src={ticket_right} 
                                alt="ticket_right" 
                                style={{ 
                                    width: '100%',
                                    height: 'auto',
                                    display: 'block' // Убираем возможные отступы снизу
                                }} 
                            />
                        </Box>
                    </Box>
                    {/* Title */}
                    <Box sx={{ display: 'flex', alignItems: 'center', width: '100%', margin: '15px 0 11px'}}>
                        <Typography sx={{ 
                            color: "#FFF", 
                            fontSize: { 
                                xs: '13px', 
                                '@media (min-width:360px)': '15px' 
                            }, 
                            lineHeight: '31px'
                        }}>
                            You and your invitees will get a Social XP
                        </Typography>
                        <Box 
                            component="img" 
                            src={token_social} 
                            sx={{ width: 31, height: 31 }}
                        />
                    </Box>
                    {/* Invite Button */}
                    <Button
                        variant="contained"
                        color="warning"
                        fullWidth
                        disabled={!userData?.referral_link || isUserStrategiesLoading}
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
                        sx={{
                            height: "40px",
                            color: "#1F2937",
                            fontWeight: 500,
                            borderRadius: "10px",
                            backgroundColor: "#FFD235",
                            textTransform: "none",
                            fontSize: "18px",
                        }}
                    >
                        Invite
                    </Button>

                    {/* Social Score */}
                    <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: '30px', width: "100%" }}>
                        <Typography sx={{ color: "#FFF", fontSize: "26px", fontWeight: 700 }}>
                            Your invitees
                        </Typography>

                        {/* Social Score List */}
                        <List
                            sx={{
                                marginTop: 2,
                                backdropFilter: 'blur(100px)', // Эффект размытия фона
                                backgroundColor: 'rgba(255, 255, 255, 0.1)', // 10% белый для прозрачности
                                boxShadow: 'none',
                                borderRadius: "16px",
                                width: "100%",
                                padding: "6px 16px 10px",
                                // Force hardware acceleration to potentially fix backdropFilter flickering
                                transform: 'translateZ(0)', 
                            }}
                        >
                            {/* {(!userData?.referrals || userData?.referrals?.length === 0) && (
                                <Typography
                                    sx={{ color: "#707579", padding: "8px 0px", fontWeight: 400, fontSize: '12px' }}
                                >
                                    You don't have any invitees
                                </Typography>
                            )} */}
                            <Box sx={{ margin: '4px 4px 10px', display: 'flex', justifyContent: 'space-between' }}>
                                <Typography sx={{ color: "#FFF", fontSize: "15px", fontWeight: 400 }}>Invitees</Typography>
                                <Typography sx={{ color: "#FFF", fontSize: "15px", fontWeight: 400 }}>Your rewards</Typography>
                            </Box>
                            <Box sx={{ position: 'relative', mx: '-16px', mb: '6px' }}>
                                <Divider sx={{ backgroundColor: '#7075794F' }}/>
                            </Box>
                            {/* {(userData?.referrals ?? []).map(({ referral_id, wallet, net_worth }) => ( */}
                            {(userData?.referrals_made ?? []).map(({ referral_id, referred_username }, index) => (
                                <ListItem key={referral_id} sx={{ height: "40px", padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                    <ListItemAvatar sx={{ minWidth: "33px", marginBottom: '5px' }}>
                                        <AvatarWithPlace size={33} place={index} variant={PLACE_VARIANTS.SOCIAL_SCORE}/>
                                    </ListItemAvatar>
                                    <Typography sx={{ color: '#707579', fontSize: '15px', fontWeight: 400, lineHeight: '31px', marginLeft: '3px' }}>{referred_username}</Typography>
                                    <Box
                                        sx={{
                                            display: "flex",
                                            flexGrow: 1,
                                            alignItems: "center",
                                            justifyContent: "flex-end",
                                        }}
                                    >

                                        {/* Score aligned to the right */}
                                        <Typography sx={{ color: '#707579', fontSize: '15px', fontWeight: 300, lineHeight: '31px' }}>+0</Typography>
                                        <Box 
                                            component="img" 
                                            src={token_social} 
                                            sx={{ width: 31, height: 31, marginLeft: '-4px' }}
                                        />
                                        <Typography sx={{ color: '#707579', fontSize: '15px', fontWeight: 300, lineHeight: '31px', marginRight: '3px'}}>
                                            +0
                                        </Typography>
                                        <Box 
                                            component="img" 
                                            src={tonIcon} 
                                            sx={{ width: 19, height: 19, borderRadius: '50%', marginRight: '5px', lineHeight: '31px' }}
                                        />
                                    </Box>
                                </ListItem>
                            ))}
                        </List>
                    </Box>
                </Box>
                {/* <SocialScoreDrawer
                    open={isDrawerOpen}
                    onClose={handleDrawerClose}
                    referral_link={`${userData?.referral_link}__wallet=${userFriendlyAddress}`}
                /> */}
            </Box>
        </div>
    );
};
