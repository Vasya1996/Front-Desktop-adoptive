import { FC, useEffect } from 'react';
import { Box, Typography } from '@mui/material';
import { MyStrategy } from './SocialTradePage/components/MyStrategy';
import { TRUST_API } from '@/api/trustApi';
import { useQuery } from '@tanstack/react-query';
import { CACHE_OPTIONS_FAST } from '@/constants';
import { useTonAddress } from '@tonconnect/ui-react';

export const MyStrategiesPage: FC = () => {
    const userFriendlyAddress = useTonAddress();

    useQuery({
        queryKey: ["balance", userFriendlyAddress],
        queryFn: () => TRUST_API.getBalance(userFriendlyAddress),
        enabled: !!userFriendlyAddress,
        ...CACHE_OPTIONS_FAST
    });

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
            <Box height={66} bgcolor='#161616' display='flex' alignItems='center' justifyContent='center'>
                <Typography sx={{ fontSize: 16, color: '#fff', fontWeight: 'semibold', lineHeight: '22px' }}>My Strategies</Typography>
            </Box>
            <Box className="min-h-screen touch-none" sx={{
                background: '#060606',
                overflow: 'hidden',
            }}>
                <MyStrategy />
            </Box>
        </div>
    );
};

export default MyStrategiesPage;
