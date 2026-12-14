const { protect } = require("../middleware/auth");
const express = require("express");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Doctor = require("../models/Doctor");

const router = express.Router();

// Token banane ka helper
const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });

// POST /api/auth/signup
router.post("/signup", async (req, res) => {
  try {
    const {
      role, name, email, password, language,
      // extra fields, only used when role is "doctor"
      specialization, gender, fee, city, qualification, nmcRegNo,
    } = req.body;
    const userRole = role === "doctor" ? "doctor" : "patient";

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "name, email and password is must"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const exists = await User.findOne({
      email: normalizedEmail
    });

    if (exists) {
      return res.status(400).json({
        message: "Already have an account"
      });
    }

    if (userRole === "doctor" && (!specialization || !gender || !fee)) {
      return res.status(400).json({
        message: "Doctors must provide specialization, gender and consultation fee"
      });
    }

    const user = await User.create({
      name,
      email: normalizedEmail,
      password,
      language,
      role: userRole
    });

    let doctor = null;
    if (userRole === "doctor") {
      try {
        // If a doctor with this registration number already exists in the
        // database and is not linked to an account yet, link it to this account.
        if (nmcRegNo && nmcRegNo.trim()) {
          doctor = await Doctor.findOneAndUpdate(
            { nmcRegNo: nmcRegNo.trim(), userId: null },
            { userId: user._id },
            { new: true }
          );
        }

        if (!doctor) {
          doctor = await Doctor.create({
            userId: user._id,
            name,
            gender,
            specialization,
            fee: Number(fee),
            city,
            qualification,
            nmcRegNo: nmcRegNo && nmcRegNo.trim() ? nmcRegNo.trim() : undefined,
            mode: ["online"],
            // new doctors stay hidden from patients until verified
            verified: process.env.AUTO_VERIFY_DOCTORS === "true",
          });
        }
      } catch (doctorErr) {
        await User.findByIdAndDelete(user._id); // do not leave a half-created account
        throw doctorErr;
      }
    }

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      language: user.language,
      role: user.role,
      doctorId: doctor ? doctor._id : undefined,
      token: generateToken(user._id),
    });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    if (!email || !password) {
      return res.status(400).json({ message: "enter Email or Password" });
    }

    // password by default hidden hai, isliye .select("+password")
    const user = await User.findOne({
      email: normalizedEmail
    }).select("+password");
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: "Email or password is wrong" });
    }

    let doctorId;
    if (user.role === "doctor") {
      const doctor = await Doctor.findOne({ userId: user._id }).select("_id");
      doctorId = doctor ? doctor._id : undefined;
    }

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      language: user.language,
      role: user.role,
      doctorId,
      token: generateToken(user._id),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/auth/me (protected)
router.get("/me", protect, (req, res) => {
  res.json({
    _id: req.user._id,
    name: req.user.name,
    email: req.user.email,
    language: req.user.language,
    role: req.user.role,
  });
});
module.exports = router;