/* eslint-disable @typescript-eslint/no-explicit-any */
import { FC, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MyStrategyIcon from '@/assets/images/MyStrategyIcon.png';
import { WarningIcon } from '@/components/icons';
import { LeaderboardCard } from './Leaderboard/LeaderboardCard';
import { Box } from '@mui/material';
import { useSmallScreen } from '@/hooks';
import { useTonConnectLogin } from '@/hooks/useTonConnectLogin';
import { useQuery } from '@tanstack/react-query';
import { TRUST_API } from '@/api/trustApi';
import { CACHE_OPTIONS_FAST } from '@/constants';
import { retrieveLaunchParams } from '@telegram-apps/sdk-react';
import { FixedSizeList, ListChildComponentProps, FixedSizeListProps } from "react-window";
import { NewStrategyIcon } from '@/components/icons/NewStrategyIcon';
const ListComponent = FixedSizeList as unknown as React.ComponentType<FixedSizeListProps<any>>;

export const MyStrategy: FC = () => {
    const navigate = useNavigate();
    const { isConnected, connectWallet } = useTonConnectLogin(false);
    const isSmallScreen = useSmallScreen();
    const [hasClickedCreate, setHasClickedCreate] = useState(false);

    const { data: investorData } = useQuery({
        queryKey: ['investorData'],
        queryFn: () => TRUST_API.getInvestor({ id: userId }),
        refetchOnWindowFocus: false,
        ...CACHE_OPTIONS_FAST
    });

    console.log('investorData,', investorData);

    const { initData } = retrieveLaunchParams();
    const userId = initData?.user?.id as number;

    const { data: userStrategies } = useQuery({
        queryKey: ['userStrategies', userId],
        queryFn: () => TRUST_API.getUserStrategies(userId),
        refetchOnWindowFocus: false,
        ...CACHE_OPTIONS_FAST
    });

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


    const rowRenderer = ({ index, style }: ListChildComponentProps) => {
        const item = userStrategies[index];

        return (
            <div style={{ ...style, padding: "0 20px 20px", marginTop: "20px" }}>
                <LeaderboardCard trader={item} handleMyStrategyClick={() => navigate(`/social-trade/strategy?id=${item.id}`)} index={index} />
            </div>
        );
    };

    if(userStrategies?.length === 0 || !userStrategies) {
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
        <Box
            className="relative h-full w-full touch-none"
            sx={{
                overflow: "hidden",
                WebkitOverflowScrolling: "touch",
                touchAction: "pan-y pinch-zoom",
                "&::-webkit-scrollbar-thumb": {
                    background: "#FFD235",
                    borderRadius: "4px",
                },
                "&::-webkit-scrollbar": {
                    width: "4px",
                },
            }}
        >  
            <Box className="h-[calc(100vh-148px)] w-full">
                <ListComponent 
                    width="100%" 
                    height={investorData?.is_trader ? window.innerHeight - 220 : window.innerHeight - 150} 
                    itemCount={userStrategies?.length ?? 0} 
                    itemSize={120}
                >
                    {rowRenderer}
                </ListComponent>
            </Box>
            {investorData?.is_trader && (<button 
                className="absolute bottom-[20px] left-1/2 -translate-x-1/2 max-w-[350px] w-[90%] bg-[#FFD235] text-black py-2 rounded-lg font-medium h-[40px] flex items-center justify-center gap-[10px]"
                onClick={handleCreateStrategy}
            >
                <NewStrategyIcon />
                Create new strategy
            </button>)}
        </Box>
    )
}; 