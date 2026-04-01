const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
  {
    bookingCode: { type: String, unique: true },
    patientName: { type: String, required: true },
    patientPhone: { type: String, required: true },
    service: { type: String, required: true },
    doctorName: { type: String, required: true },
    date: { type: String, required: true },
    timeSlot: { type: String, required: true },
    slotCount: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["upcoming", "completed", "cancelled"],
      default: "upcoming",
    },
    fee: { type: String, default: "200.000đ" },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Booking", bookingSchema);
