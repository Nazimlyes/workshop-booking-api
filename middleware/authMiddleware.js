
const jwt = require("jsonwebtoken");
const User = require("../models/User");


const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;


    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

   
    const decoded = jwt.verify(token, process.env.JWT_SECRET);


    const user = await User.findById(decoded.sub).select("_id name email role");

    if (!user) {
      return res.status(401).json({
        message: "User no longer exists",
      });
    }

    req.user = user;

    next();
  } catch (error) {
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError"
    ) {
      return res.status(401).json({
        message: "Invalid or expired token",
      });
    }

    console.error("Authentication error:", error.message);

    return res.status(500).json({
      message: "Authentication error",
    });
  }
};


const requireStaff = (req, res, next) => {
  if (!req.user || req.user.role !== "staff") {
    return res.status(403).json({
      message: "Staff access required",
    });
  }

  next();
};


const requireMember = (req, res, next) => {
  if (!req.user || req.user.role !== "member") {
    return res.status(403).json({
      message: "Member access required",
    });
  }

  next();
};

module.exports = {
  protect,
  requireStaff,
  requireMember,
};
