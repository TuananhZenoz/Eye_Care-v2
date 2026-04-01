let allAppointments = [];
let currentFilter = 'all';

// 1. TẢI DỮ LIỆU TỪ SERVER
async function loadHistory() {
    try {
        const res = await api.getAppointments();
        allAppointments = res.success ? res.data : [];
        
        updateDashboard();
        renderHistoryList(currentFilter);
    } catch (err) {
        document.getElementById('appt-list').innerHTML = '<p style="text-align:center; color: red; padding: 50px;">Lỗi kết nối máy chủ API.</p>';
    }
}

// 2. CẬP NHẬT BẢNG THỐNG KÊ (DASHBOARD)
function updateDashboard() {
    document.getElementById('totalCount').innerText = `${allAppointments.length} lịch khám • MongoDB`;

    const completedCount = allAppointments.filter(a => a.status === 'completed').length;
    const upcomingCount = allAppointments.filter(a => a.status === 'upcoming').length;
    const cancelledCount = allAppointments.filter(a => a.status === 'cancelled').length;

    document.getElementById('stat-completed').innerText = completedCount;
    document.getElementById('stat-upcoming').innerText = upcomingCount;
    document.getElementById('stat-cancelled').innerText = cancelledCount;
}

// 3. HIỂN THỊ DANH SÁCH THEO BỘ LỌC
function renderHistoryList(filterType) {
    const container = document.getElementById('appt-list');
    
    let filteredData = allAppointments;
    if (filterType !== 'all') {
        filteredData = allAppointments.filter(a => a.status === filterType);
    }

    if (filteredData.length === 0) {
        container.innerHTML = '<p style="text-align:center; padding: 50px; color: #94a3b8; font-weight: 500;">Không có lịch khám nào phù hợp.</p>';
        return;
    }

    container.innerHTML = filteredData.map(a => {
        // Tách ngày và tháng
        let day = "--"; let month = "Th--";
        if (a.date && a.date.includes('/')) {
            const parts = a.date.split('/');
            day = parts[0];
            month = `Tháng ${parts[1]}`;
        }

        // Setup Trạng thái
        let statusClass = "status-upcoming";
        let statusText = "Sắp tới";
        if (a.status === 'completed') { statusClass = "status-completed"; statusText = "Hoàn thành"; }
        if (a.status === 'cancelled') { statusClass = "status-cancelled"; statusText = "Đã hủy"; }

        // Icon bác sĩ
        let docIcon = (a.doctorName && (a.doctorName.includes("Nữ") || a.doctorName.includes("Mai") || a.doctorName.includes("Trang"))) ? "👩‍⚕️" : "👨‍⚕️";

        return `
            <div class="history-card">
                <div class="date-badge">
                    <span class="month">${month}</span>
                    <span class="day">${day}</span>
                </div>
                
                <div class="card-details">
                    <div class="service-title">
                        ${a.service || 'Khám bệnh'} 
                        <span class="booking-code">🪪 ${a.bookingCode || '#N/A'}</span>
                    </div>
                    <div class="info-row">
                        <span>👤</span> <strong>${a.patientName || 'Chưa cập nhật'}</strong> • ${a.patientPhone || ''}
                    </div>
                    <div class="info-row">
                        <span>${docIcon}</span> ${a.doctorName || 'Bác sĩ trực'}
                    </div>
                    <div class="info-row">
                        <span class="time-highlight">⏰ ${a.timeSlot || '--:--'} • ${a.date || '--/--/----'}</span>
                    </div>
                </div>

                <div class="status-price">
                    <div class="status-pill ${statusClass}">${statusText}</div>
                    <div class="price-text">${a.fee || '0đ'}</div>
                    
                    <div class="action-btns">
                        ${a.status === 'upcoming' ? `
                            <button class="btn-complete" onclick="changeAppointmentStatus('${a._id}', 'completed')">✓ Hoàn thành</button>
                            <button class="cancel-btn" onclick="changeAppointmentStatus('${a._id}', 'cancelled')">Hủy lịch</button>
                        ` : `
                            <button class="btn-delete-final" onclick="deleteAppointment('${a._id}')">🗑 Xóa vĩnh viễn</button>
                        `}
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// 4. XỬ LÝ BẤM NÚT BỘ LỌC
function filterHistory(type, btnElement) {
    currentFilter = type;
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    btnElement.classList.add('active');
    renderHistoryList(type);
}

// 5. CẬP NHẬT TRẠNG THÁI
async function changeAppointmentStatus(id, newStatus) {
    const actionText = newStatus === 'completed' ? 'Hoàn thành' : 'Hủy';
    if(!confirm(`Xác nhận ${actionText.toUpperCase()} lịch khám này?`)) return;
    
    try {
        const res = await fetch(`http://localhost:5000/api/bookings/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newStatus })
        });
        const result = await res.json();
        
        if (result.success) {
            loadHistory();
        } else {
            alert(`Lỗi khi cập nhật: ` + result.message);
        }
    } catch (err) {
        alert("Lỗi kết nối máy chủ!");
    }
}

// 6. XÓA VĨNH VIỄN
async function deleteAppointment(id) {
    if(!confirm("Cảnh báo: Thao tác này sẽ xóa sạch dữ liệu khỏi MongoDB và không thể hoàn tác! Tiếp tục?")) return;
    
    try {
        const res = await fetch(`http://localhost:5000/api/bookings/${id}`, { method: 'DELETE' });
        const result = await res.json();
        
        if (result.success) {
            loadHistory();
        } else {
            alert("Lỗi khi xóa: " + result.message);
        }
    } catch (err) {
        alert("Lỗi kết nối máy chủ!");
    }
}

document.addEventListener('DOMContentLoaded', loadHistory);