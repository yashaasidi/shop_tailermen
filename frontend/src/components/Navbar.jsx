import { useState, useEffect, useRef, useContext } from 'react';
import useAuth from '../hooks/useAuth';
import { Bell, Calendar, ChevronDown, CheckCircle, Clock, Eye, MessageCircle, Menu } from 'lucide-react';
import api from '../api/axios';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import SidebarContext from '../context/SidebarContext';

const Navbar = () => {
    const { toggleMobileMenu } = useContext(SidebarContext);
    const { user } = useAuth();
    const navigate = useNavigate();
    const [todayAppts, setTodayAppts] = useState([]);
    const [showNotifications, setShowNotifications] = useState(false);
    const [showAlertModal, setShowAlertModal] = useState(false);
    const [dueAppts, setDueAppts] = useState([]);
    const [readyOrders, setReadyOrders] = useState([]);
    const notificationRef = useRef(null);
    const alertedAppts = useRef(new Set());
    const alertedOrders = useRef(new Set());

    useEffect(() => {
        fetchTodayAppointments();

        const handleClickOutside = (event) => {
            if (notificationRef.current && !notificationRef.current.contains(event.target)) {
                setShowNotifications(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);

        // Check immediately on mount
        checkDueAppointments();
        checkReadyOrders();

        // Check for due appointments and ready orders every 30 seconds
        const alertInterval = setInterval(() => {
            checkDueAppointments();
            checkReadyOrders();
            fetchTodayAppointments(); // Also refresh the notification list
        }, 30000); // Changed to 30 seconds for faster response

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            clearInterval(alertInterval);
        };
    }, []);

    const fetchTodayAppointments = async () => {
        try {
            const { data } = await api.get('/appointments');
            const now = new Date();

            const filtered = data.filter(appt => {
                if (appt.status !== 'Scheduled') return false;

                // Show all appointments for today
                const apptDate = new Date(appt.date);
                return apptDate.toDateString() === now.toDateString();
            });

            // Sort: Most overdue first
            filtered.sort((a, b) => new Date(a.date) - new Date(b.date));
            setTodayAppts(filtered);
        } catch (error) {
            console.error('Error fetching appointments for navbar:', error);
        }
    };

    const handleView = async (appt) => {
        const now = new Date();
        // Parse like standard: create date from string, then set time
        // But appt.date is YYYY-MM-DDT... which is UTC if new Date(str). 
        // We want local day match.
        // Actually, let's stick to the manual parsing for the specific TIME comparison 
        // because we need to combine Date part and Time part accurately in local time.
        // The issue with the filter was likely just the day comparison. 
        // For handleView, we need exact HH:mm.

        const [year, month, day] = appt.date.split('T')[0].split('-');
        const [h, m] = appt.time.split(':');
        const apptDate = new Date(
            parseInt(year),
            parseInt(month) - 1,
            parseInt(day),
            parseInt(h),
            parseInt(m),
            0
        );

        const diffMs = apptDate - now;

        // Calculate diff components similar to CountdownTimer
        const absMs = Math.abs(diffMs);
        const diffDays = Math.floor(absMs / (1000 * 60 * 60 * 24));
        const diffHrs = Math.floor((absMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const diffMins = Math.floor((absMs % (1000 * 60 * 60)) / (1000 * 60));

        // Check if schedule is reached
        if (diffMs > 0) {
            // Schedule not reached
            let waitText = '';
            if (diffDays > 0) waitText += `${diffDays}d `;
            if (diffHrs > 0) waitText += `${diffHrs}h `;
            waitText += `${diffMins}m`;

            Swal.fire({
                icon: 'warning',
                title: 'Schedule Not Reached',
                text: `This appointment is scheduled for ${appt.time}. Please wait ${waitText}.`,
                confirmButtonColor: '#d33',
                confirmButtonText: 'OK, I will wait'
            });
        } else {
            // Schedule reached - Show Details
            try {
                // Fetch customer orders
                const res = await api.get('/orders');
                const customerId = appt.customer_id._id || appt.customer_id; // appt.customer_id is populated object

                const customerOrders = res.data.filter(o => {
                    // Check order customer match. o.customer is populated object from aggregate, o.customer_id is ID.
                    const oCustId = o.customer ? o.customer._id : o.customer_id;
                    return oCustId && customerId && oCustId.toString() === customerId.toString();
                });

                const activeOrders = customerOrders.filter(o => o.status !== 'Delivered' && o.status !== 'Cancelled');

                const ordersHtml = activeOrders.length > 0 ? activeOrders.map(o => `
                    <div style="text-align: left; background-color: #f9fafb; padding: 10px; margin-bottom: 8px; border-radius: 8px; border: 1px solid #e5e7eb;">
                        <div style="font-weight: bold; font-size: 14px;">Order #${o._id.slice(-6)}</div>
                        <div style="font-size: 12px; margin-top: 2px;">Type: ${o.cloth_type}</div>
                        <div style="font-size: 12px;">Status: <span style="font-weight: bold; color: ${o.status === 'Ready' ? '#16a34a' : '#d97706'}">${o.status}</span></div>
                        <div style="font-size: 12px;">Paid: $${o.total_paid || 0} / $${o.total_price}</div>
                    </div>
                `).join('') : '<div style="text-align: center; color: #9ca3af; font-style: italic; font-size: 14px; padding: 10px;">No active orders found.</div>';

                Swal.fire({
                    title: '<strong>Customer & Order Details</strong>',
                    html: `
                        <div style="text-align: left; margin-bottom: 16px;">
                            <p style="margin-bottom: 4px;"><strong>Customer:</strong> ${appt.customer_id?.full_name}</p>
                            <p style="margin-bottom: 4px;"><strong>Phone:</strong> ${appt.customer_id?.phone}</p>
                            <p style="margin-bottom: 4px;"><strong>Appt Time:</strong> ${appt.time}</p>
                            <p style="margin-bottom: 4px;"><strong>Note:</strong> ${appt.description || 'N/A'}</p>
                        </div>
                        <div style="border-top: 1px solid #e5e7eb; pt-2">
                            <h4 style="font-weight: bold; margin-bottom: 8px; color: #4f46e5; text-align: left;">Active Orders</h4>
                            <div style="max-height: 200px; overflow-y: auto;">
                                ${ordersHtml}
                            </div>
                        </div>
                    `,
                    showCloseButton: true,
                    showCancelButton: true,
                    focusConfirm: false,
                    confirmButtonText: 'Go to Appointments',
                    cancelButtonText: 'Close',
                    confirmButtonColor: '#3085d6',
                }).then((result) => {
                    if (result.isConfirmed) {
                        navigate('/appointments');
                    }
                });

            } catch (err) {
                console.error("Error fetching details", err);
                Swal.fire('Error', 'Could not fetch customer details', 'error');
            }
        }
    };

    const checkDueAppointments = async () => {
        try {
            const { data } = await api.get('/appointments');
            const now = new Date();
            const dueList = data.filter(appt => {
                if (appt.status !== 'Scheduled') return false;

                // Parse date/time as local Somalia time
                const [year, month, day] = appt.date.split('T')[0].split('-');
                const [h, m] = appt.time.split(':');
                const apptDate = new Date(
                    parseInt(year),
                    parseInt(month) - 1,
                    parseInt(day),
                    parseInt(h),
                    parseInt(m),
                    0
                );

                const diff = apptDate - now;
                return diff > 0 && diff <= 300000 && !alertedAppts.current.has(appt._id);
            });

            if (dueList.length > 0 || readyOrders.length > 0) {
                dueList.forEach(a => alertedAppts.current.add(a._id));
                setDueAppts(dueList);
                setShowAlertModal(true);
                playAlertSound();
            }
        } catch (error) {
            console.error('Error checking due appointments:', error);
        }
    };

    const checkReadyOrders = async () => {
        try {
            const { data } = await api.get('/orders');
            const today = new Date().toISOString().split('T')[0];

            const readyList = data.filter(order => {
                if (order.status !== 'Ready') return false;
                const deliveryDate = order.delivery_date?.split('T')[0];
                return deliveryDate === today && !alertedOrders.current.has(order._id);
            });

            if (readyList.length > 0) {
                readyList.forEach(o => alertedOrders.current.add(o._id));
                setReadyOrders(readyList);
                setShowAlertModal(true);
                playAlertSound();
            }
        } catch (error) {
            console.error('Error checking ready orders:', error);
        }
    };

    const playAlertSound = () => {
        const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBTGH0fPTgjMGHm7A7+OZSA0PVqzn77BdGAg+ltryxnMpBSuBzvLZiTYIGWi77eafTRAMUKfj8LZjHAY4ktfyzHksBSR3x/DdkEAKFF606+uoVRQKRp/g8r5sIQUxh9Hz04IzBh9uwO/jmUgND1as5++wXRgIPpba8sZzKQUrgc7y2Yk2CBlou+3mn00QDFC');
        audio.play().catch(e => console.log('Audio play failed:', e));
    };

    const hasOverdue = todayAppts.some(appt => {
        const [year, month, day] = appt.date.split('T')[0].split('-');
        const [h, m] = appt.time.split(':');
        const apptDate = new Date(
            parseInt(year),
            parseInt(month) - 1,
            parseInt(day),
            parseInt(h),
            parseInt(m),
            0
        );
        return apptDate < new Date();
    });

    return (
        <header className="bg-white dark:bg-gray-800 shadow-sm h-16 flex items-center justify-between px-4 md:px-8 transition-colors duration-300">
            <div className="flex items-center gap-4">
                <button
                    onClick={toggleMobileMenu}
                    className="p-2 text-gray-500 hover:text-primary md:hidden rounded-lg hover:bg-gray-100 transition-all"
                >
                    <Menu size={24} />
                </button>
                <h2 className="text-lg md:text-xl font-semibold text-gray-800 dark:text-gray-200 truncate pr-4">
                    <span className="hidden sm:inline">Welcome back, </span>
                    <span className="text-primary capitalize">{user?.username}</span>
                </h2>
            </div>
            <div className="flex items-center gap-6">
                {/* Notification Bell */}
                <div className="relative" ref={notificationRef}>
                    <button
                        onClick={() => setShowNotifications(!showNotifications)}
                        className="relative p-2 text-gray-400 hover:text-primary transition-colors hover:bg-gray-100 rounded-xl"
                    >
                        <Bell size={24} />
                        {todayAppts.length > 0 && (
                            <span className={`absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full border-2 border-white animate-pulse ${hasOverdue ? 'bg-amber-500' : 'bg-red-500'}`}></span>
                        )}
                    </button>

                    <AnimatePresence>
                        {showNotifications && (
                            <motion.div
                                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                className="absolute right-0 mt-4 w-80 bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 overflow-hidden z-50 origin-top-right"
                            >
                                <div className={`p-4 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center ${hasOverdue ? 'bg-amber-50 dark:bg-amber-900/20' : 'bg-gray-50/50 dark:bg-gray-900/50'}`}>
                                    <h3 className={`font-black text-sm uppercase tracking-wider ${hasOverdue ? 'text-amber-600 dark:text-amber-400' : 'text-gray-500'}`}>
                                        {hasOverdue ? 'Attention Needed' : "Scheduled Appointments"}
                                    </h3>
                                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-md ${hasOverdue ? 'bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-400' : 'bg-primary/10 text-primary'}`}>
                                        {todayAppts.length} Pending
                                    </span>
                                </div>
                                <div className="max-h-[300px] overflow-y-auto">
                                    {todayAppts.length === 0 ? (
                                        <div className="p-8 text-center text-gray-400">
                                            <CheckCircle size={32} className="mx-auto mb-2 opacity-20" />
                                            <p className="text-xs font-bold">All caught up!</p>
                                            <p className="text-[10px]">No pending appointments.</p>
                                        </div>
                                    ) : (
                                        <div className="divide-y divide-gray-50 dark:divide-gray-700">
                                            {todayAppts.map(appt => (
                                                <div
                                                    key={appt._id}
                                                    className="p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                                                >
                                                    <div className="flex items-start gap-3 mb-3">
                                                        <div className="bg-primary/10 p-2 rounded-lg text-primary">
                                                            <Clock size={16} />
                                                        </div>
                                                        <div className="flex-1">
                                                            <p className="text-sm font-black text-gray-800 dark:text-gray-200">
                                                                {appt.customer_id?.full_name}
                                                            </p>
                                                            <p className="text-xs text-primary font-bold mt-0.5">
                                                                at {appt.time}
                                                            </p>
                                                            {appt.description && (
                                                                <p className="text-[10px] text-gray-400 mt-1 line-clamp-1 italic">
                                                                    "{appt.description}"
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <button
                                                            onClick={() => {
                                                                // keeping the dropdown open might be better if they just check info? 
                                                                // but usually modals overlay everything.
                                                                // Let's close notification dropdown for better UX with SweetAlert
                                                                setShowNotifications(false);
                                                                handleView(appt);
                                                            }}
                                                            className="flex-1 bg-primary text-white py-2 px-3 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 hover:bg-black transition"
                                                        >
                                                            <Eye size={12} /> View
                                                        </button>
                                                        <button
                                                            onClick={() => {
                                                                const phone = appt.customer_id?.phone?.replace(/[^\d]/g, '');
                                                                if (phone) {
                                                                    const msg = `Dear ${appt.customer_id?.full_name}, your appointment is scheduled for today and your order is ready. Please come and visit us!`;
                                                                    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank');
                                                                }
                                                            }}
                                                            className="flex-1 bg-green-500 text-white py-2 px-3 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 hover:bg-green-600 transition"
                                                        >
                                                            <MessageCircle size={12} /> WhatsApp
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                                <div className="p-3 border-t border-gray-100 dark:border-gray-700 text-center bg-gray-50/50 dark:bg-gray-900/50">
                                    <Link
                                        to="/appointments"
                                        onClick={() => setShowNotifications(false)}
                                        className="text-[10px] font-black uppercase tracking-widest text-primary hover:underline hover:text-black dark:hover:text-white transition-colors"
                                    >
                                        View Full Calendar
                                    </Link>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                <div className="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center font-bold shadow-md shadow-primary/30">
                    {user?.username?.charAt(0).toUpperCase()}
                </div>
            </div>

            {/* Alert Modal */}
            <AnimatePresence>
                {showAlertModal && (
                    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ scale: 0.8, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.8, opacity: 0 }}
                            className="bg-white dark:bg-gray-800 rounded-3xl shadow-2xl p-8 max-w-md w-full mx-4"
                        >
                            <div className="text-center mb-6">
                                <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
                                    <Bell size={32} className="text-red-500" />
                                </div>
                                <h2 className="text-2xl font-black mb-2">Notification Alert!</h2>
                                <p className="text-sm text-gray-500">
                                    {dueAppts.length > 0 && readyOrders.length > 0
                                        ? 'Appointments due & Orders ready for delivery'
                                        : dueAppts.length > 0
                                            ? 'The following appointments are due soon'
                                            : 'Orders ready for delivery today'}
                                </p>
                            </div>
                            <div className="space-y-3 mb-6 max-h-60 overflow-y-auto">
                                {dueAppts.map(appt => (
                                    <div key={appt._id} className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800">
                                        <p className="text-[10px] font-black uppercase text-blue-600 dark:text-blue-400 mb-1">Appointment</p>
                                        <p className="font-black text-sm">{appt.customer_id?.full_name}</p>
                                        <p className="text-xs text-primary font-bold">at {appt.time}</p>
                                        <div className="flex gap-2 mt-3">
                                            <button
                                                onClick={() => {
                                                    setShowAlertModal(false);
                                                    navigate('/appointments');
                                                }}
                                                className="flex-1 bg-primary text-white py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 hover:bg-black transition"
                                            >
                                                <Eye size={14} /> View
                                            </button>
                                            <button
                                                onClick={() => {
                                                    const phone = appt.customer_id?.phone?.replace(/[^\d]/g, '');
                                                    if (phone) {
                                                        const msg = `Hello ${appt.customer_id?.full_name}, this is a reminder for your appointment today at ${appt.time}.`;
                                                        window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank');
                                                    }
                                                }}
                                                className="flex-1 bg-green-500 text-white py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 hover:bg-green-600 transition"
                                            >
                                                <MessageCircle size={14} /> WhatsApp
                                            </button>
                                        </div>
                                    </div>
                                ))}
                                {readyOrders.map(order => (
                                    <div key={order._id} className="bg-green-50 dark:bg-green-900/20 p-4 rounded-xl border border-green-200 dark:border-green-800">
                                        <p className="text-[10px] font-black uppercase text-green-600 dark:text-green-400 mb-1">Order Ready</p>
                                        <p className="font-black text-sm">{order.customer_id?.full_name}</p>
                                        <p className="text-xs text-gray-600 dark:text-gray-400 font-bold">Order #{order._id?.slice(-6)}</p>
                                        <div className="flex gap-2 mt-3">
                                            <button
                                                onClick={() => {
                                                    setShowAlertModal(false);
                                                    navigate('/orders');
                                                }}
                                                className="flex-1 bg-primary text-white py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 hover:bg-black transition"
                                            >
                                                <Eye size={14} /> View Order
                                            </button>
                                            <button
                                                onClick={() => {
                                                    const phone = order.customer_id?.phone?.replace(/[^\d]/g, '');
                                                    if (phone) {
                                                        const msg = `Hello ${order.customer_id?.full_name}, your order is ready for delivery today! Please come visit us to collect it.`;
                                                        window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank');
                                                    }
                                                }}
                                                className="flex-1 bg-green-500 text-white py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 hover:bg-green-600 transition"
                                            >
                                                <MessageCircle size={14} /> Notify
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <button
                                onClick={() => setShowAlertModal(false)}
                                className="w-full bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-white py-3 rounded-xl font-bold hover:bg-gray-300 dark:hover:bg-gray-600 transition"
                            >
                                Dismiss
                            </button>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </header>
    );
};

export default Navbar;
