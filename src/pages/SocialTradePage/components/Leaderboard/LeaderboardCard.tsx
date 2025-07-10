import { FC } from 'react';
import { Card, Typography, Box, IconButton } from '@mui/material';
import { LineChart, Line, ResponsiveContainer } from 'recharts';
import { TraderData } from './types';
import { ArrowIcon, TradersIcon } from '@/components/icons';
import StormTrade from "./icons/StormTrade.png"
import { AvatarWithPlace, PLACE_VARIANTS } from '@/components/AvatarWithPlace';
import tonIcon from '@/assets/images/ton.png';

interface Props {
  trader: TraderData;
  handleMyStrategyClick: () => void;
  index: number;
}

export const LeaderboardCard: FC<Props> = ({ trader, handleMyStrategyClick, index }) => {
  const isPositive = trader.roi_percentage >= 0;
  const roiColor = isPositive ? 'text-[#16A34A]' : 'text-[#E01B3CB2]';
  const profitFormatted = (isPositive ? '+' : '-') + new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  }).format(Math.abs(trader.roi));

  return (
      <Card 
        className="w-full h-[116px] relative border-[1px] border-[#FFD235]" 
        sx={{ 
          background: 'transparent',
          borderRadius: '16px'
        }}
        onClick={() => {
          handleMyStrategyClick();
        }}
      >
        <Box className="p-[14px_10px] h-[116px] flex items-center">
          <Box className="flex w-[130px]">
            <Box className="ml-1 flex flex-col">
              <Box className="flex items-center mb-[12px]">
                <Typography sx={{ fontSize: 15, whiteSpace: 'nowrap', color: "#fff", marginRight: '11px', marginLeft: '4px' }}>
                  {trader.trader_name}
                </Typography>
                <Box className="flex h-[21px] items-center">
                  <TradersIcon/>
                  <Typography sx={{ fontSize: 12, whiteSpace: 'nowrap', marginLeft: '5px', color: '#9CA3AF' }}>{trader.followers_amount}</Typography>
                </Box>
              </Box>
              <Box className="flex">
                <AvatarWithPlace place={index} variant={PLACE_VARIANTS.LEADERBOARD} />
                <Box>
                  <Typography className="text-gray-500" sx={{ fontSize: 12, whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', color: "#9CA3AF", lineHeight: '22px', marginBottom: '5px'}}>
                    ROI <span className="
                      h-[15px]
                      w-[29px]
                      ml-[5px]
                      rounded-[5px]
                      text-[12px]
                      border
                      border-[#707579]
                      color-[#9CA3AF]
                      flex
                      items-center
                      justify-center
                      font-family-['Roboto', sans-serif]
                    ">7d</span>
                  </Typography>
                  <Typography className={roiColor} sx={{ fontSize: 15, lineHeight: '15px', whiteSpace: 'nowrap' }}>
                    {isPositive ? '+' : ''}{Number(trader.roi_percentage).toFixed(2)}%
                  </Typography>
                  <Typography sx={{ fontSize: 15, whiteSpace: 'nowrap', color: "#fff", lineHeight: '15px', marginTop: '4px' }}>
                    {profitFormatted}
                  </Typography>
                </Box>
              </Box>
            </Box>

          </Box>
          <Box className="ml-[28px] mb-[20px] flex-1" style={{ maxWidth: '105px' }}>
            <ResponsiveContainer width="100%" height={60}>
              <LineChart data={trader.roi_chart}>
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke={isPositive ? '#22c55e' : '#ef4444'}
                  strokeWidth={1.5}
                  dot={false}
                  isAnimationActive={false}
                  activeDot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </Box>

          <Box className="absolute bottom-3 right-3 flex gap-2">
            <img src={StormTrade} alt="Storm Trade" className="w-[26px] h-[26px]" />
            <img 
                src={tonIcon} 
                alt="Toncoin" 
                width="26" 
                height="26" 
                style={{ borderRadius: '50%' }}
            />
          </Box>
          <IconButton 
            sx={{
              position: 'absolute',
              top: '6px',
              right: '6px',
              '&:hover': {
                opacity: 0.8,
                backgroundColor: 'transparent'
              }
            }}
            onClick={() => {
              // здесь обработчик клика
              handleMyStrategyClick();
            }}
          >
            <ArrowIcon height={13} color="#FFFFFF"/>
          </IconButton>
        </Box>
      </Card>
  );
}; 