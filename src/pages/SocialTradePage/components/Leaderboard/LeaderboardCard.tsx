import { FC, useMemo } from 'react';
import { Card, Typography, Box } from '@mui/material';
import { LineChart, Line, ResponsiveContainer, YAxis } from 'recharts';
import { TraderData } from './types';
import { TradersIcon, TraderSettingsIcon } from '@/components/icons';
import { AvatarWithPlace, PLACE_VARIANTS } from '@/components/AvatarWithPlace';
import { useNavigate } from 'react-router-dom';

interface Props {
  trader: TraderData;
  handleMyStrategyClick: () => void;
  index: number;
  isCreator: boolean;
}

export const LeaderboardCard: FC<Props> = ({ trader, isCreator, handleMyStrategyClick, index }) => {
  const navigate = useNavigate();
  const isPositive = trader.roi_percentage >= 0;
  const roiColor = isPositive ? 'text-[#00B92D]' : 'text-[#FF3333]';
  const profitFormatted = `${isPositive ? '+' : '-'}${Math.abs(trader.roi).toFixed(2)} TON`;

  const chartData = useMemo(() => {
    if (!trader.roi_chart || !Array.isArray(trader.roi_chart) || trader.roi_chart.length === 0) {
      return [{ value: 0 }];
    }
    return trader.roi_chart;
  }, [trader.roi_chart]);

  const yDomain = useMemo(() => {
    const values = chartData.map((d) => (typeof d.value === 'number' ? d.value : 0));
    const dataMin = Math.min(...values);
    const dataMax = Math.max(...values);
    const range = dataMax - dataMin;
    const padding = range === 0 ? 0.5 : Math.max(range * 0.2, 0.01);
    return [dataMin - padding, dataMax + padding] as [number, number];
  }, [chartData]);

  const strokeColor = useMemo(() => isPositive ? '#00B92D' : '#FF3333', [isPositive]);


  return (
      <Card
        className="w-full h-[116px] relative"
        sx={{
          backgroundColor: 'rgba(255, 255, 255, 0.1)',
          borderRadius: '15px'
        }}
        onClick={() => {
          handleMyStrategyClick();
        }}
      >
        {/* Settings icon in top right corner */}
        {isCreator && <Box
          sx={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            zIndex: 1,
            cursor: 'pointer',
            '&:hover': {
              opacity: 0.7,
            }
          }}
          onClick={(e) => {
            e.stopPropagation(); // Prevent triggering card click
              navigate(`/social-trade/edit-strategy/${trader.id}`);
          }}
        >
          <TraderSettingsIcon size={20} color="#E0E0E0" />
        </Box>}
        <Box className="p-[14px_10px] h-[116px] flex items-center">
          <Box className="flex w-[130px]">
            <Box className="ml-1 flex flex-col">
              <Box className="flex items-center mb-[12px]">
                <Typography sx={{ fontSize: 15, whiteSpace: 'nowrap', color: "#fff", marginRight: '11px', marginLeft: '4px' }}>
                  {trader.name || trader.trader_name}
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
          <Box className="ml-[28px] mt-[20px] flex-1" style={{ maxWidth: '110px', minHeight: '60px' }}>
            <ResponsiveContainer width="100%" height={60}>
              <LineChart 
                data={chartData}
                margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
              >
                <YAxis type="number" domain={yDomain} hide />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke={strokeColor}
                  strokeWidth={1.5}
                  dot={false}
                  isAnimationActive={false}
                  activeDot={false}
                  animationDuration={0}
                  connectNulls={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </Box>
        </Box>
      </Card>
  );
}; 