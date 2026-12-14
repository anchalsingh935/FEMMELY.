const mongoose = require("mongoose");

const appointmentSchema = new mongoose.Schema({
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },

  doctorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Doctor",
    required: true
  },

  appointmentDate: Date,
  timeSlot: String,
  consultationType: String,

  status: {
    type: String,
    enum: ["PENDING", "CONFIRMED", "COMPLETED", "REJECTED"],
    default: "PENDING"
  }
});

module.exports = mongoose.model("Appointment", appointmentSchema);