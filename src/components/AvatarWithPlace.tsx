import { CupIcon } from '@/pages/SocialTradePage/components/Leaderboard/icons/CupIcon';
import { Box, Avatar } from '@mui/material';
import socialAvatar from '@/assets/images/socialAvatar.png';
import { useMemo } from 'react';

const TROPHY_COLORS = {
  GOLD: '#FFD700',
  SILVER: '#C0C0C0',
  BRONZE: '#CD7F32'
};

interface AvatarWithPlaceProps {
  place: number;
  size?: number;
  variant?: PLACE_VARIANTS;
  src?: string;
}

export enum PLACE_VARIANTS {
  SOCIAL_SCORE = 'social_score',
  LEADERBOARD = 'leaderboard'
}

export const AvatarWithPlace: React.FC<AvatarWithPlaceProps> = ({ place, size = 40, variant = PLACE_VARIANTS.SOCIAL_SCORE, src}) => {

  const placeStyle = useMemo(() => {
    if (variant === PLACE_VARIANTS.LEADERBOARD) {
      return {
        top: place <= 2 ? '27px' : '31px',
        right: place <= 2 ? '3px' : (place < 100 ? '4px' : '2px')
      }
    }

    return {
      top: place <= 2 ? '23px' : '23px',
      right: place <= 2 ? '4px' : (place < 100 ? '4px' : '2px')
    }
  }, [place, variant, size])
  
  console.log(placeStyle, variant);
  return (
    <Box className="relative">
      <Avatar sx={{ height: size, width: size, marginRight: "4px", backgroundColor: "transparent" }}>
        <img src={src ?? socialAvatar} alt="Avatar" />
      </Avatar>
      <Box className="absolute" sx={placeStyle}>
        <div className="relative">
          {place <= 2 ? (
            <>
              <CupIcon
                size={size * 0.5}
                color={
                  place === 0 ? TROPHY_COLORS.GOLD : 
                  place === 1 ? TROPHY_COLORS.SILVER : 
                  TROPHY_COLORS.BRONZE
                }  
              />
              <div className={`absolute top-[43%] left-[45%] -translate-x-1/2 -translate-y-1/2 text-[${variant === PLACE_VARIANTS.LEADERBOARD ? '11px' : '9px'}] font-medium text-[#1B223A] -rotate-[18deg]`}>
                {place + 1}
              </div>
            </>
          ) : (
            <div className="h-[14px] min-w-[14px] rounded-[7px] bg-transparent border border-white flex items-center justify-center">
              <span className="text-[9px] font-medium text-[#FFD235] px-[2px]">
                {place + 1}
              </span>
            </div>
          )}
        </div>
      </Box>
    </Box>
  );
};
