// import { CupIcon } from '@/pages/SocialTradePage/components/Leaderboard/icons/CupIcon';
import { Box, Avatar } from '@mui/material';
import socialAvatar from '@/assets/images/socialAvatarV2.png';
// import { useMemo } from 'react';

// const TROPHY_COLORS = {
//   GOLD: '#FFD700',
//   SILVER: '#C0C0C0',
//   BRONZE: '#CD7F32'
// };

interface AvatarWithPlaceProps {
  place: number;
  size?: number;
  variant?: PLACE_VARIANTS;
  src?: string;
  marginRight?: string;
}

export enum PLACE_VARIANTS {
  SOCIAL_SCORE = 'social_score',
  LEADERBOARD = 'leaderboard'
}

export const AvatarWithPlace: React.FC<AvatarWithPlaceProps> = ({ size = 52, src, marginRight = '10px'}) => {
// export const AvatarWithPlace: React.FC<AvatarWithPlaceProps> = ({ size = 52, src, variant = PLACE_VARIANTS.SOCIAL_SCORE, place}) => {

  // const placeStyle = useMemo(() => {
  //   if (variant === PLACE_VARIANTS.LEADERBOARD) {
  //     return {
  //       top: '35px',
  //       right: place <= 2 ? '7px' : (place < 100 ? '10px' : '8px')
  //     }
  //   }

  //   return {
  //     top: place <= 2 ? '23px' : '23px',
  //     right: place <= 2 ? '6px' : (place < 100 ? '10px' : '3px')
  //   }
  // }, [place, variant, size])

  return (
    <Box className="relative">
      <Avatar sx={{ height: size, width: size, marginRight: marginRight, backgroundColor: "transparent" }}>
        <img src={src ?? socialAvatar} className="w-full h-full object-contain" alt="Avatar" />
      </Avatar>
      {/* <Box className="absolute" sx={placeStyle}>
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
              <div className={`absolute top-[43%] left-[43%] -translate-x-1/2 -translate-y-1/2 text-[${variant === PLACE_VARIANTS.LEADERBOARD ? '11px' : '8px'}] font-medium text-[#1B223A] -rotate-[18deg]`}>
                {place + 1}
              </div>
            </>
          ) : (
            <div className={`
              ${variant === PLACE_VARIANTS.LEADERBOARD ? 'h-[18px] min-w-[18px] rounded-[9px]' : 'h-[14px] min-w-[14px] rounded-[7px]'}
              bg-[#181303] border border-white flex items-center justify-center top-[23px] right-[6px]
            `}>
              <span className={`
                ${variant === PLACE_VARIANTS.LEADERBOARD ? 'text-[10px]' : 'text-[8px]'}
                font-medium text-[#FFD235] px-[2px]
              `}>
                {place + 1}
              </span>
            </div>
          )}
        </div>
      </Box> */}
    </Box>
  );
};
