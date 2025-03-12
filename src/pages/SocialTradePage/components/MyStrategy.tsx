import { FC, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MyStrategyIcon from '@/assets/images/MyStrategyIcon.png';
import { WarningIcon } from '@/components/icons';
import { LeaderboardCard } from './Leaderboard/LeaderboardCard';
import { Box } from '@mui/material';
import { useSmallScreen } from '@/hooks';
import { useTonConnectLogin } from '@/hooks/useTonConnectLogin';

export const MyStrategy: FC = () => {
    const navigate = useNavigate();
    const { isConnected, connectWallet } = useTonConnectLogin(false);
    const isSmallScreen = useSmallScreen();
    const [hasStrategy] = useState(false);
    const [hasClickedCreate, setHasClickedCreate] = useState(false);

    const handleCreateStrategy = () => {
        if (isConnected) {
            navigate('/trader-code');
          } else {
            setHasClickedCreate(true);
            connectWallet();
          }
    };


    // Эффект для отслеживания подключения кошелька
    useEffect(() => {
        if (isConnected && hasClickedCreate) {
            navigate('/trader-code');
        }
    }, [isConnected]);

    if(!hasStrategy) {
        return (
            <div className="flex flex-col items-center px-5 text-center">
                <div>
                    <img 
                        src={MyStrategyIcon}
                        alt="Strategy Icon" 
                        width={98} 
                        height={98}
                        className={`${isSmallScreen ? 'my-[16px]' : 'my-[20px]'}`}
                    />
                </div>
                <h2 className={`text-white text-2xl font-bold px-2 ${isSmallScreen ? 'mb-[16px]' : 'mb-10'}`}>
                    Hi! You haven&apos;t started using trader strategies yet
                </h2>
                <div className={`text-left w-full px-2 ${isSmallScreen ? 'mb-[32px]' : 'mb-10'}`}>
                    <h3 className="text-white text-xl mb-4">
                        Experienced trader?
                    </h3>
                    <div className="text-white mb-4 flex ml-[10px]">
                        <span className="mr-2">•</span>
                        <p>Create a strategy and earn from fees for profitably managing others&apos; capital.</p>
                    </div>
                    <div className="bg-[#FFD235]/10 border border-[#FFD235] rounded-lg py-1 px-[10px] h-[38px] flex items-center w-[266px]">
                        <WarningIcon size={34} />
                        <p className="text-[#FFD235] text-[10px] ml-[5px]">
                            Once a strategy is created, a trader will not be able to follow other strategies
                        </p>
                    </div>
                </div>
                <button 
                    className="w-full bg-[#FFD235] text-black py-2 rounded-lg font-medium h-[40px]"
                    onClick={handleCreateStrategy}
                >
                    Create strategy
                </button>
            </div>
        );
    }


    return (
        <Box className="h-full w-full p-[20px]">
            <LeaderboardCard
                trader={{
                    id: 0,
                    username: `trader${0}`,
                    roi: Math.random() * 100 - 50, // от -50% до +50%
                    days: Math.floor(Math.random() * 30) + 1,
                    profit: Math.random() * 10000 - 5000, // от -5000 до +5000
                    chartData: Array.from({ length: 40 }, () => ({
                    value: Math.random() * 100
                    }))
                }}
                handleMyStrategyClick={() => navigate('/my-trades')}
                index={0}
            />
        </Box>
    )
}; 