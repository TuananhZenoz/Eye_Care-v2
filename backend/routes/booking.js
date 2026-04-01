const express = require("express");
const router = express.Router();
const Booking = require("../models/Booking");

const MAX_PER_SLOT = 2;
const DOCTOR_DAILY_LIMIT = 12;

router.get("/", async (req, res) => {
  try {
    const { phone, status, date } = req.query;
    const query = {};
    if (phone) query.patientPhone = phone;
    if (status) query.status = status;
    if (date) query.date = date;
    const bookings = await Booking.find(query).sort({ createdAt: -1 });
    res.json({ success: true, data: bookings });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get("/doctor-load", async (req, res) => {
  try {
    const { date } = req.query;
    const bookings = await Booking.find({ date, status: "upcoming" });
    const load = {};
    bookings.forEach((b) => {
      load[b.doctorName] = (load[b.doctorName] || 0) + 1;
    });
    res.json({ success: true, data: load, date });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET slots - trả về { doctorName: { timeSlot: count } }
router.get("/slots", async (req, res) => {
  try {
    const { date } = req.query;
    const bookings = await Booking.find({ date, status: "upcoming" });
    const slotData = {};
    bookings.forEach((b) => {
      if (!slotData[b.doctorName]) slotData[b.doctorName] = {};
      slotData[b.doctorName][b.timeSlot] =
        (slotData[b.doctorName][b.timeSlot] || 0) + 1;
    });
    res.json({ success: true, data: slotData, maxPerSlot: MAX_PER_SLOT });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const {
      patientName,
      patientPhone,
      service,
      doctorName,
      date,
      timeSlot,
      fee,
    } = req.body;

    if (
      !patientName ||
      !patientPhone ||
      !service ||
      !doctorName ||
      !date ||
      !timeSlot
    ) {
      return res
        .status(400)
        .json({ success: false, message: "Vui lòng điền đầy đủ thông tin" });
    }

    // Kiểm tra slot theo bác sĩ + khung giờ (độc lập mỗi bác sĩ)
    const slotCount = await Booking.countDocuments({
      date,
      timeSlot,
      doctorName,
      status: { $ne: "cancelled" },
    });

    if (slotCount >= MAX_PER_SLOT) {
      return res.status(409).json({
        success: false,
        isFull: true,
        message: `${doctorName} đã đủ ${MAX_PER_SLOT} bệnh nhân lúc ${timeSlot}. Vui lòng chọn khung giờ khác.`,
        currentCount: slotCount,
      });
    }

    const doctorCount = await Booking.countDocuments({
      date,
      doctorName,
      status: { $ne: "cancelled" },
    });

    if (doctorCount >= DOCTOR_DAILY_LIMIT) {
      return res.status(409).json({
        success: false,
        isFull: true,
        isDoctorFull: true,
        message: `${doctorName} đã đủ ${DOCTOR_DAILY_LIMIT} bệnh nhân hôm nay. Vui lòng chọn bác sĩ khác.`,
        currentCount: doctorCount,
      });
    }

    // Sinh bookingCode không trùng
    let bookingCode;
    let exists = true;
    let nextNum = 1001;
    const lastBooking = await Booking.findOne().sort({ createdAt: -1 });
    if (lastBooking?.bookingCode) {
      const lastNum = parseInt(lastBooking.bookingCode.replace("#EC-", ""));
      if (!isNaN(lastNum)) nextNum = lastNum + 1;
    }
    while (exists) {
      bookingCode = "#EC-" + String(nextNum);
      exists = await Booking.findOne({ bookingCode });
      if (exists) nextNum++;
    }

    const booking = new Booking({
      bookingCode,
      patientName,
      patientPhone,
      service,
      doctorName,
      date,
      timeSlot,
      slotCount: slotCount + 1,
      fee: fee || "200.000đ",
    });

    await booking.save();

    res.status(201).json({
      success: true,
      data: booking,
      message: "Đăng ký khám bệnh thành công!",
      slotRemaining: MAX_PER_SLOT - (slotCount + 1),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const booking = await Booking.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });
    if (!booking)
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy lịch khám" });
    res.json({ success: true, data: booking, message: "Cập nhật thành công" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const booking = await Booking.findByIdAndDelete(req.params.id);
    if (!booking)
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy lịch khám" });
    res.json({ success: true, message: "Đã xóa lịch khám thành công" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
