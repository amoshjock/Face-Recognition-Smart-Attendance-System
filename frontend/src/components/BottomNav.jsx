import React, { useState, useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { LayoutDashboard, Camera, History, Settings, CalendarCheck, FileCheck, ClipboardList } from 'lucide-react';
export const BottomNav = ({ onCaptureClick }) => {
    const { user } = useAuth();
    const [isVisible, setIsVisible] = useState(true);
    const lastScrollY = useRef(0);
    useEffect(() => {
        const handleScroll = () => {
            const currentScrollY = window.scrollY;
            // Top of Page Return: Instantly stays visible when near the top (scrollY < 30)
            if (currentScrollY < 30) {
                setIsVisible(true);
            }
            else if (currentScrollY > lastScrollY.current + 8) {
                // Down-scroll: smoothly slides completely offscreen
                setIsVisible(false);
            }
            else if (currentScrollY < lastScrollY.current - 8) {
                // Up-scroll: smoothly slides back into view
                setIsVisible(true);
            }
            lastScrollY.current = currentScrollY;
        };
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);
    if (!user)
        return null;
    // Determine role-based links
    let dashboardPath = '/student';
    let historyPath = '/student/history';
    let HistoryIcon = History;
    let historyLabel = 'History';
    if (user.role === 'LECTURER') {
        dashboardPath = '/lecturer';
        historyPath = '/lecturer/session-manager';
        HistoryIcon = CalendarCheck;
        historyLabel = 'Sessions';
    }
    else if (user.role === 'SYSTEM_ADMIN') {
        dashboardPath = '/admin';
        historyPath = '/admin/submissions';
        HistoryIcon = FileCheck;
        historyLabel = 'Reviews';
    }
    return (<nav className={`bottom-nav ${isVisible ? 'nav-visible' : 'nav-hidden'}`}>
      <NavLink to={dashboardPath} end className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}>
        <LayoutDashboard size={19}/>
        <span>Dashboard</span>
      </NavLink>

      {/* Student gets Capture; Admin and Lecturer get Attendance (never Scan) */}
      {user.role === 'STUDENT' ? (<NavLink to="/student/check-in" className="bottom-nav-item" onClick={onCaptureClick}>
          <div className="bottom-nav-capture-btn">
            <Camera size={20}/>
          </div>
          <span style={{ fontWeight: 600, color: 'var(--ku-green-primary)' }}>Capture</span>
        </NavLink>) : (<NavLink to={user.role === 'LECTURER' ? '/lecturer/session-manager' : '/admin/attendance'} className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}>
          <ClipboardList size={19}/>
          <span className="bottom-nav-attendance-label">Attendance</span>
        </NavLink>)}

      <NavLink to={historyPath} className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}>
        <HistoryIcon size={19}/>
        <span>{historyLabel}</span>
      </NavLink>

      <NavLink to="/settings" className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}>
        <Settings size={19}/>
        <span>Settings</span>
      </NavLink>
    </nav>);
};
