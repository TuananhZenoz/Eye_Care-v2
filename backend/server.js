const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const app = express();

app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") return res.sendStatus(200);
  next();
});

app.use(express.json());

mongoose
  .connect(process.env.MONGO_URI || "mongodb://localhost:27017/kiemthu")
  .then(() => console.log("✅ Kết nối MongoDB thành công - kiemthu"))
  .catch((err) => console.error("❌ Lỗi MongoDB:", err));

// --- ROUTES ---
app.use("/api/patients", require("./routes/patient"));
app.use("/api/bookings", require("./routes/booking"));
app.use("/api/auth", require("./routes/auth"));
app.use("/api/medical-records", require("./routes/medicalRecord")); // ← THÊM MỚI

app.get("/", (req, res) => res.json({ message: "👁️ EyeCare API đang chạy!" }));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server: http://localhost:${PORT}`));
