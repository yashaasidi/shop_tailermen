import { useState, useEffect, useMemo, Fragment } from 'react';
import api from '../api/axios';
import { Plus, Search, Filter, Eye, Trash2, Edit, CheckCircle, Clock, AlertCircle, X, CircleDollarSign, User } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Swal from 'sweetalert2';

const Orders = () => {
    const [orders, setOrders] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [searchTerm, setSearchTerm] = useState('');
    const itemsPerPage = 10;

    // Modals state
    const [showModal, setShowModal] = useState(false);
    const [showStatusModal, setShowStatusModal] = useState(false);
    const [showPayModal, setShowPayModal] = useState(false);

    // Selected Items
    const [viewingOrder, setViewingOrder] = useState(null);
    const [editingOrder, setEditingOrder] = useState(null);
    const [payingOrder, setPayingOrder] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [customerMeasurements, setCustomerMeasurements] = useState(null);

    // Customer Search State
    const [customerSearchTerm, setCustomerSearchTerm] = useState('');
    const [filteredCustomers, setFilteredCustomers] = useState([]);
    const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);

    // Forms
    const getInitialFormState = () => {
        return {
            customer_id: '',
            cloth_type: '',
            quantity: 1,
            delivery_date: '',
            total_price: '',
            paid_amount: 0,
            status: 'Pending',
            measurements: {
                shoulder: 0, chest: 0, waist: 0, length: 0, sleeve: 0
            }
        };
    };
    const [formData, setFormData] = useState(getInitialFormState());
    const [paymentAmount, setPaymentAmount] = useState('');
    const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);

    useEffect(() => {
        fetchOrders();
        fetchCustomers();
    }, []);

    const groupedOrders = useMemo(() => {
        const groups = {};
        orders.forEach(order => {
            // Filter out Delivered orders
            if (order.status === 'Delivered') return;

            const customerId = order.customer_id;
            if (!groups[customerId]) {
                groups[customerId] = {
                    customer: order.customer,
                    orders: [],
                    total_price: 0,
                    total_paid: 0
                };
            }
            groups[customerId].orders.push(order);
            groups[customerId].total_price += order.total_price || 0;
            groups[customerId].total_paid += (order.total_paid || 0);
        });

        const sortedGroups = Object.values(groups).sort((a, b) => {
            const latestA = Math.max(...a.orders.map(o => new Date(o.createdAt)));
            const latestB = Math.max(...b.orders.map(o => new Date(o.createdAt)));
            return latestB - latestA;
        });

        if (searchTerm) {
            return sortedGroups.filter(group =>
                group.customer?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                group.customer?.phone?.includes(searchTerm)
            );
        }

        return sortedGroups;
    }, [orders, searchTerm]);

    const paginatedGroups = useMemo(() => {
        const startIndex = (currentPage - 1) * itemsPerPage;
        return groupedOrders.slice(startIndex, startIndex + itemsPerPage);
    }, [groupedOrders, currentPage]);

    const totalPages = Math.ceil(groupedOrders.length / itemsPerPage);

    const fetchOrders = async () => {
        try {
            const { data } = await api.get('/orders');
            setOrders(data);
            setLoading(false);
        } catch (error) {
            console.error(error);
        }
    };

    const fetchCustomers = async () => {
        try {
            const { data } = await api.get('/customers');
            setCustomers(data);
        } catch (error) {
            console.error(error);
        }
    };

    const fetchCustomerMeasurements = async (customerId) => {
        if (!customerId) {
            setCustomerMeasurements(null);
            return;
        }

        let measurements = null;
        try {
            const { data } = await api.get(`/measurements/${customerId}`);
            if (data && (data.shoulder > 0 || data.length > 0)) {
                measurements = data;
            }
        } catch (error) {
            console.log('Using customer profile fallback');
        }

        if (!measurements) {
            const customer = customers.find(c => c._id === customerId);
            if (customer && customer.measurements) {
                measurements = customer.measurements;
            }
        }

        setCustomerMeasurements(measurements);

        // Auto-fill form if measurements exist
        if (measurements) {
            setFormData(prev => ({
                ...prev,
                measurements: {
                    shoulder: measurements.shoulder || 0,
                    chest: measurements.chest || 0,
                    waist: measurements.waist || 0,
                    length: measurements.length || 0,
                    sleeve: measurements.sleeve || 0
                }
            }));
        }
    };

    const handleOpenModal = (order = null) => {
        if (order) {
            setEditingOrder(order);
            setFormData({
                customer_id: order.customer_id, // Keep ID for select
                cloth_type: order.cloth_type,
                quantity: order.quantity,
                delivery_date: new Date(order.delivery_date).toISOString().split('T')[0],
                total_price: order.total_price,
                paid_amount: 0, // Don't show paid amount for edit, or maybe we should? For now simplistic edit.
                status: order.status,
                measurements: order.measurements || { shoulder: 0, chest: 0, waist: 0, length: 0, sleeve: 0 }
            });
            fetchCustomerMeasurements(order.customer_id);
        } else {
            setEditingOrder(null);
            setFormData(getInitialFormState());
            setCustomerMeasurements(null);

            // Reset Search State
            setCustomerSearchTerm('');
            setFilteredCustomers([]);
            setShowCustomerDropdown(false);
        }
        setShowModal(true);
    };

    const handleOpenPayModal = (order) => {
        setPayingOrder(order);
        const remaining = order.total_price - (order.total_paid || 0);
        setPaymentAmount(remaining > 0 ? remaining.toString() : '');
        setPaymentDate(new Date().toISOString().split('T')[0]);
        setShowPayModal(true);
    };

    const handleViewStatus = (order) => {
        setViewingOrder(order);
        setShowStatusModal(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // --- VALIDATION ---
        if (parseFloat(formData.paid_amount) > parseFloat(formData.total_price)) {
            Swal.fire('Error', 'Total amount cannot be less than the total paid.', 'error');
            return;
        }
        // ------------------

        if (isSubmitting) return;

        setIsSubmitting(true);
        try {
            if (editingOrder) {
                await api.put(`/orders/${editingOrder._id}`, {
                    cloth_type: formData.cloth_type,
                    quantity: formData.quantity,
                    delivery_date: formData.delivery_date,
                    total_price: formData.total_price,
                    status: formData.status,
                    measurements: formData.measurements
                });
                Swal.fire({ icon: 'success', title: 'Updated!', text: 'Order updated successfully.', timer: 1500, showConfirmButton: false });
            } else {
                // Create Order Payload
                const orderPayload = {
                    customer_id: formData.customer_id,
                    cloth_type: formData.cloth_type,
                    quantity: formData.quantity,
                    total_price: formData.total_price,
                    status: formData.status,
                    measurements: formData.measurements
                };

                if (formData.delivery_date) {
                    orderPayload.delivery_date = formData.delivery_date;
                }

                // Create Order
                const orderRes = await api.post('/orders', orderPayload);

                // If currently paying
                if (formData.paid_amount > 0) {
                    await api.post('/payments', {
                        order_id: orderRes.data._id,
                        paid_amount: formData.paid_amount,
                        remaining_amount: formData.total_price - formData.paid_amount,
                        payment_status: formData.paid_amount >= formData.total_price ? 'Paid' : 'Partial'
                    });
                }
                Swal.fire({ icon: 'success', title: 'Created!', text: 'Order created successfully.', timer: 1500, showConfirmButton: false });
            }

            setShowModal(false);
            fetchOrders();
        } catch (error) {
            console.error('Error saving order:', error);
            Swal.fire({ icon: 'error', title: 'Error', text: 'Failed to save order.' });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handlePaymentSubmit = async (e) => {
        e.preventDefault();
        if (!payingOrder || !paymentAmount) return;

        const amount = parseFloat(paymentAmount);
        const remaining = payingOrder.total_price - (payingOrder.total_paid || 0);

        if (amount > remaining) {
            Swal.fire('Error', `Amount exceeds remaining balance of $${remaining}`, 'error');
            return;
        }

        try {
            await api.post('/payments', {
                order_id: payingOrder._id,
                paid_amount: amount,
                remaining_amount: remaining - amount,
                payment_status: (amount >= remaining) ? 'Paid' : 'Partial',
                payment_date: paymentDate
            });

            Swal.fire({
                icon: 'success',
                title: 'Payment Recorded',
                text: `$${amount} added to order #${payingOrder._id.slice(-6)}`,
                timer: 1500,
                showConfirmButton: false
            });
            setShowPayModal(false);
            fetchOrders();
        } catch (error) {
            console.error('Payment error:', error);
            Swal.fire('Error', 'Failed to record payment', 'error');
        }
    };

    const handleDelete = async (id) => {
        const result = await Swal.fire({
            title: 'Are you sure?', text: "You won't be able to revert this!", icon: 'warning',
            showCancelButton: true, confirmButtonColor: '#d33', cancelButtonColor: '#3085d6', confirmButtonText: 'Yes, delete it!'
        });

        if (result.isConfirmed) {
            try {
                await api.delete(`/orders/${id}`);
                await fetchOrders();
                Swal.fire('Deleted!', 'Order has been deleted.', 'success');
            } catch (error) {
                console.error('Error deleting order:', error);
                Swal.fire('Error!', 'Failed to delete order.', 'error');
            }
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'Pending': return 'bg-gray-100/50 text-gray-600 border-gray-200 dark:bg-gray-800/50 dark:text-gray-400 dark:border-gray-700';
            case 'Cutting': return 'bg-blue-50 text-blue-600 border-blue-100 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800';
            case 'Sewing': return 'bg-amber-50 text-amber-600 border-amber-100 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800';
            case 'Ready': return 'bg-indigo-50 text-indigo-600 border-indigo-100 dark:bg-indigo-900/20 dark:text-indigo-400 dark:border-indigo-800';
            case 'Delivered': return 'bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800';
            default: return 'bg-gray-100 text-gray-600 border-gray-200';
        }
    };

    return (
        <div className="p-4 md:p-8 min-h-screen bg-white dark:bg-gray-900 transition-colors duration-300">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                <h1 className="text-3xl font-bold">Orders</h1>
                <div className="flex flex-wrap gap-3 w-full sm:w-auto">
                    <div className="relative flex-1 sm:flex-initial sm:min-w-[300px]">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input
                            type="text"
                            placeholder="Find orders or customers..."
                            className="w-full pl-10 pr-4 py-3 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl shadow-sm outline-none focus:ring-2 focus:ring-primary font-bold transition-all text-sm"
                            value={searchTerm}
                            onChange={(e) => {
                                setSearchTerm(e.target.value);
                                setCurrentPage(1);
                            }}
                        />
                    </div>
                </div>
                <button
                    onClick={() => handleOpenModal()}
                    className="bg-primary text-white px-6 py-2 rounded-xl flex items-center gap-2 hover:bg-gray-800 transition-all active:scale-95 shadow-lg shadow-primary/20"
                >
                    <Plus size={20} /> New Order
                </button>
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block bg-white dark:bg-gray-800 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-gray-50 dark:bg-gray-700/50 text-gray-600 dark:text-gray-200 text-sm uppercase">
                            <tr>
                                <th className="p-4">Order ID</th>
                                <th className="p-4">Customer</th>
                                <th className="p-4">Cloth Type</th>
                                <th className="p-4">Total</th>
                                <th className="p-4">Paid</th>
                                <th className="p-4">Remaining</th>
                                <th className="p-4 text-center">Status</th>
                                <th className="p-4 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                            {paginatedGroups.map((group) => (
                                <Fragment key={group.customer?._id || Math.random()}>
                                    {/* Customer Header Row */}
                                    <tr className="bg-gray-50/50 dark:bg-gray-800/50 border-t-2 border-primary/10">
                                        <td colSpan="8" className="p-4">
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                                                        {group.customer?.full_name?.charAt(0) || 'U'}
                                                    </div>
                                                    <div>
                                                        <h3 className="font-bold text-gray-900 dark:text-white capitalize leading-tight">
                                                            {group.customer?.full_name || 'Unknown Customer'}
                                                        </h3>
                                                        <p className="text-[10px] text-gray-500 uppercase tracking-widest flex items-center gap-1">
                                                            <User size={10} /> {group.orders.length} {group.orders.length === 1 ? 'Order' : 'Orders'}
                                                        </p>
                                                    </div>
                                                </div>
                                                {group.orders.length > 1 && (
                                                    <div className="flex gap-6 items-center pr-4">
                                                        <div className="text-right">
                                                            <p className="text-[9px] text-gray-400 uppercase font-black mb-0.5 tracking-tighter">Group Total</p>
                                                            <p className="text-sm font-black text-gray-900 dark:text-white">${group.total_price.toFixed(2)}</p>
                                                        </div>
                                                        <div className="text-right">
                                                            <p className="text-[9px] text-gray-400 uppercase font-black mb-0.5 tracking-tighter">Group Paid</p>
                                                            <p className="text-sm font-black text-emerald-500">${group.total_paid.toFixed(2)}</p>
                                                        </div>
                                                        <div className="text-right border-l pl-6 border-gray-200 dark:border-gray-700">
                                                            <p className="text-[9px] text-gray-400 uppercase font-black mb-0.5 tracking-tighter">Total Owed</p>
                                                            <p className={`text-sm font-black ${group.total_price - group.total_paid > 0 ? 'text-red-500' : 'text-emerald-500'}`}>
                                                                ${(group.total_price - group.total_paid).toFixed(2)}
                                                            </p>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                    </tr>

                                    {/* Individual Order Rows */}
                                    {group.orders.map((order, idx) => (
                                        <tr key={order._id} className={`${idx === group.orders.length - 1 ? 'border-b-4 border-gray-100 dark:border-gray-900' : ''} hover:bg-primary/5 transition-all group`}>
                                            <td className="p-4 pl-8 font-mono text-[10px] text-gray-400">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-1.5 h-1.5 rounded-full bg-primary/30" />
                                                    #{order._id.slice(-6)}
                                                </div>
                                            </td>
                                            <td className="p-4 text-xs font-bold text-gray-700 dark:text-gray-300">
                                                <div className="flex flex-col">
                                                    <span>{order.customer?.full_name}</span>
                                                    <span className="text-[9px] text-gray-400 font-medium uppercase mt-0.5">By: {order.creator?.username || 'System'}</span>
                                                </div>
                                            </td>
                                            <td className="p-4">
                                                <div className="px-3 py-1 bg-gray-100 dark:bg-gray-700 rounded-lg text-xs font-bold inline-block border border-gray-200 dark:border-gray-600">
                                                    {order.cloth_type}
                                                </div>
                                            </td>
                                            <td className="p-4 text-sm font-black text-gray-900 dark:text-white">${order.total_price}</td>
                                            <td className="p-4">
                                                <span className="text-sm text-green-600 font-bold">
                                                    ${(order.total_paid || 0).toFixed(2)}
                                                </span>
                                            </td>
                                            <td className="p-4 font-bold">
                                                {order.total_price - (order.total_paid || 0) > 0 ? (
                                                    <span className="px-3 py-1 bg-red-50 dark:bg-red-900/20 text-red-600 rounded-lg text-sm font-black border border-red-100 dark:border-red-900/50">
                                                        ${(order.total_price - (order.total_paid || 0)).toFixed(2)}
                                                    </span>
                                                ) : (
                                                    <span className="text-sm text-emerald-500 font-black">Settled</span>
                                                )}
                                            </td>
                                            <td className="p-4 text-center">
                                                <span className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border ${getStatusColor(order.status)}`}>
                                                    {order.status}
                                                </span>
                                            </td>
                                            <td className="p-4">
                                                <div className="flex items-center justify-center gap-2 transition-all">
                                                    <button onClick={() => handleViewStatus(order)} className="text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 p-2 rounded-xl transition-all" title="View Progress">
                                                        <Eye size={18} />
                                                    </button>

                                                    {order.total_paid < order.total_price ? (
                                                        <button
                                                            onClick={() => handleOpenPayModal(order)}
                                                            className="bg-green-600 text-white flex items-center gap-1.5 px-3 py-1.5 rounded-xl hover:bg-black transition-all shadow-sm active:scale-95 text-[10px] font-black uppercase"
                                                        >
                                                            <CircleDollarSign size={14} /> Pay
                                                        </button>
                                                    ) : (
                                                        <div className="flex items-center gap-1 text-green-500 px-3 py-1.5 text-[10px] font-black uppercase">
                                                            <CheckCircle size={14} /> Full
                                                        </div>
                                                    )}

                                                    <button onClick={() => handleOpenModal(order)} className="text-gray-400 hover:text-black dark:hover:text-white p-2 rounded-xl transition-all hover:bg-gray-100 dark:hover:bg-gray-700" title="Edit">
                                                        <Edit size={18} />
                                                    </button>
                                                    <button onClick={() => handleDelete(order._id)} className="text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 p-2 rounded-xl transition-all" title="Delete">
                                                        <Trash2 size={18} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </Fragment>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Mobile Card View */}
            <div className="md:hidden space-y-6">
                {paginatedGroups.map((group) => (
                    <div key={group.customer?._id || Math.random()} className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
                        {/* Customer Header */}
                        <div className="p-4 bg-gray-50/50 dark:bg-gray-800/80 border-b dark:border-gray-700">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                                        {group.customer?.full_name?.charAt(0) || 'U'}
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-gray-900 dark:text-white capitalize">
                                            {group.customer?.full_name || 'Unknown Customer'}
                                        </h3>
                                        <p className="text-[10px] text-gray-500 uppercase tracking-widest flex items-center gap-1">
                                            <User size={10} /> {group.orders.length} {group.orders.length === 1 ? 'Order' : 'Orders'}
                                        </p>
                                    </div>
                                </div>
                                {group.orders.length > 1 && (
                                    <div className="text-right">
                                        <p className="text-[9px] text-red-500 uppercase font-black mb-0.5">Total Owed</p>
                                        <p className="text-sm font-black text-red-500">
                                            ${(group.total_price - group.total_paid).toFixed(2)}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Order Cards */}
                        <div className="divide-y divide-gray-100 dark:divide-gray-700">
                            {group.orders.map((order) => (
                                <div key={order._id} className="p-4 space-y-4">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className="text-[10px] font-mono text-gray-400">#{order._id.slice(-6)}</span>
                                                <span className={`px-2 py-0.5 rounded-lg text-[9px] font-black uppercase border ${getStatusColor(order.status)}`}>
                                                    {order.status}
                                                </span>
                                            </div>
                                            <h4 className="text-sm font-black dark:text-white">{order.cloth_type}</h4>
                                        </div>
                                        <div className="space-y-1">
                                            <p className="font-bold text-gray-900 dark:text-white capitalize leading-tight group-hover:text-primary transition-colors">{order.customer?.full_name}</p>
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{order.cloth_type}</span>
                                                <span className="text-[10px] text-gray-300">|</span>
                                                <span className="text-[10px] font-bold text-gray-500 italic">By: {order.creator?.username || 'System'}</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex justify-between items-center bg-gray-50 dark:bg-gray-900/50 p-3 rounded-xl border dark:border-gray-700">
                                        <div>
                                            <p className="text-[9px] text-gray-400 uppercase font-black">Paid</p>
                                            <p className="text-xs font-bold text-emerald-500">${(order.total_paid || 0).toFixed(2)}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-[9px] text-gray-400 uppercase font-black">Remaining</p>
                                            <p className={`text-xs font-black ${order.total_price - (order.total_paid || 0) > 0 ? 'text-red-500' : 'text-emerald-500'}`}>
                                                ${(order.total_price - (order.total_paid || 0)).toFixed(2)}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between gap-2 pt-2">
                                        <div className="flex gap-1">
                                            <button onClick={() => handleViewStatus(order)} className="p-2 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-xl transition-all border dark:border-gray-700">
                                                <Eye size={18} />
                                            </button>
                                            <button onClick={() => handleOpenModal(order)} className="p-2 text-gray-400 hover:text-black dark:hover:text-white rounded-xl transition-all border dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700">
                                                <Edit size={18} />
                                            </button>
                                            <button onClick={() => handleDelete(order._id)} className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-xl transition-all border dark:border-gray-700">
                                                <Trash2 size={18} />
                                            </button>
                                        </div>

                                        {order.total_paid < order.total_price ? (
                                            <button
                                                onClick={() => handleOpenPayModal(order)}
                                                className="bg-green-600 text-white flex items-center gap-1.5 px-4 py-2 rounded-xl hover:bg-black transition-all shadow-sm active:scale-95 text-[10px] font-black uppercase"
                                            >
                                                <CircleDollarSign size={14} /> Pay
                                            </button>
                                        ) : (
                                            <div className="flex items-center gap-1 text-green-500 px-3 py-1.5 text-[10px] font-black uppercase">
                                                <CheckCircle size={14} /> Full Paid
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
            {orders.length === 0 && !loading && (
                <div className="p-8 text-center text-gray-400">No orders found.</div>
            )}

            {/* Pagination UI */}
            {totalPages > 1 && (
                <div className="p-4 bg-gray-50 dark:bg-gray-800/50 border-t border-gray-100 dark:border-gray-700 flex items-center justify-between">
                    <div className="text-xs text-gray-500 font-medium">
                        Showing <span className="text-gray-900 dark:text-white font-bold">{((currentPage - 1) * itemsPerPage) + 1}</span> to <span className="text-gray-900 dark:text-white font-bold">{Math.min(currentPage * itemsPerPage, groupedOrders.length)}</span> of <span className="text-gray-900 dark:text-white font-bold">{groupedOrders.length}</span> customer groups
                    </div>
                    <div className="flex gap-2">
                        <button
                            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                            disabled={currentPage === 1}
                            className={`px-4 py-2 text-xs font-black uppercase tracking-widest rounded-xl border transition-all ${currentPage === 1 ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed' : 'bg-white dark:bg-gray-700 text-primary dark:text-white border-gray-200 dark:border-gray-600 hover:bg-primary hover:text-white hover:border-primary active:scale-95'}`}
                        >
                            Previous
                        </button>
                        <div className="flex items-center px-4 bg-white dark:bg-gray-700 rounded-xl border border-gray-200 dark:border-gray-600">
                            <span className="text-xs font-black text-primary dark:text-white">{currentPage} / {totalPages}</span>
                        </div>
                        <button
                            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                            disabled={currentPage === totalPages}
                            className={`px-4 py-2 text-xs font-black uppercase tracking-widest rounded-xl border transition-all ${currentPage === totalPages ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed' : 'bg-white dark:bg-gray-700 text-primary dark:text-white border-gray-200 dark:border-gray-600 hover:bg-primary hover:text-white hover:border-primary active:scale-95'}`}
                        >
                            Next
                        </button>
                    </div>
                </div>
            )}

            {showModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 overflow-y-auto sm:py-10">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="bg-white dark:bg-gray-800 p-6 sm:p-8 rounded-none sm:rounded-2xl w-full sm:max-w-xl min-h-screen sm:min-h-0"
                    >
                        <h2 className="text-2xl font-bold mb-6">{editingOrder ? 'Edit Order' : 'Create New Order'}</h2>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            {!editingOrder && (
                                <div className="space-y-4">
                                    <div className="relative">
                                        <label className="block text-xs uppercase font-black text-gray-500 mb-1 tracking-widest">Search Customer (Name or Phone)</label>
                                        <div className="relative">
                                            <Search className="absolute left-3 top-3 text-gray-400" size={18} />
                                            <input
                                                type="text"
                                                placeholder="Type to search..."
                                                className="w-full pl-10 p-3 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl outline-none focus:ring-2 focus:ring-primary font-bold transition-all"
                                                value={customerSearchTerm || ''}
                                                onChange={(e) => {
                                                    const term = e.target.value;
                                                    setCustomerSearchTerm(term);
                                                    setFormData(prev => ({ ...prev, customer_id: '' }));
                                                    setCustomerMeasurements(null);

                                                    if (term.length > 0) {
                                                        const filtered = customers.filter(c =>
                                                            c.full_name.toLowerCase().includes(term.toLowerCase()) ||
                                                            c.phone.includes(term)
                                                        );
                                                        setFilteredCustomers(filtered.slice(0, 5));
                                                        setShowCustomerDropdown(true);
                                                    } else {
                                                        setShowCustomerDropdown(false);
                                                    }
                                                }}
                                                onFocus={() => {
                                                    if (customerSearchTerm) setShowCustomerDropdown(true);
                                                }}
                                            />
                                            {customerSearchTerm && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setCustomerSearchTerm('');
                                                        setFormData({ ...formData, customer_id: '' });
                                                        setCustomerMeasurements(null);
                                                        setShowCustomerDropdown(false);
                                                    }}
                                                    className="absolute right-3 top-3 text-gray-400 hover:text-black dark:hover:text-white"
                                                >
                                                    <X size={18} />
                                                </button>
                                            )}
                                        </div>

                                        <AnimatePresence>
                                            {showCustomerDropdown && filteredCustomers.length > 0 && (
                                                <motion.div
                                                    initial={{ opacity: 0, y: 10 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    exit={{ opacity: 0, y: 10 }}
                                                    className="absolute z-10 w-full mt-2 bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-100 dark:border-gray-600 overflow-hidden"
                                                >
                                                    {filteredCustomers.map(c => (
                                                        <button
                                                            key={c._id}
                                                            type="button"
                                                            onClick={() => {
                                                                setFormData({ ...formData, customer_id: c._id });
                                                                setCustomerSearchTerm(c.full_name);
                                                                fetchCustomerMeasurements(c._id);
                                                                setShowCustomerDropdown(false);
                                                            }}
                                                            className="w-full text-left p-3 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex justify-between items-center group"
                                                        >
                                                            <span className="font-bold text-sm text-gray-800 dark:text-gray-200">{c.full_name}</span>
                                                            <span className="text-xs font-mono text-gray-400 group-hover:text-primary transition-colors">{c.phone}</span>
                                                        </button>
                                                    ))}
                                                </motion.div>
                                            )}
                                        </AnimatePresence>

                                        {showCustomerDropdown && filteredCustomers.length === 0 && customerSearchTerm.length > 0 && (
                                            <div className="absolute z-10 w-full mt-2 bg-white dark:bg-gray-800 p-3 rounded-xl shadow-xl border border-gray-100 dark:border-gray-600 text-center text-xs text-gray-400">
                                                No customers found.
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Measurement Preview */}
                            {(formData.customer_id) && (
                                <div className={`p-4 rounded-xl border transition-all ${customerMeasurements ? 'bg-emerald-50 border-emerald-100 dark:bg-emerald-900/20 dark:border-emerald-800' : 'bg-red-50 border-red-100 dark:bg-red-900/20 dark:border-red-800'}`}>
                                    {customerMeasurements ? (
                                        <div>
                                            <p className="text-[10px] font-black uppercase text-emerald-600 dark:text-emerald-400 mb-2 flex items-center gap-1">
                                                <CheckCircle size={12} /> Measurements Found
                                            </p>
                                            <div className="grid grid-cols-5 gap-2">
                                                {['Shoulder', 'Chest', 'Waist', 'Length', 'Sleeve'].map(m => (
                                                    <div key={m} className="text-center">
                                                        <p className="text-[8px] text-gray-500 uppercase mb-1">{m.slice(0, 3)}</p>
                                                        <input
                                                            type="number"
                                                            step="0.1"
                                                            className="w-full p-1 text-center text-xs font-bold border rounded bg-white dark:bg-gray-700"
                                                            value={formData.measurements[m.toLowerCase()] || 0}
                                                            onChange={(e) => setFormData({
                                                                ...formData,
                                                                measurements: {
                                                                    ...formData.measurements,
                                                                    [m.toLowerCase()]: parseFloat(e.target.value) || 0
                                                                }
                                                            })}
                                                        />
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-3">
                                            <div className="bg-red-500 text-white p-2 rounded-lg">
                                                <AlertCircle size={20} />
                                            </div>
                                            <div>
                                                <p className="text-xs font-bold text-red-600 dark:text-red-400">Missing Measurements!</p>
                                                <p className="text-[10px] text-red-500/80">Please record measurements for this customer first.</p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            <div>
                                <label className="block text-sm font-medium mb-1">Cloth Type</label>
                                <input type="text" className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" required
                                    value={formData.cloth_type} onChange={(e) => setFormData({ ...formData, cloth_type: e.target.value })} />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium mb-1">Quantity</label>
                                    <input type="number" className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" required
                                        value={formData.quantity} onChange={(e) => setFormData({ ...formData, quantity: e.target.value })} />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1">Total Price</label>
                                    <input type="number" className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" required
                                        value={formData.total_price} onChange={(e) => setFormData({ ...formData, total_price: e.target.value })} />
                                </div>
                            </div>

                            {!editingOrder && (
                                <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                                    <label className="block text-xs uppercase text-gray-500 mb-1">Paid Now (Optional)</label>
                                    <input type="number" className="w-full p-2 border rounded dark:bg-gray-600"
                                        value={formData.paid_amount} onChange={(e) => setFormData({ ...formData, paid_amount: e.target.value })} />
                                </div>
                            )}

                            <div className="flex justify-end gap-3 mt-6">
                                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">Cancel</button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className={`px-6 py-2 bg-primary text-white rounded-lg hover:bg-gray-800 flex items-center gap-2 transition-all ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''}`}
                                >
                                    {isSubmitting ? 'Saving...' : editingOrder ? 'Update Order' : 'Create Order'}
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </div>
            )}


            {/* Pay Balance Modal */}
            {
                showPayModal && payingOrder && (
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 overflow-y-auto sm:py-10">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="bg-white dark:bg-gray-800 p-6 sm:p-8 rounded-none sm:rounded-2xl w-full sm:max-w-md min-h-screen sm:min-h-0"
                        >
                            <button onClick={() => setShowPayModal(false)} className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 dark:text-gray-400 p-2 bg-gray-100 dark:bg-gray-700 rounded-full"><X size={20} /></button>
                            <h2 className="text-2xl font-bold mb-2 flex items-center gap-2">
                                <div className="bg-primary text-white p-2 rounded-full"><CircleDollarSign size={24} /></div>
                                Add Payment
                            </h2>
                            <p className="text-gray-500 mb-6">Order #{payingOrder._id.slice(-6)} - {payingOrder.customer?.full_name}</p>

                            <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-xl mb-6 space-y-2">
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-500 dark:text-gray-400">Total Amount:</span>
                                    <span className="font-bold">${payingOrder.total_price}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-500 dark:text-gray-400">Already Paid:</span>
                                    <span className="font-bold text-green-600">${payingOrder.total_paid || 0}</span>
                                </div>
                                <div className="flex justify-between text-sm border-t pt-2 mt-2 dark:border-gray-600">
                                    <span className="text-gray-500 dark:text-gray-400 font-medium">Remaining Balance:</span>
                                    <span className="font-bold text-gray-900 dark:text-white text-lg">${Math.max(0, payingOrder.total_price - (payingOrder.total_paid || 0))}</span>
                                </div>
                            </div>

                            <form onSubmit={handlePaymentSubmit} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium mb-1">Payment Amount ($)</label>
                                    <input
                                        type="number"
                                        autoFocus
                                        className="w-full p-3 border rounded-lg dark:bg-gray-700 dark:border-gray-600 text-lg font-semibold"
                                        required
                                        min="1"
                                        max={payingOrder.total_price - (payingOrder.total_paid || 0)}
                                        value={paymentAmount}
                                        onChange={(e) => setPaymentAmount(e.target.value)}
                                        placeholder="Enter amount..."
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium mb-1 text-gray-400 uppercase text-[10px] font-black tracking-widest">Payment Date</label>
                                    <input
                                        type="date"
                                        className="w-full p-2.5 border rounded-lg dark:bg-gray-700 dark:border-gray-600 font-bold"
                                        required
                                        value={paymentDate}
                                        onChange={(e) => setPaymentDate(e.target.value)}
                                    />
                                </div>

                                <div className="flex justify-end gap-3 mt-6">
                                    <button type="button" onClick={() => setShowPayModal(false)} className="px-4 py-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">Cancel</button>
                                    <button type="submit" className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg shadow-lg">
                                        Confirm Payment
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}

            {/* Order Details / Status Modal */}
            {showStatusModal && viewingOrder && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 overflow-y-auto backdrop-blur-sm px-4">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-white dark:bg-gray-800 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl relative"
                    >
                        {/* Header Section */}
                        <div className="bg-primary p-8 text-white relative">
                            <button onClick={() => setShowStatusModal(false)} className="absolute top-6 right-6 text-white/70 hover:text-white p-2 bg-white/10 rounded-full transition-all">
                                <X size={20} />
                            </button>
                            <div className="flex items-center gap-4 mb-4">
                                <div className="p-3 bg-white/10 rounded-2xl">
                                    <Eye size={32} />
                                </div>
                                <div>
                                    <h2 className="text-3xl font-black uppercase tracking-tight">Order Details</h2>
                                    <p className="text-white/60 font-mono text-xs">#{viewingOrder._id.slice(-12)}</p>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8">
                                <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                                    <p className="text-[10px] uppercase font-black text-white/40 mb-1">Cloth Type</p>
                                    <p className="text-sm font-bold truncate">{viewingOrder.cloth_type}</p>
                                </div>
                                <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                                    <p className="text-[10px] uppercase font-black text-white/40 mb-1">Quantity</p>
                                    <p className="text-sm font-bold">{viewingOrder.quantity}</p>
                                </div>
                                <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                                    <p className="text-[10px] uppercase font-black text-white/40 mb-1">Status</p>
                                    <p className="text-sm font-bold flex items-center gap-1.5">
                                        <div className={`w-2 h-2 rounded-full ${viewingOrder.status === 'Delivered' ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                                        {viewingOrder.status}
                                    </p>
                                </div>
                                <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                                    <p className="text-[10px] uppercase font-black text-white/40 mb-1">Delivery</p>
                                    <p className="text-sm font-bold">{new Date(viewingOrder.delivery_date).toLocaleDateString()}</p>
                                </div>
                            </div>
                        </div>

                        <div className="p-8 grid md:grid-cols-2 gap-8">
                            {/* Left Column: Measurements & Payments */}
                            <div className="space-y-8">
                                <div>
                                    <h3 className="text-[11px] font-black uppercase tracking-widest text-gray-400 mb-4 flex items-center gap-2">
                                        <Edit size={14} className="text-primary" /> Measurements (Inches)
                                    </h3>
                                    <div className="grid grid-cols-3 gap-3">
                                        {Object.entries(viewingOrder.measurements || {}).map(([key, val]) => (
                                            <div key={key} className="bg-gray-50 dark:bg-gray-700/50 p-3 rounded-2xl border border-gray-100 dark:border-gray-700 text-center">
                                                <p className="text-[10px] text-gray-400 uppercase mb-1 font-bold">{key}</p>
                                                <p className="text-lg font-black text-primary dark:text-white">{val || 0}"</p>
                                            </div>
                                        ))}
                                    </div>
                                    {(!viewingOrder.measurements || Object.keys(viewingOrder.measurements).length === 0) && (
                                        <div className="p-4 bg-gray-50 dark:bg-gray-700/30 rounded-2xl border border-dashed border-gray-200 dark:border-gray-600 text-center">
                                            <p className="text-xs text-gray-400">No measurements recorded for this order</p>
                                        </div>
                                    )}
                                </div>

                                <div>
                                    <h3 className="text-[11px] font-black uppercase tracking-widest text-gray-400 mb-4 flex items-center gap-2">
                                        <CircleDollarSign size={14} className="text-emerald-500" /> Payment Summary
                                    </h3>
                                    <div className="bg-emerald-50/50 dark:bg-emerald-900/10 p-5 rounded-3xl border border-emerald-100 dark:border-emerald-900/30">
                                        <div className="flex justify-between items-end mb-4">
                                            <div>
                                                <p className="text-[10px] text-emerald-600/70 uppercase font-black tracking-widest">Total Price</p>
                                                <p className="text-2xl font-black text-emerald-900 dark:text-emerald-400">${viewingOrder.total_price}</p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-[10px] text-emerald-600/70 uppercase font-black tracking-widest">Total Paid</p>
                                                <p className="text-xl font-black text-emerald-600">${viewingOrder.total_paid || 0}</p>
                                            </div>
                                        </div>
                                        <div className="w-full bg-emerald-200/50 dark:bg-emerald-900/50 h-2 rounded-full overflow-hidden">
                                            <div
                                                className="bg-emerald-500 h-full transition-all duration-1000"
                                                style={{ width: `${Math.min(100, ((viewingOrder.total_paid || 0) / viewingOrder.total_price) * 100)}%` }}
                                            />
                                        </div>
                                        <div className="mt-4 flex justify-between items-center text-xs">
                                            <span className="text-gray-500">Balance Owed</span>
                                            <span className={`font-black p-1 px-3 rounded-lg ${viewingOrder.total_price - (viewingOrder.total_paid || 0) > 0 ? 'bg-red-500 text-white' : 'bg-emerald-500 text-white'}`}>
                                                ${(viewingOrder.total_price - (viewingOrder.total_paid || 0)).toFixed(2)}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Right Column: Status Timeline */}
                            <div>
                                <h3 className="text-[11px] font-black uppercase tracking-widest text-gray-400 mb-6 flex items-center gap-2">
                                    <Clock size={14} className="text-primary" /> Order Timeline
                                </h3>
                                <div className="space-y-8 relative before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-[2px] before:bg-gray-100 dark:before:bg-gray-700">
                                    <div className="relative pl-8">
                                        <div className={`absolute left-0 top-0 w-6 h-6 rounded-full flex items-center justify-center z-10 ${viewingOrder.createdAt ? 'bg-emerald-500 text-white' : 'bg-gray-200'}`}>
                                            <CheckCircle size={14} />
                                        </div>
                                        <h4 className="font-black text-xs uppercase tracking-tight text-gray-900 dark:text-white">Order Placed</h4>
                                        <p className="text-[10px] text-gray-500 mt-0.5">{new Date(viewingOrder.createdAt).toLocaleString()} by {viewingOrder.creator?.username || 'Admin'}</p>
                                    </div>

                                    <div className="relative pl-8">
                                        <div className={`absolute left-0 top-0 w-6 h-6 rounded-full flex items-center justify-center z-10 ${(viewingOrder.payments || []).length > 0 ? 'bg-emerald-500 text-white' : 'bg-gray-200 dark:bg-gray-700'}`}>
                                            <CircleDollarSign size={14} />
                                        </div>
                                        <h4 className="font-black text-xs uppercase tracking-tight text-gray-900 dark:text-white">Payments</h4>
                                        <div className="mt-2 space-y-1">
                                            {(viewingOrder.payments || []).map((p, i) => (
                                                <div key={i} className="flex justify-between items-center text-[10px] bg-gray-50 dark:bg-gray-900/50 p-2 rounded-lg">
                                                    <span className="text-gray-400 font-mono">{new Date(p.payment_date).toLocaleDateString()}</span>
                                                    <span className="font-black text-emerald-500">+${p.paid_amount}</span>
                                                </div>
                                            ))}
                                            {(viewingOrder.payments || []).length === 0 && <p className="text-[10px] text-gray-400 italic">No payments yet</p>}
                                        </div>
                                    </div>

                                    <div className="relative pl-8">
                                        <div className={`absolute left-0 top-0 w-6 h-6 rounded-full flex items-center justify-center z-10 ${viewingOrder.status === 'Delivered' ? 'bg-emerald-500 text-white' : 'bg-primary text-white shadow-lg shadow-primary/20 animate-pulse'}`}>
                                            <Clock size={14} />
                                        </div>
                                        <h4 className="font-black text-xs uppercase tracking-tight text-gray-900 dark:text-white">Current Status</h4>
                                        <p className="text-[10px] text-primary dark:text-primary-light font-black mt-1 uppercase tracking-widest">{viewingOrder.status}</p>
                                        <p className="text-[10px] text-gray-400 mt-1">Est. Delivery: {new Date(viewingOrder.delivery_date).toLocaleDateString()}</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="bg-gray-50 dark:bg-gray-900 mx-8 mb-8 p-4 rounded-2xl flex items-center gap-4">
                            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-black text-xl">
                                {viewingOrder.customer?.full_name?.charAt(0) || 'U'}
                            </div>
                            <div className="flex-1">
                                <p className="text-[10px] text-gray-400 uppercase font-bold">Assigned Customer</p>
                                <h4 className="font-black text-gray-900 dark:text-white uppercase tracking-tight">{viewingOrder.customer?.full_name}</h4>
                            </div>
                            <div className="text-right">
                                <p className="text-[10px] text-gray-400 uppercase font-bold">Phone</p>
                                <p className="font-mono text-xs font-black">{viewingOrder.customer?.phone}</p>
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}
        </div>
    );
};

export default Orders;
