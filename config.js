/**
 * ==============================================================================
 * CẤU HÌNH HỆ THỐNG AI GIÁO DỤC (CONFIG.JS)
 * ==============================================================================
 * Dữ liệu được quản lý trực tiếp bằng các file JSON trong thư mục `/data/` trên GitHub.
 * Khi cập nhật file JSON và đẩy lên GitHub, Vercel tự động triển khai bản mới ngay lập tức.
 * ==============================================================================
 */

window.APP_CONFIG = {
  // 📂 ĐƯỜNG DẪN CÁC FILE DỮ LIỆU JSON
  DATA_ENDPOINTS: {
    teacherApps: "/data/apps-teacher.json",
    classroomApps: "/data/apps-classroom.json",
    videos: "/data/videos.json",
    teacherProfile: "/data/teacher.json",
    ads: "/data/ads.json"
  },

  // ✉️ EMAIL TIẾP NHẬN GÓP Ý & BÁO LỖI
  FEEDBACK_EMAIL: "tranhongquan6995@gmail.com",

  // 🏷️ SỐ CHỦ ĐỀ (TAGS) HIỂN THỊ MẶC ĐỊNH TRƯỚC KHI BẤM "XEM THÊM"
  INITIAL_TAGS_COUNT: 6,

  // ℹ️ THÔNG TIN HỖ TRỢ MẶC ĐỊNH
  DEFAULT_SUPPORT_ZALO: "0355213107",
  DEFAULT_AUTHOR_NAME: "Thầy Trần Hồng Quân"
};
