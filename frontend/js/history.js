/* ==================================================
   HISTORY.JS - Lịch sử khám + Hồ sơ bệnh án
   Dùng api.js (object api) để gọi server
================================================== */

let allAppointments = [];
let currentFilter = "all";
let currentBooking = null; // booking đang xử lý
const bookingMap = new Map(); // lưu data an toàn thay vì nhét vào onclick

// ──────────────────────────────────────────────
// 1. KHỞI ĐỘNG
// ──────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", loadHistory);

async function loadHistory() {
  showListLoading();
  try {
    const res = await api.getAppointments();
    if (!res.success) throw new Error(res.message || "Lỗi server");

    allAppointments = res.data || [];
    bookingMap.clear();
    allAppointments.forEach((a) => bookingMap.set(String(a._id), a));

    updateDashboard();
    renderList(currentFilter);
  } catch (err) {
    document.getElementById("appt-list").innerHTML =
      `<p style="text-align:center;color:red;padding:50px;">❌ ${err.message}</p>`;
  }
}

function showListLoading() {
  document.getElementById("appt-list").innerHTML =
    '<p style="text-align:center;padding:50px;color:#94a3b8;">Đang tải dữ liệu...</p>';
}

// ──────────────────────────────────────────────
// 2. DASHBOARD THỐNG KÊ
// ──────────────────────────────────────────────
function updateDashboard() {
  const total = allAppointments.length;
  const completed = allAppointments.filter(
    (a) => a.status === "completed",
  ).length;
  const upcoming = allAppointments.filter(
    (a) => a.status === "upcoming",
  ).length;
  const cancelled = allAppointments.filter(
    (a) => a.status === "cancelled",
  ).length;

  document.getElementById("totalCount").innerText =
    `${total} lịch khám • MongoDB`;
  document.getElementById("stat-completed").innerText = completed;
  document.getElementById("stat-upcoming").innerText = upcoming;
  document.getElementById("stat-cancelled").innerText = cancelled;
}

// ──────────────────────────────────────────────
// 3. RENDER DANH SÁCH
// ──────────────────────────────────────────────
function renderList(filter) {
  const list =
    filter === "all"
      ? allAppointments
      : allAppointments.filter((a) => a.status === filter);

  const container = document.getElementById("appt-list");

  if (list.length === 0) {
    container.innerHTML =
      '<p style="text-align:center;padding:50px;color:#94a3b8;font-weight:500;">Không có lịch khám nào.</p>';
    return;
  }

  container.innerHTML = list
    .map((a) => {
      // Ngày tháng
      let day = "--",
        month = "Th--";
      if (a.date && a.date.includes("/")) {
        const p = a.date.split("/");
        day = p[0];
        month = "Tháng " + p[1];
      }

      // Trạng thái
      const statusMap = {
        upcoming: { cls: "status-upcoming", txt: "Sắp tới" },
        completed: { cls: "status-completed", txt: "Hoàn thành" },
        cancelled: { cls: "status-cancelled", txt: "Đã hủy" },
      };
      const st = statusMap[a.status] || statusMap.upcoming;

      // Icon bác sĩ
      const docIcon = (a.doctorName || "").match(/Mai|Nữ|Trang/) ? "👩‍⚕️" : "👨‍⚕️";

      // Nút hành động — dùng data-id, KHÔNG nhét JSON vào onclick
      let btns = "";
      const id = String(a._id);
      if (a.status === "upcoming") {
        btns = `
                <button class="btn-complete"     data-id="${id}" onclick="openCompleteModal(this.dataset.id)">✓ Hoàn thành</button>
                <button class="cancel-btn"       data-id="${id}" onclick="cancelBooking(this.dataset.id)">Hủy lịch</button>`;
      } else if (a.status === "completed") {
        btns = `
                <button class="btn-view-record"  data-id="${id}" onclick="viewRecord(this.dataset.id)">📋 Xem hồ sơ</button>
                <button class="btn-delete-final" data-id="${id}" onclick="deleteBooking(this.dataset.id)">🗑 Xóa</button>`;
      } else {
        btns = `
                <button class="btn-delete-final" data-id="${id}" onclick="deleteBooking(this.dataset.id)">🗑 Xóa vĩnh viễn</button>`;
      }

      return `
        <div class="history-card">
            <div class="date-badge">
                <span class="month">${month}</span>
                <span class="day">${day}</span>
            </div>
            <div class="card-details">
                <div class="service-title">
                    ${a.service || "Khám bệnh"}
                    <span class="booking-code">🪪 ${a.bookingCode || "#N/A"}</span>
                </div>
                <div class="info-row"><span>👤</span> <strong>${a.patientName || "—"}</strong> • ${a.patientPhone || ""}</div>
                <div class="info-row"><span>${docIcon}</span> ${a.doctorName || "Bác sĩ trực"}</div>
                <div class="info-row"><span class="time-highlight">⏰ ${a.timeSlot || "--:--"} • ${a.date || "--/--/----"}</span></div>
            </div>
            <div class="status-price">
                <div class="status-pill ${st.cls}">${st.txt}</div>
                <div class="price-text">${a.fee || "0đ"}</div>
                <div class="action-btns">${btns}</div>
            </div>
        </div>`;
    })
    .join("");
}

// ──────────────────────────────────────────────
// 4. BỘ LỌC
// ──────────────────────────────────────────────
function filterHistory(type, btn) {
  currentFilter = type;
  document
    .querySelectorAll(".filter-btn")
    .forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");
  renderList(type);
}

// ──────────────────────────────────────────────
// 5. HỦY & XÓA LỊCH KHÁM
// ──────────────────────────────────────────────
async function cancelBooking(id) {
  if (!confirm("Xác nhận HỦY lịch khám này?")) return;
  try {
    const res = await api.updateAppointment(id, { status: "cancelled" });
    if (res.success) loadHistory();
    else alert("Lỗi: " + res.message);
  } catch {
    alert("Lỗi kết nối!");
  }
}

async function deleteBooking(id) {
  if (!confirm("Xóa vĩnh viễn lịch khám này? Không thể hoàn tác!")) return;
  try {
    const res = await api.deleteAppointment(id);
    if (res.success) loadHistory();
    else alert("Lỗi: " + res.message);
  } catch {
    alert("Lỗi kết nối!");
  }
}

// ──────────────────────────────────────────────
// 6. MỞ MODAL NHẬP HỒ SƠ BỆNH ÁN
// ──────────────────────────────────────────────
function openCompleteModal(id) {
  const a = bookingMap.get(id);
  if (!a) {
    alert("Không tìm thấy dữ liệu lịch khám!");
    return;
  }

  currentBooking = a;

  // Điền thông tin tự động từ booking
  setText("mr-bookingCode", a.bookingCode || "#N/A");
  setText("mr-patient", a.patientName || "—");
  setText("mr-doctor", a.doctorName || "—");
  setText("mr-service", a.service || "—");
  setText("mr-datetime", `${a.timeSlot || ""} • ${a.date || ""}`);
  setText("mr-fee", a.fee || "200.000đ");

  // Reset form nhập liệu
  [
    "mr-diagnosis",
    "mr-symptoms",
    "mr-treatment",
    "mr-prescription",
    "mr-notes",
    "mr-followup",
  ].forEach((elId) => setVal(elId, ""));
  setVal("mr-result", "normal");
  document.querySelectorAll('input[name="mr-result-radio"]').forEach((r) => {
    r.checked = r.value === "normal";
  });

  openModal("completeModal");
}

function closeCompleteModal() {
  closeModal("completeModal");
  currentBooking = null;
}

// ──────────────────────────────────────────────
// 7. LƯU HỒ SƠ + HOÀN THÀNH LỊCH KHÁM
// ──────────────────────────────────────────────
async function saveAndComplete() {
  if (!currentBooking) {
    alert("Lỗi: Không có dữ liệu lịch khám!");
    return;
  }

  const diagnosis = getVal("mr-diagnosis");
  if (!diagnosis) {
    alert("Vui lòng nhập Chẩn đoán!");
    document.getElementById("mr-diagnosis").focus();
    return;
  }

  const btn = document.getElementById("btnSaveComplete");
  btn.disabled = true;
  btn.innerText = "⏳ Đang lưu...";

  try {
    // Bước 1: Tạo hồ sơ bệnh án
    const recRes = await api.createMedicalRecord({
      bookingId: String(currentBooking._id),
      bookingCode: currentBooking.bookingCode || "",
      patientName: currentBooking.patientName || "",
      patientPhone: currentBooking.patientPhone || "",
      doctorName: currentBooking.doctorName || "",
      service: currentBooking.service || "",
      date: currentBooking.date || "",
      timeSlot: currentBooking.timeSlot || "",
      fee: currentBooking.fee || "200.000đ",
      diagnosis,
      symptoms: getVal("mr-symptoms"),
      treatment: getVal("mr-treatment"),
      prescription: getVal("mr-prescription"),
      notes: getVal("mr-notes"),
      followUpDate: getVal("mr-followup"),
      result: getVal("mr-result") || "normal",
    });

    if (!recRes.success) {
      alert("❌ Lỗi tạo hồ sơ: " + recRes.message);
      return;
    }

    // Bước 2: Cập nhật trạng thái booking → completed
    const statusRes = await api.updateAppointment(String(currentBooking._id), {
      status: "completed",
    });

    if (statusRes.success) {
      closeCompleteModal();
      await loadHistory();
    } else {
      alert(
        "⚠️ Hồ sơ đã lưu nhưng lỗi cập nhật trạng thái: " + statusRes.message,
      );
    }
  } catch (err) {
    alert("❌ Lỗi kết nối: " + err.message);
  } finally {
    btn.disabled = false;
    btn.innerText = "✅ Lưu hồ sơ & Hoàn thành lịch khám";
  }
}

// ──────────────────────────────────────────────
// 8. XEM HỒ SƠ BỆNH ÁN
// ──────────────────────────────────────────────
async function viewRecord(bookingId) {
  try {
    const res = await api.getMedicalRecordByBookingId(bookingId);

    if (!res.success) {
      alert("Chưa có hồ sơ bệnh án cho lịch khám này.");
      return;
    }

    const r = res.data;
    const resultLabel = {
      good: "🟢 Tốt",
      normal: "🟡 Bình thường",
      needFollowUp: "🟠 Cần theo dõi",
      serious: "🔴 Nghiêm trọng",
    };

    document.getElementById("view-record-body").innerHTML = `
            <div class="record-view-grid">
                <div class="rv-header">
                    <div class="rv-code">🪪 ${r.bookingCode}</div>
                    <div class="rv-result-badge rv-${r.result}">${resultLabel[r.result] || "🟡 Bình thường"}</div>
                </div>
                <div class="rv-info-row">
                    <div class="rv-info-box"><label>👤 Bệnh nhân</label><span>${r.patientName} • ${r.patientPhone}</span></div>
                    <div class="rv-info-box"><label>👨‍⚕️ Bác sĩ</label><span>${r.doctorName}</span></div>
                    <div class="rv-info-box"><label>🏥 Dịch vụ</label><span>${r.service}</span></div>
                    <div class="rv-info-box"><label>📅 Thời gian</label><span>${r.timeSlot} • ${r.date}</span></div>
                </div>
                <div class="rv-section">
                    <div class="rv-field"><label>🩺 Triệu chứng</label><p>${r.symptoms || "Không ghi nhận"}</p></div>
                    <div class="rv-field"><label>📋 Chẩn đoán</label><p class="rv-diagnosis">${r.diagnosis || "—"}</p></div>
                    <div class="rv-field"><label>💊 Phác đồ điều trị</label><p>${r.treatment || "Không có"}</p></div>
                    <div class="rv-field"><label>💉 Đơn thuốc</label><p>${r.prescription || "Không kê đơn"}</p></div>
                    ${r.followUpDate ? `<div class="rv-field rv-followup"><label>📆 Tái khám</label><p>${r.followUpDate}</p></div>` : ""}
                    ${r.notes ? `<div class="rv-field"><label>📝 Ghi chú</label><p>${r.notes}</p></div>` : ""}
                </div>
                <div class="rv-footer">
                    <span>💰 Chi phí: <strong>${r.fee}</strong></span>
                    <span>🕐 ${new Date(r.createdAt).toLocaleString("vi-VN")}</span>
                </div>
            </div>`;

    openModal("viewRecordModal");
  } catch (err) {
    alert("❌ Lỗi tải hồ sơ: " + err.message);
  }
}

function closeViewModal() {
  closeModal("viewRecordModal");
}

// ──────────────────────────────────────────────
// HELPERS
// ──────────────────────────────────────────────
function openModal(id) {
  document.getElementById(id)?.classList.add("active");
}
function closeModal(id) {
  document.getElementById(id)?.classList.remove("active");
}
function setText(id, v) {
  const el = document.getElementById(id);
  if (el) el.innerText = v;
}
function setVal(id, v) {
  const el = document.getElementById(id);
  if (el) el.value = v;
}
function getVal(id) {
  return (document.getElementById(id)?.value || "").trim();
}
