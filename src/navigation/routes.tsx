import type { ComponentType, JSX } from "react";

import IndexPage from "../pages/IndexPage/IndexPage";
import { SwapPage } from "../pages/SwapPage";
import { ConnectPage } from "../pages/ConnectPage/ConnectPage";
import ProfilesListPage from "../pages/ProfilesListPage/ProfilesListPage";
import NFTListPage from "../pages/NFTListPage/NFTListPage";
import NFTItemPage from "../pages/NFTItemPage/NFTItemPage";
import AssetItemPage from "@/pages/AssetItemPage/AssetItemPage";
import PremiumBuyPage from "@/pages/PremiumBuyPage/PremiumBuyPage";
import { SocialScorePage } from "@/pages/SocialScorePage";
import FriendPage from "@/components/FriendPage";
import { SocialTradePage } from "@/pages/SocialTradePage";
import { TraderSettings } from '../pages/SocialTradePage/components/TraderSettings';
import { TradingForm } from "@/pages/Trading/Trading";
import { TraderStrategy } from "@/pages/TraderStrategy";
import { MyTrades } from "@/pages/MyTrades";
interface Route {
    path: string;
    Component: ComponentType;
    title?: string;
    icon?: JSX.Element;
}

export const routes: Route[] = [
    { path: "/", Component: IndexPage },
    { path: "/referral", Component: SocialScorePage },
    // { path: "/connect", Component: ConnectPage },
    { path: "/swap", Component: SwapPage },
    { path: "/social-trade", Component: SocialTradePage },
    { path: "/my-trades", Component: MyTrades },
    { path: "/social-trade/open-position", Component: TradingForm },
    { path: "/social-trade/strategy", Component: TraderStrategy },
    { path: "/profiles", Component: ProfilesListPage },
    { path: "/friend", Component: FriendPage },
    { path: "/nfts", Component: NFTListPage },
    { path: "/nft/:id", Component: NFTItemPage },
    { path: "/asset/:id", Component: AssetItemPage },
    { path: "/premium", Component: PremiumBuyPage },
    { path: '/social-trade/create-strategy', Component: TraderSettings },
];
