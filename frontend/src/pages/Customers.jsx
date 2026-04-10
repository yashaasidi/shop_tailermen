import { useState, useEffect } from 'react';
import api from '../api/axios';
import { Plus, Search, Edit, Trash2, Eye, X, Users } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Swal from 'sweetalert2';

const Customers = () => {
    const [customers, setCustomers] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [editingCustomer, setEditingCustomer] = useState(null);
    const [viewingCustomer, setViewingCustomer] = useState(null);
    const [customerOrders, setCustomerOrders] = useState([]); // Store orders for viewing
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    // Initial Form State
    const initialFormState = {
        full_name: '', phone: '', address: '', cloth_type: '',
        measurements: {
            shoulder: '', chest: '', waist: '', length: '', sleeve: '', neck: '', wrist: ''
        },
        status: 'Register',
        total_amount: '',
        initial_payment: '',
        quantity: 1,
        payment_date: new Date().toISOString().split('T')[0]
    };
    const [formData, setFormData] = useState(initialFormState);
    const [activeTab, setActiveTab] = useState('personal'); // Tabs: personal, measurements, order

    useEffect(() => {
        const delayDebounceFn = setTimeout(() => {
            fetchCustomers(searchTerm);
        }, 500);

        return () => clearTimeout(delayDebounceFn);
    }, [searchTerm]);

    const fetchCustomers = async (search = '') => {
        try {
            const { data } = await api.get(`/customers?search=${search}`);
            setCustomers(data);
        } catch (error) {
            console.error('Error fetching customers:', error);
            Swal.fire({ icon: 'error', title: 'Fetch Error', background: '#18181b', color: '#fff' });
        }
    };

    const handleOpenModal = (customer = null) => {
        setActiveTab('personal'); // Reset to first tab
        if (customer) {
            setEditingCustomer(customer);
            // Merge existing measurements with defaults to ensure all fields are present
            const defaultMeasurements = {
                shoulder: '', chest: '', waist: '', length: '', sleeve: '', neck: '', wrist: ''
            };
            const mergedMeasurements = { ...defaultMeasurements, ...(customer.measurements || {}) };

            setFormData({
                full_name: customer.full_name,
                phone: customer.phone,
                address: customer.address || '',
                cloth_type: customer.cloth_type || '', // Ensure not null
                measurements: mergedMeasurements,
                status: customer.status,
                // These fields are typically for new customers, but we keep them empty or optional for edits
                total_amount: '',
                initial_payment: '',
                payment_date: ''
            });
        } else {
            setEditingCustomer(null);
            setFormData(initialFormState);
        }
        setShowModal(true);
    };

    const handleViewDetails = async (customer) => {
        setViewingCustomer(customer);
        setShowDetailModal(true);
        setCustomerOrders([]); // Reset previous orders

        // Fetch orders for this customer to show complete details
        try {
            // Note: We need an endpoint to get orders by customer. 
            // If not available, we can filter client side if we had all orders, but better to fetch.
            // Assuming we added filtering to GET /orders or similar, or we just fetch all orders and filter here for now.
            const { data } = await api.get('/orders');
            const userOrders = data.filter(order => order.customer_id && (order.customer_id._id === customer._id || order.customer_id === customer._id));
            setCustomerOrders(userOrders);
        } catch (error) {
            console.error("Could not fetch orders for details view", error);
        }
    };

    const [searchPhone, setSearchPhone] = useState('');

    const handleSearchCustomer = async (e) => {
        e.preventDefault();
        if (!searchPhone) return;
        try {
            // Scalable: Fetch only the specific customer by phone
            const { data } = await api.get(`/customers?search=${searchPhone}`);
            const foundCustomer = data[0]; // Take the first match

            if (foundCustomer) {
                Swal.fire({
                    icon: 'success',
                    title: 'Record Found!',
                    text: `Identified profile: ${foundCustomer.full_name}`,
                    timer: 2000,
                    showConfirmButton: false,
                    background: '#18181b',
                    color: '#fff'
                });
                handleOpenModal(foundCustomer);
                // Reset order fields for new order
                setFormData(prev => ({
                    ...prev,
                    cloth_type: '',
                    total_amount: '',
                    initial_payment: '',
                    quantity: 1,
                    payment_date: new Date().toISOString().split('T')[0]
                }));
            } else {
                Swal.fire({
                    icon: 'info',
                    title: 'New Profile?',
                    text: 'No matching record found. Creating a fresh entry.',
                    background: '#18181b',
                    color: '#fff'
                });
            }
        } catch (error) {
            console.error(error);
            Swal.fire({ icon: 'error', title: 'Search Failed', background: '#18181b', color: '#fff' });
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // --- VALIDATION ---
        const nameRegex = /^[A-Za-z\s]+$/;
        if (!nameRegex.test(formData.full_name)) {
            Swal.fire('Error', 'Customer name must contain only letters and spaces.', 'error');
            return;
        }

        const phoneRegex = /^[+]?[\d\s-()]+$/;
        if (!phoneRegex.test(formData.phone)) {
            Swal.fire('Error', 'Phone number contains invalid characters.', 'error');
            return;
        }

        if (formData.initial_payment && formData.total_amount) {
            const paid = parseFloat(formData.initial_payment);
            const total = parseFloat(formData.total_amount);
            if (paid > total) {
                Swal.fire('Error', 'Total amount cannot be less than the total paid.', 'error');
                return;
            }
        }
        // ------------------

        try {
            if (editingCustomer) {
                // 1. Update Customer Details
                await api.put(`/customers/${editingCustomer._id}`, formData);

                // 2. If Order Details are present, treat as New Order for Existing Customer
                if (formData.total_amount && parseFloat(formData.total_amount) > 0) {
                    const orderRes = await api.post('/orders', {
                        customer_id: editingCustomer._id,
                        cloth_type: formData.cloth_type || 'Custom',
                        quantity: parseInt(formData.quantity) || 1,
                        delivery_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
                        total_price: parseFloat(formData.total_amount),
                        status: 'Pending'
                    });

                    if (formData.initial_payment && parseFloat(formData.initial_payment) > 0) {
                        const paid = parseFloat(formData.initial_payment);
                        const total = parseFloat(formData.total_amount);
                        await api.post('/payments', {
                            order_id: orderRes.data._id,
                            paid_amount: paid,
                            remaining_amount: total - paid,
                            payment_status: paid >= total ? 'Paid' : 'Partial',
                            payment_date: formData.payment_date || new Date().toISOString().split('T')[0]
                        });
                    }
                    Swal.fire({
                        icon: 'success',
                        title: 'Order Created!',
                        text: `Updated customer and created new order for ${editingCustomer.full_name}`,
                        timer: 2000,
                        showConfirmButton: false
                    });
                } else {
                    Swal.fire({
                        icon: 'success',
                        title: 'Updated!',
                        text: 'Customer details have been updated.',
                        timer: 1500,
                        showConfirmButton: false
                    });
                }
            } else {
                await api.post('/customers', formData);
                Swal.fire({
                    icon: 'success',
                    title: 'Created!',
                    text: 'New customer added successfully.',
                    timer: 1500,
                    showConfirmButton: false
                });
            }
            setShowModal(false);
            setSearchPhone(''); // Reset search
            fetchCustomers();
        } catch (error) {
            console.error('Error saving customer:', error);
            Swal.fire({
                icon: 'error',
                title: 'Error',
                text: error.response?.data?.message || 'Something went wrong while saving.',
            });
        }
    };

    const handleDelete = async (id) => {
        const result = await Swal.fire({
            title: 'Are you sure?',
            text: "You won't be able to revert this!",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            cancelButtonColor: '#3085d6',
            confirmButtonText: 'Yes, delete it!'
        });

        if (result.isConfirmed) {
            try {
                await api.delete(`/customers/${id}`);
                await fetchCustomers(); // Wait for fetch to complete
                Swal.fire(
                    'Deleted!',
                    'Customer has been deleted.',
                    'success'
                );
            } catch (error) {
                console.error('Error deleting customer:', error);
                Swal.fire(
                    'Error!',
                    'Failed to delete customer.',
                    'error'
                );
            }
        }
    };

    const handleStatusChange = async (customer, newStatus) => {
        try {
            await api.put(`/customers/${customer._id}`, { status: newStatus });
            fetchCustomers();
            Swal.fire({
                icon: 'success',
                title: 'Status Updated',
                text: `Customer status changed to ${newStatus}`,
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 2000
            });
        } catch (error) {
            console.error('Error updating status:', error);
        }
    };

    const StatusBadge = ({ status }) => {
        const getStatusColor = (status) => {
            switch (status) {
                case 'Register': return 'bg-blue-50 text-blue-600 border-blue-100 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800';
                case 'Pending': return 'bg-amber-50 text-amber-600 border-amber-100 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800';
                case 'Paid': return 'bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800';
                case 'Sewing': return 'bg-indigo-50 text-indigo-600 border-indigo-100 dark:bg-indigo-900/20 dark:text-indigo-400 dark:border-indigo-800';
                case 'Ready': return 'bg-purple-50 text-purple-600 border-purple-100 dark:bg-purple-900/20 dark:text-purple-400 dark:border-purple-800';
                case 'Delivered': return 'bg-gray-50 text-gray-600 border-gray-100 dark:bg-gray-800/50 dark:text-gray-400 dark:border-gray-700';
                default: return 'bg-gray-50 text-gray-600 border-gray-100';
            }
        };

        return (
            <span className={`px-2 py-1 rounded-full text-[10px] font-medium border ${getStatusColor(status)} shadow-sm`}>
                {status}
            </span>
        );
    };

    const filteredCustomers = customers; // Server-side does the filtering now

    const totalPages = Math.ceil(filteredCustomers.length / itemsPerPage);
    const paginatedCustomers = filteredCustomers.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    return (
        <div className="p-4 md:p-8 min-h-screen bg-background dark:bg-gray-900 text-text dark:text-white transition-colors duration-300">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                <div className="flex items-center gap-4">
                    <div className="bg-primary/10 p-3 rounded-2xl">
                        <Users size={28} className="text-primary" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-black">Customers</h1>
                        <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mt-1">Directory & Financial History</p>
                    </div>
                </div>
                <button
                    onClick={() => handleOpenModal()}
                    className="bg-primary text-white p-4 md:px-6 md:py-3 rounded-2xl flex items-center justify-center gap-2 hover:bg-black transition-all shadow-xl shadow-primary/20 active:scale-95 font-black uppercase tracking-widest text-[10px]"
                >
                    <Plus size={20} /> Add New Entry
                </button>
            </div>

            <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 mb-6">
                <div className="flex flex-wrap gap-3 w-full sm:w-auto">
                    <div className="relative flex-1 sm:flex-initial sm:min-w-[300px]">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input
                            type="text"
                            placeholder="Find clients..."
                            className="w-full pl-10 pr-4 py-3 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl shadow-sm outline-none focus:ring-2 focus:ring-primary font-bold transition-all text-sm"
                            value={searchTerm}
                            onChange={(e) => {
                                setSearchTerm(e.target.value);
                                setCurrentPage(1);
                            }}
                        />
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-6">
                <AnimatePresence mode="popLayout">
                    {paginatedCustomers.map((customer) => (
                        <motion.div
                            key={customer._id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 hover:shadow-md transition-all flex flex-col md:flex-row justify-between gap-4"
                        >
                            <div className="flex-1">
                                <div className="flex items-center gap-2 mb-2">
                                    <h3 className="text-xl font-bold">{customer.full_name}</h3>
                                    <StatusBadge status={customer.status} />
                                </div>
                                <p className="text-gray-500 dark:text-gray-400 text-sm font-medium flex items-center gap-2">
                                    <span className="bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded text-[10px] font-black uppercase text-gray-500">Phone</span>
                                    {customer.phone}
                                </p>
                                <div className="mt-4 grid grid-cols-2 sm:flex sm:flex-wrap gap-2 md:gap-4">
                                    <div className="bg-blue-50/50 dark:bg-blue-900/10 px-3 py-2 rounded-2xl border border-blue-100 dark:border-blue-800/50">
                                        <p className="text-[8px] font-black text-blue-500/70 uppercase tracking-widest mb-0.5">Total Spent</p>
                                        <p className="text-sm font-black text-gray-900 dark:text-white">${customer.total_spent || 0}</p>
                                    </div>
                                    <div className="bg-emerald-50/50 dark:bg-emerald-900/10 px-3 py-2 rounded-2xl border border-emerald-100 dark:border-emerald-800/50">
                                        <p className="text-[8px] font-black text-emerald-500/70 uppercase tracking-widest mb-0.5">Total Paid</p>
                                        <p className="text-sm font-black text-gray-900 dark:text-white">${customer.total_paid || 0}</p>
                                    </div>
                                    {customer.balance_owed > 0 && (
                                        <div className="bg-red-50/50 dark:bg-red-900/10 px-3 py-2 rounded-2xl border border-red-100 dark:border-red-800/50 col-span-2 sm:col-span-1">
                                            <p className="text-[8px] font-black text-red-500/70 uppercase tracking-widest mb-0.5">Balance Owed</p>
                                            <p className="text-sm font-black text-red-600 dark:text-red-400">${customer.balance_owed}</p>
                                        </div>
                                    )}
                                </div>
                                <div className="mt-4 pt-4 border-t dark:border-gray-700/50 flex items-center justify-between">
                                    <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest flex items-center gap-1.5">
                                        <Users size={12} className="text-primary/50" />
                                        <span>Registered By: <span className="text-primary dark:text-blue-400">{customer.created_by?.username || 'System'}</span></span>
                                    </p>
                                    <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest">
                                        {new Date(customer.createdAt).toLocaleDateString()}
                                    </p>
                                </div>
                            </div>

                            <div className="flex flex-col gap-2 justify-center border-l dark:border-gray-700 pl-4">
                                <div className="flex gap-2 mb-2">
                                    <button onClick={() => handleViewDetails(customer)} className="text-green-500 p-2 hover:bg-green-50 dark:hover:bg-green-900/20 rounded-full transition-colors" title="View Details">
                                        <Eye size={18} />
                                    </button>
                                    <button onClick={() => handleOpenModal(customer)} className="text-blue-500 p-2 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-full transition-colors" title="Edit">
                                        <Edit size={18} />
                                    </button>
                                    <button onClick={() => handleDelete(customer._id)} className="text-red-500 p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors" title="Delete">
                                        <Trash2 size={18} />
                                    </button>
                                </div>

                                <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Update Status</div>
                                <div className="flex flex-wrap gap-2">
                                    {customer.status === 'Register' && (
                                        <button onClick={() => handleStatusChange(customer, 'Pending')} className="bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full text-xs hover:bg-yellow-200">Pending</button>
                                    )}
                                    {customer.status === 'Pending' && (
                                        <button onClick={() => handleStatusChange(customer, 'Paid')} className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs hover:bg-blue-200">Paid</button>
                                    )}
                                    {customer.status === 'Paid' && (
                                        <button onClick={() => handleStatusChange(customer, 'Sewing')} className="bg-purple-100 text-purple-700 px-3 py-1 rounded-full text-xs hover:bg-purple-200">Sewing</button>
                                    )}
                                    {customer.status === 'Sewing' && (
                                        <button onClick={() => handleStatusChange(customer, 'Ready')} className="bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full text-xs hover:bg-indigo-200">Ready</button>
                                    )}
                                    {customer.status === 'Ready' && (
                                        <button onClick={() => handleStatusChange(customer, 'Delivered')} className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs hover:bg-green-200">Deliver</button>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
                <div className="mt-8 flex items-center justify-between bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-100 dark:border-gray-700">
                    <div className="text-xs font-bold text-gray-500 uppercase tracking-widest">
                        Showing <span className="text-primary dark:text-white">{(currentPage - 1) * itemsPerPage + 1}</span> to <span className="text-primary dark:text-white">{Math.min(currentPage * itemsPerPage, filteredCustomers.length)}</span> of <span className="text-primary dark:text-white">{filteredCustomers.length}</span> customers
                    </div>
                    <div className="flex gap-2">
                        <button
                            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                            disabled={currentPage === 1}
                            className={`px-4 py-2 text-xs font-black uppercase tracking-widest rounded-xl border transition-all ${currentPage === 1 ? 'opacity-50 cursor-not-allowed' : 'hover:bg-primary hover:text-white'}`}
                        >
                            Previous
                        </button>
                        <div className="flex items-center px-4 bg-gray-50 dark:bg-gray-700 rounded-xl border border-gray-100 dark:border-gray-600">
                            <span className="text-xs font-black">{currentPage} / {totalPages}</span>
                        </div>
                        <button
                            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                            disabled={currentPage === totalPages}
                            className={`px-4 py-2 text-xs font-black uppercase tracking-widest rounded-xl border transition-all ${currentPage === totalPages ? 'opacity-50 cursor-not-allowed' : 'hover:bg-primary hover:text-white'}`}
                        >
                            Next
                        </button>
                    </div>
                </div>
            )}

            {showDetailModal && viewingCustomer && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 overflow-y-auto sm:py-10">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="bg-white dark:bg-gray-800 p-6 sm:p-8 rounded-none sm:rounded-2xl w-full sm:max-w-md relative shadow-2xl min-h-screen sm:min-h-0"
                    >
                        <button onClick={() => setShowDetailModal(false)} className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 bg-gray-100 dark:bg-gray-700 p-2 rounded-full"><X size={20} /></button>
                        <h2 className="text-2xl font-bold mb-6 border-b pb-4 dark:border-gray-700 text-center">{viewingCustomer.full_name}</h2>

                        <div className="space-y-6">
                            <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-xl">
                                <h3 className="text-xs font-bold text-gray-500 uppercase mb-2 tracking-wider">Contact Info</h3>
                                <p className="flex justify-between border-b border-gray-200 dark:border-gray-600 py-1"><span>Phone:</span> <span className="font-medium">{viewingCustomer.phone}</span></p>
                                <p className="flex justify-between border-b border-gray-200 dark:border-gray-600 py-1"><span>Address:</span> <span className="font-medium">{viewingCustomer.address || 'N/A'}</span></p>
                                <p className="flex justify-between py-1 italic text-primary dark:text-blue-400">
                                    <span>Created By:</span>
                                    <span className="font-medium uppercase">{viewingCustomer.created_by?.username || 'System'}</span>
                                </p>
                            </div>

                            <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-xl">
                                <h3 className="text-xs font-bold text-gray-500 uppercase mb-2 tracking-wider">Measurements</h3>
                                <div className="grid grid-cols-2 gap-y-2 gap-x-4">
                                    {['shoulder', 'chest', 'waist', 'length', 'sleeve', 'neck', 'wrist'].map((key) => (
                                        <div key={key} className="flex justify-between items-center text-sm">
                                            <span className="capitalize text-gray-600 dark:text-gray-400">{key}:</span>
                                            <span className="font-bold text-gray-800 dark:text-gray-200">
                                                {viewingCustomer.measurements && viewingCustomer.measurements[key] ? viewingCustomer.measurements[key] : '-'}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Recent Orders Section */}
                            {customerOrders.length > 0 && (
                                <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-xl">
                                    <h3 className="text-xs font-bold text-gray-500 uppercase mb-2 tracking-wider">Recent Orders</h3>
                                    <div className="space-y-2">
                                        {customerOrders.map(order => (
                                            <div key={order._id} className="text-sm border-b border-gray-200 dark:border-gray-600 pb-2 last:border-0 last:pb-0">
                                                <p className="flex justify-between">
                                                    <span>{order.cloth_type} (x{order.quantity})</span>
                                                    <span className="font-bold">
                                                        ${order.total_price}
                                                        <span className={`ml-2 text-xs ${order.total_paid >= order.total_price ? 'text-green-600' : 'text-yellow-600'}`}>
                                                            (Paid: ${order.total_paid || 0})
                                                        </span>
                                                    </span>
                                                </p>
                                                <p className="flex justify-between text-xs text-gray-500">
                                                    <span>{new Date(order.delivery_date).toLocaleDateString()}</span>
                                                    <span className={`px-2 py-0.5 rounded-full ${order.status === 'Delivered' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                                                        }`}>{order.status}</span>
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </motion.div>
                </div>
            )}

            {showModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 overflow-y-auto sm:py-10">
                    <motion.div
                        initial={{ opacity: 0, y: 50 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-white dark:bg-gray-800 rounded-none sm:rounded-3xl w-full sm:max-w-2xl min-h-screen sm:min-h-0 shadow-2xl flex flex-col"
                    >
                        {/* Modal Header */}
                        <div className="p-6 border-b dark:border-gray-700 flex justify-between items-center bg-gray-50/50 dark:bg-gray-700/30 rounded-t-3xl">
                            <div>
                                <h2 className="text-2xl font-black">{editingCustomer ? 'Edit Records' : 'New Customer'}</h2>
                                <p className="text-xs text-gray-500 font-bold uppercase tracking-widest mt-1">
                                    {activeTab === 'personal' && 'Step 1: Identity & Contact'}
                                    {activeTab === 'measurements' && 'Step 2: Fitting Profile'}
                                    {activeTab === 'order' && 'Step 3: Initial Transaction'}
                                </p>
                            </div>
                            <button onClick={() => setShowModal(false)} className="p-2 hover:bg-white dark:hover:bg-gray-600 rounded-full transition-all text-gray-400 hover:text-black dark:hover:text-white border border-transparent hover:border-gray-200 shadow-sm"><X size={20} /></button>
                        </div>

                        {/* Tab Navigation */}
                        <div className="flex px-6 border-b dark:border-gray-700 bg-white dark:bg-gray-800">
                            {[
                                { id: 'personal', label: 'Identity' },
                                { id: 'measurements', label: 'Fitting' },
                                { id: 'order', label: 'Payment' }
                            ].map((tab) => (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`flex-1 py-4 text-[10px] font-black uppercase tracking-widest transition-all border-b-2 ${activeTab === tab.id
                                        ? 'border-primary text-primary'
                                        : 'border-transparent text-gray-400 hover:text-gray-600'
                                        }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>

                        <div className="p-6 overflow-y-auto max-h-[70vh] sm:max-h-[60vh]">
                            <form onSubmit={handleSubmit} className="space-y-6">
                                {activeTab === 'personal' && (
                                    <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                                        {!editingCustomer && (
                                            <div className="mb-6 bg-blue-50/50 dark:bg-blue-900/10 p-4 rounded-2xl border border-dashed border-blue-200 dark:border-blue-800 flex flex-col gap-3">
                                                <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
                                                    <Search size={14} />
                                                    <span className="text-[10px] font-black uppercase tracking-widest">Quick Auto-Fill</span>
                                                </div>
                                                <div className="flex gap-2">
                                                    <input
                                                        type="text"
                                                        placeholder="Enter phone to find..."
                                                        className="flex-1 p-2.5 bg-white dark:bg-gray-700 border dark:border-gray-600 rounded-xl outline-none focus:ring-2 focus:ring-primary font-bold text-sm"
                                                        value={searchPhone}
                                                        onChange={(e) => setSearchPhone(e.target.value)}
                                                    />
                                                    <button type="button" onClick={handleSearchCustomer} className="bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-400 px-4 py-2.5 rounded-xl border border-blue-200 dark:border-blue-800 font-black text-xs uppercase tracking-widest active:scale-95 transition-all shadow-sm">Search</button>
                                                </div>
                                            </div>
                                        )}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div className="space-y-1.5">
                                                <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Full Name</label>
                                                <input type="text" className="w-full p-3 bg-gray-50 dark:bg-gray-700/50 border dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-primary outline-none font-bold" required
                                                    value={formData.full_name} onChange={(e) => setFormData({ ...formData, full_name: e.target.value })} />
                                            </div>
                                            <div className="space-y-1.5">
                                                <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Phone Number</label>
                                                <input type="text" className="w-full p-3 bg-gray-50 dark:bg-gray-700/50 border dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-primary outline-none font-bold" required
                                                    value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} />
                                            </div>
                                            <div className="space-y-1.5">
                                                <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Address</label>
                                                <input type="text" className="w-full p-3 bg-gray-50 dark:bg-gray-700/50 border dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-primary outline-none font-bold"
                                                    value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} />
                                            </div>
                                            <div className="space-y-1.5">
                                                <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Cloth Type</label>
                                                <input type="text" className="w-full p-3 bg-gray-50 dark:bg-gray-700/50 border dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-primary outline-none font-bold"
                                                    value={formData.cloth_type} onChange={(e) => setFormData({ ...formData, cloth_type: e.target.value })} />
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => setActiveTab('measurements')}
                                            className="w-full mt-4 p-4 !bg-gray-100 !text-black font-black uppercase tracking-widest text-xs rounded-2xl hover:bg-gray-200 transition-all border border-gray-200"
                                        >
                                            Next: Measurements Profile
                                        </button>
                                    </motion.div>
                                )}

                                {activeTab === 'measurements' && (
                                    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
                                        <div className="grid grid-cols-2 xs:grid-cols-3 gap-4 bg-gray-50 dark:bg-gray-700/30 p-4 rounded-2xl border dark:border-gray-700">
                                            {['shoulder', 'chest', 'waist', 'length', 'sleeve', 'neck', 'wrist'].map((key) => (
                                                <div key={key}>
                                                    <label className="text-[9px] uppercase text-gray-400 font-black mb-1 block tracking-widest">{key}</label>
                                                    <input
                                                        type="number"
                                                        className="w-full p-3 bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-accent outline-none font-bold text-sm"
                                                        value={formData.measurements[key]}
                                                        onChange={(e) => setFormData({
                                                            ...formData,
                                                            measurements: { ...formData.measurements, [key]: e.target.value }
                                                        })}
                                                    />
                                                </div>
                                            ))}
                                        </div>
                                        <div className="flex gap-3 mt-6">
                                            <button
                                                type="button"
                                                onClick={() => setActiveTab('personal')}
                                                className="flex-1 p-4 bg-white dark:bg-gray-800 border dark:border-gray-700 font-black uppercase tracking-widest text-[10px] rounded-2xl"
                                            > Back </button>
                                            <button
                                                type="button"
                                                onClick={() => setActiveTab('order')}
                                                className="flex-[2] p-4 bg-gray-100 dark:bg-gray-700 font-black uppercase tracking-widest text-[10px] rounded-2xl"
                                            > Next: Initial Order </button>
                                        </div>
                                    </motion.div>
                                )}

                                {activeTab === 'order' && (
                                    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="space-y-4">
                                        <div className="bg-blue-50/50 dark:bg-blue-900/10 p-5 rounded-3xl border border-blue-100 dark:border-blue-800/50 space-y-4">
                                            <div className="grid grid-cols-1 xs:grid-cols-2 gap-4">
                                                <div className="space-y-1">
                                                    <label className="text-[9px] uppercase text-blue-500 font-black tracking-widest">Quantity</label>
                                                    <input type="number" className="w-full p-3 bg-white dark:bg-gray-800 border border-blue-100 dark:border-blue-900/40 rounded-xl font-bold text-sm outline-none focus:ring-2 focus:ring-primary" min="1"
                                                        value={formData.quantity} onChange={(e) => setFormData({ ...formData, quantity: e.target.value })} />
                                                </div>
                                                <div className="space-y-1">
                                                    <label className="text-[9px] uppercase text-blue-500 font-black tracking-widest">Total Price</label>
                                                    <input type="number" className="w-full p-3 bg-white dark:bg-gray-800 border border-blue-100 dark:border-blue-900/40 rounded-xl font-bold text-sm outline-none focus:ring-2 focus:ring-primary"
                                                        value={formData.total_amount} onChange={(e) => setFormData({ ...formData, total_amount: e.target.value })} />
                                                </div>
                                                <div className="space-y-1">
                                                    <label className="text-[9px] uppercase text-blue-500 font-black tracking-widest">Paid Now</label>
                                                    <input type="number" className="w-full p-3 bg-white dark:bg-gray-800 border border-blue-100 dark:border-blue-900/40 rounded-xl font-bold text-sm outline-none focus:ring-2 focus:ring-primary"
                                                        value={formData.initial_payment} onChange={(e) => setFormData({ ...formData, initial_payment: e.target.value })} />
                                                </div>
                                                <div className="space-y-1">
                                                    <label className="text-[9px] uppercase text-blue-500 font-black tracking-widest">Payment Date</label>
                                                    <input type="date" className="w-full p-3 bg-white dark:bg-gray-800 border border-blue-100 dark:border-blue-900/40 rounded-xl font-bold text-sm outline-none focus:ring-2 focus:ring-primary"
                                                        value={formData.payment_date} onChange={(e) => setFormData({ ...formData, payment_date: e.target.value })} />
                                                </div>
                                            </div>
                                        </div>

                                        <div className="pt-4 flex flex-col-reverse sm:flex-row gap-3">
                                            <button
                                                type="button"
                                                onClick={() => setActiveTab('measurements')}
                                                className="w-full sm:flex-1 p-4 bg-white dark:bg-gray-800 border dark:border-gray-700 font-black uppercase tracking-widest text-[10px] rounded-2xl"
                                            > Back </button>
                                            <button
                                                type="submit"
                                                className="w-full sm:flex-[2] py-4 bg-primary text-white rounded-2xl hover:bg-black transition-all shadow-xl shadow-primary/20 font-black uppercase tracking-widest text-xs active:scale-95"
                                            >
                                                {editingCustomer ? 'Update Records' : 'Complete Registration'}
                                            </button>
                                        </div>
                                    </motion.div>
                                )}
                            </form>
                        </div>
                    </motion.div>
                </div>
            )}
        </div>
    );
};

export default Customers;
