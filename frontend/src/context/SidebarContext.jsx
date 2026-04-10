import { createContext, useState, useEffect } from 'react';

const SidebarContext = createContext();

export const SidebarProvider = ({ children }) => {
    const [isCollapsed, setIsCollapsed] = useState(() => {
        const saved = localStorage.getItem('sidebar_collapsed');
        return saved === 'true';
    });

    const [isMobileOpen, setIsMobileOpen] = useState(false);

    useEffect(() => {
        localStorage.setItem('sidebar_collapsed', isCollapsed);
    }, [isCollapsed]);

    const toggleSidebar = () => setIsCollapsed(!isCollapsed);
    const toggleMobileMenu = () => setIsMobileOpen(!isMobileOpen);
    const closeMobileMenu = () => setIsMobileOpen(false);

    return (
        <SidebarContext.Provider value={{ isCollapsed, toggleSidebar, isMobileOpen, toggleMobileMenu, closeMobileMenu }}>
            {children}
        </SidebarContext.Provider>
    );
};

export default SidebarContext;
