import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { authApi } from '../../api/auth';
import { ShieldAlert, Eye, EyeOff } from 'lucide-react';
export const ForcePasswordChangePage = () => {
    const [oldPassword, setOldPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showOldPw, setShowOldPw] = useState(false);
    const [showNewPw, setShowNewPw] = useState(false);
    const [showConfirmPw, setShowConfirmPw] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { user, updateUser } = useAuth();
    const { showToast } = useToast();
    const navigate = useNavigate();
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (newPassword !== confirmPassword) {
            showToast('New passwords do not match.', 'error');
            return;
        }
        if (newPassword.length < 8) {
            showToast('Password must be at least 8 characters long.', 'warning');
            return;
        }
        if (['student123', 'student12345', 'Staff2026', 'admin123', user?.username].includes(newPassword)) {
            showToast('You cannot use a default or temporary password.', 'warning');
            return;
        }
        setIsSubmitting(true);
        try {
            await authApi.changePassword(oldPassword, newPassword, confirmPassword);
            updateUser({ must_change_password: false });
            showToast('Password updated successfully! Welcome to your dashboard.', 'success');
            if (user?.role === 'SYSTEM_ADMIN')
                navigate('/admin');
            else if (user?.role === 'LECTURER')
                navigate('/lecturer');
            else
                navigate('/student');
        }
        catch (err) {
            const errorMsg = err.response?.data?.error || err.response?.data?.new_password?.[0] || 'Password change failed.';
            showToast(errorMsg, 'error');
        }
        finally {
            setIsSubmitting(false);
        }
    };
    return (<div style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'var(--bg-app)',
            padding: '16px 10px'
        }}>
      <div className="card" style={{
            maxWidth: 460,
            width: '100%',
            padding: 0,
            overflow: 'hidden',
            marginBottom: 0
        }}>
        <div style={{
            backgroundColor: 'var(--ku-navy-primary)',
            padding: '20px',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            gap: 12
        }}>
          <ShieldAlert size={26} style={{ color: 'var(--ku-green-primary)', flexShrink: 0 }}/>
          <div>
            <h2 style={{ fontSize: 17, fontWeight: 700 }}>Mandatory Security Update</h2>
            <p style={{ fontSize: 12, opacity: 0.85 }}>Initial login password change required</p>
          </div>
        </div>

        <div style={{ padding: '20px' }}>
          <div style={{
            backgroundColor: 'var(--color-warning-bg)',
            color: 'var(--color-warning-text)',
            padding: '10px 14px',
            borderRadius: 'var(--radius-md)',
            fontSize: 12.5,
            marginBottom: 18
        }}>
            In accordance with Kampala University security policy, please replace your default password (<code>student12345</code> or <code>Staff2026</code>) with a private password before proceeding.
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Current / Temporary Password</label>
              <div className="password-input-wrap">
                <input type={showOldPw ? 'text' : 'password'} className="form-input" placeholder="Enter your current password" value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} required/>
                <button type="button" className="password-eye-btn" onClick={() => setShowOldPw((p) => !p)} aria-label={showOldPw ? 'Hide password' : 'Show password'}>
                  {showOldPw ? <EyeOff size={16}/> : <Eye size={16}/>}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">New Strong Password</label>
              <div className="password-input-wrap">
                <input type={showNewPw ? 'text' : 'password'} className="form-input" placeholder="At least 8 characters" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required/>
                <button type="button" className="password-eye-btn" onClick={() => setShowNewPw((p) => !p)} aria-label={showNewPw ? 'Hide password' : 'Show password'}>
                  {showNewPw ? <EyeOff size={16}/> : <Eye size={16}/>}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Confirm New Password</label>
              <div className="password-input-wrap">
                <input type={showConfirmPw ? 'text' : 'password'} className="form-input" placeholder="Re-enter new password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required/>
                <button type="button" className="password-eye-btn" onClick={() => setShowConfirmPw((p) => !p)} aria-label={showConfirmPw ? 'Hide password' : 'Show password'}>
                  {showConfirmPw ? <EyeOff size={16}/> : <Eye size={16}/>}
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-green" disabled={isSubmitting} style={{ width: '100%', padding: '12px', fontSize: 14.5, marginTop: 6 }}>
              {isSubmitting ? 'Updating Password...' : 'Save Password & Continue'}
            </button>
          </form>
        </div>
      </div>
    </div>);
};
