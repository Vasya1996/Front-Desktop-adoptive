import { FC } from "react";
import { useNavigate } from "react-router-dom";
import { Box, IconButton } from "@mui/material";
import NFTCard from "@/components/NFTCard";
import { IoIosArrowDown, NFTIcon } from "@/components/icons";
import { NFT } from "@/types/index";
import { useQuery } from "@tanstack/react-query";
// import { useTonAddress } from "@tonconnect/ui-react";
import NFTSkeletons from "./skeletons/NFTSkeletons";
import { API } from "@/api/api";
import { CACHE_OPTIONS_FAST } from "@/constants";
import { GoogleAnalytics } from "@/services";

interface NFTListProps {
    friendWalletAddress?: string;
}

const NFTList: FC<NFTListProps> = ({ friendWalletAddress }) => {
    const navigate = useNavigate();
    const userFriendlyAddress = "UQAINHiKgQMi0BQ-Y4C5AMFiZm_2dgvf-KPxdWJImKWArNwM";//useTonAddress();

    const targetAddress = friendWalletAddress || userFriendlyAddress;

    const { data, isFetching, error } = useQuery({
        queryKey: ["nfts", targetAddress],
        queryFn: () => API.getNftsByWallet(targetAddress),
        enabled: !!targetAddress,
        ...CACHE_OPTIONS_FAST,
    });

    const nfts = data?.nfts ?? [];

	const handleClickNFTsLink = () => {
        GoogleAnalytics.openNFTsListPage();
        navigate("/nfts");
    }

    if (error) {
        return <div className="text-white">Error fetching NFTs</div>;
    }

    return (
        <Box
            className="nfts"
            sx={{
                mb: 2,
                height: '147px',
                bgcolor: '#C8CCCF',
                backdropFilter: 'blur(100px)',
                backgroundColor: 'rgba(255, 255, 255, 0.15)',
                borderRadius: '20px',
                // Force hardware acceleration to potentially fix backdropFilter flickering
                transform: 'translateZ(0)', 
            }}
        >
            <div className="shadow-sm h-36 rounded-lg p-[20px]">
                <Box className="flex items-center justify-between">
                    <p className="font-semibold text-[12px] leading-[22px] items-center flex text-[#9CA3AF] font-[500]">
                        <NFTIcon className="mr-[5px]" /> NFTs
                    </p>
                    {(!isFetching && nfts.length > 0) && (
                        <IconButton disabled={isFetching} sx={{ p: "2px" }} onClick={handleClickNFTsLink}>
                            <IoIosArrowDown size={18} className="text-[#FFD235] text-[14px] items-center flex transform rotate-[-90deg]" />
                        </IconButton>
                    )}
                </Box>
                {isFetching ? (
                    <NFTSkeletons />
                ) : (
                    <div className="nft-preview pt-[15px] pb-[22px]">
                        <div className="flex items-center mx-[44px] gap-[12px]">
                            {nfts.slice(0, 3).map((nft: NFT) => (
                                <NFTCard key={nft.nft_address} nft={nft} />
                            ))}
                            {nfts.length > 3 && (
                                <span onClick={handleClickNFTsLink} className="h-[42px] w-[42px] items-center flex justify-center bg-[#D9D9D92E] rounded-[6.5px] text-[#9CA3AF] text-[12px] leading-[22px] cursor-pointer">
                                    {`+${nfts.length - 3}`}
                                </span>
                            )}

                        {nfts.length === 0 && (
                            <span className="text-white items-center mt-5">No NFTs in Your Wallet</span>
                        )}
                        </div>
                    </div>
                )}
            </div>
        </Box>
    );
};

export default NFTList;
