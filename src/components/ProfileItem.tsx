import type { FC } from 'react';
import ProfileAvatar from '@/pages/IndexPage/TELogo.svg'; 
import { postEvent } from '@telegram-apps/sdk';
import { useTonConnectUI } from '@tonconnect/ui-react';

// icons
import { MdDeleteOutline } from "@/components/icons";

// interfaces
import { ProfileItemProps } from '../types/types';
import { LocalStorageKeys } from '@/constants/localStorage';
import { GoogleAnalytics } from '@/services';

// Function to shorten wallet addresses
const shortenWallet = (wallet: string, startLength: number = 6, endLength: number = 4): string => {
  const start = wallet.substring(0, startLength);
  const end = wallet.substring(wallet.length - endLength);
  return `${start}...${end}`;
};

// ProfileItem component
export const ProfileItem: FC<ProfileItemProps> = ({ wallet, managed, balance }) => {
  const [tonConnectUI] = useTonConnectUI();

  const handleRemoveClick = () => {
    // Display confirmation dialog
    postEvent('web_app_trigger_haptic_feedback', { type: 'notification', notification_type: 'warning' });

    const isConfirmed = window.confirm("Remove this profile?");
    
    // If confirmed, perform the removal action
    if (isConfirmed) {
      localStorage.removeItem(LocalStorageKeys.user_service_wallet_address);
      tonConnectUI.disconnect();
      GoogleAnalytics.disconnectWallet();
      postEvent('web_app_trigger_haptic_feedback', { type: 'notification', notification_type: 'success' });
      alert('Profile removed successfully!');
    }
  };

  return (
    <li 
      className={`pl-[16px] pr-[5px] py-[9px] h-[69px] mb-2`}
      style={{
        backdropFilter: 'blur(100px)',
        backgroundColor: 'rgba(255, 255, 255, 0.15)',
        borderRadius: '15px',
        // Force hardware acceleration to potentially fix backdropFilter flickering
        transform: 'translateZ(0)', 
      }}
    >
      <div className='flex items-center justify-between'>
        <div className='flex items-center'>
          <span className='bg-black items-center h-[51px] w-[51px] flex px-2 rounded-full mr-3'>
            <img className='h-[51px] w-[51px]' src={ProfileAvatar} alt="pfp" />
          </span>
          <div>
            <span className='block text-white text-[12px] leading-[22px]'>{shortenWallet(wallet)}</span>
          </div>
        </div>
        {managed ? (
          <button onClick={handleRemoveClick} className='flex items-center'>
            <MdDeleteOutline className='size-10 rounded-lg p-2' />
          </button>
        ) : (
          <span className='font-light text-white text-[12px] leading-[22px]'>${ balance % 1 === 0 ?  balance.toFixed(0) : balance.toFixed(2) }</span>
        )}
      </div>
    </li>
  );
};
