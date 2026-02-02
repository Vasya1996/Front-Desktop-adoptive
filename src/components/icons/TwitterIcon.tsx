import React from 'react';

interface TwitterIconProps {
    size?: number;
    color?: string;
}

export const TwitterIcon: React.FC<TwitterIconProps> = ({ size = 20, color = 'white' }) => (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M14.3134 3.3335H16.6135L11.5884 8.98133L17.5 16.6668H12.8713L9.24592 12.0057L5.09769 16.6668H2.7962L8.17097 10.6258L2.5 3.3335H7.24621L10.5232 7.59401L14.3134 3.3335ZM13.5061 15.313H14.7807L6.55367 4.61623H5.186L13.5061 15.313Z" fill={color} />
    </svg>
); 