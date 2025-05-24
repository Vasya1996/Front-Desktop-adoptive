import { FC, useState } from 'react';
import { retrieveLaunchParams } from '@telegram-apps/sdk-react';
import { Drawer } from '@mui/material';
import { WithdrawContent } from './WithdrawContent';
// import { isMobileDevice } from '@/utils/deviceCheck'; // Uncomment import

interface WithdrawDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    amount: number;
    isCreator: boolean;
    strategyId: string;
}

export const WithdrawDrawer: FC<WithdrawDrawerProps> = ({ 
    isOpen, 
    onClose, 
    amount,
    strategyId,
}) => {
    const { initData } = retrieveLaunchParams();
    const userId = initData?.user?.id as number;

    const [withdrawalTokenAmount, setWithdrawalTokenAmount] = useState("xs");
    // const [isInputFocused, setIsInputFocused] = useState(false);
    // const keyboardHeight = isMobileDevice() && isInputFocused ? 280 : 0;
    const keyboardHeight = 0;

    const handleInputFocus = () => {
        // setIsInputFocused(true);
    };
    
    const handleInputBlur = () => {
        // setIsInputFocused(false);
    };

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
        <Drawer
            anchor="bottom"
            open={isOpen}
            onClose={handleClose}
            disableScrollLock
            BackdropProps={{
                style: {
                    overscrollBehavior: 'contain',
                    touchAction: 'none'
                },
                onTouchMove: (event) => {
                    event.preventDefault()
                }
            }}
            PaperProps={{
                sx: {
                    backgroundColor: '#1C1C1E',
                    borderTopLeftRadius: '30px',
                    borderTopRightRadius: '30px',
                    borderTop: '1px solid #FFD235',
                    WebkitTransform: 'translate3d(0,0,0)',
                    height: 'auto',
                    position: 'fixed',
                    bottom: keyboardHeight,
                    transition: 'bottom 0.3s ease, max-height 0.3s ease',
                    overflow: 'hidden',
                    overscrollBehavior: 'none'
                }
            }}
        >
            <WithdrawContent 
                onClose={onClose}
                withdrawalTokenAmount={withdrawalTokenAmount}
                setWithdrawalTokenAmount={setWithdrawalTokenAmount}
                onInputFocus={handleInputFocus}
                onInputBlur={handleInputBlur}
                amount={amount}
                strategyId={strategyId}
                userId={userId}
            />
        </Drawer>
    );
}; 