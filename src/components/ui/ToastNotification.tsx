import React from 'react';

interface ToastNotificationProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
}

export const ToastNotification: React.FC<ToastNotificationProps> = ({ 
  title, 
  description, 
  icon 
}) => (
  <div style={{ display: 'flex', padding: '8px 0' }}>
    {icon && (
      <div style={{ marginRight: '8px', display: 'flex', alignItems: 'flex-start', paddingTop: '2px' }}>
        {icon}
      </div>
    )}
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
      <div>
        <div style={{ 
          color: 'white', 
          fontSize: '14px', 
          fontWeight: '600', 
          marginBottom: description ? '4px' : '0'
        }}>
          {title}
        </div>
        {description && (
          <div style={{ 
            color: 'rgba(255, 255, 255, 0.4)', 
            fontSize: '14px' 
          }}>
            {description}
          </div>
        )}
      </div>
    </div>
  </div>
);

export const getToastStyle = () => ({
  background: 'rgba(0, 0, 0, 0.9)',
  borderRadius: '12px',
  color: 'white',
  padding: '4px',
  maxWidth: '360px',
  paddingLeft: '16px',
  zIndex: 2147483647
}); 