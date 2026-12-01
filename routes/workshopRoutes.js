const express = require("express");

const {
  createWorkshop,
  getWorkshops,
  getWorkshopById,
  updateWorkshop,
} = require("../controllers/workshopController");

const {
  protect,
  requireStaff,
} = require("../middleware/authMiddleware");

const router = express.Router();

// Public routes
router.get("/", getWorkshops);
router.get("/:id", getWorkshopById);

// Staff-only routes
router.post("/", protect, requireStaff, createWorkshop);
router.patch("/:id", protect, requireStaff, updateWorkshop);

module.exports = router;