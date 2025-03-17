import { Box, Typography } from '@mui/material';
import React from 'react';

interface AssetsOffProps extends React.SVGProps<SVGSVGElement> {
    isActive: boolean;
}

export const AssetsOff: React.FC<AssetsOffProps> = ({isActive, ...props}) => (
    <Box>
        <svg width="41" height="30" viewBox="0 0 41 25" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
            <path d="M27.165 14.6252V6.7972C27.622 -0.746799 38.715 -1.1158 39.5 6.7972V14.6402C39.124 21.4632 28.265 22.1052 27.165 14.6252Z" stroke={isActive ? "#fff" : "#707579"} strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M14.834 14.6713V6.84125C15.291 -0.701749 26.384 -1.07075 27.169 6.84125V21.1042C26.793 27.9262 15.934 28.5693 14.834 21.0893V14.6713Z" stroke={isActive ? "#fff" : "#707579"} strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M2.5 20.9313V13.1013C2.957 5.55826 14.05 5.18926 14.835 13.1013V20.9453C14.459 27.7683 3.6 28.4103 2.5 20.9303" stroke={isActive ? "#fff" : "#707579"} strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        <Typography sx={{ color: isActive ? '#fff' : '#707579', fontSize: '13px', lineHeight: '13px', fontWeight: 400, mt: '8px' }}>Assets</Typography>
    </Box>
);
