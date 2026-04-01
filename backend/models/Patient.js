const mongoose = require("mongoose");

const patientSchema = new mongoose.Schema(
  {
    patientCode: { type: String, unique: true },
    name: { type: String, required: true },
    dob: { type: String, required: true },
    gender: { type: String, required: true },
    phone: { type: String, required: true, unique: true },
    address: { type: String, required: true },
    bloodType: { type: String, default: "O+" },
    allergy: { type: String, default: "Không có" },
    history: { type: String, default: "" },
    insurance: { type: String, required: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Patient", patientSchema);
