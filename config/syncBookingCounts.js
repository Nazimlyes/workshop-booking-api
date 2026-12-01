
const Workshop = require("../models/Workshop");
const Booking = require("../models/Booking");

const syncBookingCounts = async () => {
  const workshops = await Workshop.find();

  for (const workshop of workshops) {
    const count = await Booking.countDocuments({
      workshop: workshop._id,
    });

    await Workshop.updateOne(
      { _id: workshop._id },
      { $set: { bookedSeats: count } }
    );
  }

  console.log("Workshop booking counts synchronized.");
};

module.exports = syncBookingCounts;
