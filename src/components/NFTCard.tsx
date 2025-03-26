import React from "react";
import { NFT } from "@/types/index";
import { NFTImage } from "./NFTImage";

interface NFTCardProps {
    nft: NFT;
}

const NFTCard: React.FC<NFTCardProps> = ({ nft }) => {
    return (
        <div className="h-[42px] w-[42px] shadow-md rounded-[6.5px] bg-slate-200 flex items-center justify-center">
            <NFTImage
                skeletonHeight={42}
                nft={nft}
                linkClassName="h-full w-full"
                imgClassName="h-full w-full object-cover rounded-[6.5px]"
            />
        </div>
    );
};

export default NFTCard;
