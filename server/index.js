require("node:dns/promises").setServers(["8.8.8.8", "1.1.1.1"]);
require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const helmet = require("helmet");

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Femmely API is running successfully!"
  });
});

const authRoutes = require("./routes/auth");
app.use("/api/auth", authRoutes);

const doctorRoutes = require("./routes/doctors");
app.use("/api/doctors", doctorRoutes);

const conversationRoutes = require("./routes/conversations");
app.use("/api/conversations", conversationRoutes);

const appointmentRoutes = require("./routes/appointmentRoute");
app.use("/api/appointments", appointmentRoutes);

const videoRoutes = require("./routes/video");
const wellnessRoutes = require("./routes/wellness");
app.use("/api/video", videoRoutes);
app.use("/api/wellness", wellnessRoutes);

app.get("/api/health", (req, res) => res.json({ status: "ok", app: "Femmely" }));

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => app.listen(5000, () => console.log("Server running on port 5000")))
  .catch((err) => console.error("DB error:", err.message));
