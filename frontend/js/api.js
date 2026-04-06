const API_URL = "http://localhost:5000/api";

const api = {
  // --- AUTH ---
  login: async (data) => {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return res.json();
  },
  register: async (data) => {
    const res = await fetch(`${API_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return res.json();
  },

  // --- BỆNH NHÂN ---
  getPatients: async () => {
    const res = await fetch(`${API_URL}/patients`);
    return res.json();
  },
  addPatient: async (data) => {
    const res = await fetch(`${API_URL}/patients`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return res.json();
  },
  updatePatient: async (id, data) => {
    const res = await fetch(`${API_URL}/patients/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return res.json();
  },
  deletePatient: async (id) => {
    const res = await fetch(`${API_URL}/patients/${id}`, { method: "DELETE" });
    return res.json();
  },
  copyPatients: async (ids) => {
    const res = await fetch(`${API_URL}/patients/copy`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    });
    return res.json();
  },

  // --- LỊCH KHÁM ---
  getAppointments: async () => {
    const res = await fetch(`${API_URL}/bookings`);
    return res.json();
  },
  addAppointment: async (data) => {
    const res = await fetch(`${API_URL}/bookings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return res.json();
  },
  updateAppointment: async (id, data) => {
    const res = await fetch(`${API_URL}/bookings/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return res.json();
  },
  deleteAppointment: async (id) => {
    const res = await fetch(`${API_URL}/bookings/${id}`, { method: "DELETE" });
    return res.json();
  },
  getSlots: async (date) => {
    const res = await fetch(
      `${API_URL}/bookings/slots?date=${encodeURIComponent(date)}`,
    );
    return res.json();
  },

  // --- HỒ SƠ BỆNH ÁN ---
  getMedicalRecords: async () => {
    const res = await fetch(`${API_URL}/medical-records`);
    return res.json();
  },
  getMedicalRecordByBookingId: async (bookingId) => {
    const res = await fetch(`${API_URL}/medical-records/booking/${bookingId}`);
    return res.json();
  },
  getMedicalRecordById: async (id) => {
    const res = await fetch(`${API_URL}/medical-records/${id}`);
    return res.json();
  },
  createMedicalRecord: async (data) => {
    const res = await fetch(`${API_URL}/medical-records`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return res.json();
  },
  updateMedicalRecord: async (id, data) => {
    const res = await fetch(`${API_URL}/medical-records/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return res.json();
  },
  deleteMedicalRecord: async (id) => {
    const res = await fetch(`${API_URL}/medical-records/${id}`, {
      method: "DELETE",
    });
    return res.json();
  },
};
