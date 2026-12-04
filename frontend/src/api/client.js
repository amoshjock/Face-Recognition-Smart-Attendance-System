import axios from 'axios';
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';
export const apiClient = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});
// Attach JWT access token to outgoing requests
apiClient.interceptors.request.use((config) => {
    const token = localStorage.getItem('ku_access_token');
    if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
}, (error) => Promise.reject(error));
// Handle token expiration & automatic refresh
apiClient.interceptors.response.use((response) => response, async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
        originalRequest._retry = true;
        const refreshToken = localStorage.getItem('ku_refresh_token');
        if (refreshToken) {
            try {
                const res = await axios.post(`${API_BASE_URL}/auth/token/refresh/`, {
                    refresh: refreshToken,
                });
                const newAccess = res.data.access;
                localStorage.setItem('ku_access_token', newAccess);
                originalRequest.headers.Authorization = `Bearer ${newAccess}`;
                return apiClient(originalRequest);
            }
            catch (refreshErr) {
                // Token refresh failed -> force logout
                localStorage.removeItem('ku_access_token');
                localStorage.removeItem('ku_refresh_token');
                localStorage.removeItem('ku_user');
                window.location.href = '/login';
            }
        }
        else {
            localStorage.removeItem('ku_access_token');
            localStorage.removeItem('ku_user');
            window.location.href = '/login';
        }
    }
    return Promise.reject(error);
});
