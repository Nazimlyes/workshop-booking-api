const express = require("express");
const bookingRoutes = require("./routes/bookingRoutes");
const authRoutes = require("./routes/authRoutes");
const workshopRoutes = require("./routes/workshopRoutes");


const app = express();

app.use(express.json());

app.get("/", (req, res) => {
  res.status(200).json({
    message: "Workshop Booking API is running",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/workshops", workshopRoutes);
app.use("/api", bookingRoutes);


module.exports = app;