import { FC, useState, useMemo } from 'react';
import { useTonAddress } from '@tonconnect/ui-react';
import toast from "react-hot-toast";
import { Drawer } from '@mui/material';
import { DepositContent } from '@/pages/SocialTradePage/components/DepositContent';
import { API } from '@/api/api';
import { useQuery } from '@tanstack/react-query';
import { CACHE_OPTIONS_FAST } from "@/constants";

interface AddLiquidityDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    collateral: string;
    isAddLiquidity: boolean;
}

const TOKEN_ADDRESSES = {
    'USDT': '0:b113a994b5024a16719f69139328eb759596c38a25f59028b146fecdc3621dfe',
    'TON': 'native',
    'NOT': '0:2f956143c461769579baef2e32cc2d7bc18283f40d20bb03e432cd603ac33ffc'
} as const;

export const AddLiquidityDrawer: FC<AddLiquidityDrawerProps> = ({ 
    isOpen, 
    onClose, 
    collateral,
    isAddLiquidity = false
}) => {

    const [sendTokenAmount, setSendTokenAmount] = useState<string | null>(null);
    const userFriendlyAddress = useTonAddress();
    
    // Упрощенная логика клавиатуры - только фокус и fixed значение
    const [isInputFocused, setIsInputFocused] = useState(false);
    const keyboardHeight = isInputFocused ? 280 : 0;

    const { data: externalData } = useQuery({
        queryKey: ["assets", userFriendlyAddress],
        queryFn: () => API.getAssetsByWallet(userFriendlyAddress),
        enabled: !!userFriendlyAddress,
        ...CACHE_OPTIONS_FAST
    });

    const { canDoSwap } = useMemo(() => {
        const sendToken = externalData?.assets?.find(asset => 
            asset.address === TOKEN_ADDRESSES[collateral as keyof typeof TOKEN_ADDRESSES]
        );
        const canDoSwap = sendToken?.amount ? sendToken.amount >= Number(sendTokenAmount): false;
        return { canDoSwap };
    }, [externalData?.assets, sendTokenAmount, collateral]);

    const handleInvest = async () => {
        try {
            // Вызываем API для создания адреса и ждем результата
            onClose();
            toast.success("Investment successful!", { duration: 5000 });
        } catch (error) {
            console.error("Investment failed:", error);
            toast.error(`Failed to invest. Please try again. ${error}`, { duration: 5000 });
        }
    };

    const handleClose = () => {
        if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
        }
        setSendTokenAmount(null);
        setTimeout(() => {
            onClose();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }, 30);
    };

    const handleInputFocus = () => {
        setIsInputFocused(true);
    };
    
    const handleInputBlur = () => {
        setIsInputFocused(false);
    };

    return (
        <Drawer
            anchor="bottom"
            open={isOpen}
            onClose={handleClose}
            disableScrollLock
            BackdropProps={{
                style: {
                    overscrollBehavior: 'contain', // Запрещаем скролл на Backdrop
                    touchAction: 'none'
                },
                onTouchMove: (event) => {
                    event.preventDefault() // Отменяем стандартное поведение скролла на Backdrop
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
            <DepositContent 
                onClose={onClose}
                onInvest={handleInvest}
                sendTokenAmount={sendTokenAmount}
                setSendTokenAmount={setSendTokenAmount}
                canDoSwap={canDoSwap}
                collateral={collateral}
                isAddLiquidity={isAddLiquidity}
                onInputFocus={handleInputFocus}
                onInputBlur={handleInputBlur}
            />
        </Drawer>
    );
}; 