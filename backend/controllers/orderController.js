const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Customer = require('../models/Customer');

// @desc    Create new order
// @route   POST /api/orders
// @access  Private
const createOrder = async (req, res) => {
    const { customer_id, cloth_type, quantity, delivery_date, total_price, status, measurements } = req.body;

    try {
        const order = new Order({
            customer_id,
            cloth_type,
            quantity,
            delivery_date,
            total_price,
            status: status || 'Pending',
            measurements: measurements || {},
            created_by: req.user._id
        });

        const createdOrder = await order.save();

        // Sync measurements to customer profile
        if (measurements && customer_id) {
            await Customer.findByIdAndUpdate(customer_id, { measurements });
        }

        res.status(201).json(createdOrder);
    } catch (error) {
        console.error('[CreateOrder Error]:', error.message);
        res.status(400).json({ message: 'Failed to create order', error: error.message });
    }
};

// @desc    Get all orders with payment info
// @route   GET /api/orders
// @access  Private
const getOrders = async (req, res) => {
    const pCount = await Payment.countDocuments();
    const oCount = await Order.countDocuments();
    console.log(`[DEBUG] DB Stats: Orders=${oCount}, Payments=${pCount}`);

    const orders = await Order.aggregate([
        {
            $lookup: {
                from: 'customers',
                localField: 'customer_id',
                foreignField: '_id',
                as: 'customer'
            }
        },
        { $unwind: { path: '$customer', preserveNullAndEmptyArrays: true } },
        {
            $lookup: {
                from: 'payments',
                localField: '_id',
                foreignField: 'order_id',
                as: 'payments'
            }
        },
        {
            $addFields: {
                total_paid: { $sum: '$payments.paid_amount' }
            }
        },
        {
            $lookup: {
                from: 'users',
                localField: 'created_by',
                foreignField: '_id',
                as: 'creator'
            }
        },
        { $unwind: { path: '$creator', preserveNullAndEmptyArrays: true } },
        {
            $project: {
                customer_id: 1,
                cloth_type: 1,
                quantity: 1,
                delivery_date: 1,
                status: 1,
                total_price: 1,
                total_paid: 1,
                measurements: 1,
                payments: 1,
                customer: 1,
                'creator.username': 1,
                createdAt: 1
            }
        },
        { $sort: { createdAt: -1 } }
    ]);
    console.log(`[DEBUG] getOrders: returning ${orders.length} orders`);
    if (orders.length > 0) {
        console.log(`[DEBUG] Sample Order ID: ${orders[0]._id}, total_paid: ${orders[0].total_paid}, payments count: ${orders[0].payments?.length}`);
    }
    res.json(orders);
};

// @desc    Update order details
// @route   PUT /api/orders/:id
// @access  Private
const updateOrder = async (req, res) => {
    const { cloth_type, quantity, delivery_date, total_price, status, measurements } = req.body;
    const order = await Order.findById(req.params.id);

    if (order) {
        order.cloth_type = cloth_type || order.cloth_type;
        order.quantity = quantity || order.quantity;
        order.delivery_date = delivery_date || order.delivery_date;
        order.total_price = total_price || order.total_price;
        order.status = status || order.status;
        if (measurements) {
            order.measurements = { ...order.measurements, ...measurements };
        }

        const updatedOrder = await order.save();

        // Sync to Customer profile
        if (measurements && order.customer_id) {
            await Customer.findByIdAndUpdate(order.customer_id, {
                measurements: order.measurements
            });
        }

        res.json(updatedOrder);
    } else {
        res.status(404).json({ message: 'Order not found' });
    }
};

// @desc    Update order status
// @route   PATCH /api/orders/:id/status
// @access  Private
const updateOrderStatus = async (req, res) => {
    const { status } = req.body;
    const order = await Order.findById(req.params.id);

    if (order) {
        order.status = status;
        const updatedOrder = await order.save();
        res.json(updatedOrder);
    } else {
        res.status(404).json({ message: 'Order not found' });
    }
};

// @desc    Delete order
// @route   DELETE /api/orders/:id
// @access  Private
const deleteOrder = async (req, res) => {
    const order = await Order.findById(req.params.id);

    if (order) {
        await order.deleteOne();
        // Optionally delete associated payments
        await Payment.deleteMany({ order_id: req.params.id });
        res.json({ message: 'Order removed' });
    } else {
        res.status(404).json({ message: 'Order not found' });
    }
};

module.exports = { createOrder, getOrders, updateOrder, updateOrderStatus, deleteOrder };
