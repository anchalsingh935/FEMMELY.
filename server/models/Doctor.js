const mongoose = require("mongoose");

const doctorSchema = new mongoose.Schema(
  {
    // Login account of this doctor (set when a doctor registers)
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", unique: true, sparse: true },
    name: { type: String, required: true, trim: true },
    gender: { type: String, enum: ["female", "male", "other"], required: true },
    specialization: {
      type: String,
      required: true,
      enum: [
        "Gynecologist",
        "Dermatologist",
        "Psychologist",
        "Nutritionist",
        "General Physician",
      ],
    },
    qualification: { type: String, trim: true }, // jaise "MBBS, MD (OBG)"
    experienceYears: { type: Number, default: 0 },
    languages: [{ type: String }], // ["Hindi", "English"]
    mode: [{ type: String, enum: ["online", "offline"] }],
    city: { type: String, trim: true },
    clinicAddress: { type: String, trim: true },
    fee: { type: Number, required: true },
    about: { type: String, trim: true },
    rating: { type: Number, default: 0 },
    verified: { type: Boolean, default: false }, // NMC registration check ke baad true
    nmcRegNo: { type: String, trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Doctor", doctorSchema);