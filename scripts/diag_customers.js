const path = require('path');
module.paths.push(path.join(__dirname, '../backend/node_modules'));

const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config({ path: path.join(__dirname, '../backend/.env') });

const Customer = require('../backend/models/Customer');
const Order = require('../backend/models/Order');
const Payment = require('../backend/models/Payment');

const run = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected to DB');

        const customers = await Customer.aggregate([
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
                    total_spent: 1,
                    total_paid: 1,
                    balance_owed: { $subtract: ['$total_spent', '$total_paid'] }
                }
            }
        ]);

        console.log('Aggregation result length:', customers.length);
        if (customers.length > 0) {
            console.log('Sample result:', JSON.stringify(customers[0], null, 2));
        }

        process.exit();
    } catch (err) {
        console.error('Aggregation Error:', err);
        process.exit(1);
    }
};

run();
