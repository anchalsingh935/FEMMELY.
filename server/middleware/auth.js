const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization;

    if (!header || !header.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Pehle login karein" });
    }

    const token = header.split(" ")[1];
    console.log("---------------------token is-------------------------", token)
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ message: "User nahi mila" });
    }

    req.user = user;
    next();
  } catch (err) {
    console.log("Auth error:", err);
    res.status(401).json({ message: "Token galat ya expire ho gaya hai" });
  }
};

module.exports = { protect };