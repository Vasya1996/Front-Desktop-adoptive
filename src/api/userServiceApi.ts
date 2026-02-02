import { userServiceClient } from "./apiClient";
import { userServiceEndpoints } from "./endpoints";

export const UserServiceApi = {
	getUser: async () => {
		try {
			const response = await userServiceClient.get(userServiceEndpoints.getUser);
			return response.data;
		} catch (error) {
			console.error("Error logging", error);
			throw error;
		}
	},
	login: async ({initData, username, ref_code}: {initData: string, username: string, ref_code?: string}) => {
		try {
			const payload = {
				init_data: initData,
				username: username,
				ref_code: ref_code,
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
