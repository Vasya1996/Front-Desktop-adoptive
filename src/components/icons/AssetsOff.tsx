import { Box, Typography } from '@mui/material';
import React from 'react';

interface AssetsOffProps extends React.SVGProps<SVGSVGElement> {
    isActive: boolean;
}

export const AssetsOff: React.FC<AssetsOffProps> = ({isActive, ...props}) => (
    <Box>
  <svg width="41" height="30" viewBox="0 0 41 25" {...props} fill="none" xmlns="http://www.w3.org/2000/svg">
    {isActive ? (
        <>
            <path d="M29.165 14.9827V6.87075C29.622 -0.946876 40.715 -1.32926 41.5 6.87075V14.9982C41.124 22.0687 30.265 22.734 29.165 14.9827Z" fill="url(#paint0_linear_3623_4938)" stroke="#3E4040" strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M16.834 15.0308V6.91685C17.291 -0.899742 28.384 -1.28213 29.169 6.91685V21.6972C28.793 28.7666 17.934 29.4329 16.834 21.6816V15.0308Z" fill="url(#paint1_linear_3623_4938)" stroke="#3E4040" strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M4.5 21.5177V13.4037C4.957 5.58707 16.05 5.20469 16.835 13.4037V21.5322C16.459 28.6026 5.6 29.2679 4.5 21.5166" fill="url(#paint2_linear_3623_4938)"/>
            <path d="M4.5 21.5177V13.4037C4.957 5.58707 16.05 5.20469 16.835 13.4037V21.5322C16.459 28.6026 5.6 29.2679 4.5 21.5166" stroke="#3E4040" strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round"/>
            <defs>
                <linearGradient id="paint0_linear_3623_4938" x1="29.165" y1="10.7073" x2="41.5" y2="10.7073" gradientUnits="userSpaceOnUse">
                <stop stopColor="#F9CD30"/>
                <stop offset="1" stopOpacity="0.2"/>
                </linearGradient>
                <linearGradient id="paint1_linear_3623_4938" x1="16.834" y1="14.08" x2="29.169" y2="14.08" gradientUnits="userSpaceOnUse">
                <stop stopColor="#F3C72B"/>
                <stop offset="1" stopOpacity="0.2"/>
                </linearGradient>
                <linearGradient id="paint2_linear_3623_4938" x1="4.5" y1="17.2411" x2="16.835" y2="17.2411" gradientUnits="userSpaceOnUse">
                <stop stopColor="#F9CD30"/>
                <stop offset="1" stopOpacity="0.2"/>
                </linearGradient>
            </defs>
        </>
    ) : (
        <>
            <path d="M27.165 14.6252V6.7972C27.622 -0.746799 38.715 -1.1158 39.5 6.7972V14.6402C39.124 21.4632 28.265 22.1052 27.165 14.6252Z" stroke={isActive ? "#fff" : "#707579"}  strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M14.834 14.6713V6.84125C15.291 -0.701749 26.384 -1.07075 27.169 6.84125V21.1042C26.793 27.9262 15.934 28.5693 14.834 21.0893V14.6713Z" stroke={isActive ? "#fff" : "#707579"} strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M2.5 20.9313V13.1013C2.957 5.55826 14.05 5.18926 14.835 13.1013V20.9453C14.459 27.7683 3.6 28.4103 2.5 20.9303" stroke={isActive ? "#fff" : "#707579"} strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round"/>
        </>
    )}
    </svg>
        <Typography sx={{ color: isActive ? '#fff' : '#707579', fontSize: '13px', lineHeight: '22px', fontWeight: 400, mt: '8px' }}>Assets</Typography>
    </Box>
);
