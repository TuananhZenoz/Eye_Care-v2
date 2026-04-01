// Tải dữ liệu cho trang Tổng quan
async function loadDashboard() {
    try {
        const [resP, resB] = await Promise.all([
            api.getPatients(),
            api.getAppointments()
        ]);

        const allPatients = resP.success ? resP.data : [];
        const allBookings = resB.success ? resB.data : [];

        // Lọc trạng thái (Bỏ qua lịch đã hủy)
        const upcomingBookings = allBookings.filter(b => b.status === 'upcoming');
        const activeBookings = allBookings.filter(b => b.status !== 'cancelled');

        // Cập nhật thống kê
        const totalPatientsEl = document.getElementById('totalPatients');
        const totalBookingsEl = document.getElementById('totalBookings');
        if (totalPatientsEl) totalPatientsEl.innerText = allPatients.length;
        if (totalBookingsEl) totalBookingsEl.innerText = activeBookings.length;

        // Đổ dữ liệu Lịch khám sắp tới
        const listContainer = document.getElementById('upcomingList');
        if (!listContainer) return;

        if (upcomingBookings.length === 0) {
            listContainer.innerHTML = '<p style="text-align:center; padding:30px; color:#999;">Trống! Không có lịch hẹn sắp tới nào.</p>';
            return;
        }

        // DÙNG slice(0, 4) để chốt đúng 4 dòng cho cân bằng giao diện
        listContainer.innerHTML = upcomingBookings.slice(0, 4).map(b => `
            <div class="upcoming-item">
                <div class="u-left">
                    <div class="u-icon">🕒</div>
                    <div class="u-info">
                        <h4>${b.patientName}</h4>
                        <p>${b.service} | ${b.doctorName}</p>
                    </div>
                </div>
                <div class="u-right">
                    <h4>${b.timeSlot}</h4>
                    <p>${b.date}</p>
                </div>
            </div>
        `).join('');

    } catch (err) {
        console.error("Lỗi tải trang chủ:", err);
        const listContainer = document.getElementById('upcomingList');
        if (listContainer) {
            listContainer.innerHTML = '<p style="text-align:center; padding:30px; color:red;">Lỗi kết nối máy chủ API.</p>';
        }
    }
}

// Lấy tên Admin
function displayAdminName() {
    const userStr = localStorage.getItem('user');
    if (userStr) {
        try {
            const user = JSON.parse(userStr);
            const nameEl = document.getElementById('welcomeText'); 
            if (nameEl && user.fullName) {
                nameEl.innerHTML = `Xin chào, ${user.fullName}! 👋`;
            }
        } catch(e) {}
    }
}

document.addEventListener('DOMContentLoaded', () => {
    displayAdminName();
    loadDashboard();
});