
require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const syncBookingCounts = require("../config/syncBookingCounts");

const run = async () => {
  try {
    await connectDB();
    await syncBookingCounts();
  } catch (error) {
    console.error("Synchronization failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

run();
