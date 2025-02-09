import { FC } from 'react';

interface CheckMarkIconProps extends React.SVGProps<SVGSVGElement> {
    size?: number; // Optional size prop
  }

export const CheckMarkIcon: FC<CheckMarkIconProps> = ({ size = 13, className }) => {
  return (
    <svg 
      width={size} 
      height={Math.floor(size * 9/13)} 
      viewBox="0 0 13 9" 
      fill="none" 
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path 
        d="M1 5.23487L4.26735 8.38635C4.29911 8.41693 4.34215 8.43412 4.38703 8.43412C4.43191 8.43412 4.47495 8.41693 4.5067 8.38635L12.4783 1" 
        stroke="currentColor"
      />
    </svg>
  );
};
