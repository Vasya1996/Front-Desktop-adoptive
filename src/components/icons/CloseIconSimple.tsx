import React from 'react';

interface CloseIconSimpleProps extends React.SVGProps<SVGSVGElement> {
  size?: number;
  color?: string;
  strokeWidth?: number;
}

export const CloseIconSimple: React.FC<CloseIconSimpleProps> = ({ 
  size = 13, 
  color = 'white', 
  strokeWidth = 2.5, 
  ...props 
}) => (
  <svg 
    width={size} 
    height={size} 
    viewBox="0 0 13 13" 
    fill="none" 
    xmlns="http://www.w3.org/2000/svg" 
    {...props}
  >
    <path 
      d="M1.25 1.25L11.25 11.25M1.25 11.25L11.25 1.25" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round"
    />
  </svg>
);

