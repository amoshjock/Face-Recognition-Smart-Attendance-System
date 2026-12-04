import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useSidebar } from '../contexts/SidebarContext';
import { Menu } from 'lucide-react';
export const Navbar = () => {
    const { user } = useAuth();
    const { toggleMobileMenu } = useSidebar();
    return (<header className="navbar">
      <div className="navbar-left">
        {user && (<button type="button" className="mobile-menu-btn" onClick={toggleMobileMenu} aria-label="Toggle Navigation Menu">
            <Menu size={22}/>
          </button>)}
      </div>

      {/* Centered Institutional Header Title (Single-line marquee on smaller screens/smartphones) */}
      <div className="navbar-center">
        <div className="header-marquee-wrap">
          <span className="header-marquee-text header-green">
            Kampala University Face Recognition Attendance Management System
          </span>
        </div>
      </div>

      {/* Right top corner intentionally kept clean (Profile Settings & Notifications are in SideNav) */}
      <div className="navbar-right-spacer"/>
    </header>);
};
