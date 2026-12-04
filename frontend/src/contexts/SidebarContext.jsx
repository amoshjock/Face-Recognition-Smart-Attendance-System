import React, { createContext, useContext, useState } from 'react';
const SidebarContext = createContext(undefined);
export const SidebarProvider = ({ children }) => {
    const [isMobileOpen, setIsMobileOpen] = useState(false);
    const toggleMobileMenu = () => setIsMobileOpen((prev) => !prev);
    const closeMobileMenu = () => setIsMobileOpen(false);
    return (<SidebarContext.Provider value={{ isMobileOpen, toggleMobileMenu, closeMobileMenu }}>
      {children}
    </SidebarContext.Provider>);
};
export const useSidebar = () => {
    const context = useContext(SidebarContext);
    if (!context) {
        return { isMobileOpen: false, toggleMobileMenu: () => { }, closeMobileMenu: () => { } };
    }
    return context;
};
