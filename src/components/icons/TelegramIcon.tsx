import React from 'react';

interface TelegramIconProps extends React.SVGProps<SVGSVGElement> {
  size?: number;
  color?: string;
}

export const TelegramIcon: React.FC<TelegramIconProps> = ({ size = 20, color = '#0088cc', ...props }) => (
  <svg 
    width={size} 
    height={size} 
    viewBox="0 0 24 24" 
    fill="none" 
    xmlns="http://www.w3.org/2000/svg"
    {...props}
  >
    <path 
      d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-.38.24-1.71 1.12-.16.1-.3.15-.42.15-.46-.01-1.34-.26-2-.48-.81-.27-1.46-.42-1.4-.88.03-.24.37-.49 1.02-.74 4.17-1.69 6.93-2.8 8.29-3.33.65-.25 1.52-.3 1.99.04.47.32.37.74.32.96z" 
      fill={color}
    />
  </svg>
); 