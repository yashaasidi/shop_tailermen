import { useState, useEffect } from 'react';
import api from '../api/axios';
import { DollarSign, Users, ShoppingBag, TrendingUp, Search, ChevronDown, PackageCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const Dashboard = () => {
    const [stats, setStats] = useState({
        total: 0, today: 0, week: 0, month: 0, year: 0,
        balance: 0, deliveredCount: 0,
        weeklyBreakdown: [], monthlyBreakdown: [], yearlyBreakdown: []
    });
    const [loading, setLoading] = useState(true);
    const [activeBreakdown, setActiveBreakdown] = useState(null); // 'week', 'month', 'year' or null

    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

    useEffect(() => {
        fetchStats();
    }, []);

    const fetchStats = async () => {
        try {
            const { data } = await api.get('/payments/stats/summary');
            setStats(data);
            setLoading(false);
        } catch (error) {
            console.error('Error fetching stats:', error);
            setLoading(false);
        }
    };

    const BreakdownDropdown = ({ title, items = [], mapping, active, toggle }) => (
        <div className="relative mt-2">
            <button
                onClick={toggle}
                className="flex items-center gap-1 text-xs text-white/70 hover:text-white transition-colors"
            >
                {active ? 'Hide details' : `Show ${title} details`}
                <ChevronDown size={14} className={`transform transition-transform ${active ? 'rotate-180' : ''}`} />
            </button>
            <AnimatePresence>
                {active && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden mt-2 space-y-1 bg-white/10 rounded-lg p-2 text-xs"
                    >
                        {(!items || items.length === 0) ? (
                            <p className="text-white/50 text-center py-1">No data for {title}</p>
                        ) : (
                            items.map((item, i) => (
                                <div key={i} className="flex justify-between items-center py-1 border-b border-white/5 last:border-0">
                                    <span className="text-white/80 font-medium">
                                        {mapping ? (mapping[item._id - 1] || `Day/Month ${item._id}`) : item._id}
                                    </span>
                                    <span className="font-bold text-white">$ {(item.total || 0).toLocaleString()}</span>
                                </div>
                            ))
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );

    return (
        <div className="p-4 md:p-6 min-h-screen bg-background dark:bg-gray-900 text-text dark:text-white transition-colors duration-300">
            <h1 className="text-2xl md:text-3xl font-bold mb-8">Dashboard Overview</h1>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-8">
                {/* Today */}
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-blue-600 dark:bg-blue-700 p-6 rounded-2xl shadow-lg relative overflow-hidden group">
                    <DollarSign className="absolute -right-4 -bottom-4 text-white/10 w-20 h-20 group-hover:scale-110 transition-transform" />
                    <p className="text-white/80 text-[10px] font-bold uppercase tracking-wider">Today's Cash</p>
                    <h3 className="text-2xl font-black text-white mt-1">$ {loading ? '...' : (stats.today || 0).toLocaleString()}</h3>
                </motion.div>

                {/* This Week */}
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-green-600 dark:bg-green-700 p-6 rounded-2xl shadow-lg relative overflow-hidden group">
                    <TrendingUp className="absolute -right-4 -bottom-4 text-white/10 w-20 h-20 group-hover:scale-110 transition-transform" />
                    <p className="text-white/80 text-[10px] font-bold uppercase tracking-wider">This Week</p>
                    <h3 className="text-2xl font-black text-white mt-1">$ {loading ? '...' : (stats.week || 0).toLocaleString()}</h3>
                    <BreakdownDropdown
                        title="Daily"
                        items={stats.weeklyBreakdown}
                        mapping={days}
                        active={activeBreakdown === 'week'}
                        toggle={() => setActiveBreakdown(activeBreakdown === 'week' ? null : 'week')}
                    />
                </motion.div>

                {/* This Month */}
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-purple-600 dark:bg-purple-700 p-6 rounded-2xl shadow-lg relative overflow-hidden group">
                    <ShoppingBag className="absolute -right-4 -bottom-4 text-white/10 w-20 h-20 group-hover:scale-110 transition-transform" />
                    <p className="text-white/80 text-[10px] font-bold uppercase tracking-wider">This Month</p>
                    <h3 className="text-2xl font-black text-white mt-1">$ {loading ? '...' : (stats.month || 0).toLocaleString()}</h3>
                    <BreakdownDropdown
                        title="Monthly"
                        items={stats.monthlyBreakdown}
                        mapping={months}
                        active={activeBreakdown === 'month'}
                        toggle={() => setActiveBreakdown(activeBreakdown === 'month' ? null : 'month')}
                    />
                </motion.div>

                {/* Total Delivered */}
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-indigo-600 dark:bg-indigo-700 p-6 rounded-2xl shadow-lg relative overflow-hidden group">
                    <PackageCheck className="absolute -right-4 -bottom-4 text-white/10 w-20 h-20 group-hover:scale-110 transition-transform" />
                    <p className="text-white/80 text-[10px] font-bold uppercase tracking-wider">Delivered</p>
                    <h3 className="text-2xl font-black text-white mt-1">{loading ? '...' : (stats.deliveredCount || 0)}</h3>
                    <p className="text-[10px] text-white/60 mt-1">Orders Completed</p>
                </motion.div>

                {/* Total Customers */}
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="bg-amber-600 dark:bg-amber-700 p-6 rounded-2xl shadow-lg relative overflow-hidden group">
                    <Users className="absolute -right-4 -bottom-4 text-white/10 w-20 h-20 group-hover:scale-110 transition-transform" />
                    <p className="text-white/80 text-[10px] font-bold uppercase tracking-wider">Customers</p>
                    <h3 className="text-2xl font-black text-white mt-1">{loading ? '...' : (stats.customerCount || 0)}</h3>
                    <p className="text-[10px] text-white/60 mt-1">Total in System</p>
                </motion.div>
            </div>

            {/* Total Revenue & Yearly Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
                <div className="lg:col-span-2 bg-gradient-to-br from-gray-900 to-black text-white p-8 rounded-3xl shadow-2xl relative overflow-hidden border border-white/5">
                    <div className="flex justify-between items-start">
                        <div>
                            <h2 className="text-sm md:text-lg font-bold text-accent uppercase tracking-[0.2em] mb-2">Total Lifetime Revenue</h2>
                            <p className="text-3xl sm:text-4xl md:text-6xl font-black tracking-tight">$ {(stats.total || 0).toLocaleString()}</p>
                            <div className="mt-8">
                                <BreakdownDropdown
                                    title="Yearly"
                                    items={stats.yearlyBreakdown}
                                    active={activeBreakdown === 'year'}
                                    toggle={() => setActiveBreakdown(activeBreakdown === 'year' ? null : 'year')}
                                />
                            </div>
                        </div>
                        <div className="hidden md:block">
                            <StatCircle value={stats.total} />
                        </div>
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-800 p-8 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col justify-center">
                    <h3 className="text-gray-500 dark:text-gray-400 font-bold uppercase tracking-wider text-sm mb-2">Pending Balance</h3>
                    <p className="text-4xl font-black text-red-500 tracking-tight">$ {(stats.balance || 0).toLocaleString()}</p>
                    <p className="text-xs text-gray-400 mt-4 leading-relaxed">
                        This reflects the amount yet to be collected from all current and past orders.
                    </p>
                </div>
            </div>

            {/* Quick Search Section */}
            <div className="bg-white dark:bg-gray-800 p-8 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700">
                <h3 className="text-xl font-black mb-6 flex items-center gap-2">
                    <Search className="text-primary" /> Quick Financial Search
                </h3>
                <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                    <input
                        type="text"
                        placeholder="Search specific transaction records..."
                        className="w-full pl-12 pr-6 py-4 bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 rounded-2xl outline-none focus:ring-4 focus:ring-primary/20 transition-all font-medium"
                    />
                </div>
            </div>
        </div>
    );
};

// Simple visual helper
const StatCircle = ({ value }) => (
    <div className="w-32 h-32 rounded-full border-8 border-accent/20 flex items-center justify-center relative">
        <div className="w-24 h-24 rounded-full border-4 border-accent animate-pulse" />
        <TrendingUp className="absolute text-accent" size={32} />
    </div>
);

export default Dashboard;
