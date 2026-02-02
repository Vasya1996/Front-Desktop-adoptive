import { Box, Typography } from '@mui/material';
import React from 'react';

interface MyStrategiesIconProps extends React.SVGProps<SVGSVGElement> {
  size?: number;
  isActive?: boolean;
}

export const MyStrategiesIcon: React.FC<MyStrategiesIconProps> = ({ size = 51, isActive = false, ...props }) => (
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
        d="M34.4451 18.931C34.4451 20.5806 33.9595 22.1596 33.1305 23.523L36.4449 26.9687C38.1035 24.6699 39 21.8738 38.9999 19.0002C38.9999 15.9854 38.0333 13.2569 36.3768 11.0332L33.1289 14.4049C33.9851 15.7449 34.4423 17.3175 34.4436 18.9262L34.4451 18.931Z"
        fill={isActive ? "#FFFFFF" : "#707579"}
      />
      <path
        d="M26.0509 27.3808C21.4076 27.372 17.6454 23.6252 17.6357 19C17.6428 14.3729 21.4058 10.6232 26.0509 10.6145C27.7634 10.6145 29.332 11.1141 30.6164 11.967L33.9677 8.62551C31.6832 6.92071 28.9055 5.9995 26.051 6C18.8465 6 13 11.8238 13 19C13 26.1731 18.8466 32 26.0509 32C28.9191 32.0078 31.707 31.0564 33.9677 29.2982L30.5445 25.8899C29.3305 26.8843 27.7649 27.3808 26.0509 27.3808Z"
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
      My strategies
    </Typography>
  </Box>
);