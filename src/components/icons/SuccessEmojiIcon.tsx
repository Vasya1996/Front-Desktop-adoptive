import React from 'react';
import iconUrl from '@/assets/images/AnimatedEmojies-512px-19.svg';

interface SuccessEmojiIconProps {
  size?: number;
  className?: string;
}

// Renders provided success emoji SVG as an <img> to avoid inlining heavy SVG markup
export const SuccessEmojiIcon: React.FC<SuccessEmojiIconProps> = ({ size = 100, className }) => {
  return (
    <img
      src={iconUrl}
      alt="Success Icon"
      width={size}
      height={size}
      className={className}
    />
  );
};




