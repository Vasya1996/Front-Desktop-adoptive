import React from 'react';

interface LargeMinusProps extends React.SVGProps<SVGSVGElement> {
  size?: number;
  color?: string;
}

export const LargeMinus: React.FC<LargeMinusProps> = ({ 
  size = 15, 
  color = "#E01B3C", 
  ...props 
}) => (
  <svg 
    width={size} 
    height={Math.round(size * 2/15)} 
    viewBox="0 0 15 2" 
    fill="none" 
    xmlns="http://www.w3.org/2000/svg"
    {...props}
  >
    <path 
      d="M1 0.90918H14" 
      stroke={color} 
      strokeLinecap="round" 
      strokeLinejoin="round"
    />
  </svg>
);
