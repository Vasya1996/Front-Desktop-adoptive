import { FC, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AssetList from "@/components/AssetList";
import {
	Logo,
	MdOutlineKeyboardArrowRight,
	ShareIcon,
} from "@/components/icons";
import NFTList from "@/components/NFTList";
import { ProtocolsList } from "@/components/ProtocolList";
import { useTonAddress } from "@tonconnect/ui-react";
import { retrieveLaunchParams } from "@telegram-apps/sdk-react";
import { API } from "@/api/api";
import { useQuery } from "@tanstack/react-query";
import { ChartHome } from "@/components/ChartHome";
import { TimelineToolbar } from "@/components/TImelineToolbar";
import { Colors, TimelineKeys, TIMELINES_INTERVALS_SECONDS } from "@/constants";
import { Button } from "@mui/material";
import { UserResponse } from "@/types";
import { UserServiceApi } from "@/api/userServiceApi";
import { useTelegramShare } from "@/hooks";
import { shareButtonStyles } from "./styles/styles";
import { useAuthStore } from "@/store/store";
import { GoogleAnalytics } from "@/services";
import walletConnect from "@/assets/images/walletConnect.png";
import { useTonConnectLogin } from "@/hooks/useTonConnectLogin";
import cyber from '@/assets/images/grid.png';
import { LocalStorageKeys } from "@/constants/localStorage";

export const shortenWallet = (
	wallet: string,
	startLength: number = 4,
	endLength: number = 4
): string => {
	const start = wallet.substring(0, startLength);
	const end = wallet.substring(wallet.length - endLength);
	return `${start}...${end}`;
};

export const IndexPage: FC = () => {
	const navigate = useNavigate();
	const walletAddress = useTonAddress();
	const { initDataRaw, initData } = retrieveLaunchParams();
	const { shareContent } = useTelegramShare();
	const { isFromRefLink } = useAuthStore();
	const { connectWallet, isLoading } = useTonConnectLogin();
	const userId = initData?.user?.id;

	useEffect(() => {
		document.body.style.overflow = 'hidden';
		window.scrollTo(0, 0);
		return () => {
			document.body.style.overflow = 'auto';
		};
	}, []);

	useEffect(() => {
		if (
			initData?.startParam &&
			initData?.startParam?.split("__wallet=").length > 1 && !isFromRefLink
		) {
			navigate("/friend");
		} else if (initData?.startParam && initData?.startParam?.split("__strategyId=").length > 1) {
			const refLink = initData?.startParam?.split("__wallet=")[0];
			if (refLink) {
				localStorage.setItem(`${LocalStorageKeys.referral_user_Id}${userId}`, refLink);
			}
			navigate(`/social-trade/strategy?id=${initData?.startParam?.split("__strategyId=")[1]}`);
		} else if (walletAddress) return;
		// setTimeout(() => {
		// 	console.log("nav connect");
		// 	navigate("/connect");
		// }, 300);
	}, [walletAddress, userId]);

	const { data: userData } = useQuery<UserResponse>({
		queryKey: ["userData", walletAddress],
		queryFn: () => UserServiceApi.getUser(walletAddress),
		retry: 2,
		refetchOnWindowFocus: false,
		staleTime: Infinity,
		enabled: !!walletAddress,
	});

	const { data } = useQuery({
		queryKey: ["login"],
		queryFn: () => API.login(initDataRaw!),
		enabled: !!initDataRaw,
		retry: false,
	});

	useEffect(() => {
		if (data?.token) {
			localStorage.setItem("token", data?.token);
		}
	}, [data]);

	// State for selected timeline
	const [selectedTimeline, setSelectedTimeline] = useState<
		keyof typeof TIMELINES_INTERVALS_SECONDS
	>(TimelineKeys.Month);

	const handleTimelineSelect = (
		timeline: keyof typeof TIMELINES_INTERVALS_SECONDS
	) => {
		setSelectedTimeline(timeline);
	};

	const handleOpenProfile = () => {
		GoogleAnalytics.openProfile();
	}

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
							{walletAddress && (
								<Link to={"/profiles"} onClick={handleOpenProfile}>
									<div className="flex items-center">
										<Logo className="h-11 w-11 py-3 px-2 bg-black rounded-full mr-3" />
										<div className="items-center">
											<p className="text-gray-400 font-light">{shortenWallet(walletAddress)}</p>
										</div>
										<MdOutlineKeyboardArrowRight color={Colors.zincLight} className="my-auto text-2xl" />
									</div>
								</Link>
							)}

							{userData?.referral_link && walletAddress && (
								<Button
									variant="outlined"
									sx={shareButtonStyles}
									onClick={() => {
										GoogleAnalytics.sharePortfolio();
										shareContent(
											`https://t.me/TractionEyebot/app?startapp=${userData?.referral_link}__wallet=${walletAddress}`,
											"Check out my investment profile and join my network of contacts. Find out your social score ��",
										);
									}}
								>
									<ShareIcon size={12} color="#FFD235" className="mr-1" />
									Share portfolio
								</Button>
							)}
						</div>
						<div style={{ touchAction: "none" }} className="mt-auto relative">
							<div className="absolute inset-0 z-0">
								<img 
									src={cyber}
									alt="Grid" 
									className="w-full h-[130px] pointer-events-none bottom-0 absolute"
								/>
							</div>
							<ChartHome timeline={selectedTimeline} />
							<TimelineToolbar friendWalletAddress={walletAddress} onTimelineSelect={handleTimelineSelect} />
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
						className="rounded-t-3xl bg-gray-50"
					>
						<AssetList />
						{walletAddress ? (
							<>
								<NFTList />
								<ProtocolsList />
							</>
						) : (
							<div className="w-full mt-[62px] flex flex-col justify-center items-center mb-[78px]">
								<p className="text-white text-[20px] leading-[22px] w-[239px] text-center mb-[30px]">Connect wallet to track your performance</p>
								<Button 
									variant="contained" 
									onClick={connectWallet}
									disabled={isLoading}
									sx={{ 
										width: '310px',
										backgroundColor: '#FFD235 !important',
										color: 'black',
										fontSize: '15px',
										'&:hover': {
											backgroundColor: '#E5BD30 !important'
										},
										textTransform: 'none',
										borderRadius: '10px',
									}}
								>
									<img src={walletConnect} alt="walletConnect" className="w-[27px] h-[27px] mr-[5px]" />
									{isLoading ? 'Connecting...' : 'Connect wallet'}
								</Button>
							</div>
						)}
					</div>
				</div>
			</div>
		</div>
	);
};

export default IndexPage;
