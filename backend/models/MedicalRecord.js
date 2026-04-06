const mongoose = require("mongoose");

const medicalRecordSchema = new mongoose.Schema(
  {
    bookingId: { type: String, required: true, unique: true },
    bookingCode: { type: String, required: true },
    patientName: { type: String, required: true },
    patientPhone: { type: String, required: true },
    doctorName: { type: String, required: true },
    service: { type: String, required: true },
    date: { type: String, required: true },
    timeSlot: { type: String, required: true },
    fee: { type: String, default: "200.000đ" },
    diagnosis: { type: String, default: "" },
    symptoms: { type: String, default: "" },
    treatment: { type: String, default: "" },
    prescription: { type: String, default: "" },
    notes: { type: String, default: "" },
    followUpDate: { type: String, default: "" },
    result: {
      type: String,
      enum: ["good", "normal", "needFollowUp", "serious"],
      default: "normal",
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("MedicalRecord", medicalRecordSchema);
