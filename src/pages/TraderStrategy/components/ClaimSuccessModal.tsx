import { FC } from 'react';
import { Box, IconButton, Typography } from '@mui/material';
import { StyledBottomSheet } from '@/components/ui/StyledBottomSheet';
import SuccessIcon from '@/assets/images/SuccessIcon.png';
import { CloseIcon } from '@/components/icons';

interface ClaimSuccessModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export const ClaimSuccessModal: FC<ClaimSuccessModalProps> = ({ isOpen, onClose }) => {
    return (
        <StyledBottomSheet
            open={isOpen}
            onClose={onClose}
        >
        <Box className="p-5" sx={{ maxHeight: '85vh', overflowY: 'auto'}}>
            <Box className="relative flex flex-col items-center mb-4">
                <img 
                    src={SuccessIcon}
                    alt="Success Icon" 
                    width={100} 
                    height={100}
                    className="mb-[10px]"
                />
                <IconButton 
                    onClick={onClose} 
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
                    Claim request submitted!<br/>Your rewards are on their way to your wallet.
                </Typography>
            </Box>
            <button 
                className="w-full h-[40px] bg-[#FFD235] text-black rounded-xl font-medium text-[17px] mb-[20px] disabled:opacity-50"
                onClick={onClose}
            >
                Got it!
            </button>
        </Box>
        </StyledBottomSheet>
    );
}; 