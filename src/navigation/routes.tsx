import type { ComponentType, JSX } from "react";

// import IndexPage from "../pages/IndexPage/IndexPage";
import { SwapPage } from "../pages/SwapPage";
import ProfilesListPage from "../pages/ProfilesListPage/ProfilesListPage";
import NFTListPage from "../pages/NFTListPage/NFTListPage";
import NFTItemPage from "../pages/NFTItemPage/NFTItemPage";
import AssetItemPage from "@/pages/AssetItemPage/AssetItemPage";
import PremiumBuyPage from "@/pages/PremiumBuyPage/PremiumBuyPage";
import { SocialScorePage } from "@/pages/SocialScorePage";
import FriendPage from "@/components/FriendPage";
// import { SocialTradePage } from "@/pages/SocialTradePage";
import { LeaderboardPage } from "@/pages/LeaderboardPage";
import { MyStrategiesPage } from "@/pages/MyStrategiesPage";
import { TraderSettings, TraderSettingsEdit } from '../pages/SocialTradePage/components';
import { TradingForm } from "@/pages/Trading/Trading";
import { TraderStrategy } from "@/pages/TraderStrategy";
import { TraderCode } from "@/pages/TraderCode";
import { StonFiAssetChart } from "@/components/StonFiAssetChart";
// import { SecuredRoute } from "@/components/SecuredRoute";

interface Route {
    path: string;
    Component: ComponentType;
    title?: string;
    icon?: JSX.Element;
}

export const routes: Route[] = [
    // { path: "/", Component: IndexPage },
    { path: "/", Component: MyStrategiesPage },
    { path: "/referral", Component: SocialScorePage },
    { path: "/swap", Component: SwapPage },
    { path: "/social-trade", Component: LeaderboardPage },
    { path: "/leaderboard", Component: LeaderboardPage },
    { path: "/my-strategies", Component: MyStrategiesPage },
    { path: "/social-trade/open-position", Component: TradingForm },
    // { path: "/social-trade/open-position", Component: () => <SecuredRoute element={<TradingForm />} /> },
    { path: "/social-trade/strategy", Component: TraderStrategy },
    { path: "/profiles", Component: ProfilesListPage },
    { path: "/friend", Component: FriendPage },
    { path: "/nfts", Component: NFTListPage },
    { path: "/nft/:id", Component: NFTItemPage },
    { path: "/asset/:id", Component: AssetItemPage },
    { path: "/premium", Component: PremiumBuyPage },
    { path: '/social-trade/create-strategy', Component: TraderSettings },
    { path: '/social-trade/edit-strategy/:strategyId', Component: TraderSettingsEdit },
    { path: '/trader-code', Component: TraderCode },
    { path: '/stonfi-asset/:tokenSymbol', Component: StonFiAssetChart },
];
