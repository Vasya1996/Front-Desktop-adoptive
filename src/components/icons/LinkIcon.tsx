import React from 'react';

interface LinkIconProps extends React.SVGProps<SVGSVGElement> {
  size?: number;
  color?: string;
}

export const LinkIcon: React.FC<LinkIconProps> = ({ size = 15, color = '#AFAFAF', ...props }) => (
  <svg 
    width={size} 
    height={size} 
    viewBox="0 0 15 15" 
    fill="none" 
    xmlns="http://www.w3.org/2000/svg"
    {...props}
  >
    <path 
      d="M8.24286 3.04286L9.72857 1.55714C10.4714 0.814286 11.9571 0.814286 12.7 1.55714L13.4429 2.3C14.1857 3.04286 14.1857 4.52857 13.4429 5.27143L9.72857 8.98571C8.98571 9.72857 7.5 9.72857 6.75714 8.98571M6.75714 11.9571L5.27143 13.4429C4.52857 14.1857 3.04286 14.1857 2.3 13.4429L1.55714 12.7C0.814286 11.9571 0.814286 10.4714 1.55714 9.72857L5.27143 6.01429C6.01429 5.27143 7.5 5.27143 8.24286 6.01429" 
      stroke={color} 
      strokeLinecap="round" 
      strokeLinejoin="round"
    />
  </svg>
); 