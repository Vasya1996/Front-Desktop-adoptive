import { CupIcon } from '@/pages/SocialTradePage/components/Leaderboard/icons/CupIcon';
import { Box, Avatar } from '@mui/material';
import socialAvatar from '@/assets/images/socialAvatar.png';

const TROPHY_COLORS = {
  GOLD: '#FFD700',
  SILVER: '#C0C0C0',
  BRONZE: '#CD7F32'
};

interface AvatarWithPlaceProps {
  place: number;
}

export const AvatarWithPlace: React.FC<AvatarWithPlaceProps> = ({ place }) => {
  return (
    <Box className="relative">
      <Avatar sx={{ height: "40px", width: "40px", marginRight: "4px", backgroundColor: "transparent" }}>
        <img src={socialAvatar} alt="Avatar" />
      </Avatar>
      <Box className="absolute" sx={{ top: place <= 2 ? '27px' : '31px', right: place <= 2 ? '3px' : (place < 100 ? '4px' : '2px') }}>
        <div className="relative">
          {place <= 2 ? (
            <>
              <CupIcon
                size={20}
                color={
                  place === 0 ? TROPHY_COLORS.GOLD : 
                  place === 1 ? TROPHY_COLORS.SILVER : 
                  TROPHY_COLORS.BRONZE
                }  
              />
              <div className="absolute top-[42%] left-[42%] -translate-x-1/2 -translate-y-1/2 text-[11px] font-medium text-[#1B223A] -rotate-[18deg]">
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
