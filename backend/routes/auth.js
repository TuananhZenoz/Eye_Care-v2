const express = require("express");
const router = express.Router();
const User = require("../models/User");

// ĐĂNG KÝ
router.post("/register", async (req, res) => {
    try {
        const { phone, password, fullName } = req.body;
        const existed = await User.findOne({ phone });
        if (existed) return res.status(400).json({ success: false, message: "Số điện thoại đã tồn tại" });

        const newUser = new User({ phone, password, fullName }); // Lưu ý: thực tế nên hash password bằng bcrypt
        await newUser.save();
        res.json({ success: true, message: "Đăng ký thành công!" });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// ĐĂNG NHẬP
router.post("/login", async (req, res) => {
    try {
        const { phone, password } = req.body;
        const user = await User.findOne({ phone, password });
        if (!user) return res.status(400).json({ success: false, message: "SĐT hoặc mật khẩu sai" });

        res.json({ success: true, message: "Đăng nhập thành công", user });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;