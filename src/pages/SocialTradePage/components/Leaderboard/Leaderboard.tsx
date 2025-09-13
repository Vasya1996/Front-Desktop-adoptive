/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react";
import { FixedSizeList, ListChildComponentProps, FixedSizeListProps } from "react-window";
import { Box } from "@mui/material";
import { LeaderboardCard } from "./LeaderboardCard";
import { useQuery } from "@tanstack/react-query";
import { TRUST_API } from "@/api/trustApi";
import { CACHE_OPTIONS_FAST } from "@/constants";
import { retrieveLaunchParams } from "@telegram-apps/sdk-react";
const ListComponent = FixedSizeList as unknown as React.ComponentType<FixedSizeListProps<any>>;

export const Leaderboard: React.FC<{ handleMyStrategyClick: (id: string, isCreator?: boolean) => void }> = ({ handleMyStrategyClick }) => {
    const { data: strategiesData } = useQuery({
        queryKey: ['strategyList'],
        queryFn: TRUST_API.getStrategyList,
        refetchOnWindowFocus: true,
        refetchInterval: 10000,
        ...CACHE_OPTIONS_FAST
    });

    const { initData } = retrieveLaunchParams();
    const userId = initData?.user?.id as number;
    

    const rowRenderer = ({ index, style }: ListChildComponentProps) => {
        const item = strategiesData[index];
        const isLastItem = index === (strategiesData?.length ?? 0) - 1;
        const isCreator = item.creator_id === userId;

        return (
            <div style={{
                ...style,
                padding: "0 20px 20px",
                marginTop: "16px",
                paddingBottom: isLastItem ? "120px" : "20px"
            }}>
                <LeaderboardCard
                    trader={item}
                    isCreator={isCreator}
                    handleMyStrategyClick={() => handleMyStrategyClick(item.id, isCreator)}
                    index={index}
                />
            </div>
        );
    };

    return (
        <Box
            className="h-full w-full touch-none"
            sx={{
                overflow: "auto",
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
            <ListComponent width="100%" height={window.innerHeight - 150} itemCount={strategiesData?.length ?? 0} itemSize={136}>
                {rowRenderer}
            </ListComponent>
        </Box>
    );
};
