import React, { createContext, useContext, useState, useEffect } from 'react';
import { authApi } from '../api/auth';

const AuthContext = createContext(undefined);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(() => {
        try {
            const token = localStorage.getItem('ku_access_token');
            const saved = localStorage.getItem('ku_user');
            if (token && saved) {
                return JSON.parse(saved);
            }
        }
        catch {
            return null;
        }
        return null;
    });

    // If we already have a hydrated user & token from localStorage, don't block rendering on refresh
    const [isLoading, setIsLoading] = useState(() => {
        const token = localStorage.getItem('ku_access_token');
        const saved = localStorage.getItem('ku_user');
        return Boolean(token && !saved);
    });

    useEffect(() => {
        const token = localStorage.getItem('ku_access_token');
        if (!token) {
            setIsLoading(false);
            return;
        }

        // Refresh profile silently in background without kicking user off their current page
        authApi.getProfile()
            .then((res) => {
            if (res.success && res.data) {
                const userData = {
                    id: res.data.id,
                    username: res.data.username,
                    email: res.data.email,
                    role: res.data.role,
                    must_change_password: res.data.must_change_password,
                    profile_picture: res.data.profile_picture || null,
                    profile: res.data.student_profile || res.data.lecturer_profile,
                };
                setUser(userData);
                localStorage.setItem('ku_user', JSON.stringify(userData));
            }
        })
            .catch((err) => {
            // Only clear session if backend explicitly rejected auth after token refresh failed (401)
            const statusCode = err?.response?.status;
            const hasToken = !!localStorage.getItem('ku_access_token');
            if (statusCode === 401 || !hasToken) {
                authApi.logout();
                setUser(null);
            }
            // Otherwise (network hiccup, Render cold start, 5xx), keep user safely on their current page!
        })
            .finally(() => setIsLoading(false));
    }, []);

    const login = async (username, pass) => {
        const res = await authApi.login(username, pass);
        localStorage.setItem('ku_access_token', res.access);
        localStorage.setItem('ku_refresh_token', res.refresh);
        const loggedUser = res.user;
        setUser(loggedUser);
        localStorage.setItem('ku_user', JSON.stringify(loggedUser));
        return loggedUser;
    };

    const logout = () => {
        authApi.logout();
        setUser(null);
    };

    const updateUser = (updatedFields) => {
        setUser((prev) => {
            if (!prev)
                return prev;
            const updated = { ...prev, ...updatedFields };
            localStorage.setItem('ku_user', JSON.stringify(updated));
            return updated;
        });
    };

    return (<AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>);
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context)
        throw new Error('useAuth must be used within an AuthProvider');
    return context;
};
