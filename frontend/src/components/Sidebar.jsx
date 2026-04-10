import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, ShoppingCart, CreditCard, LogOut, Sun, Moon, Calendar, X } from 'lucide-react';
import useAuth from '../hooks/useAuth';
import { useContext } from 'react';
import ThemeContext from '../context/ThemeContext';
import { motion, AnimatePresence } from 'framer-motion';

import SidebarContext from '../context/SidebarContext';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const Sidebar = () => {
    const location = useLocation();
    const { logout, user } = useAuth();
    const { theme, toggleTheme } = useContext(ThemeContext);
    const { isCollapsed, toggleSidebar, isMobileOpen, closeMobileMenu } = useContext(SidebarContext);

    const isAdmin = user?.role === 'admin';

    const links = [
        { name: 'Dashboard', path: '/', icon: <LayoutDashboard size={20} />, show: isAdmin },
        { name: 'Customers', path: '/customers', icon: <Users size={20} />, show: true },
        { name: 'Orders', path: '/orders', icon: <ShoppingCart size={20} />, show: true },
        { name: 'Appointments', path: '/appointments', icon: <Calendar size={20} />, show: true },
        { name: 'Payments', path: '/payments', icon: <CreditCard size={20} />, show: isAdmin },
        { name: 'Users', path: '/users', icon: <Users size={20} />, show: isAdmin },
    ];

    return (
        <div className={`h-screen ${isCollapsed ? 'md:w-20' : 'md:w-64'} w-72 bg-slate-800 dark:bg-gray-900 text-white flex flex-col fixed left-0 top-0 shadow-lg z-[50] transition-all duration-300 ${isMobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
            {/* Header */}
            <div className="p-6 text-2xl font-bold border-b border-gray-700 flex items-center justify-between relative">
                <div className="flex items-center gap-2">
                    {(!isCollapsed || isMobileOpen) && <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }}>Tailor<span className="text-accent">Manager</span></motion.span>}
                    {isCollapsed && !isMobileOpen && <span className="text-accent mx-auto">T</span>}
                </div>

                {/* Desktop Toggle Button */}
                <button
                    onClick={toggleSidebar}
                    className="absolute -right-3 top-7 bg-primary text-white p-1 rounded-full border-2 border-slate-800 dark:border-gray-900 hover:scale-110 transition-all hidden md:block"
                >
                    {isCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
                </button>

                {/* Mobile Close Button */}
                <button
                    onClick={closeMobileMenu}
                    className="p-2 text-gray-400 hover:text-white md:hidden"
                >
                    <X size={24} />
                </button>
            </div>

            <nav className="flex-1 p-4 space-y-2 overflow-y-auto overflow-x-hidden">
                {links.filter(link => link.show).map((link) => (
                    <Link
                        key={link.path}
                        to={link.path}
                        title={isCollapsed ? link.name : ""}
                        className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${location.pathname === link.path
                            ? 'bg-primary text-white shadow-md'
                            : 'text-gray-400 hover:bg-gray-700 hover:text-white'
                            } ${isCollapsed ? 'justify-center p-3' : ''}`}
                    >
                        <div className="flex-shrink-0">{link.icon}</div>
                        {!isCollapsed && <span className="font-medium whitespace-nowrap">{link.name}</span>}
                    </Link>
                ))}
            </nav>

            <div className="p-4 border-t border-gray-700">
                <button
                    onClick={toggleTheme}
                    title={isCollapsed ? "Toggle Theme" : ""}
                    className={`flex items-center gap-3 px-4 py-3 w-full text-gray-400 hover:text-white hover:bg-gray-700 rounded-xl mb-2 transition-all ${isCollapsed ? 'justify-center p-3' : ''}`}
                >
                    <div className="flex-shrink-0">{theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}</div>
                    {!isCollapsed && <span className="font-medium inline-block whitespace-nowrap">{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>}
                </button>

                <button
                    onClick={logout}
                    title={isCollapsed ? "Logout" : ""}
                    className={`flex items-center gap-3 px-4 py-3 w-full text-red-400 hover:bg-red-500/10 rounded-xl transition-all ${isCollapsed ? 'justify-center p-3' : ''}`}
                >
                    <div className="flex-shrink-0"><LogOut size={20} /></div>
                    {!isCollapsed && <span className="font-medium whitespace-nowrap">Logout</span>}
                </button>
            </div>

            {user && !isCollapsed && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-4 text-xs text-gray-500 text-center border-t border-gray-700/50">
                    Logged in as: <span className="text-gray-300 font-bold capitalize">{user.username}</span>
                </motion.div>
            )}
        </div>
    );
};

export default Sidebar;
