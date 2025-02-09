import { FC } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button } from '@mui/material';

export const TraderStrategy: FC = () => {
    const navigate = useNavigate();

    const handleClick = (type: 'short' | 'long') => {
        navigate(`/social-trade/open-position?type=${type}`);
    };

    return (
        <Box sx={{ 
            display: 'flex', 
            gap: 2,
            mt: 2
        }}>
            <Button
                fullWidth
                variant="contained"
                color="error"
                onClick={() => handleClick('short')}
                sx={{
                    height: '48px',
                    fontSize: '15px',
                    fontWeight: 600
                }}
            >
                SHORT
            </Button>
            <Button
                fullWidth
                variant="contained"
                color="success" 
                onClick={() => handleClick('long')}
                sx={{
                    height: '48px',
                    fontSize: '15px',
                    fontWeight: 600
                }}
            >
                LONG
            </Button>
        </Box>
    );
};
