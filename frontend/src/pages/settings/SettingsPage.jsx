import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useBranding } from '../../contexts/BrandingContext';
import { useToast } from '../../contexts/ToastContext';
import { useTheme } from '../../contexts/ThemeContext';
import { Navbar } from '../../components/Navbar';
import { Sidebar } from '../../components/Sidebar';
import { BottomNav } from '../../components/BottomNav';
import { Modal } from '../../components/Modal';
import { authApi } from '../../api/auth';
import { User, Moon, Sun, Laptop, LogOut, KeyRound, Eye, EyeOff } from 'lucide-react';
export const SettingsPage = () => {
    const { user, logout, updateUser } = useAuth();
    const { branding, logoUrl, updateBranding } = useBranding();
    const { showToast } = useToast();
    const { theme, setTheme } = useTheme();
    const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
    const [isUploadingLogo, setIsUploadingLogo] = useState(false);
    const [uploadingSlideSlot, setUploadingSlideSlot] = useState(null);
    const handleLoginSlideUpload = async (slot, e) => {
        const file = e.target.files?.[0];
        if (!file)
            return;
        setUploadingSlideSlot(slot);
        try {
            const res = await authApi.uploadLoginSlide(slot, file);
            if (res.data)
                updateBranding(res.data);
            showToast(`Login background Slide ${slot} updated!`, 'success');
        }
        catch (err) {
            showToast(err.response?.data?.error || `Failed to upload Slide ${slot}.`, 'error');
        }
        finally {
            setUploadingSlideSlot(null);
        }
    };
    const handleClearLoginSlide = async (slot) => {
        setUploadingSlideSlot(slot);
        try {
            const res = await authApi.clearLoginSlide(slot);
            if (res.data)
                updateBranding(res.data);
            showToast(`Login background Slide ${slot} cleared.`, 'info');
        }
        catch {
            showToast(`Failed to clear Slide ${slot}.`, 'error');
        }
        finally {
            setUploadingSlideSlot(null);
        }
    };
    const handleProfilePictureUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file)
            return;
        setIsUploadingAvatar(true);
        try {
            const res = await authApi.uploadProfilePicture(file);
            updateUser({ profile_picture: res.profile_picture });
            showToast('Profile picture updated successfully!', 'success');
        }
        catch (err) {
            showToast(err.response?.data?.error || 'Failed to upload profile picture.', 'error');
        }
        finally {
            setIsUploadingAvatar(false);
        }
    };
    const handleSystemLogoUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file)
            return;
        setIsUploadingLogo(true);
        try {
            const res = await authApi.uploadSystemLogo(file);
            if (res.data) {
                updateBranding(res.data);
            }
            showToast('System logo & app icon updated! Refreshing icons across devices.', 'success');
        }
        catch (err) {
            showToast(err.response?.data?.error || 'Failed to upload system logo.', 'error');
        }
        finally {
            setIsUploadingLogo(false);
        }
    };
    // Password Change Form State
    const [oldPassword, setOldPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showOldPw, setShowOldPw] = useState(false);
    const [showNewPw, setShowNewPw] = useState(false);
    const [showConfirmPw, setShowConfirmPw] = useState(false);
    const [isChangingPass, setIsChangingPass] = useState(false);
    // Admin Change Username State
    const [newUsername, setNewUsername] = useState(user?.username || '');
    const [usernamePassword, setUsernamePassword] = useState('');
    const [showUsernamePw, setShowUsernamePw] = useState(false);
    const [isChangingUsername, setIsChangingUsername] = useState(false);
    // Sign Out Confirmation Modal State
    const [isSignOutModalOpen, setIsSignOutModalOpen] = useState(false);
    const handleUsernameSubmit = async (e) => {
        e.preventDefault();
        const cleaned = newUsername.trim().toUpperCase();
        if (cleaned.length < 3) {
            showToast('Username must be at least 3 characters.', 'warning');
            return;
        }
        if (cleaned.includes(' ')) {
            showToast('Username cannot contain spaces.', 'warning');
            return;
        }
        if (cleaned === user?.username) {
            showToast('Please enter a different username from your current one.', 'info');
            return;
        }
        if (!window.confirm(`Change your Admin login username from "${user?.username}" to "${cleaned}"? You will use "${cleaned}" to log in going forward.`)) {
            return;
        }
        setIsChangingUsername(true);
        try {
            const res = await authApi.changeUsername(cleaned, usernamePassword);
            updateUser({ username: res.username });
            setNewUsername(res.username);
            setUsernamePassword('');
            showToast(res.message || `Username saved as ${res.username}. Use it for your next login!`, 'success');
        }
        catch (err) {
            const msg = err.response?.data?.error || err.response?.data?.new_username?.[0] || 'Failed to update username.';
            showToast(msg, 'error');
        }
        finally {
            setIsChangingUsername(false);
        }
    };
    const handlePasswordSubmit = async (e) => {
        e.preventDefault();
        if (newPassword !== confirmPassword) {
            showToast('New passwords do not match.', 'error');
            return;
        }
        if (newPassword.length < 8) {
            showToast('Password must be at least 8 characters long.', 'warning');
            return;
        }
        setIsChangingPass(true);
        try {
            await authApi.changePassword(oldPassword, newPassword, confirmPassword);
            showToast('Password changed successfully!', 'success');
            setOldPassword('');
            setNewPassword('');
            setConfirmPassword('');
        }
        catch (err) {
            const msg = err.response?.data?.error || err.response?.data?.new_password?.[0] || 'Password update failed.';
            showToast(msg, 'error');
        }
        finally {
            setIsChangingPass(false);
        }
    };
    const handleConfirmSignOut = () => {
        setIsSignOutModalOpen(false);
        showToast('Signed out successfully.', 'info');
        logout();
    };
    const profile = user?.profile;
    return (<div className="app-container">
      <Navbar />
      <div className="main-layout">
        <Sidebar />
        <main className="content-area page-fade-in">
          {/* Header */}
          <div style={{
            backgroundColor: 'var(--ku-navy-primary)',
            color: '#FFFFFF',
            borderRadius: 'var(--radius-xl)',
            padding: '24px 28px',
            marginBottom: 24,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 16
        }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--ku-green-primary)', fontSize: 13, fontWeight: 600 }}>
                <User size={18}/>
                <span className="header-green">USER PROFILE & SYSTEM SETTINGS</span>
              </div>
              <h1 style={{ fontSize: 24, fontWeight: 700, marginTop: 4 }}>
                Account Settings
              </h1>
              <p style={{ fontSize: 13, opacity: 0.85, marginTop: 2 }}>
                Manage your credentials, profile details, theme appearance, and authentication session.
              </p>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
            {/* 1. Profile Information Card */}
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">
                  <User size={18} style={{ color: 'var(--ku-green-primary)' }}/>
                  <span>Profile Overview</span>
                </h2>
                <span className="badge badge-info">{user?.role?.replace('_', ' ')}</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {user?.role === 'STUDENT' && (<>
                    <div>
                      <span className="form-label">Full Name</span>
                      <strong style={{ fontSize: 15 }}>{profile?.full_name || 'Student Name'}</strong>
                    </div>
                    <div>
                      <span className="form-label">Student Number</span>
                      <span style={{ fontSize: 14, fontFamily: 'monospace' }}>{user?.username}</span>
                    </div>
                    <div>
                      <span className="form-label">Registration Number</span>
                      <span style={{ fontSize: 14 }}>{profile?.registration_number || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="form-label">Degree Programme</span>
                      <span style={{ fontSize: 14 }}>{profile?.programme_name || 'Bachelor of Information Technology'}</span>
                    </div>
                    <div>
                      <span className="form-label">Current Study Year</span>
                      <span style={{ fontSize: 14 }}>Year {profile?.current_study_year || 1}</span>
                    </div>
                    <div>
                      <span className="form-label">Biometric Enrolment Status</span>
                      {profile?.is_biometric_enrolled ? (<span className="badge badge-success">Enrolled & Active</span>) : (<span className="badge badge-warning">Pending Biometric Enrolment</span>)}
                    </div>
                  </>)}

                {user?.role === 'LECTURER' && (<>
                    <div>
                      <span className="form-label">Lecturer Name</span>
                      <strong style={{ fontSize: 15 }}>{profile?.full_name || user?.username}</strong>
                    </div>
                    <div>
                      <span className="form-label">Staff ID</span>
                      <span style={{ fontSize: 14, fontFamily: 'monospace' }}>{user?.username}</span>
                    </div>
                    <div>
                      <span className="form-label">Academic Department</span>
                      <span style={{ fontSize: 14 }}>{profile?.department_name || 'Computer Science & IT'}</span>
                    </div>
                  </>)}

                {user?.role === 'SYSTEM_ADMIN' && (<>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 6 }}>
                      <div style={{
                        width: 64,
                        height: 64,
                        borderRadius: '50%',
                        overflow: 'hidden',
                        backgroundColor: 'var(--ku-green-primary)',
                        color: '#FFFFFF',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 24,
                        fontWeight: 700,
                        flexShrink: 0
                    }}>
                        {user?.profile_picture ? (<img src={user.profile_picture} alt={user.username} style={{ width: '100%', height: '100%', objectFit: 'cover' }}/>) : (user?.username?.charAt(0))}
                      </div>
                      <div>
                        <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                          <span>{isUploadingAvatar ? 'Uploading...' : 'Change Profile Picture'}</span>
                          <input type="file" accept="image/*" onChange={handleProfilePictureUpload} style={{ display: 'none' }} disabled={isUploadingAvatar}/>
                        </label>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>
                          JPG, PNG, or WebP
                        </div>
                      </div>
                    </div>
                    <div>
                      <span className="form-label">Administrator Account</span>
                      <strong style={{ fontSize: 15 }}>{user?.username}</strong>
                    </div>
                    <div>
                      <span className="form-label">System Privileges</span>
                      <span style={{ fontSize: 14 }}>Full Administrative & Audit Rights</span>
                    </div>
                  </>)}
              </div>
            </div>

            {/* 2. Theme & Appearance Mode */}
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">
                  <Sun size={18} style={{ color: 'var(--ku-gold-accent)' }}/>
                  <span>Theme & Appearance</span>
                </h2>
              </div>

              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>
                Select your preferred interface display mode.
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {/* Whitesmoke Light Mode */}
                <button type="button" onClick={() => setTheme('light')} style={{
            flex: '1 1 80px',
            padding: '8px 10px',
            borderRadius: 'var(--radius-md)',
            border: theme === 'light' ? '1.5px solid var(--ku-green-primary)' : '1px solid var(--border-subtle)',
            backgroundColor: '#f5f5f5',
            color: '#111827',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            cursor: 'pointer',
            fontSize: 12,
            fontWeight: 600,
            transition: 'all 0.15s ease'
        }}>
                  <Sun size={14} style={{ color: '#D97706', flexShrink: 0 }}/>
                  <span>Light</span>
                </button>

                {/* Pure Black Dark Mode (#000) */}
                <button type="button" onClick={() => setTheme('dark')} style={{
            flex: '1 1 80px',
            padding: '8px 10px',
            borderRadius: 'var(--radius-md)',
            border: theme === 'dark' ? '1.5px solid var(--ku-green-primary)' : '1px solid var(--border-subtle)',
            backgroundColor: '#000000',
            color: '#ffffff',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            cursor: 'pointer',
            fontSize: 12,
            fontWeight: 600,
            transition: 'all 0.15s ease'
        }}>
                  <Moon size={14} style={{ color: '#00E5FF', flexShrink: 0 }}/>
                  <span>Dark</span>
                </button>

                {/* System Default */}
                <button type="button" onClick={() => setTheme('system')} style={{
            flex: '1 1 90px',
            padding: '8px 10px',
            borderRadius: 'var(--radius-md)',
            border: theme === 'system' ? '1.5px solid var(--ku-green-primary)' : '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-subtle)',
            color: 'var(--text-primary)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            cursor: 'pointer',
            fontSize: 12,
            fontWeight: 600,
            transition: 'all 0.15s ease'
        }}>
                  <Laptop size={14} style={{ flexShrink: 0 }}/>
                  <span>System</span>
                </button>
              </div>

              {/* Sign Out Section (Vibrant Red with Confirmation Dialog) */}
              <div style={{ marginTop: 28, paddingTop: 20, borderTop: '1px solid var(--border-subtle)' }}>
                <span className="form-label" style={{ color: 'var(--color-danger)' }}>Account Session</span>
                <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginBottom: 12 }}>
                  Log out to end the current session on this device.
                </p>
                <button type="button" className="btn btn-danger" onClick={() => setIsSignOutModalOpen(true)} style={{ width: '100%', padding: '12px' }}>
                  <LogOut size={16}/>
                  <span>Sign Out of Account</span>
                </button>
              </div>
            </div>

            {/* 2.4 Admin System Logo & Installed App Icon Card */}
            {user?.role === 'SYSTEM_ADMIN' && (<div className="card" style={{ gridColumn: '1 / -1' }}>
                <div className="card-header">
                  <h2 className="card-title">
                    <User size={18} style={{ color: 'var(--ku-green-primary)' }}/>
                    <span>System Logo &amp; Installed App Icon</span>
                  </h2>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
                  <div style={{
                    width: 96,
                    height: 96,
                    borderRadius: 'var(--radius-lg)',
                    backgroundColor: 'var(--ku-navy-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: 10,
                    overflow: 'hidden'
                }}>
                    <img src={logoUrl} alt="Active System Logo" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}/>
                  </div>
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginBottom: 12 }}>
                      Upload a custom institutional logo. It will automatically update across the login screen, browser favicon, and installed PWA app icon.
                    </p>
                    <label className="btn btn-green btn-sm" style={{ cursor: 'pointer' }}>
                      <span>{isUploadingLogo ? 'Updating Logo...' : 'Upload New System Logo'}</span>
                      <input type="file" accept="image/*" onChange={handleSystemLogoUpload} style={{ display: 'none' }} disabled={isUploadingLogo}/>
                    </label>
                  </div>
                </div>
              </div>)}

            {/* 2.45 Admin Login Page Background Image Slides (Up to 3 Images) */}
            {user?.role === 'SYSTEM_ADMIN' && (<div className="card" style={{ gridColumn: '1 / -1' }}>
                <div className="card-header">
                  <h2 className="card-title">
                    <Sun size={18} style={{ color: 'var(--ku-green-primary)' }}/>
                    <span>Login Page Background Slides (Up to 3 Images)</span>
                  </h2>
                </div>

                <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginBottom: 16 }}>
                  Upload 1 to 3 background images for the Login page. The login page will smoothly cross-fade between your uploaded slides.
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 16 }}>
                  {[1, 2, 3].map((slot) => {
                        const slideImg = branding?.[`login_bg_slide_${slot}`];
                        const isBusy = uploadingSlideSlot === slot;
                        return (<div key={slot} style={{
                                padding: 12,
                                borderRadius: 'var(--radius-lg)',
                                backgroundColor: 'var(--bg-subtle)',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 10
                            }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <strong style={{ fontSize: 13.5 }}>Slide {slot}</strong>
                          <span className={`badge ${slideImg ? 'badge-success' : 'badge-neutral'}`}>
                            {slideImg ? 'Active' : 'Empty'}
                          </span>
                        </div>

                        <div style={{
                                width: '100%',
                                aspectRatio: '16 / 9',
                                borderRadius: 'var(--radius-md)',
                                backgroundColor: 'var(--bg-card)',
                                overflow: 'hidden',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: 'var(--text-muted)',
                                fontSize: 12
                            }}>
                          {slideImg ? (<img src={slideImg} alt={`Login Slide ${slot}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }}/>) : (<span>No image uploaded</span>)}
                        </div>

                        <div style={{ display: 'flex', gap: 8 }}>
                          <label className="btn btn-green btn-sm" style={{ flex: 1, cursor: 'pointer', textAlign: 'center' }}>
                            <span>{isBusy ? 'Saving...' : slideImg ? 'Replace' : 'Upload'}</span>
                            <input type="file" accept="image/*" onChange={(e) => handleLoginSlideUpload(slot, e)} style={{ display: 'none' }} disabled={isBusy}/>
                          </label>
                          {slideImg && (<button type="button" className="btn btn-outline btn-sm" style={{ color: 'var(--color-danger)' }} onClick={() => handleClearLoginSlide(slot)} disabled={isBusy}>
                              Remove
                            </button>)}
                        </div>
                      </div>);
                    })}
                </div>
              </div>)}

            {/* 2.5 Admin Change Login Username Card */}
            {user?.role === 'SYSTEM_ADMIN' && (<div className="card" style={{ gridColumn: '1 / -1' }}>
                <div className="card-header">
                  <h2 className="card-title">
                    <User size={18} style={{ color: 'var(--ku-green-primary)' }}/>
                    <span>Change Administrator Login Username</span>
                  </h2>
                </div>

                <div style={{
                    backgroundColor: 'var(--color-info-bg)',
                    color: 'var(--color-info-text)',
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-md)',
                    fontSize: 13,
                    marginBottom: 16
                }}>
                  You are allowed to change your administrator login username here. Once saved, <strong>the new username will be used to log in</strong> to the system.
                </div>

                <form onSubmit={handleUsernameSubmit} style={{ maxWidth: 540 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
                    <div className="form-group">
                      <label className="form-label">New Admin Username</label>
                      <input type="text" className="form-input" placeholder="e.g. KU_ADMIN" value={newUsername} onChange={(e) => setNewUsername(e.target.value)} required/>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Confirm Current Password</label>
                      <div className="password-input-wrap">
                        <input type={showUsernamePw ? 'text' : 'password'} className="form-input" placeholder="Enter your password to save" value={usernamePassword} onChange={(e) => setUsernamePassword(e.target.value)} required/>
                        <button type="button" className="password-eye-btn" onClick={() => setShowUsernamePw((p) => !p)} aria-label={showUsernamePw ? 'Hide password' : 'Show password'}>
                          {showUsernamePw ? <EyeOff size={16}/> : <Eye size={16}/>}
                        </button>
                      </div>
                    </div>
                  </div>

                  <button type="submit" className="btn btn-green" disabled={isChangingUsername} style={{ minWidth: 200, padding: '11px 20px', marginTop: 4 }}>
                    {isChangingUsername ? 'Saving Username...' : 'Save New Username'}
                  </button>
                </form>
              </div>)}

            {/* 3. Change Password Form */}
            <div className="card" style={{ gridColumn: '1 / -1' }}>
              <div className="card-header">
                <h2 className="card-title">
                  <KeyRound size={18} style={{ color: 'var(--ku-green-primary)' }}/>
                  <span>Change Account Password</span>
                </h2>
              </div>

              <form onSubmit={handlePasswordSubmit} style={{ maxWidth: 540 }}>
                <div className="form-group">
                  <label className="form-label">Current Password</label>
                  <div className="password-input-wrap">
                    <input type={showOldPw ? 'text' : 'password'} className="form-input" placeholder="Enter your current password" value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} required/>
                    <button type="button" className="password-eye-btn" onClick={() => setShowOldPw((p) => !p)} aria-label={showOldPw ? 'Hide current password' : 'Show current password'}>
                      {showOldPw ? <EyeOff size={16}/> : <Eye size={16}/>}
                    </button>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
                  <div className="form-group">
                    <label className="form-label">New Password</label>
                    <div className="password-input-wrap">
                      <input type={showNewPw ? 'text' : 'password'} className="form-input" placeholder="Minimum 8 characters" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required/>
                      <button type="button" className="password-eye-btn" onClick={() => setShowNewPw((p) => !p)} aria-label={showNewPw ? 'Hide new password' : 'Show new password'}>
                        {showNewPw ? <EyeOff size={16}/> : <Eye size={16}/>}
                      </button>
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Confirm New Password</label>
                    <div className="password-input-wrap">
                      <input type={showConfirmPw ? 'text' : 'password'} className="form-input" placeholder="Re-enter new password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required/>
                      <button type="button" className="password-eye-btn" onClick={() => setShowConfirmPw((p) => !p)} aria-label={showConfirmPw ? 'Hide confirm password' : 'Show confirm password'}>
                        {showConfirmPw ? <EyeOff size={16}/> : <Eye size={16}/>}
                      </button>
                    </div>
                  </div>
                </div>

                <button type="submit" className="btn btn-green" disabled={isChangingPass} style={{ minWidth: 200, padding: '12px 20px', marginTop: 6 }}>
                  {isChangingPass ? 'Updating Password...' : 'Save New Password'}
                </button>
              </form>
            </div>
          </div>
        </main>
      </div>

      {/* Mobile Dynamic Scroll Bottom Navigation Bar */}
      <BottomNav />

      {/* Sign Out Confirmation Modal */}
      <Modal isOpen={isSignOutModalOpen} onClose={() => setIsSignOutModalOpen(false)} title="Confirm Sign Out" footer={(<>
            <button className="btn btn-outline" onClick={() => setIsSignOutModalOpen(false)}>
              Cancel
            </button>
            <button className="btn btn-danger" onClick={handleConfirmSignOut}>
              <LogOut size={15}/>
              <span>Yes, Sign Out</span>
            </button>
          </>)}>
        <div style={{ textAlign: 'center', padding: '12px 8px' }}>
          <div style={{
            width: 52,
            height: 52,
            borderRadius: '50%',
            backgroundColor: 'var(--color-danger-bg)',
            color: 'var(--color-danger)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 14px'
        }}>
            <LogOut size={26}/>
          </div>
          <h3 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>
            Are you sure you want to sign out?
          </h3>
          <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginTop: 6 }}>
            You will need your Student Number / Staff ID and password to access Kampala University attendance records again.
          </p>
        </div>
      </Modal>
    </div>);
};
