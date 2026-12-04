import { apiClient } from './client';
export const authApi = {
    login: async (username, password) => {
        const response = await apiClient.post('/auth/login/', { username, password });
        return response.data;
    },
    changePassword: async (old_password, new_password, confirm_password) => {
        const response = await apiClient.post('/auth/change-password/', {
            old_password,
            new_password,
            confirm_password,
        });
        return response.data;
    },
    changeUsername: async (new_username, current_password) => {
        const response = await apiClient.post('/auth/change-username/', {
            new_username,
            current_password,
        });
        return response.data;
    },
    getProfile: async () => {
        const response = await apiClient.get('/auth/me/');
        return response.data;
    },
    logout: () => {
        localStorage.removeItem('ku_access_token');
        localStorage.removeItem('ku_refresh_token');
        localStorage.removeItem('ku_user');
    },
};
