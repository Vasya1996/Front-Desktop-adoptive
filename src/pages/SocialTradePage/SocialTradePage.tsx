import { FC, useState, useEffect } from 'react';
import { Tabs, Tab, Box } from '@mui/material';
import { MyStrategy } from './components/MyStrategy';
import { Leaderboard } from './components/Leaderboard/Leaderboard';
import { useNavigate } from 'react-router-dom';
import { TRUST_API } from '@/api/trustApi';
import { useQuery } from '@tanstack/react-query';
import { CACHE_OPTIONS_FAST } from '@/constants';
import { useTonAddress } from '@tonconnect/ui-react';

export const SocialTradePage: FC = () => {
    const navigate = useNavigate();
    const userFriendlyAddress = useTonAddress();
    const [tabValue, setTabValue] = useState(0);
    const handleTabChange = (_: React.SyntheticEvent, newValue: number) => {
        setTabValue(newValue);
    };

    useQuery({
        queryKey: ["balance", userFriendlyAddress],
        queryFn: () => TRUST_API.getBalance(userFriendlyAddress),
        enabled: !!userFriendlyAddress,
        ...CACHE_OPTIONS_FAST
    });


    const handleMyStrategyClick = (id: string) => {
        navigate(`/social-trade/strategy?id=${id}`);
    };

    useEffect(() => {
        const timer = setTimeout(() => {
            window.scrollTo(0, 0);
        }, 100);

        return () => clearTimeout(timer);
	}, []);

    useEffect(() => {
        // Сохраняем оригинальный overflow
        const originalOverflow = document.body.style.overflow;
        
        // Отключаем скролл
        document.body.style.overflow = 'hidden';
        
        // Восстанавливаем при размонтировании
        return () => {
            document.body.style.overflow = originalOverflow;
        };
    }, []);

    return (
        <div 
            className="h-full overflow-hidden overscroll-none"
            style={{ 
                WebkitOverflowScrolling: 'touch',
                touchAction: 'pan-y pinch-zoom',
                height: '100dvh'
            }}
        >
            <Box className="min-h-screen touch-none" sx={{ 
                background: 'linear-gradient(60deg, #494433 15%, #000 35%, #000 65%, #494433 100%)',
                overflow: 'hidden',
            }}>
                <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
                    <Tabs 
                        value={tabValue} 
                        onChange={handleTabChange}
                        variant="fullWidth"
                        sx={{
                            background: 'linear-gradient(90deg, #2E2E2E 0%, #33332E 50%, #494433 100%)',
                            '& .MuiTab-root': {
                                color: '#9CA3AF',
                                textTransform: 'none',
                                fontSize: '16px',
                            },
                            '& .Mui-selected': {
                                color: '#FFD235 !important',
                            },
                            '& .MuiTabs-indicator': {
                                backgroundColor: '#FFD235',
                                width: '110px !important',
                                marginLeft: 'calc(25% - 54px)'
                            }
                        }}
                    >
                        <Tab label="Leaderboard" />
                        <Tab label="My Strategies" />
                    </Tabs>
                </Box>

                {tabValue === 0 && <Leaderboard handleMyStrategyClick={handleMyStrategyClick} />}
                {tabValue === 1 && <MyStrategy />}
            </Box>
        </div>
    );
};

export default SocialTradePage;
