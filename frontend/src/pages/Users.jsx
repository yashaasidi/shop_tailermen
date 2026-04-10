import { useState, useEffect } from 'react';
import api from '../api/axios';
import { Trash2, UserPlus, Shield, Edit, Eye, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import useAuth from '../hooks/useAuth';
import Swal from 'sweetalert2';

const Users = () => {
    const [users, setUsers] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [viewingUser, setViewingUser] = useState(null);
    const [editingUser, setEditingUser] = useState(null);
    const [formData, setFormData] = useState({ username: '', password: '', role: 'staff' });
    const { user: currentUser } = useAuth();
    const [error, setError] = useState('');

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        try {
            const { data } = await api.get('/users');
            setUsers(data);
        } catch (error) {
            console.error('Error fetching users:', error);
        }
    };

    const handleOpenModal = (user = null) => {
        if (user) {
            setEditingUser(user);
            setFormData({ username: user.username, password: user.password, role: user.role });
        } else {
            setEditingUser(null);
            setFormData({ username: '', password: '', role: 'staff' });
        }
        setShowModal(true);
    };

    const handleAddUser = async (e) => {
        e.preventDefault();
        setError('');
        try {
            if (editingUser) {
                await api.put(`/users/${editingUser._id}`, formData);
                Swal.fire({ icon: 'success', title: 'Updated!', text: 'User updated successfully', timer: 1500, showConfirmButton: false });
            } else {
                await api.post('/users', formData);
                Swal.fire({ icon: 'success', title: 'Created!', text: 'User created successfully', timer: 1500, showConfirmButton: false });
            }
            setShowModal(false);
            fetchUsers();
        } catch (error) {
            console.error('Error saving user:', error);
            setError(error.response?.data?.message || 'Failed to save user');
        }
    };

    const handleDeleteUser = async (id) => {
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
                await api.delete(`/users/${id}`);
                fetchUsers();
                Swal.fire('Deleted!', 'User has been removed.', 'success');
            } catch (error) {
                console.error('Error deleting user:', error);
                Swal.fire('Error', 'Failed to delete user', 'error');
            }
        }
    };

    return (
        <div className="p-4 md:p-8 min-h-screen bg-background dark:bg-gray-900 text-text dark:text-white transition-colors duration-300">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                <h1 className="text-3xl font-bold">User Management</h1>
                <button
                    onClick={() => handleOpenModal()}
                    className="bg-primary text-white p-4 md:px-4 md:py-2 rounded-lg flex items-center justify-center gap-2 hover:bg-gray-800 transition-colors shadow-lg active:scale-95 font-bold"
                >
                    <UserPlus size={20} /> Add New User
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <AnimatePresence>
                    {users.map((user) => (
                        <motion.div
                            key={user._id}
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
                        >
                            <div className="flex items-center gap-4">
                                <div className={`p-3 rounded-full ${user.role === 'admin' ? 'bg-purple-100 text-purple-600' : 'bg-blue-100 text-blue-600'}`}>
                                    <Shield size={24} />
                                </div>
                                <div>
                                    <h3 className="font-bold text-lg">{user.username}</h3>
                                    <p className="text-sm text-gray-500 capitalize">{user.role}</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => setViewingUser(user)}
                                    className="text-gray-500 p-2 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-full transition-colors"
                                    title="View Details"
                                >
                                    <Eye size={20} />
                                </button>
                                <button
                                    onClick={() => handleOpenModal(user)}
                                    className="text-blue-500 p-2 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-full transition-colors"
                                    title="Edit User"
                                >
                                    <Edit size={20} />
                                </button>
                                {user._id !== currentUser._id && (
                                    <button
                                        onClick={() => handleDeleteUser(user._id)}
                                        className="text-red-500 p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors"
                                        title="Delete User"
                                    >
                                        <Trash2 size={20} />
                                    </button>
                                )}
                            </div>
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>

            {/* View User Modal */}
            {viewingUser && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 sm:p-4 overflow-y-auto">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="bg-white dark:bg-gray-800 p-6 sm:p-8 rounded-none sm:rounded-2xl w-full sm:max-w-md relative shadow-2xl min-h-screen sm:min-h-0"
                    >
                        <button onClick={() => setViewingUser(null)} className="absolute top-4 right-4 p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full">
                            <X size={20} />
                        </button>
                        <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
                            <Shield className="text-primary" /> User Details
                        </h2>

                        <div className="space-y-4">
                            <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-xl shadow-inner">
                                <label className="text-xs font-bold text-white uppercase opacity-70">Username</label>
                                <p className="text-lg font-bold text-white">{viewingUser.username}</p>
                            </div>
                            <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-xl shadow-inner">
                                <label className="text-xs font-bold text-white uppercase opacity-70">Password</label>
                                <p className="text-lg font-mono text-white font-bold">{viewingUser.password}</p>
                            </div>
                            <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-xl shadow-inner">
                                <label className="text-xs font-bold text-white uppercase opacity-70">Role</label>
                                <p className="text-lg capitalize text-white">{viewingUser.role}</p>
                            </div>
                        </div>

                        <button
                            onClick={() => setViewingUser(null)}
                            className="w-full mt-6 bg-primary text-white py-3 rounded-xl font-bold"
                        >
                            Close
                        </button>
                    </motion.div>
                </div>
            )}

            {showModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 sm:p-4 overflow-y-auto">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="bg-white dark:bg-gray-800 p-6 sm:p-8 rounded-none sm:rounded-2xl w-full sm:max-w-md shadow-2xl min-h-screen sm:min-h-0"
                    >
                        <h2 className="text-2xl font-bold mb-6">{editingUser ? 'Edit User' : 'Create New User'}</h2>
                        {error && <p className="text-red-500 text-sm mb-4">{error}</p>}
                        <form onSubmit={handleAddUser} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium mb-1">Username</label>
                                <input
                                    type="text"
                                    required
                                    className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"
                                    value={formData.username}
                                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Password</label>
                                <input
                                    type="text" // Always show as text as per user request
                                    required
                                    className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600 font-mono"
                                    value={formData.password}
                                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Role</label>
                                <select
                                    className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"
                                    value={formData.role}
                                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                                >
                                    <option value="staff">Staff</option>
                                    <option value="admin">Admin</option>
                                </select>
                            </div>

                            <div className="flex justify-end gap-3 mt-6">
                                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">Cancel</button>
                                <button type="submit" className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-gray-800">
                                    {editingUser ? 'Update User' : 'Create User'}
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </div>
            )}
        </div>
    );
};

export default Users;
