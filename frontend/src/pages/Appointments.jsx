import { useState, useEffect } from 'react';
import api from '../api/axios';
import { Calendar, Clock, Plus, User, CheckCircle, PackageCheck, Eye, Edit, Trash2, X, Users, History as HistoryIcon, Search, Bell } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Swal from 'sweetalert2';

const CountdownTimer = ({ dateStr, timeStr }) => {
    const [timeLeft, setTimeLeft] = useState(null);

    useEffect(() => {
        if (!dateStr || !timeStr) return;

        const calculateTimeLeft = () => {
            // Parse appointment date/time as local Somalia time
            const [year, month, day] = dateStr.split('T')[0].split('-');
            const [hours, minutes] = timeStr.split(':');

            // Create date object with local time (Somalia timezone)
            const apptDate = new Date(
                parseInt(year),
                parseInt(month) - 1,
                parseInt(day),
                parseInt(hours),
                parseInt(minutes),
                0
            );

            const now = new Date();
            const diffMs = apptDate - now;
            const isExpired = diffMs < 0;
            const absMs = Math.abs(diffMs);

            const days = Math.floor(absMs / (1000 * 60 * 60 * 24));
            const hoursLeft = Math.floor((absMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutesLeft = Math.floor((absMs % (1000 * 60 * 60)) / (1000 * 60));
            const secondsLeft = Math.floor((absMs % (1000 * 60)) / 1000);

            let text = '';
            if (days > 0) {
                text = `${days}d ${hoursLeft}h ${minutesLeft}m`;
            } else {
                text = `${hoursLeft}h ${minutesLeft}m ${secondsLeft}s`;
            }

            setTimeLeft({
                expired: isExpired,
                text: isExpired ? `Overdue by ${text}` : `Starts in ${text}`
            });
        };

        calculateTimeLeft();
        const timer = setInterval(calculateTimeLeft, 1000);

        return () => clearInterval(timer);
    }, [dateStr, timeStr]);

    if (!timeLeft) return null;

    return (
        <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md w-fit ${timeLeft.expired
            ? 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400 animate-pulse'
            : 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400'
            }`}>
            {timeLeft.text}
        </span>
    );
};

const formatTime12h = (timeStr) => {
    if (!timeStr) return '';
    const [hours, minutes] = timeStr.split(':');
    let h = parseInt(hours);
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12;
    h = h ? h : 12;
    return `${h}:${minutes} ${ampm}`;
};

const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const [year, month, day] = dateStr.split('T')[0].split('-');
    return `${day}/${month}/${year}`;
};

const Appointments = () => {
    const [appointments, setAppointments] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [orders, setOrders] = useState([]); // Add orders state
    const [showModal, setShowModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [selectedAppt, setSelectedAppt] = useState(null);
    const [isEditing, setIsEditing] = useState(false);
    const [historyFilter, setHistoryFilter] = useState('week');
    const [historyPage, setHistoryPage] = useState(1);
    const [searchTerm, setSearchTerm] = useState('');
    const historyItemsPerPage = 10;

    // Time Picker State
    const [timeParts, setTimeParts] = useState({ hour: '12', minute: '00', period: 'PM' });

    const [formData, setFormData] = useState({
        customer_id: '',
        order_id: '',
        date: '',
        time: '',
        description: ''
    });

    useEffect(() => {
        fetchAppointments();
        fetchCustomers();
        fetchOrders(); // Fetch orders
    }, []);

    const fetchAppointments = async () => {
        try {
            const { data } = await api.get('/appointments');
            setAppointments(data);
        } catch (error) {
            console.error('Error fetching appointments:', error);
        }
    };

    const fetchCustomers = async () => {
        try {
            const { data } = await api.get('/customers');
            setCustomers(data);
        } catch (error) {
            console.error('Error fetching customers:', error);
        }
    };

    const fetchOrders = async () => {
        try {
            const { data } = await api.get('/orders');
            setOrders(data);
        } catch (error) {
            console.error('Error fetching orders:', error);
        }
    };

    const handleProcessAppointment = async (appt) => {
        console.log('[DEBUG] Processing appointment id:', appt._id);

        // Check if appointment time has been reached
        if (appt.date && appt.time) {
            const [year, month, day] = appt.date.split('T')[0].split('-');
            const [hours, minutes] = appt.time.split(':');
            const apptDate = new Date(
                parseInt(year),
                parseInt(month) - 1,
                parseInt(day),
                parseInt(hours),
                parseInt(minutes),
                0
            );
            const now = new Date();

            if (apptDate > now) {
                const timeDiff = apptDate - now;
                const hoursLeft = Math.floor(timeDiff / (1000 * 60 * 60));
                const minutesLeft = Math.floor((timeDiff % (1000 * 60 * 60)) / (1000 * 60));

                const confirmEarly = await Swal.fire({
                    title: 'Schedule Not Reached!',
                    html: `<p>This appointment is scheduled for <strong>${formatTime12h(appt.time)}</strong> (in ${hoursLeft}h ${minutesLeft}m).</p><p>Do you still want to process it now?</p>`,
                    icon: 'warning',
                    showCancelButton: true,
                    confirmButtonColor: '#f59e0b', // Amber/Orange for warning
                    cancelButtonColor: '#ef4444',
                    confirmButtonText: 'Yes, Process Anyway',
                    cancelButtonText: 'Cancel',
                    background: '#18181b',
                    color: '#fff'
                });

                if (!confirmEarly.isConfirmed) return;
            }
        }

        // Show confirmation dialog
        const result = await Swal.fire({
            title: 'Complete Appointment?',
            text: `Are you sure this appointment with ${appt.customer_id?.full_name} is done?`,
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#000',
            cancelButtonColor: '#ef4444',
            confirmButtonText: 'Yes, Complete it!',
            cancelButtonText: 'Cancel',
            background: '#18181b',
            color: '#fff'
        });

        if (!result.isConfirmed) return;

        try {
            // Check if customer has outstanding balance
            if (appt.customer_id?._id) {
                const { data: orders } = await api.get('/orders');
                const customerOrders = orders.filter(o =>
                    (o.customer_id?._id === appt.customer_id._id || o.customer_id === appt.customer_id._id)
                );

                const totalBalance = customerOrders.reduce((sum, order) => {
                    const remaining = (order.total_price || 0) - (order.total_paid || 0);
                    return sum + remaining;
                }, 0);

                if (totalBalance > 0) {
                    await Swal.fire({
                        icon: 'warning',
                        title: 'Outstanding Balance!',
                        html: `<p>Customer <strong>${appt.customer_id?.full_name}</strong> has an outstanding balance of <strong>$${totalBalance.toFixed(2)}</strong>.</p><p>Please clear the balance before completing this appointment.</p>`,
                        confirmButtonColor: '#ef4444',
                        confirmButtonText: 'OK',
                        background: '#18181b',
                        color: '#fff'
                    });
                    return;
                }
            }

            // 1. Mark status as Completed
            const { data } = await api.patch(`/appointments/${appt._id}/status`, { status: 'Completed' });
            console.log('[DEBUG] Status Patch Result:', data);

            // 2. Deliver latest cloth for this customer
            if (appt.customer_id?._id) {
                console.log('[DEBUG] Attempting to deliver orders for customer:', appt.customer_id._id);
                try {
                    const { data: orders } = await api.get('/orders');
                    const customerOrders = orders.filter(o =>
                        (o.customer_id?._id === appt.customer_id._id || o.customer_id === appt.customer_id._id) &&
                        o.status !== 'Delivered'
                    );
                    if (customerOrders.length > 0) {
                        const latestOrder = customerOrders[0];
                        console.log('[DEBUG] Automatically delivering order:', latestOrder._id);
                        await api.patch(`/orders/${latestOrder._id}/status`, { status: 'Delivered' });
                    }
                } catch (err) {
                    console.error('[DEBUG] Background delivery failed:', err);
                }
            }

            Swal.fire({
                icon: 'success',
                title: 'Processed!',
                text: 'Appointment completed and moved to history.',
                timer: 1500,
                showConfirmButton: false,
                background: '#18181b',
                color: '#fff'
            });
            fetchAppointments();
        } catch (error) {
            console.error('[DEBUG] Error processing:', error);
            Swal.fire({ icon: 'error', title: 'Error', text: 'Failed to process action', background: '#18181b', color: '#fff' });
        }
    };

    const handleView = (appt) => {
        setSelectedAppt(appt);
        setShowViewModal(true);
    };

    const handleEdit = (appt) => {
        console.log('[DEBUG] Setting form for Edit mode. Appt:', appt);
        setIsEditing(true);
        setSelectedAppt(appt);

        // Parse existing time to 12h format
        if (appt.time) {
            const [h, m] = appt.time.split(':');
            let hour = parseInt(h);
            const period = hour >= 12 ? 'PM' : 'AM';
            hour = hour % 12;
            hour = hour ? hour : 12;
            setTimeParts({
                hour: hour.toString(),
                minute: m,
                period: period
            });
        }

        setFormData({
            customer_id: appt.customer_id?._id || '',
            date: appt.date.split('T')[0],
            time: appt.time,
            description: appt.description || ''
        });
        setShowModal(true);
    };

    const handleDelete = async (id) => {
        console.log('[DEBUG] Delete requested for id:', id);
        const result = await Swal.fire({
            title: 'Are you sure?',
            text: "You won't be able to revert this!",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#fff',
            cancelButtonColor: '#ef4444',
            confirmButtonText: 'Yes, delete it!',
            background: '#18181b',
            color: '#fff',
            customClass: { confirmButton: 'text-black font-bold px-6 py-2 rounded-lg' }
        });

        if (result.isConfirmed) {
            try {
                console.log('[DEBUG] Sending DELETE for id:', id);
                await api.delete(`/appointments/${id}`);
                console.log('[DEBUG] Delete successful');
                Swal.fire({ icon: 'success', title: 'Deleted!', background: '#18181b', color: '#fff' });
                fetchAppointments();
            } catch (error) {
                console.error('[DEBUG] Delete error:', error);
                Swal.fire({ icon: 'error', title: 'Error', text: 'Failed to delete', background: '#18181b', color: '#fff' });
            }
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Construct 24h time from parts
        let hour = parseInt(timeParts.hour);
        if (timeParts.period === 'PM' && hour !== 12) hour += 12;
        if (timeParts.period === 'AM' && hour === 12) hour = 0;
        const time24 = `${hour.toString().padStart(2, '0')}:${timeParts.minute}`;

        const submissionData = { ...formData, time: time24 };

        console.log('[DEBUG] Form submitted. isEditing:', isEditing, 'Data:', submissionData);
        try {
            if (isEditing) {
                console.log('[DEBUG] Executing PUT for id:', selectedAppt?._id);
                await api.put(`/appointments/${selectedAppt._id}`, submissionData);
                Swal.fire({ icon: 'success', title: 'Updated!', timer: 1500, showConfirmButton: false, background: '#18181b', color: '#fff' });
            } else {
                console.log('[DEBUG] Executing POST for New Appointment');
                await api.post('/appointments', submissionData);
                Swal.fire({ icon: 'success', title: 'Scheduled!', timer: 1500, showConfirmButton: false, background: '#18181b', color: '#fff' });
            }
            setShowModal(false);
            setFormData({ customer_id: '', order_id: '', date: '', time: '', description: '' });
            setIsEditing(false);
            fetchAppointments();
            fetchOrders(); // Refresh orders to ensure status is up to date
        } catch (error) {
            console.error('[DEBUG] Submission error:', error);
            Swal.fire({ icon: 'error', title: 'Error', text: 'Submission failed', background: '#18181b', color: '#fff' });
        }
    };

    // List of Orders that are eligible for appointments
    // 1. Order must not be 'Delivered'
    // 2. Order must either have no active appointment OR be the one being edited
    const eligibleOrders = orders.filter(order => {
        const isDelivered = order.status === 'Delivered';
        if (isDelivered) return false;

        // Check if this specific order already has an active (Scheduled) appointment
        const hasActiveAppt = appointments.some(appt =>
            (appt.order_id === order._id || appt.order_id?._id === order._id) &&
            appt.status === 'Scheduled' &&
            (!isEditing || appt._id !== selectedAppt?._id)
        );

        return !hasActiveAppt;
    });

    // Helper to get customer for an order
    const getCustomerForOrder = (order) => {
        if (!order.customer_id) return null;
        if (typeof order.customer_id === 'object') return order.customer_id;
        return customers.find(c => c._id === order.customer_id);
    };

    const activeAppts = appointments.filter(a => {
        const matchesSearch = searchTerm === '' ||
            (a.customer_id?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                a.customer_id?.phone?.includes(searchTerm));
        return a.status === 'Scheduled' && matchesSearch;
    });

    const historyAppts = appointments.filter(a => {
        const matchesSearch = searchTerm === '' ||
            (a.customer_id?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                a.customer_id?.phone?.includes(searchTerm));
        return (a.status === 'Completed' || a.status === 'Cancelled') && matchesSearch;
    });

    const filteredHistory = historyAppts.filter(a => {
        const d = new Date(a.date);
        const now = new Date();
        if (historyFilter === 'week') {
            const weekAgo = new Date(now.setDate(now.getDate() - 7));
            return d >= weekAgo;
        } else {
            const monthAgo = new Date(now.setMonth(now.getMonth() - 1));
            return d >= monthAgo;
        }
    });

    const totalHistoryPages = Math.ceil(filteredHistory.length / historyItemsPerPage);
    const paginatedHistory = filteredHistory.slice(
        (historyPage - 1) * historyItemsPerPage,
        historyPage * historyItemsPerPage
    );

    const todayAppts = activeAppts.filter(a => {
        const d = new Date(a.date);
        const now = new Date();
        return d.toDateString() === now.toDateString();
    });

    return (
        <div className="p-4 md:p-8 min-h-screen bg-background dark:bg-gray-900 text-text dark:text-white transition-colors duration-300">
            {/* Today's Alert Banner */}
            <AnimatePresence>
                {todayAppts.length > 0 && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="mb-8"
                    >
                        <div className="bg-gradient-to-r from-red-500 to-amber-500 text-white p-4 rounded-2xl shadow-lg flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="bg-white/20 p-2 rounded-xl animate-bounce">
                                    <Bell size={24} className="text-white" />
                                </div>
                                <div>
                                    <h3 className="font-black text-lg uppercase tracking-tight">Attention Needed</h3>
                                    <p className="font-medium text-white/90 text-sm">You have <span className="font-black text-white underline decoration-wavy">{todayAppts.length} {todayAppts.length === 1 ? 'appointment' : 'appointments'}</span> scheduled for today!</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-[10px] font-black uppercase bg-white/20 px-3 py-1 rounded-lg">High Priority</span>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Header with Stats */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                <div className="flex items-center gap-6">
                    <h1 className="text-3xl font-bold">Appointments</h1>
                </div>
                <div className="flex flex-wrap gap-3 w-full sm:w-auto">
                    <div className="relative flex-1 sm:flex-initial sm:min-w-[300px]">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input
                            type="text"
                            placeholder="Filter active shifts..."
                            className="w-full pl-10 pr-4 py-3 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl shadow-sm outline-none focus:ring-2 focus:ring-primary font-bold transition-all text-sm"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    <button
                        onClick={() => {
                            setIsEditing(false);
                            setFormData({ customer_id: '', date: '', time: '', description: '' });
                            setTimeParts({ hour: '12', minute: '00', period: 'PM' });
                            setShowModal(true);
                        }}
                        className="bg-primary text-white p-4 md:px-6 md:py-2.5 rounded-xl flex items-center justify-center gap-2 hover:bg-black transition-all shadow-lg active:scale-95 font-bold"
                    >
                        <Plus size={20} /> Schedule New
                    </button>
                </div>
            </div>

            {/* Active Schedule Section */}
            <div className="mb-12">
                <div className="flex items-center gap-3 mb-6">
                    <Clock size={22} className="text-primary" />
                    <h2 className="text-xl font-black uppercase tracking-tight">Active Schedule</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {activeAppts.length === 0 ? (
                        <div className="col-span-full py-10 text-center text-gray-400 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border-2 border-dashed border-gray-100 dark:border-gray-800">
                            No active schedules found.
                        </div>
                    ) : (
                        activeAppts.map(appt => (
                            <motion.div
                                key={appt._id}
                                layoutId={appt._id}
                                className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 hover:shadow-md transition-all relative group"
                            >
                                <div className="flex justify-between items-start mb-4">
                                    <div className="flex flex-col gap-1">
                                        <div className="flex items-center gap-2 text-primary font-black uppercase tracking-widest text-[10px]">
                                            <Calendar size={12} />
                                            {formatDate(appt.date)}
                                        </div>
                                        {/* Countdown Badge */}
                                        <CountdownTimer dateStr={appt.date} timeStr={appt.time} />
                                    </div>
                                    <div className="flex gap-1">
                                        <button onClick={() => handleView(appt)} className="p-1.5 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors"><Eye size={16} /></button>
                                        <button onClick={() => handleEdit(appt)} className="p-1.5 text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/30 rounded-lg transition-colors"><Edit size={16} /></button>
                                        <button onClick={() => handleDelete(appt._id)} className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"><Trash2 size={16} /></button>
                                    </div>
                                </div>

                                <div className="flex items-center gap-3 mb-4">
                                    <div className="w-12 h-12 bg-gray-100 dark:bg-gray-700 rounded-xl flex items-center justify-center text-black dark:text-white font-black text-xl">
                                        <Clock size={20} className="text-primary" />
                                    </div>
                                    <div>
                                        <span className="block font-black text-xl md:text-2xl leading-none">{formatTime12h(appt.time)}</span>
                                        <span className="text-sm font-bold text-gray-800 dark:text-gray-100 mt-1 block">
                                            {appt.customer_id?.full_name || 'Deleted User'}
                                        </span>
                                        {appt.order_id && (
                                            <span className="text-[10px] font-bold text-primary dark:text-accent uppercase tracking-wider block mt-0.5">
                                                {appt.order_id.cloth_type} (#{appt.order_id._id?.slice(-4) || appt.order_id.toString().slice(-4)})
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <p className="text-xs text-gray-500 dark:text-gray-400 mb-6 line-clamp-2 italic">
                                    {appt.description || 'Quick fitting/delivery session.'}
                                </p>

                                <div className="grid grid-cols-1 gap-2">
                                    <button
                                        onClick={() => handleProcessAppointment(appt)}
                                        className="bg-primary hover:bg-black text-white font-black py-3 rounded-xl flex items-center justify-center gap-2 transition-all shadow-md active:scale-95 text-[10px] uppercase tracking-wider"
                                    >
                                        <CheckCircle size={16} /> Process
                                    </button>
                                </div>
                            </motion.div>
                        ))
                    )}
                </div>
            </div>

            {/* History Section */}
            <div className="pt-8 border-t border-gray-100 dark:border-gray-800">
                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-6">
                    <div className="flex items-center gap-3">
                        <HistoryIcon size={22} className="text-gray-400" />
                        <h2 className="text-xl font-black uppercase tracking-tight text-gray-400">Past History</h2>
                    </div>
                    <div className="flex bg-white dark:bg-gray-800 p-1 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm self-start sm:self-auto">
                        <button
                            onClick={() => { setHistoryFilter('week'); setHistoryPage(1); }}
                            className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${historyFilter === 'week' ? 'bg-primary text-white shadow-md' : 'text-gray-400 hover:text-black dark:hover:text-white'}`}
                        >
                            Last Week
                        </button>
                        <button
                            onClick={() => { setHistoryFilter('month'); setHistoryPage(1); }}
                            className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${historyFilter === 'month' ? 'bg-primary text-white shadow-md' : 'text-gray-400 hover:text-black dark:hover:text-white'}`}
                        >
                            Last Month
                        </button>
                    </div>
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm">
                    <table className="w-full text-left min-w-[600px]">
                        <thead>
                            <tr className="bg-gray-50 dark:bg-gray-900 border-b border-gray-100 dark:border-gray-700">
                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-gray-400">Date</th>
                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-gray-400">Customer</th>
                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-gray-400">Time</th>
                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-gray-400 text-center">Status</th>
                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-gray-400 text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
                            {paginatedHistory.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="py-10 text-center text-gray-400 font-bold uppercase tracking-widest text-xs">No records found</td>
                                </tr>
                            ) : (
                                paginatedHistory.map(appt => (
                                    <tr key={appt._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors group">
                                        <td className="px-6 py-4 font-bold text-sm">{formatDate(appt.date)}</td>
                                        <td className="px-6 py-4 font-black text-sm">{appt.customer_id?.full_name || 'Deleted'}</td>
                                        <td className="px-6 py-4 font-bold text-sm text-gray-500">{formatTime12h(appt.time)}</td>
                                        <td className="px-6 py-4 text-center">
                                            <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${appt.status === 'Completed' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                                {appt.status}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <button onClick={() => handleView(appt)} className="p-2 text-gray-400 hover:text-primary transition-colors">
                                                <Eye size={18} />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Mobile Card View */}
                <div className="md:hidden space-y-4">
                    {paginatedHistory.length === 0 ? (
                        <div className="py-10 text-center text-gray-400 font-bold uppercase tracking-widest text-xs bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700">No records found</div>
                    ) : (
                        paginatedHistory.map(appt => (
                            <div key={appt._id} className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm space-y-3">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <p className="text-[10px] font-black text-primary uppercase tracking-wider">{formatDate(appt.date)}</p>
                                        <h4 className="font-black text-gray-900 dark:text-white mt-1">{appt.customer_id?.full_name || 'Deleted'}</h4>
                                    </div>
                                    <span className={`px-2 py-0.5 rounded-lg text-[9px] font-black uppercase border ${appt.status === 'Completed' ? 'bg-green-50 text-green-600 border-green-100 dark:bg-green-900/20 dark:border-green-800' : 'bg-red-50 text-red-600 border-red-100 dark:bg-red-900/20 dark:border-red-800'}`}>
                                        {appt.status}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center bg-gray-50 dark:bg-gray-900/50 p-3 rounded-xl">
                                    <div className="flex items-center gap-2 text-gray-500 font-bold text-xs uppercase">
                                        <Clock size={14} /> {formatTime12h(appt.time)}
                                    </div>
                                    <button onClick={() => handleView(appt)} className="text-primary font-black uppercase text-[10px] flex items-center gap-1">
                                        <Eye size={14} /> Details
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {/* Pagination Controls */}
                {totalHistoryPages > 1 && (
                    <div className="mt-4 flex items-center justify-between bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm">
                        <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                            Showing <span className="text-gray-900 dark:text-white">{(historyPage - 1) * historyItemsPerPage + 1}</span> to <span className="text-gray-900 dark:text-white">{Math.min(historyPage * historyItemsPerPage, filteredHistory.length)}</span> of <span className="text-gray-900 dark:text-white">{filteredHistory.length}</span> records
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={() => setHistoryPage(p => Math.max(1, p - 1))}
                                disabled={historyPage === 1}
                                className={`px-4 py-2 text-[10px] font-black uppercase tracking-widest rounded-xl border transition-all ${historyPage === 1 ? 'opacity-50 cursor-not-allowed' : 'hover:bg-primary hover:text-white'}`}
                            >
                                Previous
                            </button>
                            <div className="flex items-center px-4 bg-gray-50 dark:bg-gray-700 rounded-xl border border-gray-100 dark:border-gray-600">
                                <span className="text-[10px] font-black">{historyPage} / {totalHistoryPages}</span>
                            </div>
                            <button
                                onClick={() => setHistoryPage(p => Math.min(totalHistoryPages, p + 1))}
                                disabled={historyPage === totalHistoryPages}
                                className={`px-4 py-2 text-[10px] font-black uppercase tracking-widest rounded-xl border transition-all ${historyPage === totalHistoryPages ? 'opacity-50 cursor-not-allowed' : 'hover:bg-primary hover:text-white'}`}
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Form Modal (Create/Edit) */}
            <AnimatePresence>
                {showModal && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center sm:p-4 bg-black/50 backdrop-blur-sm overflow-y-auto">
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="bg-white dark:bg-gray-800 w-full sm:max-w-md p-6 sm:p-8 rounded-none sm:rounded-3xl shadow-2xl border border-gray-100 dark:border-gray-700 min-h-screen sm:min-h-0"
                        >
                            <div className="flex justify-between items-center mb-6">
                                <h2 className="text-2xl font-black tracking-tight">{isEditing ? 'Modify Shift' : 'New Shift'}</h2>
                                <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-black dark:hover:text-white transition-colors">
                                    <X size={24} />
                                </button>
                            </div>
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">Customer</label>
                                    <select
                                        className="w-full p-3 bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-primary font-bold transition-all"
                                        value={formData.order_id || formData.customer_id}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            // Find if it's an order_id or customer_id
                                            const selectedOrder = orders.find(o => o._id === val);
                                            if (selectedOrder) {
                                                const cust = getCustomerForOrder(selectedOrder);
                                                setFormData({ ...formData, order_id: val, customer_id: cust?._id });
                                            } else {
                                                setFormData({ ...formData, customer_id: val, order_id: '' });
                                            }
                                        }}
                                        required
                                    >
                                        <option value="">Select Order / Customer</option>
                                        {isEditing ? (
                                            customers.map(c => <option key={c._id} value={c._id}>{c.full_name}</option>)
                                        ) : (
                                            eligibleOrders.map((order) => {
                                                const cust = getCustomerForOrder(order);
                                                return (
                                                    <option key={order._id} value={order._id}>
                                                        {cust?.full_name || 'Unknown'} - {order.cloth_type} (#{order._id.slice(-4)})
                                                    </option>
                                                );
                                            })
                                        )}
                                    </select>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">Date</label>
                                        <input
                                            type="date"
                                            className="w-full p-3 bg-gray-50 dark:bg-gray-700 border border-gray-100 dark:border-gray-600 rounded-xl outline-none focus:ring-2 focus:ring-primary transition-all font-medium"
                                            value={formData.date}
                                            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">Time</label>
                                        <div className="flex gap-2">
                                            {/* Hour */}
                                            <select
                                                className="w-full p-3 bg-gray-50 dark:bg-gray-700 border border-gray-100 dark:border-gray-600 rounded-xl outline-none focus:ring-2 focus:ring-primary transition-all font-medium appearance-none text-center"
                                                value={timeParts.hour}
                                                onChange={(e) => setTimeParts({ ...timeParts, hour: e.target.value })}
                                            >
                                                {Array.from({ length: 12 }, (_, i) => i + 1).map(h => (
                                                    <option key={h} value={h}>{h}</option>
                                                ))}
                                            </select>
                                            {/* Minute */}
                                            <select
                                                className="w-full p-3 bg-gray-50 dark:bg-gray-700 border border-gray-100 dark:border-gray-600 rounded-xl outline-none focus:ring-2 focus:ring-primary transition-all font-medium appearance-none text-center"
                                                value={timeParts.minute}
                                                onChange={(e) => setTimeParts({ ...timeParts, minute: e.target.value })}
                                            >
                                                {['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'].map(m => (
                                                    <option key={m} value={m}>{m}</option>
                                                ))}
                                            </select>
                                            {/* Period */}
                                            <select
                                                className="w-full p-3 bg-gray-50 dark:bg-gray-700 border border-gray-100 dark:border-gray-600 rounded-xl outline-none focus:ring-2 focus:ring-primary transition-all font-medium appearance-none text-center"
                                                value={timeParts.period}
                                                onChange={(e) => setTimeParts({ ...timeParts, period: e.target.value })}
                                            >
                                                <option value="AM">AM</option>
                                                <option value="PM">PM</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">Session Notes</label>
                                    <textarea
                                        className="w-full p-3 bg-gray-50 dark:bg-gray-700 border border-gray-100 dark:border-gray-600 rounded-xl outline-none focus:ring-2 focus:ring-primary transition-all font-medium"
                                        rows="3"
                                        value={formData.description}
                                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                        placeholder="Special requests or fitting notes..."
                                    ></textarea>
                                </div>
                                <button
                                    type="submit"
                                    className="w-full bg-primary hover:bg-black text-white font-black py-4 rounded-xl transition-all shadow-md active:scale-95"
                                >
                                    {isEditing ? 'Save Update' : 'Store Schedule'}
                                </button>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* View Modal */}
            <AnimatePresence>
                {showViewModal && selectedAppt && (
                    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
                        <motion.div
                            initial={{ y: 20, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            exit={{ y: 20, opacity: 0 }}
                            className="bg-white dark:bg-gray-800 w-full max-w-md p-8 rounded-[2rem] shadow-2xl relative border border-gray-100 dark:border-gray-700"
                        >
                            <button onClick={() => setShowViewModal(false)} className="absolute right-6 top-6 text-gray-400 hover:text-black dark:hover:text-white transition-colors">
                                <X size={28} />
                            </button>

                            <div className="flex items-center gap-4 mb-8">
                                <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center text-primary shadow-sm">
                                    <Calendar size={32} />
                                </div>
                                <div>
                                    <h2 className="text-2xl font-black tracking-tight leading-none text-black dark:text-white">Record Details</h2>
                                    <p className="text-gray-400 font-bold uppercase tracking-widest text-[10px] mt-2">Appointment Overview</p>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <div className="bg-gray-50 dark:bg-gray-900/50 p-4 rounded-xl border border-gray-50 dark:border-gray-800">
                                    <p className="text-gray-400 text-[9px] font-black uppercase tracking-widest mb-1">Customer</p>
                                    <p className="text-lg font-black text-black dark:text-white">{selectedAppt.customer_id?.full_name}</p>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="bg-gray-50 dark:bg-gray-900/50 p-4 rounded-xl border border-gray-50 dark:border-gray-800">
                                        <p className="text-gray-400 text-[9px] font-black uppercase tracking-widest mb-1">Time</p>
                                        <p className="text-lg font-black text-black dark:text-white">{formatTime12h(selectedAppt.time)}</p>
                                    </div>
                                    <div className="bg-gray-50 dark:bg-gray-900/50 p-4 rounded-xl border border-gray-50 dark:border-gray-800">
                                        <p className="text-gray-400 text-[9px] font-black uppercase tracking-widest mb-1">Status</p>
                                        <p className={`text-lg font-black ${selectedAppt.status === 'Completed' ? 'text-green-500' : 'text-primary'}`}>{selectedAppt.status}</p>
                                    </div>
                                </div>
                                <div className="bg-gray-50 dark:bg-gray-900/50 p-4 rounded-xl border border-gray-50 dark:border-gray-800 min-h-[100px]">
                                    <p className="text-gray-400 text-[9px] font-black uppercase tracking-widest mb-1">Notes / Description</p>
                                    <p className="text-gray-600 dark:text-gray-300 text-sm font-medium leading-relaxed">{selectedAppt.description || 'No notes available.'}</p>
                                </div>
                            </div>

                            <div className="mt-8 pt-6 border-t border-gray-100 dark:border-gray-700 flex gap-3">
                                <button
                                    onClick={() => { setShowViewModal(false); handleEdit(selectedAppt); }}
                                    className="flex-1 bg-black dark:bg-white dark:text-black text-white font-black py-4 rounded-xl hover:opacity-80 transition-opacity flex items-center justify-center gap-2 shadow-lg"
                                >
                                    <Edit size={18} /> Edit
                                </button>
                                <button
                                    onClick={() => { setShowViewModal(false); handleDelete(selectedAppt._id); }}
                                    className="w-16 bg-red-500/10 text-red-500 flex items-center justify-center rounded-xl hover:bg-red-500 hover:text-white transition-all border border-red-500/10"
                                >
                                    <Trash2 size={24} />
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default Appointments;
