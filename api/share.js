const fs = require('fs');
const path = require('path');

function readJsonArray(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, 'utf8');
      const parsed = JSON.parse(content);
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch (err) {
    console.error('Error reading JSON:', filePath, err);
  }
  return [];
}

function getAllLocalApps() {
  const dataDir = path.join(__dirname, '..', 'data');
  const teacherApps = readJsonArray(path.join(dataDir, 'apps-teacher.json'));
  const classroomApps = readJsonArray(path.join(dataDir, 'apps-classroom.json'));
  return [...teacherApps, ...classroomApps];
}

function findAppById(appList, id) {
  if (!id || !Array.isArray(appList)) return null;
  const target = String(id).trim().toLowerCase();
  return appList.find(a => a && a.id && String(a.id).trim().toLowerCase() === target) || null;
}

function sanitizeText(str) {
  if (!str) return '';
  return String(str)
    .replace(/[\r\n]+/g, ' ')
    .replace(/[*_#`~[\]]/g, '')
    .replace(/"/g, '&quot;')
    .trim();
}

module.exports = async (req, res) => {
  const rawAppId = String(req.query.app || req.query.id || '').trim();
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'aigiaoduc.io.vn';
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const baseUrl = `${proto}://${host}`;

  const app = findAppById(getAllLocalApps(), rawAppId);

  const targetAppId = (app && app.id) ? app.id : rawAppId;
  const targetAppUrl = targetAppId ? `${baseUrl}/?app=${encodeURIComponent(targetAppId)}` : baseUrl;
  const canonicalUrl = `${baseUrl}/share?app=${encodeURIComponent(targetAppId || rawAppId)}`;

  const appName = app ? app.name : 'AI Giáo Dục - Trợ Lý Sư Phạm & Lớp Học Thông Minh';
  const rawDesc = app
    ? (app.short_desc || app.desc || 'Hệ thống trợ lý AI và công cụ chuyển đổi số sư phạm dành cho giáo viên và học sinh.')
    : 'Hệ thống trợ lý AI và công cụ chuyển đổi số sư phạm dành cho giáo viên và học sinh.';

  let appImg = (app && app.img && app.img.trim()) ? app.img.trim() : `${baseUrl}/og-image.jpg`;
  if (appImg.startsWith('/')) {
    appImg = `${baseUrl}${appImg}`;
  }

  const safeTitle = sanitizeText(appName);
  const safeDesc = sanitizeText(rawDesc);

  const html = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${safeTitle} - AI Giáo Dục</title>

  <meta name="google-adsense-account" content="ca-pub-1754036911359335">
  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1754036911359335"
       crossorigin="anonymous"></script>

  <!-- Open Graph / Facebook / Zalo / Messenger -->
  <meta property="og:type" content="website">
  <meta property="og:url" content="${canonicalUrl}">
  <meta property="og:title" content="${safeTitle} | AI Giáo Dục">
  <meta property="og:description" content="${safeDesc}">
  <meta property="og:image" content="${appImg}">
  <meta property="og:image:secure_url" content="${appImg}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${safeTitle}">
  <meta property="og:site_name" content="AI Giáo Dục - Thầy Trần Hồng Quân">

  <link rel="image_src" href="${appImg}">

  <!-- Twitter Card -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:url" content="${canonicalUrl}">
  <meta name="twitter:title" content="${safeTitle} | AI Giáo Dục">
  <meta name="twitter:description" content="${safeDesc}">
  <meta name="twitter:image" content="${appImg}">

  <meta http-equiv="refresh" content="0;url=${targetAppUrl}">
  <script>
    window.location.replace("${targetAppUrl}");
  </script>

  <style>
    body {
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #f8fafc;
      color: #1e293b;
      padding: 16px;
    }
    .card {
      max-width: 440px;
      width: 100%;
      background: #ffffff;
      padding: 28px 24px;
      border-radius: 24px;
      box-shadow: 0 10px 30px rgba(0,0,0,0.08);
      text-align: center;
      border: 1px solid #e2e8f0;
    }
    .thumb {
      width: 110px;
      height: 110px;
      object-fit: cover;
      border-radius: 20px;
      margin: 0 auto 16px;
      border: 2px solid #14b8a6;
      box-shadow: 0 4px 12px rgba(20, 184, 166, 0.2);
    }
    h1 {
      font-size: 18px;
      font-weight: 800;
      margin: 0 0 8px;
      color: #0f172a;
    }
    p {
      font-size: 13px;
      color: #64748b;
      line-height: 1.5;
      margin: 0 0 20px;
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 12px 24px;
      background: #0d9488;
      color: #ffffff;
      text-decoration: none;
      font-weight: 700;
      font-size: 14px;
      border-radius: 14px;
      transition: background 0.2s;
    }
    .btn:hover {
      background: #0f766e;
    }
  </style>
</head>
<body>
  <div class="card">
    <img src="${appImg}" alt="${safeTitle}" class="thumb" onerror="this.src='${baseUrl}/logo.jpg'" />
    <h1>${safeTitle}</h1>
    <p>${safeDesc}</p>
    <a href="${targetAppUrl}" class="btn">Đang mở ứng dụng... Bấm vào đây nếu chưa tải</a>
  </div>
</body>
</html>`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, must-revalidate');
  return res.status(200).send(html);
};
