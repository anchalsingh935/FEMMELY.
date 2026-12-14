const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();
require("dotenv").config();
const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");
const { protect } = require("../middleware/auth");
const { generateToken04 } = require("../utils/zegoToken");

// =====================================
// GET /api/video/token/:appointmentId
// Gives the patient or the doctor of a CONFIRMED video appointment
// a ZEGOCLOUD token for the room of that appointment.
// =====================================
router.get("/token/:appointmentId", protect, async (req, res) => {
  try {
    const { appointmentId } = req.params;

    if (!mongoose.isValidObjectId(appointmentId)) {
      return res.status(400).json({ message: "Invalid appointment ID" });
    }

    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    const doctor = await Doctor.findById(appointment.doctorId);
    const userId = String(req.user._id);

    const isPatient = String(appointment.patientId) === userId;
    const isDoctor = !!doctor && !!doctor.userId && String(doctor.userId) === userId;

    if (!isPatient && !isDoctor) {
      return res.status(403).json({ message: "This appointment does not belong to you" });
    }

    if (appointment.consultationType !== "VIDEO") {
      return res.status(400).json({ message: "This is not a video appointment" });
    }

    if (appointment.status !== "CONFIRMED") {
      return res.status(403).json({ message: "The doctor has not confirmed this appointment yet" });
    }

    const appId = Number(process.env.ZEGO_APP_ID);
    const secret = process.env.ZEGO_SERVER_SECRET;

    if (!appId || !secret) {
      return res.status(500).json({ message: "Video calling is not configured on the server" });
    }

    const token = generateToken04(appId, userId, secret, 3600);

    res.json({
      appId,
      token,
      roomId: String(appointment._id),
      userId,
      userName: req.user.name,
    });
  } catch (error) {
    console.error("Video token error:", error);
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
