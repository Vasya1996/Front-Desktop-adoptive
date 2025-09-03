import { Box, Typography } from '@mui/material';
import React from 'react';

interface ProfileIconProps extends React.SVGProps<SVGSVGElement> {
  size?: number;
  isActive?: boolean;
}

export const ProfileIcon: React.FC<ProfileIconProps> = ({ size = 51, isActive = false, ...props }) => (
  <Box justifyContent="center" alignItems="center" display="flex" flexDirection="column" height={69}>
    <svg
      width={size}
      height={Math.round(size * 38/51)}
      viewBox="0 0 51 38"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M26 6C27.7072 5.99999 29.3976 6.33624 30.9749 6.98955C32.5521 7.64285 33.9852 8.60042 35.1924 9.80758C36.3995 11.0147 37.3571 12.4478 38.0104 14.0251C38.6637 15.6023 39 17.2928 39 19C39 26.1797 33.1797 32 26 32C18.8203 32 13 26.1797 13 19C13 11.8203 18.8203 6 26 6ZM27.3 20.3H24.7C21.4816 20.3 18.7185 22.2492 17.5267 25.0317C19.4124 27.6758 22.5048 29.4 26 29.4C29.4951 29.4 32.5876 27.6758 34.4733 25.0315C33.2815 22.2492 30.5184 20.3 27.3 20.3ZM26 9.9C23.8461 9.9 22.1 11.6461 22.1 13.8C22.1 15.9539 23.8461 17.7 26 17.7C28.1539 17.7 29.9 15.9539 29.9 13.8C29.9 11.6461 28.1539 9.9 26 9.9Z"
        fill={isActive ? "#FFD235" : "#707579"}
      />
    </svg>
    <Typography
      sx={{
        color: isActive ? '#fff' : '#707579',
        fontSize: '13px',
        lineHeight: '22px',
        fontWeight: 400,
        mt: '8px',
        textAlign: 'center'
      }}
    >
      Profile
    </Typography>
  </Box>
);
