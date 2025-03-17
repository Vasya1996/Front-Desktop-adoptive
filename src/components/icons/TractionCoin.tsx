import React from 'react';

interface TractionCoinProps {
    size?: number;
    color?: string;
}

export const TractionCoin: React.FC<TractionCoinProps> = ({ size = 13 }) => (
    <svg 
        width={size} 
        height={size} 
        viewBox="0 0 13 13" 
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
    >
        <g clipPath="url(#clip0_3293_4938)">
            <path d="M6.4997 4.37147C7.51996 4.37147 8.34705 3.54438 8.34705 2.52411C8.34705 1.50385 7.51996 0.676758 6.4997 0.676758C5.47943 0.676758 4.65234 1.50385 4.65234 2.52411C4.65234 3.54438 5.47943 4.37147 6.4997 4.37147Z" fill="url(#paint0_linear_3293_4938)" stroke="black" strokeWidth="0.2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M8.29295 2.08203C10.2272 2.08203 12.6767 4.48216 11.771 7.9602C10.9244 4.27957 9.14309 3.69999 8.04297 3.53803" fill="url(#paint1_linear_3293_4938)"/>
            <path d="M8.29295 2.08203C10.2272 2.08203 12.6767 4.48216 11.771 7.9602C10.9244 4.27957 9.14309 3.69999 8.04297 3.53803" stroke="black" strokeWidth="0.2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M2.81024 10.7631C3.83051 10.7631 4.6576 9.93598 4.6576 8.91571C4.6576 7.89545 3.83051 7.06836 2.81024 7.06836C1.78998 7.06836 0.962891 7.89545 0.962891 8.91571C0.962891 9.93598 1.78998 10.7631 2.81024 10.7631Z" fill="url(#paint2_linear_3293_4938)" stroke="black" strokeWidth="0.2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M1.53065 7.58313C0.563772 5.90802 1.41744 2.58625 4.88248 1.63184C2.11808 4.20529 2.50727 6.03775 2.91677 7.07125" fill="url(#paint3_linear_3293_4938)"/>
            <path d="M1.53065 7.58313C0.563772 5.90802 1.41744 2.58625 4.88248 1.63184C2.11808 4.20529 2.50727 6.03775 2.91677 7.07125" stroke="black" strokeWidth="0.2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M10.1892 10.7631C11.2094 10.7631 12.0365 9.93598 12.0365 8.91571C12.0365 7.89545 11.2094 7.06836 10.1892 7.06836C9.16889 7.06836 8.3418 7.89545 8.3418 8.91571C8.3418 9.93598 9.16889 10.7631 10.1892 10.7631Z" fill="url(#paint4_linear_3293_4938)" stroke="black" strokeWidth="0.2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M9.67558 10.6895C8.7087 12.3646 5.40481 13.286 2.8457 10.7626C6.45672 11.8698 7.84908 10.6167 8.53943 9.74512" fill="url(#paint5_linear_3293_4938)"/>
            <path d="M9.67558 10.6895C8.7087 12.3646 5.40481 13.286 2.8457 10.7626C6.45672 11.8698 7.84908 10.6167 8.53943 9.74512" stroke="black" strokeWidth="0.2" strokeLinecap="round" strokeLinejoin="round"/>
        </g>
        <defs>
            <linearGradient id="paint0_linear_3293_4938" x1="6.4997" y1="0.676758" x2="6.4997" y2="4.37147" gradientUnits="userSpaceOnUse">
                <stop stopColor="#FFD235"/>
                <stop offset="1" stopColor="#997E20"/>
            </linearGradient>
            <linearGradient id="paint1_linear_3293_4938" x1="10.0041" y1="2.08203" x2="10.0041" y2="7.9602" gradientUnits="userSpaceOnUse">
                <stop stopColor="#FFD235"/>
                <stop offset="1" stopColor="#997E20"/>
            </linearGradient>
            <linearGradient id="paint2_linear_3293_4938" x1="2.81024" y1="7.06836" x2="2.81024" y2="10.7631" gradientUnits="userSpaceOnUse">
                <stop stopColor="#FFD235"/>
                <stop offset="1" stopColor="#997E20"/>
            </linearGradient>
            <linearGradient id="paint3_linear_3293_4938" x1="3.02083" y1="1.63184" x2="3.02083" y2="7.58313" gradientUnits="userSpaceOnUse">
                <stop stopColor="#FFD235"/>
                <stop offset="1" stopColor="#997E20"/>
            </linearGradient>
            <linearGradient id="paint4_linear_3293_4938" x1="10.1892" y1="7.06836" x2="10.1892" y2="10.7631" gradientUnits="userSpaceOnUse">
                <stop stopColor="#FFD235"/>
                <stop offset="1" stopColor="#997E20"/>
            </linearGradient>
            <linearGradient id="paint5_linear_3293_4938" x1="6.26064" y1="9.74512" x2="6.26064" y2="12.3221" gradientUnits="userSpaceOnUse">
                <stop stopColor="#FFD235"/>
                <stop offset="1" stopColor="#997E20"/>
            </linearGradient>
            <clipPath id="clip0_3293_4938">
                <rect width="13" height="13" fill="white"/>
            </clipPath>
        </defs>
    </svg>
);
