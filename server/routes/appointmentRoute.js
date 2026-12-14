const express = require("express");
const router = express.Router();

const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");
const {protect} = require("../middleware/auth");

// Finds the Doctor profile that belongs to a logged-in doctor account
const getDoctorProfile = async (user) => {
  if (user.role !== "doctor") return null;
  return Doctor.findOne({ userId: user._id });
};


// =====================================
// 1. PATIENT BOOKS AN APPOINTMENT
// POST /api/appointments
// =====================================

router.post("/", protect, async (req, res) => {
  try {

    const patientId = req.user.id;

    // Get appointment details from frontend
    const {
      doctorId,
      appointmentDate,
      timeSlot,
      consultationType
    } = req.body;

    // Validate required fields
    if (!doctorId || !appointmentDate || !timeSlot || !consultationType) {
      return res.status(400).json({
        message: "Please provide all appointment details"
      });
    }

    // Check whether doctor exists and is verified
    const doctor = await Doctor.findOne({
      _id: doctorId,
      verified: true
    });

    if (!doctor) {
      return res.status(404).json({
        message: "Doctor not found"
      });
    }

    // Create appointment
    const appointment = await Appointment.create({
      patientId,
      doctorId,
      appointmentDate,
      timeSlot,
      consultationType,
      status: "PENDING"
    });

    res.status(201).json({
      success: true,
      message: "Appointment booked successfully",
      appointment
    });

  } catch (error) {
    console.error("Booking error:", error);

    res.status(500).json({
      message: error.message
    });
  }
});


// =====================================
// 2. PATIENT VIEWS THEIR APPOINTMENTS
// GET /api/appointments/my-appointments
// =====================================

router.get("/my-appointments", protect, async (req, res) => {
  try {

    const patientId = req.user.id;

    const appointments = await Appointment.find({
      patientId
    })
      .populate("doctorId", "name specialization fee")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      appointments
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});


// =====================================
// 3. DOCTOR VIEWS THEIR APPOINTMENTS
// GET /api/appointments/doctor-appointments
// =====================================

router.get("/doctor-appointments", protect, async (req, res) => {
  try {

    // appointments store the Doctor profile id, so find the profile of the logged-in doctor
    const doctor = await getDoctorProfile(req.user);

    if (!doctor) {
      return res.status(403).json({
        message: "Only doctors can view doctor appointments"
      });
    }

    const appointments = await Appointment.find({
      doctorId: doctor._id
    })
      .populate("patientId", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      appointments
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});


// =====================================
// 4. DOCTOR ACCEPTS OR REJECTS APPOINTMENT
// PUT /api/appointments/:id/status
// =====================================

router.put("/:id/status", protect, async (req, res) => {
  try {

    const doctor = await getDoctorProfile(req.user);

    if (!doctor) {
      return res.status(403).json({
        message: "Only doctors can update appointment status"
      });
    }

    let { status } = req.body;

    if (status === "ACCEPTED") status = "CONFIRMED"; // older name for CONFIRMED

    if (!["CONFIRMED", "REJECTED", "COMPLETED"].includes(status)) {
      return res.status(400).json({
        message: "Invalid appointment status"
      });
    }

    const appointment = await Appointment.findOneAndUpdate(
      {
        _id: req.params.id,
        doctorId: doctor._id
      },
      {
        status
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!appointment) {
      return res.status(404).json({
        message: "Appointment not found"
      });
    }

    res.status(200).json({
      success: true,
      message: `Appointment ${status.toLowerCase()} successfully`,
      appointment
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});


module.exports = router;