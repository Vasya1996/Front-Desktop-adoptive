import { FC, useMemo, useState } from 'react';
import { Box, IconButton, Typography } from '@mui/material';
import { StyledBottomSheet } from '@/components/ui/StyledBottomSheet';
import { useLocalStorageSubscription, setLocalStorageWithEvent } from '@/hooks/useLocalStorageSubscription';
import { LocalStorageKeys } from '@/constants/localStorage';
import { CloseIcon, SuccessEmojiIcon } from '@/components/icons';

export const WithdrawSuccessDrawer: FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    const withdrawSuccess = useLocalStorageSubscription(LocalStorageKeys.withdrawSuccess);

    const strategyName = useMemo(() => {
        if (withdrawSuccess) {
            return JSON.parse(withdrawSuccess).name;
        }
        return '';
    }, [withdrawSuccess]);

    const handleClose = () => {
        setIsOpen(false);
        setLocalStorageWithEvent(LocalStorageKeys.paymentCreated, '');
        setLocalStorageWithEvent(LocalStorageKeys.addLiquidity, '');
    };

    return (
        <StyledBottomSheet
            open={isOpen}
            onClose={handleClose}
        >
        <Box className="p-5" sx={{ maxHeight: '85vh', overflowY: 'auto'}}>
            <Box className="relative flex flex-col items-center mb-4">
                <SuccessEmojiIcon size={100} className="mb-[10px]" />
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
                    <CloseIcon withCircle={false} />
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
                    You have successfully withdrawn your assets from the<br/>
                    {strategyName} strategy
                </Typography>
            </Box>
                <button 
                    className="w-full h-[40px] bg-[#FFD235] text-black rounded-xl font-medium text-[17px] mb-[20px] disabled:opacity-50"
                    onClick={handleClose}
                >
                    Yeah!
                </button>
            </Box>
        </StyledBottomSheet>
    );
}; 