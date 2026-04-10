import { useState, useEffect, useMemo } from 'react';
import api from '../api/axios';
import { DollarSign, Search, Calendar, CreditCard, TrendingUp, ShoppingBag, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';

const Payments = () => {
    const [payments, setPayments] = useState([]);
    // STARTING WITH STATS
    const [stats, setStats] = useState({ total: 0, today: 0, week: 0, month: 0, year: 0 });
    const [loading, setLoading] = useState(true);
    const [selectedPeriod, setSelectedPeriod] = useState(null); // { type: 'day', name: 'Saturday', total: 100 } or { type: 'month', name: 'Feb', total: 500 }
    const [viewType, setViewType] = useState('weekly'); // weekly, monthly, yearly
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    useEffect(() => {
        fetchStats();
        fetchPayments();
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

    // Auto-select current period when viewType changes or stats load
    useEffect(() => {
        if (!stats.total && loading) return;

        // Force GMT+3 for everything
        const getSomaliaNow = () => {
            const d = stats.serverTime ? new Date(stats.serverTime) : new Date();
            const utc = d.getTime() + (d.getTimezoneOffset() * 60000);
            return new Date(utc + (3600000 * 3));
        };

        const now = getSomaliaNow();

        if (viewType === 'monthly') {
            const currentMonthIndex = now.getMonth() + 1;
            const currentMonthName = months[currentMonthIndex - 1];
            const match = (stats.monthlyBreakdown || []).find(m => m._id === currentMonthIndex);
            setSelectedPeriod({
                name: currentMonthName,
                total: match ? match.total : 0,
                balance: match ? match.balance : 0,
                type: 'month',
                monthIndex: currentMonthIndex
            });
        } else if (viewType === 'weekly') {
            const currentDayName = getActiveSomaliDay(stats.serverTime);
            const match = (stats.weeklyBreakdown || []).find(d => {
                const mapIndex = [1, 2, 3, 4, 5, 6, 0][d._id - 1];
                return somaliDays[mapIndex] === currentDayName;
            });
            setSelectedPeriod({
                name: currentDayName,
                total: match ? match.total : 0,
                balance: match ? match.balance : 0,
                type: 'day',
                date: match ? match.date : now.toISOString()
            });
        } else {
            setSelectedPeriod(null);
        }
    }, [viewType, stats.monthlyBreakdown, stats.weeklyBreakdown, stats.serverTime]);

    const fetchPayments = async () => {
        try {
            const { data } = await api.get('/payments');
            const grouped = data.reduce((acc, payment) => {
                const orderId = payment.order_id?._id;
                if (!orderId) {
                    acc.push(payment);
                    return acc;
                }
                const existingOrder = acc.find(p => p.order_id?._id === orderId);
                if (existingOrder) {
                    existingOrder.history = existingOrder.history || [];
                    existingOrder.history.push({
                        date: payment.payment_date || payment.createdAt,
                        amount: payment.paid_amount
                    });
                } else {
                    acc.push({
                        ...payment,
                        history: [{
                            date: payment.payment_date || payment.createdAt,
                            amount: payment.paid_amount
                        }]
                    });
                }
                return acc;
            }, []);
            setPayments(grouped);
        } catch (error) {
            console.error('Error fetching payments:', error);
        }
    };

    const somaliDays = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    // Robust helper to get current Somali day based on server or local time
    const getActiveSomaliDay = (serverDate) => {
        const d = serverDate ? new Date(serverDate) : new Date();
        const utc = d.getTime() + (d.getTimezoneOffset() * 60000);
        const now = new Date(utc + (3600000 * 3));
        const jsDay = now.getDay();
        const somaliIndex = (jsDay + 1) % 7;
        return somaliDays[somaliIndex];
    };

    const getWeeklyData = () => {
        const dataMap = somaliDays.map(name => ({ name, total: 0, balance: 0, type: 'day' }));
        (stats.weeklyBreakdown || []).forEach(item => {
            const mapIndex = [1, 2, 3, 4, 5, 6, 0][item._id - 1]; // 1(Sun)->1, 7(Sat)->0
            if (dataMap[mapIndex]) {
                dataMap[mapIndex].total = item.total;
                dataMap[mapIndex].balance = item.balance;
                dataMap[mapIndex].date = item.date;
            }
        });
        return dataMap;
    };

    const getMonthlyData = () => {
        return months.map((name, index) => {
            const match = (stats.monthlyBreakdown || []).find(m => m._id === index + 1);
            return { name, total: match ? match.total : 0, balance: match ? match.balance : 0, type: 'month', monthIndex: index + 1 };
        });
    };

    const getYearlyData = () => {
        return (stats.yearlyBreakdown || []).map(item => ({
            name: item._id.toString(),
            total: item.total,
            balance: item.balance,
            type: 'year'
        }));
    };

    const filteredPayments = useMemo(() => {
        if (!selectedPeriod) return payments;

        // Force GMT+3 for comparison
        const getSomaliaNow = () => {
            const d = stats.serverTime ? new Date(stats.serverTime) : new Date();
            const utc = d.getTime() + (d.getTimezoneOffset() * 60000);
            return new Date(utc + (3600000 * 3));
        };
        const now = getSomaliaNow();

        if (selectedPeriod.type === 'month') {
            const selectedMonthDate = new Date(now.getFullYear(), selectedPeriod.monthIndex - 1, 1);
            if (selectedMonthDate > now) return [];
        }
        if (selectedPeriod.type === 'year' && parseInt(selectedPeriod.name) > now.getFullYear()) return [];

        if (selectedPeriod.type === 'day') {
            return payments.filter(p => p.history?.some(h =>
                new Date(h.date).toLocaleDateString() === new Date(selectedPeriod.date).toLocaleDateString()
            ));
        }
        if (selectedPeriod.type === 'month') {
            return payments.filter(p => p.history?.some(h =>
                new Date(h.date).getMonth() + 1 === selectedPeriod.monthIndex &&
                new Date(h.date).getFullYear() === now.getFullYear()
            ));
        }
        if (selectedPeriod.type === 'year') {
            return payments.filter(p => p.history?.some(h =>
                new Date(h.date).getFullYear() === parseInt(selectedPeriod.name)
            ));
        }
        return payments;
    }, [payments, selectedPeriod]);

    const totalPages = Math.ceil(filteredPayments.length / itemsPerPage);
    const paginatedPayments = filteredPayments.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    const isFuture = useMemo(() => {
        if (!selectedPeriod) return false;

        const getSomaliaNow = () => {
            const d = stats.serverTime ? new Date(stats.serverTime) : new Date();
            const utc = d.getTime() + (d.getTimezoneOffset() * 60000);
            return new Date(utc + (3600000 * 3));
        };
        const now = getSomaliaNow();

        if (selectedPeriod.type === 'month') {
            return new Date(now.getFullYear(), selectedPeriod.monthIndex - 1, 1) > now;
        }
        if (selectedPeriod.type === 'year') {
            return parseInt(selectedPeriod.name) > now.getFullYear();
        }
        if (selectedPeriod.type === 'day' && selectedPeriod.date) {
            return new Date(selectedPeriod.date) > now;
        }
        return false;
    }, [selectedPeriod, stats.serverTime]);

    const displayTotal = selectedPeriod ? selectedPeriod.total : stats.total;
    const displayBalance = selectedPeriod ? selectedPeriod.balance : stats.balance;
    const displayLabel = selectedPeriod ? `${selectedPeriod.name} Revenue` : "Total Revenue";
    const balanceLabel = selectedPeriod ? `${selectedPeriod.name} Pending` : "Total Pending";

    // Check if the selected period is the "Current" one (This month or today)
    const isCurrentPeriod = useMemo(() => {
        if (!selectedPeriod) return true;
        const now = stats.serverTime ? new Date(stats.serverTime) : new Date();
        if (selectedPeriod.type === 'month' && selectedPeriod.monthIndex === now.getMonth() + 1) return true;
        if (selectedPeriod.type === 'day' && selectedPeriod.name === getActiveSomaliDay(stats.serverTime)) return true;
        return false;
    }, [selectedPeriod, stats.serverTime]);

    const baseCards = [
        { id: 'revenue', title: displayLabel, value: isFuture ? "$0" : `$${displayTotal?.toLocaleString()}`, icon: <DollarSign size={24} />, color: "bg-blue-600", desc: isFuture ? "Not reached still" : isCurrentPeriod ? "Last 24 hours" : displayTotal === 0 ? "No transactions recorded" : `Income for ${selectedPeriod?.name || 'Selected'}`, active: !!selectedPeriod, isWarning: isFuture || (!isCurrentPeriod && displayTotal === 0) },
        { id: 'today', title: "Today", value: `$${stats.today?.toLocaleString()}`, icon: <TrendingUp size={24} />, color: "bg-green-600", desc: "Since 12:00 AM" },
        { id: 'month', title: "This Month", value: `$${stats.month?.toLocaleString()}`, icon: <Calendar size={24} />, color: "bg-purple-600", desc: "Current month" },
        { id: 'pending', title: balanceLabel, value: isFuture ? "$0" : `$${displayBalance?.toLocaleString()}`, icon: <CreditCard size={24} />, color: "bg-red-600", desc: isFuture ? "Not reached still" : displayBalance === 0 ? "No pending records" : "Uncollected balance", active: !!selectedPeriod, isWarning: isFuture || (!isCurrentPeriod && displayBalance === 0) },
    ];

    // Show 4 cards if it's the current/default view, otherwise show 2
    const showAllCards = !selectedPeriod || isCurrentPeriod;
    const cards = showAllCards
        ? baseCards
        : baseCards.filter(c => c.id === 'revenue' || c.id === 'pending');

    const gridCols = showAllCards ? "md:grid-cols-2 lg:grid-cols-4" : "md:grid-cols-2 lg:grid-cols-2 max-w-4xl mx-auto";

    return (
        <div className="p-4 md:p-8 min-h-screen bg-background dark:bg-gray-900 text-text dark:text-white transition-colors duration-300">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
                <div>
                    <h1 className="text-3xl md:text-4xl font-black tracking-tight">Financial Hub</h1>
                    <p className="text-gray-500 mt-1 uppercase text-[10px] font-black tracking-widest bg-gray-100 dark:bg-gray-800 px-3 py-1 rounded-full inline-block">Interactive Analytics Core</p>
                </div>
                <div className="flex flex-wrap gap-2 bg-gray-100 dark:bg-gray-800 p-1 rounded-xl border dark:border-gray-700">
                    <button onClick={() => { setViewType('weekly'); setCurrentPage(1); }} className={`flex-1 md:flex-none px-4 py-2 rounded-lg text-xs font-bold transition-all ${viewType === 'weekly' ? 'bg-white dark:bg-gray-700 shadow-sm text-primary' : 'text-gray-500 hover:text-primary'}`}>Weekly</button>
                    <button onClick={() => { setViewType('monthly'); setCurrentPage(1); }} className={`flex-1 md:flex-none px-4 py-2 rounded-lg text-xs font-bold transition-all ${viewType === 'monthly' ? 'bg-white dark:bg-gray-700 shadow-sm text-primary' : 'text-gray-500 hover:text-primary'}`}>Monthly</button>
                    <button onClick={() => { setViewType('yearly'); setCurrentPage(1); }} className={`flex-1 md:flex-none px-4 py-2 rounded-lg text-xs font-bold transition-all ${viewType === 'yearly' ? 'bg-white dark:bg-gray-700 shadow-sm text-primary' : 'text-gray-500 hover:text-primary'}`}>Yearly</button>
                </div>
            </div>

            {/* Stats Grid */}
            <div className={`grid grid-cols-1 ${gridCols} gap-6 mb-8`}>
                {cards.map((card, index) => (
                    <motion.div
                        key={index}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className={`bg-white dark:bg-gray-800 p-6 rounded-3xl shadow-sm border transition-all group relative overflow-hidden ${card.active ? 'ring-2 ring-primary ring-offset-4 dark:ring-offset-gray-900 border-primary' : 'border-gray-100 dark:border-gray-700 hover:shadow-xl'}`}
                    >
                        {card.active && <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-full -mr-12 -mt-12 animate-pulse" />}
                        <div className="flex justify-between items-start relative z-10">
                            <div>
                                <p className="text-gray-400 dark:text-gray-500 text-[10px] font-black uppercase tracking-[0.2em] flex items-center gap-2">
                                    {card.title}
                                    {card.isWarning && (
                                        <span className="bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-500 text-[7px] px-1.5 py-0.5 rounded-full border border-amber-200 dark:border-amber-500/30 font-black tracking-tighter">
                                            {isFuture ? "NOT REACHED" : "EMPTY"}
                                        </span>
                                    )}
                                </p>
                                <h3 className={`text-3xl font-black mt-2 transition-colors ${card.active ? 'text-white' : 'text-gray-900 dark:text-white group-hover:text-primary transition-colors'}`}>{loading ? '...' : card.value}</h3>
                                {card.isWarning ? (
                                    <p className="text-[10px] text-amber-500 mt-1 font-black flex items-center gap-1.5 uppercase transition-all">
                                        <AlertCircle size={10} className={isFuture ? "animate-bounce" : "animate-pulse"} />
                                        {isFuture ? "Not reached still" : "No records still"}
                                    </p>
                                ) : (
                                    <p className="text-[10px] text-gray-400 mt-1 italic">{loading ? 'Validating...' : card.desc}</p>
                                )}
                            </div>
                            <div className={`p-4 rounded-2xl text-white ${card.color} shadow-lg shadow-current/30 group-hover:rotate-12 transition-all`}>
                                {card.icon}
                            </div>
                        </div>
                    </motion.div>
                ))}
            </div>

            {/* Revenue Chart Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
                <div className="lg:col-span-2 bg-white dark:bg-gray-800 p-8 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm">
                    <div className="flex justify-between items-center mb-8">
                        <h2 className="text-xl font-extrabold flex items-center gap-2">
                            <TrendingUp className="text-green-500" size={20} />
                            Revenue Statistics
                        </h2>
                        {selectedPeriod && (
                            <button onClick={() => setSelectedPeriod(null)} className="text-[10px] bg-red-50 dark:bg-red-900/20 text-red-500 px-4 py-2 rounded-full font-black uppercase hover:bg-red-500 hover:text-white transition-all shadow-sm">Reset Drill-down</button>
                        )}
                    </div>

                    <div className="overflow-x-auto pb-4 scrollbar-hide">
                        <div className="flex items-end justify-between h-48 gap-2 min-w-[500px] relative">
                            {(viewType === 'weekly' ? getWeeklyData() : viewType === 'monthly' ? getMonthlyData() : getYearlyData()).map((item, i) => {
                                const data = (viewType === 'weekly' ? getWeeklyData() : viewType === 'monthly' ? getMonthlyData() : getYearlyData());
                                const max = Math.max(...data.map(d => d.total)) || 1;
                                const height = (item.total / max) * 100;
                                const isActive = selectedPeriod?.name === item.name;

                                // Check if this is the "Current" period (Today/This Month)
                                const now = stats.serverTime ? new Date(stats.serverTime) : new Date();
                                const isTodayOrThisMonth = (viewType === 'weekly' && item.name === getActiveSomaliDay(stats.serverTime))
                                    || (viewType === 'monthly' && item.monthIndex === now.getMonth() + 1);

                                return (
                                    <div key={i} className="flex-1 flex flex-col items-center group cursor-pointer relative" onClick={() => setSelectedPeriod(item)}>
                                        {/* Full Column Selection Background */}
                                        {isActive && (
                                            <motion.div
                                                layoutId="columnHighlight"
                                                className="absolute inset-x-0 -top-6 bottom-[-15px] bg-primary/10 dark:bg-primary/20 rounded-3xl -z-10 border border-primary/30 shadow-[0_0_40px_rgba(59,130,246,0.1)]"
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                transition={{ duration: 0.2 }}
                                            />
                                        )}

                                        <div className="relative w-full flex justify-center items-end h-[160px] pb-2">
                                            {/* Ultra-Bright Hover Backdrop */}
                                            <div className="absolute inset-x-0 bottom-0 top-0 bg-transparent group-hover:bg-cyan-500/10 rounded-2xl transition-all duration-300 -z-10" />

                                            <motion.div
                                                initial={{ height: 0 }}
                                                animate={{ height: `${height}%` }}
                                                whileHover={{ scaleX: 1.1, translateY: -5 }}
                                                className={`w-full max-w-[35px] rounded-t-xl transition-all duration-300 ${isActive ? 'bg-primary shadow-[0_0_40px_rgba(59,130,246,0.6)] scale-x-110' : isTodayOrThisMonth ? 'bg-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.4)]' : item.total > 0 ? 'bg-primary/20 hover:bg-primary/40' : 'bg-gray-100 dark:bg-gray-700 group-hover:bg-gray-200 dark:group-hover:bg-gray-600'}`}
                                            />

                                            {/* Tooltip */}
                                            <div className="absolute -top-12 bg-gray-900 text-white text-[10px] py-2 px-3 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity z-20 pointer-events-none shadow-xl border border-white/10 whitespace-nowrap">
                                                <p className="font-black text-primary uppercase text-[8px] mb-1">{item.name}</p>
                                                <p className="font-bold">Total: ${item.total.toLocaleString()}</p>
                                                <p className="text-red-400">Due: ${item.balance?.toLocaleString()}</p>
                                            </div>
                                        </div>
                                        <div className={`mt-4 px-4 py-2 rounded-xl transition-all duration-300 ${isActive ? 'bg-blue-600 scale-110 shadow-[0_0_20px_rgba(37,99,235,0.4)] border-blue-400' : 'group-hover:bg-cyan-500/20 group-hover:scale-105 shadow-sm hover:shadow-md border border-transparent group-hover:border-cyan-500/30'}`}>
                                            <p className={`text-[13px] font-[900] uppercase tracking-tighter transition-all ${isActive ? 'text-white' : isTodayOrThisMonth ? 'text-emerald-500' : 'text-gray-900 dark:text-gray-100 group-hover:text-cyan-400 dark:group-hover:text-cyan-300'}`}>
                                                {item.name}
                                            </p>
                                            {isActive ? (
                                                <div className="mt-1 flex justify-center items-center gap-1">
                                                    <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                                                    <span className="text-[8px] font-black text-white uppercase tracking-tighter">Selected</span>
                                                </div>
                                            ) : isTodayOrThisMonth && (
                                                <div className="mt-1.5 flex justify-center gap-1 items-center">
                                                    <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping" />
                                                    <span className="text-[8px] font-black text-emerald-500 uppercase tracking-tighter">Live</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                <div className="bg-gradient-to-br from-gray-900 via-gray-800 to-black p-8 rounded-3xl text-white shadow-2xl relative overflow-hidden group">
                    <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-primary/10 blur-[80px] rounded-full" />
                    <div className="relative z-10">
                        <h3 className="text-xl font-black mb-1">Queue Health</h3>
                        <p className="text-[10px] text-gray-500 uppercase font-bold tracking-[0.3em] mb-8">Live Operating Metrics</p>

                        <div className="space-y-8">
                            <div className="bg-white/5 p-6 rounded-[2rem] border border-white/10">
                                <div className="flex justify-between items-center mb-4">
                                    <div className="flex flex-col">
                                        <span className="text-gray-500 text-[10px] font-bold uppercase">Success Rate</span>
                                        <span className="text-2xl font-black">{stats.deliveredCount && stats.customerCount ? Math.round((stats.deliveredCount / stats.customerCount) * 100) : 0}%</span>
                                    </div>
                                    <TrendingUp className="text-primary" size={24} />
                                </div>
                                <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                                    <motion.div
                                        initial={{ width: 0 }}
                                        animate={{ width: `${(stats.deliveredCount / stats.customerCount) * 100}%` }}
                                        className="h-full bg-gradient-to-r from-primary to-blue-400 rounded-full shadow-[0_0_15px_#3b82f6]"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="bg-white/5 p-5 rounded-3xl border border-white/5 hover:bg-white/10 transition-all cursor-default">
                                    <p className="text-gray-500 text-[9px] uppercase font-black">Clients</p>
                                    <h4 className="text-3xl font-black mt-1">{stats.customerCount || 0}</h4>
                                </div>
                                <div className="bg-white/5 p-5 rounded-3xl border border-white/5 hover:bg-white/10 transition-all cursor-default text-primary">
                                    <p className="text-gray-500 text-[9px] uppercase font-black italic">Active</p>
                                    <h4 className="text-3xl font-black mt-1">{stats.customerCount - stats.deliveredCount || 0}</h4>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-[2rem] md:rounded-[3rem] shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
                <div className="p-4 md:p-8 border-b dark:border-gray-700 flex flex-col md:flex-row md:justify-between md:items-center gap-4 bg-gray-50/30 dark:bg-gray-900/10">
                    <div>
                        <h2 className="text-2xl font-black tracking-tight flex items-center gap-3">
                            Transaction Journal
                            {selectedPeriod && <span className="text-[10px] bg-primary/10 text-primary px-3 py-1 rounded-full uppercase italic">Refined View</span>}
                        </h2>
                        <p className="text-xs text-gray-400 mt-1 uppercase font-bold tracking-widest">{isFuture ? `Waiting for ${selectedPeriod.name} transactions` : `Displaying ${selectedPeriod ? selectedPeriod.name : 'Full History'}`}</p>
                    </div>
                    {selectedPeriod && !isFuture && (
                        <div className="flex items-center gap-2 bg-primary/5 px-4 py-2 rounded-2xl border border-primary/10">
                            <motion.span animate={{ scale: [1, 1.2, 1] }} transition={{ repeat: Infinity, duration: 2 }} className="w-2.5 h-2.5 bg-primary rounded-full" />
                            <span className="text-[10px] font-black uppercase text-primary">Drill-down active</span>
                        </div>
                    )}
                </div>
                <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-gray-50/50 dark:bg-gray-800/40 text-gray-500 text-[10px] font-black uppercase tracking-[0.25em] border-b dark:border-gray-700">
                            <tr>
                                <th className="p-8">Post Date</th>
                                <th className="p-8">Customer Entitiy</th>
                                <th className="p-8">Total Inflow</th>
                                <th className="p-8">Liability</th>
                                <th className="p-8">Ledger</th>
                                <th className="p-8">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                            {paginatedPayments.map((payment) => (
                                <tr key={payment._id} className="group hover:bg-primary/[0.02] transition-all">
                                    <td className="p-8">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 flex items-center justify-center bg-gray-100 dark:bg-gray-700 rounded-2xl group-hover:bg-primary group-hover:text-white transition-all transform group-hover:rotate-6">
                                                <Calendar size={18} />
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="text-sm font-black dark:text-gray-200">{new Date(payment.payment_date || payment.createdAt).toLocaleDateString()}</span>
                                                <span className="text-[9px] text-gray-400 font-bold uppercase italic tracking-wider">{new Date(payment.payment_date || payment.createdAt).toLocaleDateString(undefined, { weekday: 'long' })}</span>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="p-8">
                                        <div className="font-black text-sm group-hover:text-primary transition-colors text-gray-700 dark:text-gray-300">
                                            {payment.order_id?.customer_id?.full_name || 'Anonymous User'}
                                        </div>
                                        <div className="text-[9px] text-gray-400 font-bold uppercase mt-1 tracking-widest bg-gray-100 dark:bg-gray-700/50 px-2 py-0.5 rounded inline-block">
                                            ID: {payment.order_id?._id?.slice(-8).toUpperCase()}
                                        </div>
                                    </td>
                                    <td className="p-8">
                                        <div className="text-emerald-500 font-black text-xl italic tracking-tighter">
                                            +${payment.history?.reduce((sum, h) => sum + h.amount, 0).toLocaleString()}
                                        </div>
                                    </td>
                                    <td className="p-8">
                                        <div className={`text-sm font-black flex items-center gap-1.5 ${payment.remaining_amount > 0 ? 'text-red-500' : 'text-gray-300'}`}>
                                            ${payment.remaining_amount.toLocaleString()}
                                            {payment.remaining_amount > 0 && <motion.div animate={{ rotate: [0, 10, -10, 0] }} transition={{ repeat: Infinity, duration: 4 }}><AlertCircle size={14} /></motion.div>}
                                        </div>
                                    </td>
                                    <td className="p-8">
                                        <div className="flex flex-col gap-2 min-w-[160px]">
                                            {payment.history?.map((h, i) => (
                                                <div key={i} className="flex justify-between items-center text-[10px] bg-gray-50 dark:bg-gray-900/50 px-4 py-2.5 rounded-2xl border border-gray-100 dark:border-gray-700 group-hover:border-primary/20 transition-all shadow-sm">
                                                    <span className="text-gray-400 font-bold uppercase">{new Date(h.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}</span>
                                                    <span className="font-black dark:text-gray-300">${h.amount.toLocaleString()}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </td>
                                    <td className="p-8">
                                        <div className="flex items-center">
                                            {payment.remaining_amount <= 0 ? (
                                                <div className="flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-500 px-5 py-2.5 rounded-2xl border border-emerald-100 dark:border-emerald-500/20 font-black text-[10px] uppercase tracking-wider relative group/badge overflow-hidden">
                                                    <div className="flex flex-col -space-y-1">
                                                        <div className="w-2.5 h-1.5 bg-emerald-200 dark:bg-emerald-500/30 rounded-t-full" />
                                                        <div className="w-2.5 h-1.5 bg-emerald-100 dark:bg-emerald-500/20 rounded-b-full" />
                                                    </div>
                                                    PAID OUT
                                                    <div className="absolute inset-0 bg-emerald-500/5 translate-x-[-100%] group-hover/badge:translate-x-[100%] transition-transform duration-700" />
                                                </div>
                                            ) : (
                                                <div className="flex items-center gap-2 bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-500 px-5 py-2.5 rounded-2xl border border-amber-100 dark:border-amber-500/20 font-black text-[10px] uppercase tracking-wider">
                                                    <CreditCard size={12} className="opacity-70" />
                                                    PARTIAL
                                                </div>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Mobile Card View */}
                <div className="md:hidden divide-y divide-gray-100 dark:divide-gray-700">
                    {paginatedPayments.map((payment) => (
                        <div key={payment._id} className="p-6 space-y-4">
                            <div className="flex justify-between items-start">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 flex items-center justify-center bg-gray-100 dark:bg-gray-700 rounded-xl text-primary font-bold">
                                        <Calendar size={18} />
                                    </div>
                                    <div>
                                        <span className="text-sm font-black dark:text-white block">{new Date(payment.payment_date || payment.createdAt).toLocaleDateString()}</span>
                                        <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">{new Date(payment.payment_date || payment.createdAt).toLocaleDateString(undefined, { weekday: 'short' })}</span>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Inflow</p>
                                    <p className="text-lg font-black text-emerald-500 italic tracking-tighter">+${payment.history?.reduce((sum, h) => sum + h.amount, 0).toLocaleString()}</p>
                                </div>
                            </div>

                            <div className="bg-gray-50/50 dark:bg-gray-900/50 p-4 rounded-2xl border dark:border-gray-700">
                                <h4 className="text-sm font-black text-gray-900 dark:text-white mb-1">{payment.order_id?.customer_id?.full_name || 'Anonymous User'}</h4>
                                <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-widest">
                                    <span className="text-gray-400 italic">Order: #{payment.order_id?._id?.slice(-6).toUpperCase()}</span>
                                    {payment.remaining_amount <= 0 ? (
                                        <span className="text-emerald-500">Full Payment</span>
                                    ) : (
                                        <span className="text-amber-500">Partial: ${payment.remaining_amount.toLocaleString()} Due</span>
                                    )}
                                </div>
                            </div>

                            <div className="space-y-2">
                                <p className="text-[9px] text-gray-400 font-black uppercase tracking-widest">Ledger History</p>
                                <div className="grid grid-cols-2 gap-2">
                                    {payment.history?.map((h, i) => (
                                        <div key={i} className="flex justify-between items-center text-[9px] bg-white dark:bg-gray-800 px-3 py-2 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm">
                                            <span className="text-gray-400 font-bold">{new Date(h.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}</span>
                                            <span className="font-black dark:text-gray-300 text-primary">${h.amount.toLocaleString()}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {filteredPayments.length === 0 && (
                    <div className="p-32 text-center">
                        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
                            <div className="w-24 h-24 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-6 text-gray-300 dark:text-gray-600">
                                <Search size={40} />
                            </div>
                            <h3 className="text-xl font-black text-gray-400 mb-2 uppercase tracking-tight">{isFuture ? 'Future Period Core' : 'Empty Journal'}</h3>
                            <p className="text-gray-500 max-w-sm mx-auto text-sm leading-relaxed">
                                {isFuture
                                    ? `This timeframe is currently outside the operating scope. Records will automatically populate once transactions are initialized in ${selectedPeriod.name}.`
                                    : 'No transactions were found within this specific coordinate. Adjust your filters to explore other logs.'}
                            </p>
                            <button onClick={() => setSelectedPeriod(null)} className="mt-8 bg-gray-900 dark:bg-white text-white dark:text-gray-900 px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:scale-105 transition-all shadow-xl">Restore Primary Logs</button>
                        </motion.div>
                    </div>
                )}

                {/* Pagination Controls */}
                {totalPages > 1 && (
                    <div className="p-8 border-t dark:border-gray-700 flex items-center justify-between bg-gray-50/10 dark:bg-gray-900/10">
                        <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                            Showing <span className="text-gray-900 dark:text-white">{(currentPage - 1) * itemsPerPage + 1}</span> to <span className="text-gray-900 dark:text-white">{Math.min(currentPage * itemsPerPage, filteredPayments.length)}</span> of <span className="text-gray-900 dark:text-white">{filteredPayments.length}</span> records
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                disabled={currentPage === 1}
                                className={`px-4 py-2 text-[10px] font-black uppercase tracking-widest rounded-xl border transition-all ${currentPage === 1 ? 'opacity-50 cursor-not-allowed' : 'bg-white dark:bg-gray-700 hover:bg-primary hover:text-white border-gray-100 dark:border-gray-600'}`}
                            >
                                Previous
                            </button>
                            <div className="flex items-center px-4 bg-white dark:bg-gray-700 rounded-xl border border-gray-100 dark:border-gray-600">
                                <span className="text-[10px] font-black">{currentPage} / {totalPages}</span>
                            </div>
                            <button
                                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                disabled={currentPage === totalPages}
                                className={`px-4 py-2 text-[10px] font-black uppercase tracking-widest rounded-xl border transition-all ${currentPage === totalPages ? 'opacity-50 cursor-not-allowed' : 'bg-white dark:bg-gray-700 hover:bg-primary hover:text-white border-gray-100 dark:border-gray-600'}`}
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div >
    );
};

export default Payments;
