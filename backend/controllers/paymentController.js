const Payment = require('../models/Payment');
const Order = require('../models/Order');
const Customer = require('../models/Customer');

// @desc    Add payment
// @route   POST /api/payments
// @access  Private
const addPayment = async (req, res) => {
    const { order_id, paid_amount, remaining_amount, payment_status, payment_date } = req.body;

    const payment = new Payment({
        order_id,
        paid_amount,
        remaining_amount,
        payment_status,
        payment_date: payment_date || Date.now()
    });

    const createdPayment = await payment.save();
    res.status(201).json(createdPayment);
};

// @desc    Get payments by order ID
// @route   GET /api/payments/:orderId
// @access  Private
const getPaymentsByOrderId = async (req, res) => {
    const payments = await Payment.find({ order_id: req.params.orderId });
    res.json(payments);
};

// @desc    Get payment statistics (Today, Week, Month, Year, Total)
// @route   GET /api/payments/stats/summary
// @access  Private (Admin)
const getPaymentStats = async (req, res) => {
    try {
        // Forcing Somalia Time (GMT+3)
        const getSomaliaDate = () => {
            const d = new Date();
            const utc = d.getTime() + (d.getTimezoneOffset() * 60000);
            return new Date(utc + (3600000 * 3));
        };

        const now = getSomaliaDate();

        // Start of Day (12:00 AM Somalia)
        const startOfDay = new Date(now);
        startOfDay.setHours(0, 0, 0, 0);

        // START OF WEEK (Somalia: Saturday Start)
        const currentDay = now.getDay(); // 0(Sun) - 6(Sat)
        const diffToSat = (currentDay + 1) % 7;
        const startOfWeek = new Date(now);
        startOfWeek.setDate(now.getDate() - diffToSat);
        startOfWeek.setHours(0, 0, 0, 0);

        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const startOfYear = new Date(now.getFullYear(), 0, 1);

        // Aggregation for Summary Stats using payment_date
        const stats = await Payment.aggregate([
            {
                $group: {
                    _id: null,
                    total: { $sum: "$paid_amount" },
                    today: { $sum: { $cond: [{ $gte: ["$payment_date", startOfDay] }, "$paid_amount", 0] } },
                    week: { $sum: { $cond: [{ $gte: ["$payment_date", startOfWeek] }, "$paid_amount", 0] } },
                    month: { $sum: { $cond: [{ $gte: ["$payment_date", startOfMonth] }, "$paid_amount", 0] } },
                    year: { $sum: { $cond: [{ $gte: ["$payment_date", startOfYear] }, "$paid_amount", 0] } }
                }
            }
        ]);

        // Aggregation for Weekly Breakdown using payment_date and Balance
        const weeklyBreakdown = await Payment.aggregate([
            { $match: { payment_date: { $gte: startOfWeek } } },
            {
                $group: {
                    _id: { $dayOfWeek: "$payment_date" },
                    date: { $first: { $dateToString: { format: "%Y-%m-%d", date: "$payment_date" } } },
                    total: { $sum: "$paid_amount" }
                }
            },
            { $sort: { "_id": 1 } }
        ]);

        // Calculate weekly balances (for orders created this week)
        const weeklyBalances = await Order.aggregate([
            { $match: { createdAt: { $gte: startOfWeek } } },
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
                    order_balance: { $subtract: ["$total_price", { $sum: "$payments.paid_amount" }] }
                }
            },
            {
                $group: {
                    _id: { $dayOfWeek: "$createdAt" },
                    balance: { $sum: "$order_balance" }
                }
            }
        ]);

        // Merge balances into weeklyBreakdown
        const mergedWeekly = weeklyBreakdown.map(wb => ({
            ...wb,
            balance: weeklyBalances.find(b => b._id === wb._id)?.balance || 0
        }));

        // Aggregation for Monthly Breakdown for the current year
        const monthlyBreakdown = await Payment.aggregate([
            { $match: { payment_date: { $gte: startOfYear } } },
            {
                $group: {
                    _id: { $month: "$payment_date" },
                    total: { $sum: "$paid_amount" }
                }
            },
            { $sort: { "_id": 1 } }
        ]);

        // Monthly Balances
        const monthlyBalances = await Order.aggregate([
            { $match: { createdAt: { $gte: startOfYear } } },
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
                    order_balance: { $subtract: ["$total_price", { $sum: "$payments.paid_amount" }] }
                }
            },
            {
                $group: {
                    _id: { $month: "$createdAt" },
                    balance: { $sum: "$order_balance" }
                }
            }
        ]);

        const mergedMonthly = monthlyBreakdown.map(mb => ({
            ...mb,
            balance: monthlyBalances.find(b => b._id === mb._id)?.balance || 0
        }));

        // Yearly Trends (Last few years)
        const yearlyBreakdown = await Payment.aggregate([
            {
                $group: {
                    _id: { $year: "$payment_date" },
                    total: { $sum: "$paid_amount" }
                }
            },
            { $sort: { "_id": -1 } },
            { $limit: 5 }
        ]);

        const yearlyBalances = await Order.aggregate([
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
                    order_balance: { $subtract: ["$total_price", { $sum: "$payments.paid_amount" }] }
                }
            },
            {
                $group: {
                    _id: { $year: "$createdAt" },
                    balance: { $sum: "$order_balance" }
                }
            }
        ]);

        const mergedYearly = yearlyBreakdown.map(yb => ({
            ...yb,
            balance: yearlyBalances.find(b => b._id === yb._id)?.balance || 0
        }));

        // Calculate Global Balance
        const ordersTotal = await Order.aggregate([{ $group: { _id: null, sum: { $sum: "$total_price" } } }]);
        const paymentsTotal = await Payment.aggregate([{ $group: { _id: null, sum: { $sum: "$paid_amount" } } }]);
        const balance = (ordersTotal[0]?.sum || 0) - (paymentsTotal[0]?.sum || 0);

        // Count Delivered Orders & Total Customers
        const deliveredCount = await Order.countDocuments({ status: 'Delivered' });
        const customerCount = await Customer.countDocuments();

        console.log('[DEBUG] getPaymentStats: successfully calculated summary');
        res.json({
            ...(stats[0] || { total: 0, today: 0, week: 0, month: 0, year: 0 }),
            balance,
            deliveredCount,
            customerCount,
            weeklyBreakdown: mergedWeekly,
            monthlyBreakdown: mergedMonthly,
            yearlyBreakdown: mergedYearly
        });
    } catch (error) {
        console.error('[ERROR] getPaymentStats Aggregation:', error);
        res.status(500).json({ message: 'Error calculating payment statistics', error: error.message });
    }
};

// @desc    Get all payments
// @route   GET /api/payments
// @access  Private (Admin)
const getAllPayments = async (req, res) => {
    const payments = await Payment.find({})
        .populate({
            path: 'order_id',
            populate: { path: 'customer_id', select: 'full_name phone' }
        })
        .sort({ createdAt: -1 });
    res.json(payments);
};

module.exports = { addPayment, getPaymentsByOrderId, getPaymentStats, getAllPayments };
