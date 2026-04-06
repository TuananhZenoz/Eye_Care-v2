const express = require("express");
const router = express.Router();
const MedicalRecord = require("../models/MedicalRecord");

// GET tất cả hồ sơ
router.get("/", async (req, res) => {
  try {
    const { phone, bookingId } = req.query;
    const query = {};
    if (phone) query.patientPhone = phone;
    if (bookingId) query.bookingId = bookingId;
    const records = await MedicalRecord.find(query).sort({ createdAt: -1 });
    res.json({ success: true, data: records });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET theo bookingId - PHẢI để trước /:id
router.get("/booking/:bookingId", async (req, res) => {
  try {
    const record = await MedicalRecord.findOne({
      bookingId: req.params.bookingId,
    });
    if (!record)
      return res
        .status(404)
        .json({ success: false, message: "Chưa có hồ sơ bệnh án" });
    res.json({ success: true, data: record });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET theo _id
router.get("/:id", async (req, res) => {
  try {
    const record = await MedicalRecord.findById(req.params.id);
    if (!record)
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy hồ sơ" });
    res.json({ success: true, data: record });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST tạo hoặc cập nhật
router.post("/", async (req, res) => {
  try {
    const {
      bookingId,
      bookingCode,
      patientName,
      patientPhone,
      doctorName,
      service,
      date,
      timeSlot,
      fee,
      diagnosis,
      symptoms,
      treatment,
      prescription,
      notes,
      followUpDate,
      result,
    } = req.body;

    if (!bookingId || !patientName || !doctorName) {
      return res
        .status(400)
        .json({ success: false, message: "Thiếu thông tin bắt buộc" });
    }

    // Đã tồn tại → update
    const existed = await MedicalRecord.findOne({ bookingId });
    if (existed) {
      const updated = await MedicalRecord.findOneAndUpdate(
        { bookingId },
        {
          diagnosis,
          symptoms,
          treatment,
          prescription,
          notes,
          followUpDate,
          result,
        },
        { returnDocument: "after" },
      );
      return res.json({
        success: true,
        data: updated,
        message: "Đã cập nhật hồ sơ bệnh án",
      });
    }

    // Chưa tồn tại → tạo mới
    const record = new MedicalRecord({
      bookingId,
      bookingCode,
      patientName,
      patientPhone,
      doctorName,
      service,
      date,
      timeSlot,
      fee,
      diagnosis,
      symptoms,
      treatment,
      prescription,
      notes,
      followUpDate,
      result,
    });
    await record.save();
    res.status(201).json({
      success: true,
      data: record,
      message: "Tạo hồ sơ bệnh án thành công!",
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT cập nhật theo _id
router.put("/:id", async (req, res) => {
  try {
    const record = await MedicalRecord.findByIdAndUpdate(
      req.params.id,
      req.body,
      { returnDocument: "after" },
    );
    if (!record)
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy hồ sơ" });
    res.json({ success: true, data: record, message: "Cập nhật thành công" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE
router.delete("/:id", async (req, res) => {
  try {
    await MedicalRecord.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "Đã xóa hồ sơ bệnh án" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
