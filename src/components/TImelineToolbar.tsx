import { useState } from "react";
import { postEvent } from "@telegram-apps/sdk";
import { TimelineKeys, TIMELINES, TIMELINES_STRATEGY, TIMELINES_INTERVALS_SECONDS } from "@/constants";

interface TimelineToolbarProps {
    onTimelineSelect: (timeline: keyof typeof TIMELINES_INTERVALS_SECONDS) => void;
    friendWalletAddress?: string;
    timelines?: typeof TIMELINES | typeof TIMELINES_STRATEGY;
}

export const TimelineToolbar = ({onTimelineSelect, timelines = TIMELINES}: TimelineToolbarProps) => {

    const [selectedTimeline, setSelectedTimeline] = useState<keyof typeof TIMELINES_INTERVALS_SECONDS>(TimelineKeys.Month);

    const handleTimelineSelect = (timeline: keyof typeof TIMELINES_INTERVALS_SECONDS) => {
        setSelectedTimeline(timeline);
        onTimelineSelect(timeline);
        postEvent('web_app_trigger_haptic_feedback', { type: 'impact', impact_style: 'rigid' });

    };

    return (
        <div className="relative z-100 flex justify-center text-sm mb-[5px]">
            <ul className="flex gap-1 bg-black px-1 rounded-xl h-[30px] border-[#FFFFFF4D] border-[1px] items-center">
                {timelines.map((timeline) => (
                    <li
                        key={timeline}
                        onClick={() => handleTimelineSelect(timeline)}
                        className={`flex items-center justify-center cursor-pointer h-[24px] w-[40px] rounded-lg text-gray-500 transition-colors duration-300 ${selectedTimeline === timeline ? "bg-gray-600 text-white" : " text-gray-300"}`}
                    >
                        {timeline}
                    </li>
                ))}
            </ul>
        </div>
    );
};
