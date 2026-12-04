import React, { createContext, useContext, useState, useEffect } from 'react';
import { authApi } from '../api/auth';
const AuthContext = createContext(undefined);
export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(() => {
        const saved = localStorage.getItem('ku_user');
        return saved ? JSON.parse(saved) : null;
    });
    const [isLoading, setIsLoading] = useState(true);
    useEffect(() => {
        const token = localStorage.getItem('ku_access_token');
        if (token) {
            authApi.getProfile()
                .then((res) => {
                if (res.success && res.data) {
                    const userData = {
                        id: res.data.id,
                        username: res.data.username,
                        email: res.data.email,
                        role: res.data.role,
                        must_change_password: res.data.must_change_password,
                        profile: res.data.student_profile || res.data.lecturer_profile,
                    };
                    setUser(userData);
                    localStorage.setItem('ku_user', JSON.stringify(userData));
                }
            })
                .catch(() => {
                authApi.logout();
                setUser(null);
            })
                .finally(() => setIsLoading(false));
        }
        else {
            setIsLoading(false);
        }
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
        if (!user)
            return;
        const updated = { ...user, ...updatedFields };
        setUser(updated);
        localStorage.setItem('ku_user', JSON.stringify(updated));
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
