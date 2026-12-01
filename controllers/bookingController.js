
const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Workshop = require("../models/Workshop");

// Create a booking
const createBooking = async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({
      message: "Invalid workshop ID",
    });
  }

  const session = await mongoose.startSession();

  let booking = null;
  let failure = null;

  try {
    await session.withTransaction(async () => {
      const workshop = await Workshop.findById(id).session(session);

      if (!workshop) {
        failure = {
          status: 404,
          message: "Workshop not found",
        };
        return;
      }

      if (workshop.date <= new Date()) {
        failure = {
          status: 409,
          message: "This workshop has already started",
        };
        return;
      }

      const existingBooking = await Booking.findOne({
        user: req.user._id,
        workshop: id,
      }).session(session);

      if (existingBooking) {
        failure = {
          status: 409,
          message: "You have already booked this workshop",
        };
        return;
      }

      // Atomically reserve one available seat.
      const updatedWorkshop = await Workshop.findOneAndUpdate(
        {
          _id: id,
          $expr: {
            $lt: ["$bookedSeats", "$capacity"],
          },
        },
        {
          $inc: {
            bookedSeats: 1,
          },
        },
        {
          new: true,
          session,
        }
      );

      if (!updatedWorkshop) {
        failure = {
          status: 409,
          message: "This workshop is fully booked",
        };
        return;
      }

      const createdBookings = await Booking.create(
        [
          {
            user: req.user._id,
            workshop: id,
          },
        ],
        { session }
      );

      booking = createdBookings[0];
    });

    if (failure) {
      return res.status(failure.status).json({
        message: failure.message,
      });
    }

    return res.status(201).json({
      message: "Workshop booked successfully",
      booking,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "You have already booked this workshop",
      });
    }

    console.error("Create booking error:", error.message);

    return res.status(500).json({
      message: "Server error",
    });
  } finally {
    await session.endSession();
  }
};

// Get the authenticated member's bookings
const getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({
      user: req.user._id,
    })
      .populate("workshop")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      count: bookings.length,
      bookings,
    });
  } catch (error) {
    console.error("Get bookings error:", error.message);

    return res.status(500).json({
      message: "Server error",
    });
  }
};

// Cancel a booking and release its seat
const cancelBooking = async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({
      message: "Invalid booking ID",
    });
  }

  const session = await mongoose.startSession();

  let notFound = false;

  try {
    await session.withTransaction(async () => {
      const booking = await Booking.findOneAndDelete(
        {
          _id: id,
          user: req.user._id,
        },
        { session }
      );

      if (!booking) {
        notFound = true;
        return;
      }

      const updatedWorkshop = await Workshop.findOneAndUpdate(
        {
          _id: booking.workshop,
          bookedSeats: { $gt: 0 },
        },
        {
          $inc: {
            bookedSeats: -1,
          },
        },
        {
          new: true,
          session,
        }
      );

      if (!updatedWorkshop) {
        throw new Error("Could not release the workshop seat");
      }
    });

    if (notFound) {
      return res.status(404).json({
        message: "Booking not found",
      });
    }

    return res.status(200).json({
      message: "Booking cancelled successfully",
    });
  } catch (error) {
    console.error("Cancel booking error:", error.message);

    return res.status(500).json({
      message: "Server error",
    });
  } finally {
    await session.endSession();
  }
};

module.exports = {
  createBooking,
  getMyBookings,
  cancelBooking,
};
