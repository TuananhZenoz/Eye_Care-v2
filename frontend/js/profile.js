document.addEventListener('DOMContentLoaded', () => {
    // Lấy thông tin người dùng đang đăng nhập
    const userStr = localStorage.getItem('user');
    
    if (userStr) {
        try {
            const user = JSON.parse(userStr);
            
            // Nếu có tên thì cập nhật vào giao diện
            if (user.fullName) {
                document.getElementById('profileName').innerText = user.fullName;
                
                // Lấy chữ cái đầu tiên làm Avatar
                document.getElementById('avatarLetter').innerText = user.fullName.charAt(0).toUpperCase();
            }
        } catch(e) {
            console.error("Lỗi parse dữ liệu:", e);
        }
    }
});