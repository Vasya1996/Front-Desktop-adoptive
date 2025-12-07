import React from 'react';
import { Box, Typography } from '@mui/material';

interface MetricsHeaderProps {
  mcap?: number;
  fdv?: number;
  liquidity?: number;
  volume24h?: number;
}

const formatNumber = (value: number): string => {
  if (value >= 1000000000) {
    return `$${(value / 1000000000).toFixed(2)}b`;
  }
  if (value >= 1000000) {
    return `$${(value / 1000000).toFixed(2)}m`;
  }
  if (value >= 1000) {
    return `$${(value / 1000).toFixed(0)}k`;
  }
  return `$${value.toFixed(2)}`;
};

export const MetricsHeader: React.FC<MetricsHeaderProps> = ({
  mcap = 0,
  fdv = 0,
  liquidity = 0,
  volume24h = 0,
}) => {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: '13px',
        paddingTop: '16px',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
        }}
      >
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <Typography
            sx={{
              color: '#A3A3A3',
              fontSize: '12px',
              fontWeight: '500',
              lineHeight: '100%',
              letterSpacing: '0%',
              textAlign: 'center',
              marginBottom: '4px',
              fontFamily: 'Inter',
            }}
          >
            Mcap
          </Typography>
          <Typography
            sx={{
              color: '#ffffff',
              fontSize: '15px',
              fontWeight: '500',
              lineHeight: '100%',
              letterSpacing: '0%',
              
              fontFamily: 'Inter',
            }}
          >
            {formatNumber(mcap)}
          </Typography>
        </Box>
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <Typography
            sx={{
              color: '#A3A3A3',
              fontSize: '12px',
              fontWeight: '500',
              lineHeight: '100%',
              letterSpacing: '0%',
              textAlign: 'center',
              marginBottom: '4px',
              fontFamily: 'Inter',
            }}
          >
            FDV
          </Typography>
          <Typography
            sx={{
              color: '#ffffff',
              fontSize: '15px',
              fontWeight: '500',
              lineHeight: '100%',
              letterSpacing: '0%',
              
              fontFamily: 'Inter',
            }}
          >
            {formatNumber(fdv)}
          </Typography>
        </Box>
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <Typography
            sx={{
              color: '#A3A3A3',
              fontSize: '12px',
              fontWeight: '500',
              lineHeight: '100%',
              letterSpacing: '0%',
              textAlign: 'center',
              marginBottom: '4px',
              fontFamily: 'Inter',
            }}
          >
            LIQ
          </Typography>
          <Typography
            sx={{
              color: '#ffffff',
              fontSize: '15px',
              fontWeight: '500',
              lineHeight: '100%',
              letterSpacing: '0%',
              
              fontFamily: 'Inter',
            }}
          >
            {formatNumber(liquidity)}
          </Typography>
        </Box>
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <Typography
            sx={{
              color: '#A3A3A3',
              fontSize: '12px',
              fontWeight: '500',
              lineHeight: '100%',
              letterSpacing: '0%',
              textAlign: 'center',
              marginBottom: '4px',
              fontFamily: 'Inter',
            }}
          >
            Volume 24h
          </Typography>
          <Typography
            sx={{
              color: '#ffffff',
              fontSize: '15px',
              fontWeight: '500',
              lineHeight: '100%',
              letterSpacing: '0%',
              
              fontFamily: 'Inter',
            }}
          >
            {formatNumber(volume24h)}
          </Typography>
        </Box>
      </Box>
    </Box>
  );
};

