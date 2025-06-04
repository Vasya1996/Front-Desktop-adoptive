import React from 'react';

interface LongPositionArrowProps extends React.SVGProps<SVGSVGElement> {
  size?: number;
  fill?: string;
}

export const LongPositionArrow: React.FC<LongPositionArrowProps> = ({ size = 14, fill = "#4ECB71", ...props }) => (
  <svg 
    width={size} 
    height={Math.round(size * 11/14)} 
    viewBox="0 0 14 11" 
    fill="none" 
    xmlns="http://www.w3.org/2000/svg"
    {...props}
  >
    <path 
      d="M11.6063 8.0955C11.8688 8.05088 12.0793 7.85458 12.1425 7.59486L13.44 2.24666C13.4837 2.06916 13.4513 1.8815 13.3514 1.72771C13.2516 1.57391 13.0933 1.46797 12.9134 1.43574L7.49981 0.445743C7.23682 0.397877 6.9719 0.510286 6.82435 0.732002C6.67679 0.953717 6.67562 1.2427 6.81938 1.46407L7.90893 3.14183L1.19789 7.50003C0.785445 7.76788 0.668621 8.3175 0.936468 8.72995L1.90496 10.2213C2.1728 10.6337 2.72242 10.7506 3.13487 10.4827L9.84591 6.12452L10.9355 7.80227C11.0807 8.02598 11.3437 8.14012 11.6063 8.0955Z" 
      fill={fill}
    />
  </svg>
);
