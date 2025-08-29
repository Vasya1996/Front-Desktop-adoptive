/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect } from "react";
import { FixedSizeList, ListChildComponentProps, FixedSizeListProps } from "react-window";
import { Box } from "@mui/material";
import { LeaderboardCard } from "./LeaderboardCard";
import { useQuery } from "@tanstack/react-query";
import { TRUST_API } from "@/api/trustApi";
import { CACHE_OPTIONS_FAST } from "@/constants";
import toast from "react-hot-toast";
const ListComponent = FixedSizeList as unknown as React.ComponentType<FixedSizeListProps<any>>;

export const Leaderboard: React.FC<{ handleMyStrategyClick: (id: string) => void }> = ({ handleMyStrategyClick }) => {

    const { data: strategiesData, error } = useQuery({
        queryKey: ['strategyList'],
        queryFn: TRUST_API.getStrategyList,
        refetchOnWindowFocus: true,
        refetchInterval: 10000,
        ...CACHE_OPTIONS_FAST
    });

    useEffect(() => {
        toast.success(JSON.stringify(strategiesData));
        if (error) {
            toast.error('Error fetching strategies:' + JSON.stringify(error), );
        }
    }, [error]);
    

    const rowRenderer = ({ index, style }: ListChildComponentProps) => {
        const item = strategiesData[index];
        const isLastItem = index === (strategiesData?.length ?? 0) - 1;

        return (
            <div style={{ 
                ...style, 
                padding: "0 20px 20px", 
                marginTop: "16px",
                paddingBottom: isLastItem ? "120px" : "20px"
            }}>
                <LeaderboardCard trader={item} handleMyStrategyClick={() => handleMyStrategyClick(item.id)} index={index} />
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
