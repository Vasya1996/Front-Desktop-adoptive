import toast from "react-hot-toast";
import { userServiceClient } from "./apiClient";
import { userServiceEndpoints } from "./endpoints";

export const UserServiceApi = {
	connectReferral: async (referrer_link: string) => {
		try {
			const response = await userServiceClient.post(userServiceEndpoints.connectReferral, {
				referrer_link,
				isDev: true,
			});
			return response.data;
		} catch (error) {
			console.error("Error logging", error);
			throw error;
		}
	},
	getUser: async () => {
		try {
			const response = await userServiceClient.get(userServiceEndpoints.getUser);
			toast.success("User fetched successfully: " + response.data?.referrals_made.length);
			return response.data;
		} catch (error) {
			console.error("Error logging", error);
			throw error;
		}
	},
	login: async ({initData, username}: {initData: string, username: string}) => {
		try {
			const payload = {
				init_data: initData,
				username: username,
				isDev: true,
			};
			const response = await userServiceClient.post(userServiceEndpoints.auth, payload);
			return response.data;
		} catch (error) {
			console.error("Error logging", error);
			throw error;
		}
	},
};
