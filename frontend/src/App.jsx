import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { BrandingProvider } from './contexts/BrandingContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { ToastProvider } from './contexts/ToastContext';
import { SidebarProvider } from './contexts/SidebarContext';
import { InstallPromptProvider } from './contexts/InstallPromptContext';
import { InstallAppModal } from './components/InstallAppModal';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { LoginPage } from './pages/auth/LoginPage';
import { ForcePasswordChangePage } from './pages/auth/ForcePasswordChangePage';
import { StudentDashboardPage } from './pages/student/StudentDashboardPage';
import { LecturerDashboardPage } from './pages/lecturer/LecturerDashboardPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { SettingsPage } from './pages/settings/SettingsPage';
const RootRedirect = () => {
    const { user, isAuthenticated } = useAuth();
    if (!isAuthenticated || !user)
        return <Navigate to="/login" replace/>;
    if (user.must_change_password)
        return <Navigate to="/change-password" replace/>;
    if (user.role === 'SYSTEM_ADMIN')
        return <Navigate to="/admin" replace/>;
    if (user.role === 'LECTURER')
        return <Navigate to="/lecturer" replace/>;
    return <Navigate to="/student" replace/>;
};
export const App = () => {
    return (<BrowserRouter>
      <ThemeProvider>
        <BrandingProvider>
          <InstallPromptProvider>
          <AuthProvider>
            <SidebarProvider>
              <ToastProvider>
                <Routes>
                  <Route path="/login" element={<LoginPage />}/>
                  <Route path="/change-password" element={<ForcePasswordChangePage />}/>

                  {/* Shared Settings & Profile Route */}
                  <Route path="/settings" element={<ProtectedRoute>
                        <SettingsPage />
                      </ProtectedRoute>}/>

                  {/* Student Protected Routes */}
                  <Route path="/student/*" element={<ProtectedRoute allowedRoles={['STUDENT']}>
                        <StudentDashboardPage />
                      </ProtectedRoute>}/>

                  {/* Lecturer Protected Routes */}
                  <Route path="/lecturer/*" element={<ProtectedRoute allowedRoles={['LECTURER', 'SYSTEM_ADMIN']}>
                        <LecturerDashboardPage />
                      </ProtectedRoute>}/>

                  {/* Admin Protected Routes */}
                  <Route path="/admin/*" element={<ProtectedRoute allowedRoles={['SYSTEM_ADMIN']}>
                        <AdminDashboardPage />
                      </ProtectedRoute>}/>

                  <Route path="/" element={<RootRedirect />}/>
                  <Route path="*" element={<Navigate to="/" replace/>}/>
                </Routes>
                <InstallAppModal />
              </ToastProvider>
            </SidebarProvider>
          </AuthProvider>
          </InstallPromptProvider>
        </BrandingProvider>
      </ThemeProvider>
    </BrowserRouter>);
};
export default App;
