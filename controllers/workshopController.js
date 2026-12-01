
const mongoose = require("mongoose");
const Workshop = require("../models/Workshop");
const Booking = require("../models/Booking");

const createWorkshop = async (req, res) => {
  try {
    const { title, description, date, location, capacity } = req.body || {};

    if (
      typeof title !== "string" || !title.trim() ||
      typeof description !== "string" || !description.trim() ||
      typeof location !== "string" || !location.trim() ||
      typeof date !== "string" || !date.trim() ||
      capacity === undefined
    ) {
      return res.status(400).json({
        message: "All workshop fields are required",
      });
    }

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({
        message: "Invalid workshop date",
      });
    }

    if (
      typeof capacity !== "number" ||
      !Number.isInteger(capacity) ||
      capacity < 1
    ) {
      return res.status(400).json({
        message: "Capacity must be a positive whole number",
      });
    }

    const workshop = await Workshop.create({
      title: title.trim(),
      description: description.trim(),
      date: parsedDate,
      location: location.trim(),
      capacity,
      createdBy: req.user._id,
    });

    return res.status(201).json({
      message: "Workshop created successfully",
      workshop,
    });
  } catch (error) {
    console.error("Create workshop error:", error.message);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Invalid workshop data",
      });
    }

    return res.status(500).json({
      message: "Server error",
    });
  }
};

const getWorkshops = async (req, res) => {
  try {
    const workshops = await Workshop.find()
      .populate("createdBy", "name email")
      .sort({ date: 1 });

    return res.status(200).json({
      count: workshops.length,
      workshops,
    });
  } catch (error) {
    console.error("Get workshops error:", error.message);

    return res.status(500).json({
      message: "Server error",
    });
  }
};

const getWorkshopById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid workshop ID",
      });
    }

    const workshop = await Workshop.findById(id)
      .populate("createdBy", "name email");

    if (!workshop) {
      return res.status(404).json({
        message: "Workshop not found",
      });
    }

    return res.status(200).json({ workshop });
  } catch (error) {
    console.error("Get workshop error:", error.message);

    return res.status(500).json({
      message: "Server error",
    });
  }
};

const updateWorkshop = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid workshop ID",
      });
    }

    const workshop = await Workshop.findById(id);

    if (!workshop) {
      return res.status(404).json({
        message: "Workshop not found",
      });
    }

    const allowedFields = [
      "title",
      "description",
      "date",
      "location",
      "capacity",
    ];

    const fields = Object.keys(req.body || {});

    if (
      fields.length === 0 ||
      fields.some((field) => !allowedFields.includes(field))
    ) {
      return res.status(400).json({
        message: "Invalid or empty update data",
      });
    }

    for (const field of fields) {
      const value = req.body[field];

      if (["title", "description", "location"].includes(field)) {
        if (typeof value !== "string" || !value.trim()) {
          return res.status(400).json({
            message: `${field} must be a non-empty string`,
          });
        }

        workshop[field] = value.trim();
      }

      if (field === "date") {
        if (typeof value !== "string" || !value.trim()) {
          return res.status(400).json({
            message: "Invalid workshop date",
          });
        }

        const parsedDate = new Date(value);

        if (Number.isNaN(parsedDate.getTime())) {
          return res.status(400).json({
            message: "Invalid workshop date",
          });
        }

        workshop.date = parsedDate;
      }

      if (field === "capacity") {
        if (
          typeof value !== "number" ||
          !Number.isInteger(value) ||
          value < 1
        ) {
          return res.status(400).json({
            message: "Capacity must be a positive whole number",
          });
        }

        const bookingCount = await Booking.countDocuments({
          workshop: workshop._id,
        });

        if (value < bookingCount) {
          return res.status(409).json({
            message: "Capacity cannot be lower than the current booking count",
          });
        }

        workshop.capacity = value;
      }
    }

    await workshop.save();

    return res.status(200).json({
      message: "Workshop updated successfully",
      workshop,
    });
  } catch (error) {
    console.error("Update workshop error:", error.message);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Invalid workshop data",
      });
    }

    return res.status(500).json({
      message: "Server error",
    });
  }
};

module.exports = {
  createWorkshop,
  getWorkshops,
  getWorkshopById,
  updateWorkshop,
};
