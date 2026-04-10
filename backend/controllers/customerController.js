const Customer = require('../models/Customer');
const Order = require('../models/Order');
const Payment = require('../models/Payment');

// @desc    Create new customer with measurements and optional initial order/payment
// @route   POST /api/customers
// @access  Private
const createCustomer = async (req, res) => {
    const { full_name, phone, address, cloth_type, measurements, initial_payment, payment_date, total_amount, quantity } = req.body;

    try {
        // 1. Create Customer
        const customer = await Customer.create({
            full_name,
            phone,
            address,
            cloth_type,
            measurements: measurements || {},
            status: 'Register',
            created_by: req.user._id
        });

        // 2. If there is an initial payment/order details, create an Order and Payment
        if (initial_payment && total_amount) {
            const order = await Order.create({
                customer_id: customer._id,
                cloth_type: cloth_type || 'Custom',
                quantity: parseInt(quantity) || 1, // Use provided quantity or default to 1
                delivery_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // Default 7 days delivery
                total_price: parseFloat(total_amount),
                status: 'Pending'
            });

            if (initial_payment > 0) {
                await Payment.create({
                    order_id: order._id,
                    paid_amount: parseFloat(initial_payment),
                    remaining_amount: parseFloat(total_amount) - parseFloat(initial_payment),
                    payment_status: parseFloat(initial_payment) >= parseFloat(total_amount) ? 'Paid' : 'Partial',
                    payment_date: payment_date ? new Date(payment_date) : Date.now()
                });
            }
        }

        res.status(201).json(customer);
    } catch (error) {
        res.status(400);
        throw new Error(error.message);
    }
};

// @desc    Get all customers
// @route   GET /api/customers
// @access  Private
const getCustomers = async (req, res) => {
    try {
        const { search } = req.query;
        let query = {};

        if (search) {
            query = {
                $or: [
                    { full_name: { $regex: search, $options: 'i' } },
                    { phone: { $regex: search, $options: 'i' } }
                ]
            };
        }

        const matchStage = search ? { $match: query } : { $match: {} };

        const customers = await Customer.aggregate([
            matchStage,
            {
                $lookup: {
                    from: 'orders',
                    localField: '_id',
                    foreignField: 'customer_id',
                    as: 'orders'
                }
            },
            {
                $lookup: {
                    from: 'users',
                    localField: 'created_by',
                    foreignField: '_id',
                    as: 'created_by'
                }
            },
            { $unwind: { path: '$created_by', preserveNullAndEmptyArrays: true } },
            {
                $lookup: {
                    from: 'payments',
                    localField: 'orders._id',
                    foreignField: 'order_id',
                    as: 'all_payments'
                }
            },
            {
                $addFields: {
                    total_spent: { $sum: '$orders.total_price' },
                    total_paid: { $sum: '$all_payments.paid_amount' }
                }
            },
            {
                $project: {
                    full_name: 1,
                    phone: 1,
                    address: 1,
                    cloth_type: 1,
                    measurements: 1,
                    status: 1,
                    total_spent: 1,
                    total_paid: 1,
                    balance_owed: { $subtract: ['$total_spent', '$total_paid'] },
                    payments: '$all_payments',
                    'created_by.username': 1,
                    createdAt: 1
                }
            },
            { $sort: { createdAt: -1 } }
        ]);
        console.log(`[DEBUG] getCustomers: returning ${customers.length} results (search: ${search || 'none'})`);
        res.json(customers);
    } catch (error) {
        console.error('[ERROR] getCustomers Aggregation:', error);
        res.status(500).json({ message: 'Error fetching customers', error: error.message });
    }
};

// @desc    Get customer by ID
// @route   GET /api/customers/:id
// @access  Private
const getCustomerById = async (req, res) => {
    const customer = await Customer.findById(req.params.id)
        .populate('appointments')
        .populate('created_by', 'username');
    if (customer) {
        res.json(customer);
    } else {
        res.status(404).json({ message: 'Customer not found' });
    }
};

// @desc    Update customer details, measurements, or status
// @route   PUT /api/customers/:id
// @access  Private
const updateCustomer = async (req, res) => {
    const { full_name, phone, address, cloth_type, measurements, status } = req.body;
    const customer = await Customer.findById(req.params.id);

    if (customer) {
        customer.full_name = full_name || customer.full_name;
        customer.phone = phone || customer.phone;
        customer.address = address || customer.address;
        customer.cloth_type = cloth_type || customer.cloth_type;
        // Deep merge measurements if needed, or just replace. Using replace for simplicity but ensuring object exists.
        if (measurements) {
            customer.measurements = { ...customer.measurements, ...measurements };
        }
        customer.status = status || customer.status;

        const updatedCustomer = await customer.save();
        res.json(updatedCustomer);
    } else {
        res.status(404).json({ message: 'Customer not found' });
    }
};

// @desc    Delete customer
// @route   DELETE /api/customers/:id
// @access  Private
const deleteCustomer = async (req, res) => {
    const customer = await Customer.findById(req.params.id);

    if (customer) {
        await customer.deleteOne();
        res.json({ message: 'Customer removed' });
    } else {
        res.status(404).json({ message: 'Customer not found' });
    }
};

module.exports = { createCustomer, getCustomers, getCustomerById, updateCustomer, deleteCustomer };
