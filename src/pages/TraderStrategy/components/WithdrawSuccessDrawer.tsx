import { FC, useEffect, useState } from 'react';
import { Box, Button, IconButton, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { TRUST_API } from '@/api/trustApi';
import { useLocalStorageSubscription, setLocalStorageWithEvent } from '@/hooks/useLocalStorageSubscription';
import { LocalStorageKeys } from '@/constants/localStorage';
import DollarWithWingsIcon from '@/assets/images/dollarWithWings.png';
import { CloseIcon } from '@/components/icons';
import { StyledBottomSheet } from '@/components/ui/StyledBottomSheet';
import { useTonConnectModal } from '@tonconnect/ui-react'; // Предполагая, что вы используете эту библиотеку

export const WithdrawSuccessDrawer: FC = () => {
    const [isOpen, setIsOpen] = useState(true);
    const paymentId = useLocalStorageSubscription(LocalStorageKeys.paymentCreated);
    const { state } = useTonConnectModal();

    const { data: paymentStatus } = useQuery({
        queryKey: ['paymentStatus', paymentId],
        queryFn: () => TRUST_API.getPaymentStatus(paymentId || ''),
        enabled: !!paymentId,
        refetchInterval: 10000,
        staleTime: 0,
    });

    useEffect(() => {
        if (paymentStatus?.status === 'confirmed' && state.status === 'closed') {
            setIsOpen(true);
        }
    }, [paymentStatus, state.status]);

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