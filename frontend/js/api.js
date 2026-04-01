const API_URL = 'http://localhost:5000/api';

const api = {
    // --- AUTH (ĐĂNG NHẬP / ĐĂNG KÝ) ---
    login: async (data) => {
        const res = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        return res.json();
    },
    register: async (data) => {
        const res = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        return res.json();
    },

    // --- API QUẢN LÝ BỆNH NHÂN (Lỗi của ông nằm ở đây) ---
    getPatients: async () => { 
        const res = await fetch(`${API_URL}/patients`); 
        return res.json(); 
    },
    addPatient: async (data) => { 
        const res = await fetch(`${API_URL}/patients`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }); 
        return res.json(); 
    },
    updatePatient: async (id, data) => { 
        const res = await fetch(`${API_URL}/patients/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }); 
        return res.json(); 
    },
    deletePatient: async (id) => { 
        const res = await fetch(`${API_URL}/patients/${id}`, { method: 'DELETE' }); 
        return res.json(); 
    },
    // THỦ PHẠM CHÍNH LÀ ĐÂY: Hàm copy bị thiếu
    copyPatients: async (ids) => { 
        const res = await fetch(`${API_URL}/patients/copy`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids }) }); 
        return res.json(); 
    },

    // --- API ĐẶT LỊCH KHÁM ---
    getAppointments: async () => { 
        const res = await fetch(`${API_URL}/bookings`); 
        return res.json(); 
    },
    addAppointment: async (data) => { 
        const res = await fetch(`${API_URL}/bookings`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }); 
        return res.json(); 
    },
    getSlots: async (date) => { 
        const res = await fetch(`${API_URL}/bookings/slots?date=${encodeURIComponent(date)}`); 
        return res.json(); 
    }
};