import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
export const ProtectedRoute = ({ children, allowedRoles }) => {
    const { user, isAuthenticated, isLoading } = useAuth();
    const location = useLocation();
    if (isLoading) {
        return (<div style={{
                height: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'var(--ku-navy-primary)',
                color: '#FFFFFF'
            }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
                width: 48,
                height: 48,
                border: '3px solid var(--ku-gold-accent)',
                borderTopColor: 'transparent',
                borderRadius: '50%',
                animation: 'spin 0.8s linear infinite',
                margin: '0 auto 16px'
            }}/>
          <p style={{ letterSpacing: 0.5, fontSize: 14 }}>Authenticating with Kampala University Portal...</p>
        </div>
      </div>);
    }
    if (!isAuthenticated || !user) {
        return <Navigate to="/login" state={{ from: location }} replace/>;
    }
    // Force first-login password change
    if (user.must_change_password && location.pathname !== '/change-password') {
        return <Navigate to="/change-password" replace/>;
    }
    if (allowedRoles && !allowedRoles.includes(user.role)) {
        // Redirect to user's appropriate home view
        if (user.role === 'SYSTEM_ADMIN')
            return <Navigate to="/admin" replace/>;
        if (user.role === 'LECTURER')
            return <Navigate to="/lecturer" replace/>;
        if (user.role === 'STUDENT')
            return <Navigate to="/student" replace/>;
        return <Navigate to="/login" replace/>;
    }
    return <>{children}</>;
};
