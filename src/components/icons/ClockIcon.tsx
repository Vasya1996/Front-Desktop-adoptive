import React from 'react';

interface ClockIconProps extends React.SVGProps<SVGSVGElement> {
  size?: number;
  color?: string;
}

export const ClockIcon: React.FC<ClockIconProps> = ({ 
  size = 24, 
  color = "currentColor", 
  ...props 
}) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg"  
    width={size}  
    height={size}  
    viewBox="0 0 24 24"  
    fill="none"  
    stroke={color}  
    strokeWidth="2"  
    strokeLinecap="round"  
    strokeLinejoin="round"
    {...props}
  >
    <path stroke="none" d="M0 0h24v24H0z" fill="none"/>
    <path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0" />
    <path d="M12 7v5l3 3" />
  </svg>
);

export default ClockIcon; 