/**
 * EYECARE AI CHATBOT - OpenRouter Edition
 * Dùng openrouter/free (tự chọn model free đang hoạt động)
 * Fallback: deepseek/deepseek-chat-v3.1:free, qwen/qwen3-235b-a22b:free
 */

(function () {
  "use strict";

  const API_BASE = "http://localhost:5000/api";
  const OPENROUTER_KEY =
    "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";

  // Thứ tự ưu tiên model free - tự động thử từng cái nếu lỗi
  const FREE_MODELS = [
    "openrouter/free", // Auto chọn model free đang hoạt động
    "deepseek/deepseek-chat-v3.1:free", // DeepSeek V3 - rất mạnh
    "qwen/qwen3-235b-a22b:free", // Qwen3 235B
    "meta-llama/llama-4-maverick:free", // Llama 4
    "deepseek/deepseek-r1:free", // DeepSeek R1 reasoning
  ];

  let isOpen = false;
  let isLoading = false;
  let chatHistory = [];
  let eyecareContext = {};
  let currentModelIndex = 0;

  // ============================================
  // 1. THU THẬP CONTEXT TỪ HỆ THỐNG
  // ============================================
  async function gatherContext() {
    try {
      const [pRes, bRes] = await Promise.all([
        fetch(`${API_BASE}/patients`)
          .then((r) => r.json())
          .catch(() => ({ success: false })),
        fetch(`${API_BASE}/bookings`)
          .then((r) => r.json())
          .catch(() => ({ success: false })),
      ]);

      const patients = pRes.success ? pRes.data : [];
      const bookings = bRes.success ? bRes.data : [];

      const upcoming = bookings.filter((b) => b.status === "upcoming");
      const completed = bookings.filter((b) => b.status === "completed");
      const cancelled = bookings.filter((b) => b.status === "cancelled");

      const doctorStats = {};
      bookings.forEach((b) => {
        if (!doctorStats[b.doctorName])
          doctorStats[b.doctorName] = { total: 0, completed: 0 };
        doctorStats[b.doctorName].total++;
        if (b.status === "completed") doctorStats[b.doctorName].completed++;
      });

      const serviceStats = {};
      bookings.forEach((b) => {
        serviceStats[b.service] = (serviceStats[b.service] || 0) + 1;
      });

      eyecareContext = {
        totalPatients: patients.length,
        totalBookings: bookings.length,
        upcomingCount: upcoming.length,
        completedCount: completed.length,
        cancelledCount: cancelled.length,
        cancellationRate:
          bookings.length > 0
            ? ((cancelled.length / bookings.length) * 100).toFixed(1)
            : 0,
        doctorStats,
        serviceStats,
        recentPatients: patients.slice(0, 5).map((p) => ({
          name: p.name,
          dob: p.dob,
          gender: p.gender,
          bloodType: p.bloodType,
          allergy: p.allergy,
          history: p.history,
        })),
        upcomingBookings: upcoming.slice(0, 8).map((b) => ({
          patient: b.patientName,
          doctor: b.doctorName,
          service: b.service,
          date: b.date,
          time: b.timeSlot,
        })),
        currentUser: (() => {
          try {
            return (
              JSON.parse(localStorage.getItem("user") || "{}").fullName ||
              "Admin"
            );
          } catch (e) {
            return "Admin";
          }
        })(),
      };
    } catch (e) {
      eyecareContext = { error: "Không thể tải dữ liệu", currentUser: "Admin" };
    }
  }

  // ============================================
  // 2. GỌI OPENROUTER API (có fallback)
  // ============================================
  async function callAI(userMessage) {
    const systemPrompt = `Bạn là trợ lý AI của phòng khám mắt EyeCare tên là "EyeCare AI". Luôn trả lời bằng tiếng Việt, ngắn gọn, thân thiện, dùng emoji.

DỮ LIỆU HỆ THỐNG:
- Tổng bệnh nhân: ${eyecareContext.totalPatients || 0}
- Tổng lịch khám: ${eyecareContext.totalBookings || 0}
- Sắp tới: ${eyecareContext.upcomingCount || 0} | Hoàn thành: ${eyecareContext.completedCount || 0} | Hủy: ${eyecareContext.cancelledCount || 0} (${eyecareContext.cancellationRate || 0}%)
- Người dùng: ${eyecareContext.currentUser}
THỐNG KÊ BÁC SĨ: ${JSON.stringify(eyecareContext.doctorStats || {})}
THỐNG KÊ DỊCH VỤ: ${JSON.stringify(eyecareContext.serviceStats || {})}
LỊCH SẮP TỚI: ${JSON.stringify(eyecareContext.upcomingBookings || [])}
BỆNH NHÂN GẦN ĐÂY: ${JSON.stringify(eyecareContext.recentPatients || [])}
Chỉ trả lời dựa trên dữ liệu thực. Tối đa 200 từ.`;

    const messages = [
      { role: "system", content: systemPrompt },
      ...chatHistory.slice(-8),
      { role: "user", content: userMessage },
    ];

    // Thử từng model theo thứ tự ưu tiên
    for (let i = currentModelIndex; i < FREE_MODELS.length; i++) {
      try {
        const response = await fetch(
          "https://openrouter.ai/api/v1/chat/completions",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${OPENROUTER_KEY}`,
              "HTTP-Referer": window.location.origin,
              "X-Title": "EyeCare AI",
            },
            body: JSON.stringify({
              model: FREE_MODELS[i],
              messages,
              max_tokens: 600,
              temperature: 0.7,
            }),
          },
        );

        const data = await response.json();

        if (data.error) {
          console.warn(
            `Model ${FREE_MODELS[i]} lỗi: ${data.error.message}, thử model tiếp...`,
          );
          continue; // Thử model tiếp theo
        }

        const replyText =
          data.choices?.[0]?.message?.content || "Không có phản hồi.";
        currentModelIndex = i; // Lưu model đang hoạt động

        chatHistory.push(
          { role: "user", content: userMessage },
          { role: "assistant", content: replyText },
        );
        return replyText;
      } catch (err) {
        console.warn(`Model ${FREE_MODELS[i]} lỗi mạng, thử tiếp...`);
      }
    }

    // Reset về đầu để thử lại lần sau
    currentModelIndex = 0;
    throw new Error("Tất cả model free đều không khả dụng. Thử lại sau.");
  }

  // ============================================
  // 3. RENDER UI
  // ============================================
  function buildUI() {
    const fab = document.createElement("button");
    fab.id = "ai-fab";
    fab.title = "EyeCare AI";
    fab.innerHTML = `<span id="ai-fab-icon">🤖</span><span id="ai-badge" style="display:none">1</span>`;

    const panel = document.createElement("div");
    panel.id = "ai-panel";
    panel.innerHTML = `
            <div id="ai-header">
                <div class="ai-header-top">
                    <div class="ai-avatar-wrap">
                        <div class="ai-avatar">🤖</div>
                        <div class="ai-online-dot"></div>
                    </div>
                    <div>
                        <div class="ai-title">EyeCare AI</div>
                        <div class="ai-subtitle">OpenRouter Free • Tự động chọn model tốt nhất</div>
                    </div>
                </div>
                <div class="ai-chips">
                    <span class="ai-chip" onclick="aiQuickSend('📊 Phân tích thống kê hệ thống')">📊 Phân tích</span>
                    <span class="ai-chip" onclick="aiQuickSend('👥 Tóm tắt hồ sơ bệnh nhân gần đây')">👥 Hồ sơ BN</span>
                    <span class="ai-chip" onclick="aiQuickSend('💡 Gợi ý bác sĩ phù hợp nhất')">💡 Gợi ý BS</span>
                </div>
            </div>

            <div id="ai-messages">
                <div class="ai-welcome">
                    <span class="w-icon">👁️</span>
                    <h3>Xin chào, ${eyecareContext.currentUser || "Admin"}!</h3>
                    <p>Tôi có thể giúp phân tích dữ liệu phòng khám,<br>tóm tắt hồ sơ bệnh nhân và gợi ý bác sĩ.</p>
                    <div class="ai-quick-btns">
                        <button class="ai-quick-btn" onclick="aiQuickSend('📊 Tổng quan hệ thống hôm nay có gì đặc biệt?')">
                            📊 Tổng quan & thống kê hệ thống
                        </button>
                        <button class="ai-quick-btn" onclick="aiQuickSend('⚠️ Phân tích tỷ lệ hủy lịch và đề xuất cải thiện')">
                            ⚠️ Phân tích tỷ lệ hủy lịch
                        </button>
                        <button class="ai-quick-btn" onclick="aiQuickSend('🏆 Bác sĩ nào đang có hiệu suất tốt nhất?')">
                            🏆 Hiệu suất bác sĩ
                        </button>
                        <button class="ai-quick-btn" onclick="aiQuickSend('🔮 Khuyến nghị cải thiện cho phòng khám')">
                            🔮 Khuyến nghị cải thiện
                        </button>
                    </div>
                </div>
            </div>

            <div id="ai-input-area">
                <textarea id="ai-input" placeholder="Hỏi về lịch khám, bệnh nhân, gợi ý..." rows="1"></textarea>
                <button id="ai-send" onclick="aiSendMessage()">➤</button>
            </div>
            <div class="ai-footer-note">Powered by OpenRouter Free Models • EyeCare System</div>
        `;

    document.body.appendChild(fab);
    document.body.appendChild(panel);

    fab.addEventListener("click", toggleChat);

    const input = document.getElementById("ai-input");
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        aiSendMessage();
      }
    });
    input.addEventListener("input", () => {
      input.style.height = "auto";
      input.style.height = Math.min(input.scrollHeight, 100) + "px";
    });
  }

  // ============================================
  // 4. TOGGLE
  // ============================================
  function toggleChat() {
    isOpen = !isOpen;
    const fab = document.getElementById("ai-fab");
    const panel = document.getElementById("ai-panel");
    const icon = document.getElementById("ai-fab-icon");
    const badge = document.getElementById("ai-badge");

    if (isOpen) {
      fab.classList.add("open");
      panel.classList.add("active");
      icon.textContent = "✕";
      if (badge) badge.style.display = "none";
      setTimeout(() => document.getElementById("ai-input")?.focus(), 300);
    } else {
      fab.classList.remove("open");
      panel.classList.remove("active");
      icon.textContent = "🤖";
    }
  }

  // ============================================
  // 5. GỬI TIN NHẮN
  // ============================================
  window.aiSendMessage = async function () {
    const input = document.getElementById("ai-input");
    const text = input.value.trim();
    if (!text || isLoading) return;
    appendMessage("user", text);
    input.value = "";
    input.style.height = "auto";
    await sendToAI(text);
  };

  window.aiQuickSend = async function (text) {
    if (isLoading) return;
    document.querySelector(".ai-welcome")?.remove();
    appendMessage("user", text);
    await sendToAI(text);
  };

  async function sendToAI(text) {
    isLoading = true;
    const sendBtn = document.getElementById("ai-send");
    if (sendBtn) sendBtn.disabled = true;

    const typingId = "typing-" + Date.now();
    const typingEl = document.createElement("div");
    typingEl.className = "ai-msg bot";
    typingEl.id = typingId;
    typingEl.innerHTML = `
            <div class="msg-icon">🤖</div>
            <div class="msg-bubble">
                <div class="typing-dots"><span></span><span></span><span></span></div>
            </div>`;
    document.getElementById("ai-messages").appendChild(typingEl);
    scrollToBottom();

    try {
      await gatherContext();
      const reply = await callAI(text);
      document.getElementById(typingId)?.remove();
      appendMessage("bot", reply);
    } catch (err) {
      document.getElementById(typingId)?.remove();
      appendMessage("bot", `❌ ${err.message}`);
    }

    isLoading = false;
    if (sendBtn) sendBtn.disabled = false;
    document.getElementById("ai-input")?.focus();
  }

  function appendMessage(role, text) {
    document.querySelector(".ai-welcome")?.remove();
    const container = document.getElementById("ai-messages");
    const el = document.createElement("div");
    el.className = `ai-msg ${role}`;
    el.innerHTML = `
            <div class="msg-icon">${role === "bot" ? "🤖" : "👤"}</div>
            <div class="msg-bubble">${formatMessage(text)}</div>`;
    container.appendChild(el);
    scrollToBottom();
  }

  function formatMessage(text) {
    return text
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/^### (.+)$/gm, '<strong style="color:#0A4A9B">$1</strong>')
      .replace(/^- (.+)$/gm, "• $1")
      .replace(/\n\n/g, "<br><br>")
      .replace(/\n/g, "<br>");
  }

  function scrollToBottom() {
    const c = document.getElementById("ai-messages");
    if (c) setTimeout(() => (c.scrollTop = c.scrollHeight), 50);
  }

  // ============================================
  // 6. KHỞI ĐỘNG
  // ============================================
  async function init() {
    await gatherContext();
    buildUI();
    setTimeout(() => {
      const badge = document.getElementById("ai-badge");
      if (badge && !isOpen) badge.style.display = "flex";
    }, 3000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
