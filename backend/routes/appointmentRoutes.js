const express = require('express');
const router = express.Router();
const { createAppointment, getAppointments, updateAppointmentStatus, updateAppointment, deleteAppointment } = require('../controllers/appointmentController');
const { protect, admin } = require('../middleware/authMiddleware');

router.route('/')
    .post(protect, createAppointment)
    .get(protect, getAppointments);

router.patch('/:id/status', protect, updateAppointmentStatus);

router.route('/:id')
    .put(protect, updateAppointment)
    .delete(protect, deleteAppointment);

module.exports = router;
