import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSidebar } from '../contexts/SidebarContext';
import { useInstallPrompt } from '../contexts/InstallPromptContext';
import { Modal } from './Modal';
import { LayoutDashboard, Camera, History, BookOpen, CalendarCheck, FileCheck, ShieldAlert, Settings, UserCheck, Users, GraduationCap, Building, ClipboardList, Bell, Download, X } from 'lucide-react';
export const Sidebar = () => {
    const { user } = useAuth();
    const { isMobileOpen, closeMobileMenu } = useSidebar();
    const { isInstalled, triggerInstall } = useInstallPrompt();
    const [isNotifModalOpen, setIsNotifModalOpen] = useState(false);
    if (!user)
        return null;
    const getDisplayName = () => {
        if (user.profile?.full_name)
            return user.profile.full_name;
        return user.username;
    };
    return (<>
      {/* Mobile Backdrop Overlay */}
      {isMobileOpen && (<div className="sidebar-mobile-backdrop" onClick={closeMobileMenu}/>)}

      <aside className={`sidebar ${isMobileOpen ? 'sidebar-open' : ''}`}>
        {/* Clean SideNav Header (Logo design moved to toggleable Header as requested) */}
        <div className="sidebar-header sidebar-header-compact">
          <button type="button" className="sidebar-close-btn" onClick={closeMobileMenu} aria-label="Close Menu">
            <X size={20}/>
          </button>

          <div className="sidebar-user-summary">
            <div className="sidebar-avatar" style={{ overflow: 'hidden' }}>
              {user.profile_picture ? (<img src={user.profile_picture} alt={user.username} style={{ width: '100%', height: '100%', objectFit: 'cover' }}/>) : (user.username.charAt(0))}
            </div>
            <div className="sidebar-user-meta">
              <strong className="sidebar-user-name">{getDisplayName()}</strong>
              <span className="header-green sidebar-portal-sub">
                {user.role === 'STUDENT'
            ? 'Student Portal'
            : user.role === 'LECTURER'
                ? 'Lecturer Portal'
                : 'Admin Portal'}
              </span>
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {user.role === 'SYSTEM_ADMIN' && (<>
              <NavLink to="/admin" end onClick={closeMobileMenu} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <LayoutDashboard size={18}/>
                <span>Admin Overview</span>
              </NavLink>
              <NavLink to="/admin/students" onClick={closeMobileMenu} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <GraduationCap size={18}/>
                <span>Manage Students</span>
              </NavLink>
              <NavLink to="/admin/lecturers" onClick={closeMobileMenu} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <Users size={18}/>
                <span>Manage Lecturers</span>
              </NavLink>
              <NavLink to="/admin/academic" onClick={closeMobileMenu} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <Building size={18}/>
                <span>Depts, Courses & Enrol</span>
              </NavLink>
              <NavLink to="/admin/attendance" onClick={closeMobileMenu} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <ClipboardList size={18}/>
                <span>Monitor Attendance</span>
              </NavLink>
              <NavLink to="/admin/submissions" onClick={closeMobileMenu} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <FileCheck size={18}/>
                <span>Review Submissions</span>
              </NavLink>
              <NavLink to="/admin/audit" onClick={closeMobileMenu} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <ShieldAlert size={18}/>
                <span>Audit Security Logs</span>
              </NavLink>
            </>)}

          {user.role === 'LECTURER' && (<>
              <NavLink to="/lecturer" end onClick={closeMobileMenu} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <BookOpen size={18}/>
                <span>My Course Units</span>
              </NavLink>
              <NavLink to="/lecturer/session-manager" onClick={closeMobileMenu} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <CalendarCheck size={18}/>
                <span>Attendance Sessions</span>
              </NavLink>
            </>)}

          {user.role === 'STUDENT' && (<>
              <NavLink to="/student" end onClick={closeMobileMenu} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <LayoutDashboard size={18}/>
                <span>Student Dashboard</span>
              </NavLink>
              <NavLink to="/student/enrol" onClick={closeMobileMenu} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <UserCheck size={18}/>
                <span>Biometric Enrolment</span>
              </NavLink>
              <NavLink to="/student/check-in" onClick={closeMobileMenu} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <Camera size={18}/>
                <span>Face Attendance Scan</span>
              </NavLink>
              <NavLink to="/student/history" onClick={closeMobileMenu} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <History size={18}/>
                <span>Attendance History</span>
              </NavLink>
            </>)}

          {/* Notifications, Install App, and Profile & Settings moved inside SideNav */}
          <div className="sidebar-footer-nav">
            <button type="button" className="nav-link nav-link-btn" onClick={() => {
            closeMobileMenu();
            setIsNotifModalOpen(true);
        }}>
              <Bell size={18}/>
              <span>Notifications</span>
            </button>

            {!isInstalled && (<button type="button" className="nav-link nav-link-btn" onClick={() => {
                closeMobileMenu();
                triggerInstall();
            }}>
                <Download size={18} style={{ color: 'var(--ku-green-primary)' }}/>
                <span>Install App</span>
              </button>)}

            <NavLink to="/settings" onClick={closeMobileMenu} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Settings size={18}/>
              <span>Profile & Settings</span>
            </NavLink>
          </div>
        </nav>
      </aside>

      {/* Notifications Drawer/Modal */}
      <Modal isOpen={isNotifModalOpen} onClose={() => setIsNotifModalOpen(false)} title="System Notifications" footer={(<button className="btn btn-outline" onClick={() => setIsNotifModalOpen(false)}>Close</button>)}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13 }}>
          <div style={{ padding: 12, borderRadius: 'var(--radius-md)', backgroundColor: 'var(--bg-subtle)' }}>
            <strong style={{ color: 'var(--text-primary)', display: 'block' }}>Kampala University Attendance Active</strong>
            <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>
              Signed in as {user.username} ({user.role.replace(/_/g, ' ')}). Biometric security encryption (AES-256-GCM) is enabled.
            </span>
          </div>
          <div style={{ padding: 12, borderRadius: 'var(--radius-md)', backgroundColor: 'var(--bg-subtle)' }}>
            <strong style={{ color: 'var(--text-primary)', display: 'block' }}>PWA Multi-Device Ready</strong>
            <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>
              You can install this portal on Android, iOS, Windows, and macOS from the SideNav menu.
            </span>
          </div>
        </div>
      </Modal>
    </>);
};
