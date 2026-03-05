import { FC, useEffect } from 'react';
import { Box, Typography } from '@mui/material';
import { MyStrategy } from './SocialTradePage/components/MyStrategy';
import { TRUST_API } from '@/api/trustApi';
import { useQuery } from '@tanstack/react-query';
import { CACHE_OPTIONS_FAST } from '@/constants';
import { useTonAddress } from '@tonconnect/ui-react';
import { useIsDesktop } from '@/hooks/useIsDesktop';

export const MyStrategiesPage: FC = () => {
    const userFriendlyAddress = useTonAddress();
    const isDesktop = useIsDesktop();

    useQuery({
        queryKey: ["balance", userFriendlyAddress],
        queryFn: () => TRUST_API.getBalance(userFriendlyAddress),
        enabled: !!userFriendlyAddress,
        ...CACHE_OPTIONS_FAST
    });

    useEffect(() => {
        if (isDesktop) return;
        const timer = setTimeout(() => { window.scrollTo(0, 0); }, 100);
        return () => clearTimeout(timer);
    }, [isDesktop]);

    useEffect(() => {
        if (isDesktop) {
            document.body.style.overflow = 'auto';
            return;
        }
        const originalOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = originalOverflow; };
    }, [isDesktop]);

    if (isDesktop) {
        return (
            <Box sx={{ background: '#060606', minHeight: 'calc(100vh - 64px)' }}>
                <MyStrategy />
            </Box>
        );
    }

    return (
        <div
            className="h-full overflow-hidden overscroll-none"
            style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-y pinch-zoom', height: '100dvh' }}
        >
            <Box height={66} bgcolor='#161616' display='flex' alignItems='center' justifyContent='center'>
                <Typography sx={{ fontSize: 16, color: '#fff', fontWeight: 600, lineHeight: '22px' }}>My strategies</Typography>
            </Box>
            <Box className="min-h-screen touch-none" sx={{ background: '#060606', overflow: 'hidden' }}>
                <MyStrategy />
            </Box>
        </div>
    );
};

export default MyStrategiesPage;
