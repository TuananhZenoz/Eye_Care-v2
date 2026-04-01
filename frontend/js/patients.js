let allPatients = [];
let filteredData = [];
let currentPage = 1;
const pageSize = 5; 
let visibleColumns = { name: true, dob: true, address: true, phone: true, health: true };
let isEditMode = false;
let currentEditId = null;

// 1. TẢI DỮ LIỆU
async function loadPatients() {
    try {
        const res = await api.getPatients();
        allPatients = res.success ? res.data : [];
        handleSearch(); 
        renderColumnToggle();
    } catch (err) { 
        console.error("Lỗi:", err);
        document.getElementById('patientData').innerHTML = '<tr><td colspan="7" style="color:red; text-align:center;">Lỗi kết nối máy chủ!</td></tr>';
    }
}

// 2. HIỂN THỊ BẢNG
function renderTable() {
    const container = document.getElementById('patientData');
    const start = (currentPage - 1) * pageSize;
    const end = start + pageSize;
    const pagedData = filteredData.slice(start, end);

    if (filteredData.length === 0) {
        container.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:30px; color:#999;">Không có dữ liệu.</td></tr>';
        document.getElementById('pageInfo').innerText = "Trang 0 / 0";
        return;
    }

    // Xử lý ẩn/hiện cột
    document.querySelector('.col-name').classList.toggle('hidden', !visibleColumns.name);
    document.querySelector('.col-dob').classList.toggle('hidden', !visibleColumns.dob);
    document.querySelector('.col-address').classList.toggle('hidden', !visibleColumns.address);
    document.querySelector('.col-phone').classList.toggle('hidden', !visibleColumns.phone);
    document.querySelector('.col-health').classList.toggle('hidden', !visibleColumns.health);

    container.innerHTML = pagedData.map(p => {
        let name = p.name || "Chưa đặt tên";
        let code = p.patientCode || "N/A";
        let phone = p.phone || "Trống";
        let avatarLetter = name.charAt(0).toUpperCase();

        return `
        <tr>
            <td style="text-align: center;">
                <input type="checkbox" class="row-checkbox" value="${p._id}" onchange="updateBulkUI()">
            </td>
            
            <td class="${visibleColumns.name ? '' : 'hidden'}">
                <div class="patient-cell">
                    <div class="p-avatar">${avatarLetter}</div>
                    <div>
                        <div class="p-name">${name}</div>
                        <div class="p-id">🪪 ${code}</div>
                    </div>
                </div>
            </td>
            
            <td class="${visibleColumns.dob ? '' : 'hidden'}">
                <div class="text-main">🎂 ${p.dob || '--/--/----'}</div>
                <div class="text-sub" style="color: ${p.gender === 'Nữ' ? '#D81B60' : '#0A4A9B'};">
                    ${p.gender ? (p.gender === 'Nữ' ? '♀ Nữ' : '♂ Nam') : 'Không rõ'}
                </div>
            </td>
            
            <td class="${visibleColumns.address ? '' : 'hidden'}">
                <div class="text-main">📍 ${p.address || 'Chưa cập nhật'}</div>
            </td>
            
            <td class="${visibleColumns.phone ? '' : 'hidden'}">
                <div class="text-main">📱 ${phone}</div>
                <div class="text-sub">🏥 BHYT: ${p.insurance || 'Trống'}</div>
            </td>
            
            <td class="${visibleColumns.health ? '' : 'hidden'}">
                <span class="badge badge-blood">🩸 ${p.bloodType || '?'}</span>
                <div class="text-sub" style="margin-top:4px;">🔍 ${p.history || 'Không'}</div>
            </td>
            
            <td style="text-align: center;">
                <div class="action-btns" style="justify-content: center;">
                    <button class="btn-icon btn-edit" onclick="prepareEdit('${p._id}')">Sửa</button>
                    <button class="btn-icon btn-copy" onclick="copyRecord('${p._id}')">Copy</button>
                    <button class="btn-icon btn-del" onclick="deleteSingle('${p._id}')">Xóa</button>
                </div>
            </td>
        </tr>`;
    }).join('');

    const totalPages = Math.ceil(filteredData.length / pageSize);
    document.getElementById('pageInfo').innerText = `Trang ${currentPage} / ${totalPages} (${filteredData.length} BN)`;
    
    if(document.getElementById('nextBtn')) document.getElementById('nextBtn').disabled = (currentPage >= totalPages);
    if(document.getElementById('prevBtn')) document.getElementById('prevBtn').disabled = (currentPage <= 1);
}

// 3. TÌM KIẾM & PHÂN TRANG
function handleSearch() {
    const term = document.getElementById('searchInput').value.toLowerCase();
    filteredData = allPatients.filter(p => 
        (p.name || "").toLowerCase().includes(term) || 
        (p.phone || "").includes(term) || 
        (p.patientCode || "").toLowerCase().includes(term) ||
        (p.address || "").toLowerCase().includes(term)
    );
    currentPage = 1; 
    renderTable();
}
function prevPage() { if (currentPage > 1) { currentPage--; renderTable(); } }
function nextPage() { if (currentPage < Math.ceil(filteredData.length / pageSize)) { currentPage++; renderTable(); } }

// 4. SAO CHÉP HÀNG LOẠT
async function copySelected() {
    const ids = Array.from(document.querySelectorAll('.row-checkbox:checked')).map(cb => cb.value);
    if (ids.length === 0) return alert("Vui lòng chọn mục để copy!");
    if (!confirm(`Sao chép ${ids.length} bệnh nhân?`)) return;

    document.getElementById('btnCopySelected').innerText = "Đang copy...";
    try {
        const res = await api.copyPatients(ids);
        if(res.success) { alert(res.message); loadPatients(); }
        else { alert("LỖI TỪ SERVER:\n" + (res.message || "Không thể sao chép")); }
    } catch (err) { alert("Lỗi khi sao chép!"); }
    document.getElementById('btnCopySelected').innerText = "Sao chép (0)";
    toggleSelectAll(false);
}

async function copyRecord(id) { 
    try {
        const res = await api.copyPatients([id]); 
        if (res.success) { loadPatients(); }
        else { alert("LỖI TỪ SERVER:\n" + (res.message || "Không thể sao chép")); }
    } catch (err) { alert("Lỗi kết nối khi sao chép!"); }
}

// 5. FORMAT NGÀY SINH KHI GÕ
function formatDateInput(input) {
    let val = input.value.replace(/\D/g, ''); 
    if (val.length > 2) val = val.slice(0, 2) + '/' + val.slice(2);
    if (val.length > 5) val = val.slice(0, 5) + '/' + val.slice(5, 9);
    input.value = val;
}

// 6. LƯU & SỬA BỆNH NHÂN
async function savePatient() {
    const dobVal = document.getElementById('pDob').value.trim();
    if(!dobVal) return alert("Vui lòng nhập Ngày sinh!");

    const data = {
        name: document.getElementById('pName').value.trim(),
        dob: dobVal, 
        gender: document.querySelector('input[name="pGender"]:checked')?.value || 'Nam',
        phone: document.getElementById('pPhone').value.trim(),
        address: document.getElementById('pAddress').value.trim(),
        insurance: document.getElementById('pIns').value.trim(),
        bloodType: document.querySelector('input[name="pBlood"]:checked')?.value || 'O+',
        history: document.getElementById('pHistory').value.trim()
    };

    try {
        let res;
        if (isEditMode) res = await api.updatePatient(currentEditId, data);
        else res = await api.addPatient(data);

        if (res.success) {
            closeModal('addPatientModal');
            openModal('successModal');
            loadPatients();
        } else {
            let errorText = "LỖI TỪ SERVER:\n";
            if (res.message) errorText += `⚠️ ${res.message}\n`;
            if (res.error) errorText += `⚠️ ${res.error}\n`; 
            if (res.errors) {
                for (let key in res.errors) {
                    errorText += `❌ ${res.errors[key]}\n`;
                }
            }
            alert(errorText);
        }
    } catch(err) { 
        alert("Lỗi kết nối máy chủ! " + err.message); 
    }
}

// 7. CHUẨN BỊ FORM SỬA
function prepareEdit(id) {
    const p = allPatients.find(item => item._id === id);
    isEditMode = true; currentEditId = id;
    document.getElementById('modalTitle').innerText = "Cập nhật bệnh nhân";
    
    document.getElementById('pName').value = p.name || "";
    document.getElementById('pDob').value = p.dob || ""; 
    document.getElementById('pPhone').value = p.phone || "";
    document.getElementById('pAddress').value = p.address || "";
    document.getElementById('pIns').value = p.insurance || "";
    document.getElementById('pHistory').value = p.history || "";
    
    if(p.gender) {
        const genderRadio = document.querySelector(`input[name="pGender"][value="${p.gender}"]`);
        if(genderRadio) genderRadio.checked = true;
    }
    if(p.bloodType) {
        const bloodRadio = document.querySelector(`input[name="pBlood"][value="${p.bloodType}"]`);
        if(bloodRadio) bloodRadio.checked = true;
    }

    openModal('addPatientModal');
}

// 8. CÁC HÀM UI KHÁC
async function deleteSingle(id) { if(confirm("Xóa vĩnh viễn?")) { await api.deletePatient(id); loadPatients(); } }
async function deleteSelected() {
    const ids = Array.from(document.querySelectorAll('.row-checkbox:checked')).map(cb => cb.value);
    if(!confirm(`Xóa vĩnh viễn ${ids.length} mục?`)) return;
    for(let id of ids) await api.deletePatient(id);
    loadPatients();
    toggleSelectAll(false);
}

function openAddModal() { isEditMode = false; document.getElementById('modalTitle').innerText="Thêm mới"; document.querySelectorAll('.form-input').forEach(i=>i.value=''); openModal('addPatientModal'); }
function openModal(id) { document.getElementById(id).classList.add('active'); }
function closeModal(id) { document.getElementById(id).classList.remove('active'); }
function toggleSelectAll(forceState) { 
    const isChecked = forceState !== undefined ? forceState : document.getElementById('selectAll').checked; 
    document.getElementById('selectAll').checked = isChecked;
    document.querySelectorAll('.row-checkbox').forEach(cb => cb.checked = isChecked); 
    updateBulkUI(); 
}
function updateBulkUI() { 
    const selected = document.querySelectorAll('.row-checkbox:checked').length; 
    document.getElementById('btnDeleteSelected').classList.toggle('hidden', selected === 0); 
    document.getElementById('btnCopySelected').classList.toggle('hidden', selected === 0);
    if(selected > 0) document.getElementById('btnCopySelected').innerText = `Sao chép (${selected})`;
}
function renderColumnToggle() {
    const menu = document.getElementById('columnToggle');
    const cols = { name: "Bệnh nhân", dob: "Ngày sinh", address: "Địa chỉ", phone: "Liên hệ", health: "Y tế" };
    menu.innerHTML = Object.keys(cols).map(c => `<label><input type="checkbox" ${visibleColumns[c]?'checked':''} onchange="toggleCol('${c}')"> ${cols[c]}</label>`).join('');
}
function toggleCol(c) { visibleColumns[c] = !visibleColumns[c]; renderTable(); }

// 9. CÁC HÀM XUẤT FILE
function exportJSON() {
    if (allPatients.length === 0) return alert("Không có dữ liệu để xuất!");
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(allPatients, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "Danh_Sach_Benh_Nhan.json");
    document.body.appendChild(downloadAnchorNode); 
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
}

function exportExcel() {
    if (allPatients.length === 0) return alert("Không có dữ liệu để xuất!");
    const headers = ["Mã Bệnh Nhân", "Họ và Tên", "Ngày Sinh", "Giới Tính", "Số Điện Thoại", "Địa Chỉ", "Mã BHYT", "Nhóm Máu", "Tiền Sử Bệnh"];
    
    const rows = allPatients.map(p => {
        return [
            `"${p.patientCode || ''}"`, `"${p.name || ''}"`, `"${p.dob || ''}"`,
            `"${p.gender || ''}"`, `"${p.phone || ''}"`, `"${p.address || ''}"`,
            `"${p.insurance || ''}"`, `"${p.bloodType || ''}"`, `"${p.history || ''}"`
        ].join(',');
    });

    const csvContent = headers.join(',') + '\n' + rows.join('\n');
    const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", "Danh_Sach_Benh_Nhan.csv");
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// 10. PHÍM TẮT
window.onkeydown = (e) => {
    if (e.altKey) {
        if(e.key.toLowerCase()==='n') { e.preventDefault(); openAddModal(); }
        if(e.key.toLowerCase()==='s') { e.preventDefault(); savePatient(); }
        if(e.key.toLowerCase()==='f') { e.preventDefault(); document.getElementById('searchInput').focus(); }
    }
};

document.addEventListener('DOMContentLoaded', loadPatients);