import { FC } from 'react';
import { Box, Typography } from '@mui/material';
import { InvestorWallet } from '@/api/trustApi';

interface WalletSelectorProps {
    wallets: InvestorWallet[];
    selectedWalletId: number | null;
    onSelect: (wallet: InvestorWallet) => void;
}

const formatAddress = (address: string) => {
    if (address.length <= 13) return address;
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
};

export const WalletSelector: FC<WalletSelectorProps> = ({ wallets, selectedWalletId, onSelect }) => {
    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {wallets.map((wallet) => {
                const isSelected = selectedWalletId === wallet.id;
                return (
                    <Box
                        key={wallet.id}
                        onClick={() => onSelect(wallet)}
                        sx={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '12px 16px',
                            borderRadius: '10px',
                            backgroundColor: isSelected ? '#2A2A2A' : '#1C1C1C',
                            border: `1px solid ${isSelected ? '#FFD235' : '#333'}`,
                            cursor: 'pointer',
                        }}
                    >
                        <Typography
                            sx={{
                                color: 'white',
                                fontSize: '14px',
                                fontFamily: 'monospace',
                                letterSpacing: '0.02em',
                            }}
                        >
                            {formatAddress(wallet.wallet_address)}
                        </Typography>
                        <Box
                            sx={{
                                width: '18px',
                                height: '18px',
                                borderRadius: '50%',
                                border: `2px solid ${isSelected ? '#FFD235' : '#555'}`,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                            }}
                        >
                            {isSelected && (
                                <Box
                                    sx={{
                                        width: '9px',
                                        height: '9px',
                                        borderRadius: '50%',
                                        backgroundColor: '#FFD235',
                                    }}
                                />
                            )}
                        </Box>
                    </Box>
                );
            })}
        </Box>
    );
};
