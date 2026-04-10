const Appointment = require('../models/Appointment');
const Customer = require('../models/Customer');

// @desc    Create new appointment
// @route   POST /api/appointments
// @access  Private
const createAppointment = async (req, res) => {
    const { customer_id, order_id, date, time, description } = req.body;

    const appointment = new Appointment({
        customer_id,
        order_id,
        date,
        time,
        description
    });

    const createdAppointment = await appointment.save();

    // Link to customer
    const customer = await Customer.findById(customer_id);
    if (customer) {
        customer.appointments.push(createdAppointment._id);
        await customer.save();
    }

    res.status(201).json(createdAppointment);
};

// @desc    Get all appointments
// @route   GET /api/appointments
// @access  Private
const getAppointments = async (req, res) => {
    const appointments = await Appointment.find({})
        .populate('customer_id', 'full_name phone address')
        .populate('order_id', 'cloth_type status')
        .sort({ date: 1 });
    res.json(appointments);
};

// @desc    Update appointment status
// @route   PATCH /api/appointments/:id/status
// @access  Private
const updateAppointmentStatus = async (req, res) => {
    const { status } = req.body;
    const appointment = await Appointment.findById(req.params.id);

    if (appointment) {
        appointment.status = status;
        const updated = await appointment.save();
        res.json(updated);
    } else {
        res.status(404).json({ message: 'Appointment not found' });
    }
};

const updateAppointment = async (req, res) => {
    const { customer_id, order_id, date, time, description, status } = req.body;
    const appointment = await Appointment.findById(req.params.id);

    if (appointment) {
        // Handle customer reference update if customer is changed
        if (customer_id && customer_id.toString() !== appointment.customer_id.toString()) {
            // Remove from old customer
            await Customer.findByIdAndUpdate(appointment.customer_id, {
                $pull: { appointments: appointment._id }
            });
            // Add to new customer
            const newCustomer = await Customer.findById(customer_id);
            if (newCustomer) {
                newCustomer.appointments.push(appointment._id);
                await newCustomer.save();
            }
            appointment.customer_id = customer_id;
        }

        appointment.date = date || appointment.date;
        appointment.time = time || appointment.time;
        appointment.description = description !== undefined ? description : appointment.description;
        appointment.status = status || appointment.status;
        appointment.order_id = req.body.order_id || appointment.order_id;

        const updatedAppointment = await appointment.save();
        const populated = await (await updatedAppointment.populate('customer_id', 'full_name phone address'))
            .populate('order_id', 'cloth_type status');
        res.json(populated);
    } else {
        res.status(404).json({ message: 'Appointment not found' });
    }
};

const deleteAppointment = async (req, res) => {
    const appointment = await Appointment.findById(req.params.id);

    if (appointment) {
        // Remove reference from customer before deleting
        await Customer.findByIdAndUpdate(appointment.customer_id, {
            $pull: { appointments: appointment._id }
        });

        await appointment.deleteOne();
        res.json({ message: 'Appointment removed' });
    } else {
        res.status(404).json({ message: 'Appointment not found' });
    }
};

module.exports = { createAppointment, getAppointments, updateAppointmentStatus, updateAppointment, deleteAppointment };
