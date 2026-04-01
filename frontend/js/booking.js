let currentStep = 1;
let patients = [];
let bookingData = { patientId: null, patientName: "", patientPhone: "", service: "", fee: "", doctorName: "", date: "", timeSlot: "" };

const SERVICES = [
    { id: "Khám tổng quát", fee: "200.000đ", icon: "👁️" },
    { id: "Đo khúc xạ", fee: "150.000đ", icon: "🔬" },
    { id: "Điều trị bệnh", fee: "300.000đ", icon: "💊" },
    { id: "Laser mắt", fee: "500.000đ", icon: "⚡" }
];

const DOCTORS = [
    { id: "BS. Nguyễn Văn An", spec: "Khám tổng quát", icon: "👨‍⚕️" },
    { id: "BS. Trần Thị Mai", spec: "Phẫu thuật mắt", icon: "👩‍⚕️" },
    { id: "BS. Lê Minh Khoa", spec: "Laser & Khúc xạ", icon: "👨‍⚕️" }
];

const TIME_SLOTS = ["08:00", "08:30", "09:00", "09:30", "10:00", "10:30", "14:00", "14:30", "15:00", "15:30"];

const today = new Date();
bookingData.date = `${today.getDate().toString().padStart(2, '0')}/${(today.getMonth() + 1).toString().padStart(2, '0')}/${today.getFullYear()}`;

async function init() {
    try {
        const res = await api.getPatients();
        patients = res.success ? res.data : [];
        renderStep1();
    } catch (error) {
        document.getElementById('step-content').innerHTML = '<p style="color:red; text-align:center;">Lỗi tải dữ liệu. Vui lòng bật Server!</p>';
    }
}

function updateStepper() {
    document.getElementById('step-1').className = `step ${currentStep > 1 ? 'done' : (currentStep === 1 ? 'active' : '')}`;
    document.getElementById('step-2').className = `step ${currentStep > 2 ? 'done' : (currentStep === 2 ? 'active' : '')}`;
    document.getElementById('step-3').className = `step ${currentStep === 3 ? 'active' : ''}`;
}

function renderStep1() {
    updateStepper();
    let ptHTML = '<select id="ptSelect" class="search-patient"><option value="">-- Bấm để chọn Bệnh nhân --</option>';
    patients.forEach(p => {
        ptHTML += `<option value="${p._id}" ${bookingData.patientId === p._id ? 'selected' : ''}>${p.name} - SĐT: ${p.phone}</option>`;
    });
    ptHTML += '</select>';

    let svHTML = SERVICES.map(s => `
        <div class="select-card ${bookingData.service === s.id ? 'selected' : ''}" onclick="selectService('${s.id}', '${s.fee}')">
            <div style="display:flex; align-items:center;">
                <div class="icon">${s.icon}</div>
                <div class="info">
                    <h4 style="margin:0 0 5px; color:#333;">${s.id}</h4>
                    <span style="color:#777; font-size:13px;">Phí: ${s.fee}</span>
                </div>
            </div>
            <div class="radio-circle"></div>
        </div>
    `).join('');

    document.getElementById('step-content').innerHTML = `
        <h3 class="section-title">👤 Chọn bệnh nhân</h3>
        ${ptHTML}
        <p style="text-align:right; margin-top:-10px; margin-bottom:20px;">
            <a href="patients.html" style="color:var(--primary); font-size:13px; text-decoration:none;">+ Thêm BN mới</a>
        </p>

        <h3 class="section-title">🏥 Chọn dịch vụ</h3>
        <div class="card-grid">${svHTML}</div>

        <div class="btn-bottom" style="justify-content:flex-end;">
            <button class="btn-primary" style="width:100%;" onclick="validateStep1()">Tiếp theo ➔</button>
        </div>
    `;
}

function selectService(id, fee) { bookingData.service = id; bookingData.fee = fee; renderStep1(); }

function validateStep1() {
    const ptId = document.getElementById('ptSelect').value;
    if (!ptId) return alert("Vui lòng chọn Bệnh nhân!");
    if (!bookingData.service) return alert("Vui lòng chọn Dịch vụ!");

    const selectedPt = patients.find(p => p._id === ptId);
    bookingData.patientId = ptId;
    bookingData.patientName = selectedPt.name;
    bookingData.patientPhone = selectedPt.phone;
    
    currentStep = 2; renderStep2();
}

async function renderStep2() {
    updateStepper();
    document.getElementById('step-content').innerHTML = `<p style="text-align:center; padding:30px;">Đang tải lịch bác sĩ...</p>`;

    let slotsData = {};
    try {
        const res = await api.getSlots(bookingData.date);
        if (res.success) slotsData = res.data;
    } catch (e) { console.error("Lỗi lấy slots"); }

    let drHTML = DOCTORS.map(d => `
        <div class="select-card ${bookingData.doctorName === d.id ? 'selected' : ''}" onclick="selectDoctor('${d.id}')">
            <div style="display:flex; align-items:center;">
                <div class="icon">${d.icon}</div>
                <div class="info">
                    <h4 style="margin:0 0 5px; color:#333;">${d.id}</h4>
                    <span style="color:#f39c12; font-size:13px;">★ 4.9 | ${d.spec}</span>
                </div>
            </div>
            <div class="radio-circle"></div>
        </div>
    `).join('');

    let timeHTML = "";
    if (bookingData.doctorName) {
        const doctorBooked = slotsData[bookingData.doctorName] || {};
        timeHTML = `<h3 class="section-title">⏰ Khung giờ <span style="font-size:12px; color:#999; font-weight:normal; margin-left:auto;">Tối đa 2 BN/giờ</span></h3><div class="time-grid">`;
        
        TIME_SLOTS.forEach(time => {
            const bookedCount = doctorBooked[time] || 0;
            const isFull = bookedCount >= 2;
            const isSelected = bookingData.timeSlot === time;
            
            if (isFull && isSelected) bookingData.timeSlot = ""; 

            timeHTML += `
                <div class="time-btn ${isFull ? 'full' : ''} ${isSelected ? 'selected' : ''}" 
                     onclick="${isFull ? "alert('Giờ này đã kín lịch!')" : `selectTime('${time}')`}">
                    ${time}
                    <small>${bookedCount}/2 ${isFull ? 'Đầy' : ''}</small>
                </div>`;
        });
        timeHTML += `</div>`;
    } else {
        timeHTML = `<p style="color:#999; text-align:center; padding:20px; background:#f8f9fa; border-radius:12px; margin-top:20px;">Vui lòng chọn Bác sĩ để xem khung giờ trống.</p>`;
    }

    document.getElementById('step-content').innerHTML = `
        <h3 class="section-title">📅 Ngày khám</h3>
        <input type="text" class="form-input" value="${bookingData.date}" placeholder="DD/MM/YYYY" onblur="changeDate(this.value)">
        
        <h3 class="section-title">👨‍⚕️ Chọn bác sĩ</h3>
        <div class="card-grid">${drHTML}</div>

        ${timeHTML}

        <div class="btn-bottom">
            <button class="btn-outline" onclick="currentStep=1; renderStep1()">← Quay lại</button>
            <button class="btn-primary" onclick="validateStep2()">Tiếp theo ➔</button>
        </div>
    `;
}

function selectDoctor(id) { bookingData.doctorName = id; bookingData.timeSlot = ""; renderStep2(); }
function selectTime(time) { bookingData.timeSlot = time; renderStep2(); }
function changeDate(val) { bookingData.date = val; bookingData.timeSlot = ""; renderStep2(); }

function validateStep2() {
    const dateRegex = /^\d{2}\/\d{2}\/\d{4}$/;
    if (!dateRegex.test(bookingData.date)) return alert("Ngày khám phải là DD/MM/YYYY");
    if (!bookingData.doctorName) return alert("Vui lòng chọn Bác sĩ!");
    if (!bookingData.timeSlot) return alert("Vui lòng chọn Khung giờ!");
    
    currentStep = 3; renderStep3();
}

function renderStep3() {
    updateStepper();
    document.getElementById('step-content').innerHTML = `
        <h3 class="section-title">Xác nhận thông tin</h3>
        <div style="background: #F8F9FA; border: 1px solid #eee; border-radius: 15px; padding: 25px; font-size: 15px; line-height: 2;">
            <div style="display:flex; align-items:center; margin-bottom:15px; border-bottom:1px solid #ddd; padding-bottom:15px;">
                <div class="patient-avatar">👤</div>
                <div>
                    <h3 style="margin:0; color:var(--primary);">${bookingData.patientName}</h3>
                    <span style="color:#777; font-size:13px;">📱 ${bookingData.patientPhone}</span>
                </div>
            </div>
            <p><b>🏥 Dịch vụ:</b> ${bookingData.service}</p>
            <p><b>👨‍⚕️ Bác sĩ:</b> ${bookingData.doctorName}</p>
            <p><b>📅 Ngày khám:</b> <span style="color:#d35400; font-weight:bold;">${bookingData.date}</span></p>
            <p><b>⏰ Khung giờ:</b> <span style="color:#d35400; font-weight:bold;">${bookingData.timeSlot}</span></p>
            <div style="margin-top:15px; padding-top:15px; border-top:1px dashed #ddd; display:flex; justify-content:space-between; font-size:18px;">
                <b>💰 Phí khám:</b> 
                <b style="color:#E74C3C;">${bookingData.fee}</b>
            </div>
        </div>

        <div class="btn-bottom">
            <button class="btn-outline" onclick="currentStep=2; renderStep2()">← Quay lại</button>
            <button class="btn-primary" style="background:#2ECC71; border-color:#2ECC71;" onclick="submitBooking()" id="btnSubmit">✅ Xác nhận đăng ký</button>
        </div>
    `;
}

async function submitBooking() {
    const btn = document.getElementById('btnSubmit');
    btn.innerText = "Đang xử lý..."; btn.disabled = true;

    try {
        const res = await api.addAppointment(bookingData);
        if (res.success) {
            document.getElementById('successDetails').innerHTML = `
                <b>👤 Bệnh nhân:</b> ${bookingData.patientName}<br>
                <b>🏥 Dịch vụ:</b> ${bookingData.service}<br>
                <b>👨‍⚕️ Bác sĩ:</b> ${bookingData.doctorName}<br>
                <b>📅 Thời gian:</b> ${bookingData.timeSlot} ngày ${bookingData.date}<br>
                <b style="color:var(--primary);">🏷️ Mã lịch: ${res.data.bookingCode || '#EC-OK'}</b>
            `;
            document.getElementById('successModal').classList.add('active');
        } else {
            alert("LỖI: " + (res.message || "Đăng ký thất bại!"));
        }
    } catch (err) { alert("Lỗi kết nối máy chủ!"); }
    
    btn.innerText = "✅ Xác nhận đăng ký"; btn.disabled = false;
}

document.addEventListener('DOMContentLoaded', init);