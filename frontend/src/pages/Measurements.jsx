import { useState, useEffect } from 'react';
import api from '../api/axios';
import { Search, Save, User, Ruler } from 'lucide-react';
import { motion } from 'framer-motion';

const Measurements = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const [customers, setCustomers] = useState([]);
    const [selectedCustomer, setSelectedCustomer] = useState(null);
    const [measurements, setMeasurements] = useState({
        shoulder: '', chest: '', waist: '', length: '', sleeve: ''
    });
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');

    useEffect(() => {
        if (searchTerm.length > 2) {
            searchCustomers();
        }
    }, [searchTerm]);

    const searchCustomers = async () => {
        try {
            const { data } = await api.get('/customers');
            const filtered = data.filter(c =>
                c.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                c.phone.includes(searchTerm)
            );
            setCustomers(filtered);
        } catch (error) {
            console.error(error);
        }
    };

    const handleSelectCustomer = async (customer) => {
        setSelectedCustomer(customer);
        setSearchTerm('');
        setCustomers([]);
        fetchMeasurements(customer._id);
    };

    const fetchMeasurements = async (customerId) => {
        try {
            setLoading(true);
            const { data } = await api.get(`/measurements/${customerId}`);
            if (data) setMeasurements(data);
        } catch (error) {
            // Reset if not found
            setMeasurements({ shoulder: '', chest: '', waist: '', length: '', sleeve: '' });
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async (e) => {
        e.preventDefault();
        try {
            await api.post('/measurements', { ...measurements, customer_id: selectedCustomer._id });
            setMessage('Measurements saved successfully!');
            setTimeout(() => setMessage(''), 3000);
        } catch (error) {
            console.error(error);
            setMessage('Error saving measurements');
        }
    };

    return (
        <div className="p-4 md:p-8 min-h-screen bg-background dark:bg-gray-900 transition-colors duration-300">
            <h1 className="text-3xl font-bold text-primary mb-8">Measurements</h1>

            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 max-w-2xl mx-auto transition-colors duration-300">
                <div className="relative mb-6">
                    <Search className="absolute left-3 top-3 text-gray-400" size={20} />
                    <input
                        type="text"
                        placeholder="Search customer by name or phone..."
                        className="w-full pl-10 p-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg outline-none focus:border-accent font-medium dark:text-white"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    {customers.length > 0 && (
                        <div className="absolute top-full left-0 w-full bg-white dark:bg-gray-800 shadow-lg rounded-lg mt-1 z-10 border border-gray-100 dark:border-gray-700">
                            {customers.map(c => (
                                <div
                                    key={c._id}
                                    onClick={() => handleSelectCustomer(c)}
                                    className="p-3 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer border-b dark:border-gray-700 last:border-0 flex items-center gap-3"
                                >
                                    <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center text-primary">
                                        <User size={16} />
                                    </div>
                                    <div>
                                        <p className="font-semibold">{c.full_name}</p>
                                        <p className="text-xs text-gray-500">{c.phone}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {selectedCustomer ? (
                    <motion.form
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        onSubmit={handleSave}
                        className="space-y-6"
                    >
                        <div className="flex items-center gap-3 pb-4 border-b border-gray-100 dark:border-gray-700">
                            <div className="w-12 h-12 bg-primary text-white rounded-full flex items-center justify-center text-xl font-bold">
                                {selectedCustomer.full_name.charAt(0)}
                            </div>
                            <div>
                                <h3 className="text-xl font-bold dark:text-white">{selectedCustomer.full_name}</h3>
                                <p className="text-gray-400 dark:text-gray-500">{selectedCustomer.phone}</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {['Shoulder', 'Chest', 'Waist', 'Length', 'Sleeve'].map((field) => (
                                <div key={field}>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{field}</label>
                                    <div className="relative">
                                        <input
                                            type="number"
                                            step="0.1"
                                            className="w-full p-3 bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-lg outline-none focus:border-accent pr-8 dark:text-white"
                                            value={measurements[field.toLowerCase()]}
                                            onChange={(e) => setMeasurements({ ...measurements, [field.toLowerCase()]: e.target.value })}
                                        />
                                        <span className="absolute right-3 top-3 text-gray-400 dark:text-gray-500 text-sm">inc</span>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {message && <p className="text-green-600 text-center font-medium">{message}</p>}

                        <button
                            type="submit"
                            className="w-full bg-primary text-white p-3 rounded-lg hover:bg-gray-800 transition-colors flex items-center justify-center gap-2"
                        >
                            <Save size={20} /> Save Measurements
                        </button>
                    </motion.form>
                ) : (
                    <div className="text-center py-12 text-gray-400">
                        <Ruler size={48} className="mx-auto mb-4 opacity-50" />
                        <p>Select a customer to view or add measurements</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Measurements;
