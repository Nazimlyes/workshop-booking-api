
const express = require("express");

const {
  createBooking,
  getMyBookings,
  cancelBooking,
} = require("../controllers/bookingController");

const {
  protect,
  requireMember,
} = require("../middleware/authMiddleware");

const router = express.Router();


router.get(
  "/bookings/mine",
  protect,
  requireMember,
  getMyBookings
);


router.delete(
  "/bookings/:id",
  protect,
  requireMember,
  cancelBooking
);

router.post(
  "/workshops/:id/bookings",
  protect,
  requireMember,
  createBooking
);

module.exports = router;
