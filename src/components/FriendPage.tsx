import { retrieveLaunchParams, useBackButton } from "@telegram-apps/sdk-react";
import { useEffect, useState } from "react";
import AssetList from "./AssetList";
import NFTList from "./NFTList";
import { ProtocolsList } from "./ProtocolList";
import { ChartHome } from "./ChartHome";
import { TimelineToolbar } from "./TImelineToolbar";
import { TimelineKeys, TIMELINES_INTERVALS_SECONDS } from "@/constants";
import { Logo } from "./icons";
import { shortenWallet } from "@/pages/IndexPage/IndexPage";
import { useAuthStore } from "@/store/store";
import { useLocation, useNavigate } from "react-router-dom";
import cyber from '@/assets/images/grid.png';

const FriendPage = () => {
	const { initData } = retrieveLaunchParams();
	const [friendWalletAddress, setFriendWalletAddress] = useState("");
	const bb = useBackButton();
	const navigate = useNavigate();
	const { isAuthenticated, setIsFromRefLink, isFromRefLink } = useAuthStore();
	const location = useLocation();

	useEffect(() => {
		const friendWalletAddressParam = initData?.startParam?.split("__wallet=")[1];
		if (friendWalletAddressParam) {
			setFriendWalletAddress(friendWalletAddressParam);
		}
	}, [initData]);

	const [selectedTimeline, setSelectedTimeline] = useState<
		keyof typeof TIMELINES_INTERVALS_SECONDS
	>(TimelineKeys.Month);

	useEffect(() => {
		const handleBackClick = () => {
			if (!isFromRefLink) {
				setIsFromRefLink(true);
			}
			if (location.pathname === "/friend") {
				navigate("/");
			}
		}
		if (bb) {
			if (isAuthenticated) {
				bb.show();
				bb.on("click", handleBackClick);
			}
		}
		return () => {
			if (bb) {
				bb.off("click", handleBackClick);
			}
		}; 
	}, [bb, isAuthenticated, isFromRefLink, setIsFromRefLink, location.pathname, navigate]);

	const handleTimelineSelect = (
		timeline: keyof typeof TIMELINES_INTERVALS_SECONDS
	) => {
		setSelectedTimeline(timeline);
	};

	return (
		<div 
			className="h-full overflow-y-auto overscroll-none"
			style={{
				WebkitOverflowScrolling: 'touch',
				touchAction: 'pan-y pinch-zoom',
				height: '100dvh',
				padding: 0,
				margin: 0,
				background: 'linear-gradient(60deg, #494433 15%, #000 35%, #000 65%, #494433 100%)',
				backgroundAttachment: 'scroll',
				backgroundSize: '100% 100vh',
			}}
		>
			<div className="min-h-screen m-0 p-0"> 
				<div className="container m-0 p-0" > 
					<div className="hero h-72 flex flex-col"> 
						<div className="userdata px-4 flex justify-between items-center mt-1">
							<div className="flex items-center">
								<Logo className="h-11 w-11 py-3 px-2 bg-black rounded-full mr-3" />
								<div className="items-center">
									<p className="text-gray-400 font-light">
										{friendWalletAddress ? shortenWallet(friendWalletAddress) : 'Loading...'}
									</p>
								</div>
							</div>
							<div></div> 
						</div>

						<div style={{ touchAction: "none" }} className="mt-auto relative"> 
							<div className="absolute inset-0 z-0"> 
								<img 
									src={cyber}
									alt="Grid" 
									className="w-full h-[130px] pointer-events-none bottom-0 absolute"
								/>
							</div>
							<ChartHome
								friendWalletAddress={friendWalletAddress}
								timeline={selectedTimeline}
							/>
							<TimelineToolbar
								friendWalletAddress={friendWalletAddress}
								onTimelineSelect={handleTimelineSelect}
							/>
						</div>
					</div>
					<div
						style={{ 
							minHeight: "60vh", 
							height: "100%", 
							width: "100%", 
							margin: 0,
							padding: '20px 20px 128px 20px',
							backgroundColor: 'transparent',
							borderTop: '1px solid #FFD235',
						}}
						className="rounded-t-3xl"
					>
						<AssetList friendWalletAddress={friendWalletAddress} />
						<NFTList friendWalletAddress={friendWalletAddress} />
						<ProtocolsList friendWalletAddress={friendWalletAddress} />
					</div>
				</div>
			</div>
		</div>
	);
};

export default FriendPage;
