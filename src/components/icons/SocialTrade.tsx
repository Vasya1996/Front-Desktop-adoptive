import React from 'react';
import { Box, Typography } from '@mui/material';

interface SocialTradeProps extends React.SVGProps<SVGSVGElement> {
    size?: number;
    isActive?: boolean;
}

export const SocialTrade: React.FC<SocialTradeProps> = ({ size = 44, isActive = false, ...props }) => (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <svg 
            width={size} 
            height={size * (38/44)} 
            viewBox="0 0 44 38" 
            fill="none" 
            xmlns="http://www.w3.org/2000/svg"
            {...props}
        >
            <g filter="url(#filter0_f_3623_4925)">
                <circle cx="19" cy="19" r="18" fill="url(#paint0_linear_3623_4925)"/>
            </g>
            <foreignObject x="-3.25" y="-3.85791" width="44.3232" height="45.6226">
                <div 
                    style={{
                        backdropFilter: 'blur(2px)',
                        clipPath: 'url(#bgblur_0_3623_4925_clip_path)',
                        height: '100%',
                        width: '100%'
                    }}
                />
            </foreignObject>
            <path data-figma-bg-blur-radius="4" d="M36.8233 18.9534C36.8233 29.2044 28.8039 37.5147 18.9116 37.5147C9.01942 37.5147 1 29.2044 1 18.9534C1 8.70238 9.01942 0.39209 18.9116 0.39209C28.8039 0.39209 36.8233 8.70238 36.8233 18.9534Z" stroke={isActive ? "#3E4040" : "#A6A9AE"} strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M35.4996 25.9553C33.3586 31.4011 24.197 34.7845 15.0354 33.5119C8.72464 32.6357 3.79685 29.7073 2.32227 25.9562" stroke={isActive ? "#3E4040" : "#A6A9AE"} strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M36.8233 18.9531C36.8233 24.8323 28.8039 29.5995 18.9116 29.5995C9.01942 29.5995 1 24.8332 1 18.9531" stroke={isActive ? "#3E4040" : "#A6A9AE"} strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M35.5001 11.952C37.6403 17.397 31.9486 22.8428 22.787 24.1153C13.6254 25.387 4.46379 22.0045 2.32273 16.5587C1.72706 15.0436 1.72706 13.4672 2.32273 11.9512" stroke={isActive ? "#3E4040" : "#A6A9AE"} strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M31.3863 5.6355C35.4577 9.73021 33.1725 15.012 26.2827 17.4319C19.393 19.8526 10.5063 18.4937 6.43498 14.399C3.74824 11.696 3.74824 8.33854 6.43498 5.6355" stroke={isActive ? "#3E4040" : "#A6A9AE"} strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M21.7206 0.621094C27.324 1.54312 30.6098 4.9912 29.0577 8.32188C27.5056 11.6526 21.7064 13.6054 16.103 12.6834C10.4996 11.7613 7.21384 8.31324 8.76507 4.98257C9.75146 2.86313 12.5373 1.20729 16.1022 0.621094" stroke={isActive ? "#3E4040" : "#A6A9AE"} strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M24.3603 4.49347C24.3603 6.31075 21.8818 7.78357 18.8252 7.78357C15.7685 7.78357 13.29 6.31075 13.29 4.49433C13.29 2.67791 15.7685 1.20337 18.8252 1.20337C21.8818 1.20337 24.3603 2.67619 24.3603 4.49347Z" stroke={isActive ? "#3E4040" : "#A6A9AE"} strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M19.2113 1.20338C19.3263 0.681078 19.438 0.402227 19.5421 0.406544M18.1058 37.4998C17.541 37.4765 17.4044 29.1533 17.8009 18.9109C17.9625 14.7341 18.1883 10.8838 18.4366 7.78876M21.9156 1.76281C23.1161 1.2949 24.2633 1.23187 25.2871 1.64195M12.3608 36.2644C8.13529 34.5697 7.60211 25.4462 11.1719 15.8849C12.4216 12.5361 14.0103 9.57756 15.7273 7.21984M23.7959 3.05088C27.2691 3.10613 30.3807 4.38384 32.4693 6.9289M5.17862 30.9775C0.460775 25.2278 2.74513 15.1831 10.2814 8.54244C11.3898 7.56093 12.5831 6.6873 13.8462 5.93263M24.3599 4.72313C32.1769 7.20775 37.4521 13.99 36.604 21.1995M1.04395 16.7068C1.76874 10.5427 6.76651 5.79709 13.303 4.25866M23.416 6.33062C25.1474 7.60835 26.7177 9.10545 28.0905 10.7871C34.4987 18.5966 35.5451 28.5835 30.4274 33.0934M7.22055 4.81291C9.10502 3.15275 11.5627 2.46555 14.2361 2.65117M21.2516 7.44948C22.6937 10.1119 24.0167 13.4461 25.0181 17.1575C27.684 27.0295 27.0708 35.8362 23.6493 36.8281M13.9986 1.0782C14.7418 0.862375 15.5565 1.03417 16.403 1.5349" stroke={isActive ? "#3E4040" : "#A6A9AE"} strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M43.5326 8.56962C43.5326 12.9563 40.1032 16.4971 35.8913 16.4971C31.6794 16.4971 28.25 12.9563 28.25 8.56962C28.25 4.1829 31.6794 0.64209 35.8913 0.64209C40.1032 0.64209 43.5326 4.1829 43.5326 8.56962Z" fill="#181303" stroke="white" strokeWidth="0.5"/>
            <path d="M31 7.98758L34.1312 10.955C34.1616 10.9838 34.2029 11 34.2459 11C34.2889 11 34.3302 10.9838 34.3606 10.955L42 4" stroke="white"/>
            {isActive && (
                <defs>
                    <filter id="filter0_f_3623_4925" x="0" y="0" width="38" height="38" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
                        <feFlood floodOpacity="0" result="BackgroundImageFix"/>
                        <feBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape"/>
                        <feGaussianBlur stdDeviation="0.5" result="effect1_foregroundBlur_3623_4925"/>
                    </filter>
                    <clipPath id="bgblur_0_3623_4925_clip_path" transform="translate(3.25 3.85791)">
                        <path d="M36.8233 18.9534C36.8233 29.2044 28.8039 37.5147 18.9116 37.5147C9.01942 37.5147 1 29.2044 1 18.9534C1 8.70238 9.01942 0.39209 18.9116 0.39209C28.8039 0.39209 36.8233 8.70238 36.8233 18.9534Z"/>
                    </clipPath>
                    <linearGradient id="paint0_linear_3623_4925" x1="19" y1="1" x2="19" y2="37" gradientUnits="userSpaceOnUse">
                        <stop offset="0.5" stopColor="#E7BB21"/>
                        <stop offset="1" stopOpacity="0.5"/>
                    </linearGradient>
                </defs>
            )}
        </svg>
        <Typography sx={{ color: isActive ? '#fff' : '#707579', fontSize: '13px', lineHeight: '13px', fontWeight: 400, mt: '8px' }}>
            Social Trade
        </Typography>
    </Box>
);

export default SocialTrade;
