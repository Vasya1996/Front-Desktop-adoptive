import { FC, useState, useEffect } from 'react';
import { ProfileItem } from '@/components/ProfileItem';
// import AddWallet from "@/pages/ProfilesListPage/AddWallet.svg";
import { RxExit } from "@/components/icons";
import { useNavigate } from 'react-router-dom';
import { postEvent } from '@telegram-apps/sdk';
import { useTonAddress } from "@tonconnect/ui-react";
import { useTonConnectUI } from '@tonconnect/ui-react';
import { LocalStorageKeys } from '@/constants/localStorage';
import { useQuery } from '@tanstack/react-query';
import { ChartData } from '@/types';
import { PNL_API } from '@/api/pnl';
import { CACHE_OPTIONS } from '@/constants';
import { Box, Divider, Typography } from '@mui/material';
import { removeCookie } from '@/utils/cookie';
import toast from 'react-hot-toast';
import { ToastNotification, getToastStyle } from '@/components/ui/ToastNotification';


const profiles = [
  { username: "WhalePanda", wallet: "EQBVZB9x5FbLZaFYlDddnP_qZQwgjYuRMv5Ly_fMHtks43PV", balance: 1533 },
  // { username: "CryptoBag", wallet: "EQBmW-ZO76IcA-uVo4Zug1tU_TJ6qLZjAZ1PgULY9QYvZ8LX", balance:495 }
];

const ProfilesListPage: FC = () => {
  const walletAddress = useTonAddress();
  const [tonConnectUI] = useTonConnectUI();
  const navigate = useNavigate();  // Use useNavigate inside the component
  const { data: mainChartData } = useQuery<ChartData[]>({
    queryKey: ["mainChartData"],
    queryFn: () => PNL_API.getPnlByAddress({wallet_address: walletAddress, interval: 100, period: 100 }),
    enabled: !!walletAddress,
    refetchOnWindowFocus: false,
    ...CACHE_OPTIONS
});

  const [isManaged, setIsManaged] = useState(false);

  const totalBalance: number = mainChartData?.[0]?.net_worth ?? 0;


  useEffect(() => {
    if (walletAddress) return;
    setTimeout(() => {
      navigate("connect");
    }, 100)
  }, [walletAddress]);


  const handleClick = async (param: string) => {
    if (param === 'manageSwitch') {
      setIsManaged(prevIsManaged => !prevIsManaged);
      postEvent('web_app_trigger_haptic_feedback', { type: 'impact', impact_style: 'soft' });

    } else if (param === 'disconnect') {
      postEvent('web_app_trigger_haptic_feedback', { type: 'notification', notification_type: 'warning' });
      
      const isConfirmed = window.confirm('Disconnect this Wallet?')
      
      if (isConfirmed) {
        if (tonConnectUI) {
          try {
            localStorage.removeItem(LocalStorageKeys.user_service_wallet_address);
            removeCookie('trust_api_token');
            await tonConnectUI.disconnect();
            localStorage.removeItem(LocalStorageKeys.tonConnectStorageBridgeConnection);
            localStorage.removeItem(LocalStorageKeys.tonConnectUIPreferredWallet);
            postEvent('web_app_trigger_haptic_feedback', { type: 'notification', notification_type: 'success' });
            alert('Successfully removed!');
          } catch (error) {
            console.error('Failed to disconnect:', error);
            toast.error(
              <ToastNotification title="Looks like the TON Connect is having temporary issues. Please try again shortly" />,
              { style: getToastStyle(), icon: <></> }
            );
          }
        } else {
          console.error('TonConnectUI is not available.');
        }
      }
    } else if (param === 'premium') {
      postEvent('web_app_trigger_haptic_feedback', { type: 'impact', impact_style: 'light' });
      navigate('premium');      
    } else {
      alert('Button clicked!');
    }
  };

  return (
    <div className='h-screen px-[20px] py-[10px] flex flex-col items-center' style={{
      background: 'linear-gradient(60deg, #494433 15%, #000 35%, #000 65%, #494433 100%)',
      backgroundAttachment: 'scroll',
      backgroundSize: '100% 100vh',
    }}>
      <Typography sx={{ color: '#fff', fontSize: '15px', lineHeight: '22px', fontWeight: 700, mb: '9px' }}>
        Settings
      </Typography>
      <Box sx={{ width: 'calc(100% + 32px)', mx: -4, mb: '9px' }}>
        <Divider sx={{ borderColor: 'rgba(112, 117, 121, 0.31)' }}/>
      </Box>
      <div className="flex justify-end mb-[10px] w-full">
        <span className='cursor-pointer' onClick={() => handleClick('manageSwitch')}>
          <p className='text-white text-[12px] leading-[22px]'>Manage</p>
        </span>
      </div>

      {!isManaged ?
        <div className='mb-5 w-full'>
          <ul className="profiles-list w-full">
            {profiles.map((profile) => (
              <ProfileItem
                managed={isManaged}
                balance={totalBalance}
                key={profile.wallet}
                username={profile.username}
                wallet={walletAddress}
              />
            ))}
          </ul>
          <div className="buttons flex mx-auto mt-[59px] flex-col">
            {/* <button onClick={() => handleClick('premium')} className='flex bg-yellow-400 p-3 items-center justify-center rounded-xl w-100'>
              <img className='h-5 mr-2' src={AddWallet} alt="Add Wallet Icon" />
              Add Account
            </button> */}
            <button
              onClick={() => handleClick('disconnect')}
              className='flex bg-[#AAAAAAED] p-3 items-center justify-center rounded-[10px] max-w-[350px] w-full h-[40px] text-[18px] leading-[22px] font-[300] text-black'
            >
              <RxExit className='h-[18px] mr-[11px]' />
              Disconnect
            </button>
          </div>
        </div>
        :
        <div className='mb-5 w-full'>
          <ul className="profiles-list w-full">
            {profiles.map((profile) => (
              <ProfileItem
                managed={isManaged}
                key={profile.wallet}
                username={profile.username}
                wallet={walletAddress}
                balance={profile.balance}
              />
            ))}
          </ul>
        </div>
      }
    </div>
  );
};

export default ProfilesListPage;
