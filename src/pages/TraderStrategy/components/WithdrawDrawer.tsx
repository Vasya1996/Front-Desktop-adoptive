import { FC, useState } from 'react';
import { retrieveLaunchParams } from '@telegram-apps/sdk-react';
import { Box } from '@mui/material';
import { WithdrawContent } from './WithdrawContent';
import { StyledBottomSheet } from '@/components/ui/StyledBottomSheet';
// import { isMobileDevice } from '@/utils/deviceCheck'; // Uncomment import

interface WithdrawDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    amount: number;
    isCreator: boolean;
    strategyId: string;
    strategyName: string;
}

export const WithdrawDrawer: FC<WithdrawDrawerProps> = ({ 
    isOpen, 
    onClose, 
    amount,
    strategyId,
    strategyName
}) => {
    const { initData } = retrieveLaunchParams();
    const userId = initData?.user?.id as number;

    const [withdrawalTokenAmount, setWithdrawalTokenAmount] = useState("0");

    const handleClose = () => {
        if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
        }
        setWithdrawalTokenAmount("0");
        setTimeout(() => {
            onClose();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }, 30);
    };

    return (
        <StyledBottomSheet
            open={isOpen}
            onClose={handleClose}
        >
            <Box sx={{ maxHeight: '85vh', overflowY: 'auto', overscrollBehavior: 'none' }}>
                <WithdrawContent 
                    onClose={handleClose}
                    withdrawalTokenAmount={withdrawalTokenAmount}
                    setWithdrawalTokenAmount={setWithdrawalTokenAmount}
                    amount={amount}
                    strategyId={strategyId}
                    userId={userId}
                    strategyName={strategyName}
                />
            </Box>
        </StyledBottomSheet>
    );
}; 