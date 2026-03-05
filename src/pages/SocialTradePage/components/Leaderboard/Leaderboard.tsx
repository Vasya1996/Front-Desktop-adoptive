/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react";
import { FixedSizeList, ListChildComponentProps, FixedSizeListProps } from "react-window";
import { Box } from "@mui/material";
import { LeaderboardCard } from "./LeaderboardCard";
import { useQuery } from "@tanstack/react-query";
import { TRUST_API } from "@/api/trustApi";
import { CACHE_OPTIONS_FAST } from "@/constants";
import { safeRetrieveLaunchParams as retrieveLaunchParams } from '@/utils/launchParams';
import { useIsDesktop } from "@/hooks/useIsDesktop";

const ListComponent = FixedSizeList as unknown as React.ComponentType<FixedSizeListProps<any>>;

export const Leaderboard: React.FC<{ handleMyStrategyClick: (id: string, isCreator?: boolean) => void }> = ({ handleMyStrategyClick }) => {
    const isDesktop = useIsDesktop();

    const { data: strategiesData } = useQuery({
        queryKey: ['strategyList'],
        queryFn: TRUST_API.getStrategyList,
        refetchOnWindowFocus: true,
        refetchInterval: 10000,
        ...CACHE_OPTIONS_FAST
    });

    const { initData } = retrieveLaunchParams();
    const userId = initData?.user?.id as number;

    const sortedStrategies = React.useMemo(() => {
        if (!strategiesData) return [];
        return [...strategiesData].sort((a, b) => {
            const roiA = Number(a.roi) || 0;
            const roiB = Number(b.roi) || 0;
            return roiB - roiA;
        });
    }, [strategiesData]);

    // ── Desktop: responsive grid, no virtual scroll ──────────────────────────
    if (isDesktop) {
        return (
            <Box
                sx={{
                    maxWidth: 1280,
                    margin: '0 auto',
                    padding: '32px 32px 48px',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
                    gap: '16px',
                }}
            >
                {sortedStrategies.map((item, index) => {
                    const isCreator = item.creator_id === userId;
                    return (
                        <LeaderboardCard
                            key={item.id}
                            trader={item}
                            isCreator={isCreator}
                            handleMyStrategyClick={() => handleMyStrategyClick(item.id, isCreator)}
                            index={index}
                        />
                    );
                })}
            </Box>
        );
    }

    // ── Mobile: virtual scroll list ──────────────────────────────────────────
    const rowRenderer = ({ index, style }: ListChildComponentProps) => {
        const item = sortedStrategies[index];
        const isLastItem = index === (sortedStrategies?.length ?? 0) - 1;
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
                "&::-webkit-scrollbar-thumb": { background: "#FFD235", borderRadius: "4px" },
                "&::-webkit-scrollbar": { width: "4px" },
            }}
        >
            <ListComponent width="100%" height={window.innerHeight - 150} itemCount={sortedStrategies?.length ?? 0} itemSize={136}>
                {rowRenderer}
            </ListComponent>
        </Box>
    );
};
