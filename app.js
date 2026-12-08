/**
 * ==============================================================================
 * AI GIÁO DỤC - NỀN TẢNG CÔNG CỤ SƯ PHẠM & LỚP HỌC THÔNG MINH
 * Tác giả: Thầy Trần Hồng Quân
 * ==============================================================================
 */

(function () {
  'use strict';

  const cfg = window.APP_CONFIG || {
    DATA_ENDPOINTS: {
      teacherApps: '/data/apps-teacher.json',
      classroomApps: '/data/apps-classroom.json',
      videos: '/data/videos.json',
      teacherProfile: '/data/teacher.json',
      ads: '/data/ads.json'
    },
    FEEDBACK_EMAIL: 'tranhongquan6995@gmail.com',
    INITIAL_TAGS_COUNT: 6,
    DEFAULT_SUPPORT_ZALO: '0355213107',
    DEFAULT_AUTHOR_NAME: 'Thầy Trần Hồng Quân'
  };

  const OFFLINE_BACKUP_KEY = 'aigiaoduc_offline_backup_v4';

  // Dọn dẹp triệt để cache Google Sheet của các phiên bản cũ
  (function cleanupOldCaches() {
    const oldKeys = [
      'aigiaoduc_live_cache',
      'aigiaoduc_live_cache_v2',
      'aigiaoduc_live_cache_v5',
      'aigiaoduc_live_cache_v6',
      'aigiaoduc_live_cache_v7',
      'aigiaoduc_live_cache_v8',
      'aigiaoduc_data_version',
      'aigiaoduc_data_version_v8',
      'aigiaoduc_script_url_v8',
      'aigiaoduc_cache_time_v8'
    ];
    oldKeys.forEach(k => {
      try { localStorage.removeItem(k); } catch (e) {}
    });
  })();

  function getInitialAppState() {
    try {
      const backup = localStorage.getItem(OFFLINE_BACKUP_KEY);
      if (backup) {
        const parsed = JSON.parse(backup);
        if (parsed && Array.isArray(parsed.apps)) {
          return parsed;
        }
      }
    } catch (e) {}
    return { config: {}, apps: [], videos: [], ads: [] };
  }

  // State
  let state = {
    data: getInitialAppState(),
    isLiveConnected: false,
    currentTab: 'classroom', // 'all' | 'teacher' | 'classroom' | 'favorites' | 'videos'
    searchQuery: '',
    selectedTag: null,
    tagsExpanded: false,
    favorites: JSON.parse(localStorage.getItem('ai_gd_favorites') || '[]'),
    activeApp: null,
    isZenMode: false,
    darkMode: localStorage.getItem('ai_gd_theme') === 'dark' ||
              (!('ai_gd_theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches),

    // Promo Timer State
    promoTimer: null,
    promoSecondsLeft: 5,
    promoIsPaused: false,
    promoIsManuallyPaused: false,

    // Progressive Loading & Pagination
    appsPageSize: 8,
    displayedAppCount: 8,
    isLoadingMore: false,
    infiniteScrollObserver: null
  };

  // DOM Elements
  const DOM = {
    // Theme & Sync
    themeToggleBtn: document.getElementById('theme-toggle-btn'),
    themeIconContainer: document.getElementById('theme-icon-container'),
    syncDot: document.getElementById('sync-dot'),
    btnForceSync: document.getElementById('btn-force-sync'),
    
    // Header & Donate
    btnHeaderDonate: document.getElementById('btn-header-donate'),
    
    // Search & Filter
    searchInput: document.getElementById('search-input'),
    clearSearchBtn: document.getElementById('clear-search-btn'),
    tagContainer: document.getElementById('tag-container'),
    tabButtons: document.querySelectorAll('[data-tab]'),
    appsCountBadge: document.getElementById('apps-count-badge'),
    
    // Grids & Sections
    appsGrid: document.getElementById('apps-grid'),
    loadMoreContainer: document.getElementById('load-more-container'),
    loadMoreSpinner: document.getElementById('load-more-spinner'),
    loadMoreActionWrap: document.getElementById('load-more-action-wrap'),
    btnLoadMore: document.getElementById('btn-load-more'),
    loadMoreBtnText: document.getElementById('load-more-btn-text'),
    loadMoreCounter: document.getElementById('load-more-counter'),
    loadMoreFinished: document.getElementById('load-more-finished'),
    loadMoreSentinel: document.getElementById('load-more-sentinel'),
    videosSection: document.getElementById('videos-section'),
    videosGrid: document.getElementById('videos-grid'),
    emptyState: document.getElementById('empty-state'),
    
    // Modal App Viewer
    appModal: document.getElementById('app-modal'),
    modalBackdrop: document.getElementById('modal-backdrop'),
    modalDialog: document.getElementById('modal-dialog'),
    modalTitle: document.getElementById('modal-title'),
    modalCategory: document.getElementById('modal-category'),
    modalIframe: document.getElementById('modal-iframe'),
    iframeLoader: document.getElementById('iframe-loader'),
    btnZenMode: document.getElementById('btn-zen-mode'),
    btnReloadIframe: document.getElementById('btn-reload-iframe'),
    btnCloseModal: document.getElementById('btn-close-modal'),
    btnReportIssue: document.getElementById('btn-report-issue'),
    btnIframeDonate: document.getElementById('btn-iframe-donate'),
    appDescriptionText: document.getElementById('app-description-text'),

    // Modal Privacy Policy & Terms
    privacyModal: document.getElementById('privacy-modal'),
    btnOpenPrivacy: document.getElementById('btn-open-privacy'),
    btnOpenTerms: document.getElementById('btn-open-terms'),
    btnClosePrivacy: document.getElementById('btn-close-privacy'),
    
    // Modal Video Player
    videoModal: document.getElementById('video-modal'),
    videoIframe: document.getElementById('video-iframe'),
    videoModalTitle: document.getElementById('video-modal-title'),
    videoModalDesc: document.getElementById('video-modal-desc'),
    btnCloseVideo: document.getElementById('btn-close-video'),

    // Modal Donate
    donateModal: document.getElementById('donate-modal'),
    donateQrImg: document.getElementById('donate-qr-img'),
    donateBankInfo: document.getElementById('donate-bank-info'),
    btnCloseDonate: document.getElementById('btn-close-donate'),

    // Modal Share
    shareModal: document.getElementById('share-modal'),
    shareModalImg: document.getElementById('share-modal-img'),
    shareModalCategory: document.getElementById('share-modal-category'),
    shareModalTitle: document.getElementById('share-modal-title'),
    shareModalDesc: document.getElementById('share-modal-desc'),
    shareLinkInput: document.getElementById('share-link-input'),
    btnCopyShareLink: document.getElementById('btn-copy-share-link'),
    btnCopyText: document.getElementById('btn-copy-text'),
    shareViaZalo: document.getElementById('share-via-zalo'),
    shareViaFacebook: document.getElementById('share-via-facebook'),
    btnCloseShare: document.getElementById('btn-close-share'),
    btnIframeShare: document.getElementById('btn-iframe-share'),

    // Modal Promo / Ads
    promoModal: document.getElementById('promo-modal'),
    promoDialog: document.getElementById('promo-dialog'),
    promoHeaderBadge: document.getElementById('promo-header-badge'),
    promoTimerBadge: document.getElementById('promo-timer-badge'),
    promoTimerText: document.getElementById('promo-timer-text'),
    promoImg: document.getElementById('promo-img'),
    promoImgContainer: document.getElementById('promo-img-container'),
    promoTitle: document.getElementById('promo-title'),
    promoContent: document.getElementById('promo-content'),
    promoAttachmentBtn: document.getElementById('promo-attachment-btn'),
    btnViewNowPromo: document.getElementById('btn-view-now-promo'),
    btnClosePromo: document.getElementById('btn-close-promo'),
    btnDismissPromo: document.getElementById('btn-dismiss-promo'),
    btnFloatingGift: document.getElementById('btn-floating-gift'),

    // Modal Feedback
    feedbackModal: document.getElementById('feedback-modal'),
    feedbackForm: document.getElementById('feedback-form'),
    feedbackName: document.getElementById('feedback-name'),
    feedbackEmail: document.getElementById('feedback-email'),
    feedbackContent: document.getElementById('feedback-content'),
    btnCloseFeedback: document.getElementById('btn-close-feedback'),
    btnSubmitFeedback: document.getElementById('btn-submit-feedback'),

    // Stats
    statTotalViews: document.getElementById('stat-total-views'),
    statTotalApps: document.getElementById('stat-total-apps'),

    // Toast
    toast: document.getElementById('toast'),
    toastMessage: document.getElementById('toast-message')
  };

  // 1. Quản lý Theme Sáng / Tối
  const SUN_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-amber-500"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`;
  const MOON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-slate-600 dark:text-slate-300"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;

  function applyTheme(isDark) {
    state.darkMode = isDark;
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('ai_gd_theme', 'dark');
      if (DOM.themeIconContainer) DOM.themeIconContainer.innerHTML = SUN_SVG;
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('ai_gd_theme', 'light');
      if (DOM.themeIconContainer) DOM.themeIconContainer.innerHTML = MOON_SVG;
    }
  }

  function initTheme() {
    applyTheme(state.darkMode);

    if (DOM.themeToggleBtn) {
      DOM.themeToggleBtn.addEventListener('click', () => {
        applyTheme(!state.darkMode);
      });
    }
  }

  // 2. Toast
  function showToast(msg, duration = 3000) {
    if (!DOM.toast) return;
    DOM.toastMessage.textContent = msg;
    DOM.toast.classList.remove('opacity-0', 'pointer-events-none', 'translate-y-4');
    DOM.toast.classList.add('opacity-100', 'translate-y-0');
    setTimeout(() => {
      DOM.toast.classList.add('opacity-0', 'pointer-events-none', 'translate-y-4');
      DOM.toast.classList.remove('opacity-100', 'translate-y-0');
    }, duration);
  }

  // 3. Cập nhật trạng thái đồng bộ dữ liệu JSON
  function updateSyncBadge(status) {
    if (!DOM.btnForceSync) return;
    const syncDot = DOM.syncDot || document.getElementById('sync-dot');

    if (status === 'syncing') {
      DOM.btnForceSync.classList.add('animate-spin', 'text-teal-600');
      if (syncDot) syncDot.className = 'absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-500 animate-ping ring-2 ring-white dark:ring-slate-900';
      DOM.btnForceSync.title = 'Đang tải dữ liệu mới nhất...';
    } else {
      DOM.btnForceSync.classList.remove('animate-spin');
      if (syncDot) syncDot.className = 'absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900';
      DOM.btnForceSync.title = 'Dữ liệu JSON đã sẵn sàng (Bấm để làm mới)';
    }
  }

  function extractYoutubeId(urlOrId) {
    if (!urlOrId) return '';
    const str = String(urlOrId).trim();
    if (str.length === 11 && /^[\w-]{11}$/.test(str)) return str;
    const match = str.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
    return (match && match[1]) ? match[1] : '';
  }

  function renderTeacherProfileSection() {
    const c = state.data.config || {};
    const avatarEl = document.getElementById('about-teacher-avatar');
    const nameEl = document.getElementById('about-teacher-name');
    const titleEl = document.getElementById('about-teacher-title');
    const bioEl = document.getElementById('about-teacher-bio');
    const zaloEl = document.getElementById('about-teacher-zalo');
    const ytEl = document.getElementById('about-teacher-youtube');
    const fbEl = document.getElementById('about-teacher-facebook');

    if (avatarEl && c.avatarUrl) avatarEl.src = c.avatarUrl;
    if (nameEl && c.name) nameEl.textContent = c.name.startsWith('Thầy') ? c.name : `Thầy ${c.name}`;
    if (titleEl && c.title) titleEl.textContent = c.title;
    if (bioEl && c.bio) bioEl.textContent = c.bio;
    if (zaloEl && c.zaloUrl) zaloEl.href = c.zaloUrl;
    if (ytEl && c.youtubeUrl) ytEl.href = c.youtubeUrl;
    if (fbEl && c.facebookUrl) fbEl.href = c.facebookUrl;
  }

  // 4. Nạp trực tiếp 4 file JSON từ GitHub/Vercel (luôn kiểm tra bản mới nhất với cache: 'no-cache')
  async function loadAllJsonData(force = false) {
    updateSyncBadge('syncing');
    const endpoints = cfg.DATA_ENDPOINTS || {
      teacherApps: '/data/apps-teacher.json',
      classroomApps: '/data/apps-classroom.json',
      videos: '/data/videos.json',
      teacherProfile: '/data/teacher.json',
      ads: '/data/ads.json'
    };

    const fetchJson = async (url) => {
      const targetUrl = force ? `${url}${url.includes('?') ? '&' : '?'}_t=${Date.now()}` : url;
      const res = await fetch(targetUrl, {
        cache: 'no-cache',
        headers: { 'Accept': 'application/json' }
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} (${url})`);
      return res.json();
    };

    try {
      const [teacherAppsRaw, classroomAppsRaw, videosRaw, teacherInfoRaw, adsRaw] = await Promise.all([
        fetchJson(endpoints.teacherApps),
        fetchJson(endpoints.classroomApps),
        fetchJson(endpoints.videos),
        fetchJson(endpoints.teacherProfile),
        fetchJson(endpoints.ads || '/data/ads.json').catch(() => [])
      ]);

      const teacherApps = (Array.isArray(teacherAppsRaw) ? teacherAppsRaw : []).map(a => ({
        ...a,
        category: a.category || 'teacher',
        category_name: a.category_name || 'Công việc Giáo viên',
        tags: Array.isArray(a.tags) ? a.tags : []
      }));

      const classroomApps = (Array.isArray(classroomAppsRaw) ? classroomAppsRaw : []).map(a => ({
        ...a,
        category: a.category || 'classroom',
        category_name: a.category_name || 'Lớp học & Trò chơi',
        tags: Array.isArray(a.tags) ? a.tags : []
      }));

      const videos = (Array.isArray(videosRaw) ? videosRaw : []).map(v => {
        const ytId = v.youtubeId || extractYoutubeId(v.youtubeUrl);
        return {
          ...v,
          youtubeId: ytId,
          thumbnail: v.thumbnail || (ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : '')
        };
      });

      const profile = (teacherInfoRaw && teacherInfoRaw.profile) ? teacherInfoRaw.profile : {};
      const bank = (teacherInfoRaw && teacherInfoRaw.bank) ? teacherInfoRaw.bank : {};
      const ads = Array.isArray(adsRaw) ? adsRaw : ((teacherInfoRaw && Array.isArray(teacherInfoRaw.ads)) ? teacherInfoRaw.ads : []);

      state.data = {
        config: { ...profile, ...bank },
        apps: [...teacherApps, ...classroomApps],
        videos: videos,
        ads: ads
      };
      state.isLiveConnected = true;

      try {
        localStorage.setItem(OFFLINE_BACKUP_KEY, JSON.stringify(state.data));
      } catch (e) {}

      updateSyncBadge('live');
      renderAllViews();
      renderTeacherProfileSection();

      if (force) {
        showToast('Đã tải dữ liệu mới nhất! ⚡');
      }
    } catch (err) {
      console.warn('Không thể tải dữ liệu JSON mới, dùng bản dự phòng offline:', err);
      updateSyncBadge('live');
      renderAllViews();
      renderTeacherProfileSection();
      if (force) {
        showToast('Đang hiển thị dữ liệu lưu sẵn (kiểm tra kết nối mạng).');
      }
    }
  }

  // 5. Gửi Góp Ý về Email tranhongquan6995@gmail.com
  async function submitFeedback(name, email, content) {
    const targetEmail = cfg.FEEDBACK_EMAIL || 'tranhongquan6995@gmail.com';
    DOM.btnSubmitFeedback.disabled = true;
    DOM.btnSubmitFeedback.innerHTML = `Đang gửi...`;

    try {
      const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(targetEmail)}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          _subject: `[AI Giáo Dục] Góp ý từ ${name || 'Thầy/Cô'}`,
          _template: 'table',
          'Họ và tên': name || 'Ẩn danh',
          'Email / Zalo': email || 'Không cung cấp',
          'Nội dung góp ý': content
        })
      });

      if (res.ok) {
        showToast('Đã gửi góp ý đến email Thầy Quân thành công! ❤️');
        closeFeedbackModal();
        DOM.feedbackForm.reset();
      } else {
        throw new Error('FormSubmit status ' + res.status);
      }
    } catch (err) {
      // Dự phòng mở trình gửi mail mặc định nếu trình duyệt chặn request
      const subject = encodeURIComponent(`[AI Giáo Dục] Góp ý từ ${name || 'Thầy/Cô'}`);
      const body = encodeURIComponent(`Họ tên: ${name}
Liên hệ: ${email}

Nội dung:
${content}`);
      window.location.href = `mailto:${targetEmail}?subject=${subject}&body=${body}`;
      showToast('Đang mở ứng dụng Email để gửi góp ý...');
      closeFeedbackModal();
    } finally {
      DOM.btnSubmitFeedback.disabled = false;
      DOM.btnSubmitFeedback.innerHTML = `<span>Gửi phản hồi cho Thầy Quân</span>`;
    }
  }

  // 6. Render Toàn Bộ & Cập nhật Thống kê
  function renderAllViews() {
    updateGlobalStats();
    renderTags();
    renderFilteredApps();
    renderVideos();
  }

  function updateGlobalStats() {
    const apps = (state.data.apps || []).filter(a => a.status !== 'Ẩn');
    const teacherCount = apps.filter(a => isTeacherCategory(a.category, a.category_name)).length;
    const classroomCount = apps.filter(a => isClassroomCategory(a.category, a.category_name)).length;

    if (DOM.statTotalViews) {
      DOM.statTotalViews.textContent = `${teacherCount} Công cụ GV • ${classroomCount} Game HS`;
    }
    if (DOM.statTotalApps) {
      DOM.statTotalApps.textContent = `${apps.length}+ Công cụ AI & Game thực tế`;
    }
  }

  // 7. Render Tags (Mặc định hiện 6 chủ đề + nút Xem thêm kèm số lượng)
  function renderTags() {
    if (!DOM.tagContainer) return;
    const allApps = (state.data.apps || []).filter(a => {
      if (a.status === 'Ẩn') return false;
      if (state.currentTab === 'teacher') return isTeacherCategory(a.category, a.category_name);
      if (state.currentTab === 'classroom') return isClassroomCategory(a.category, a.category_name);
      return true;
    });
    const tagSet = new Set();
    allApps.forEach(a => (a.tags || []).forEach(t => tagSet.add(t)));
    const tags = Array.from(tagSet);

    const limit = Number(cfg.INITIAL_TAGS_COUNT) || 6;
    const hasMore = tags.length > limit;

    // Nếu người dùng đang chọn 1 tag nằm ngoài danh sách rút gọn thì tự động mở rộng
    if (state.selectedTag && tags.indexOf(state.selectedTag) >= limit) {
      state.tagsExpanded = true;
    }

    const visibleTags = (state.tagsExpanded || !hasMore) ? tags : tags.slice(0, limit);
    const remainingCount = Math.max(0, tags.length - limit);

    let html = `
      <button class="tag-btn text-xs font-semibold px-3 py-1.5 rounded-full transition-all border ${
        state.selectedTag === null
          ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
          : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-teal-500'
      }" data-tag="ALL">Tất cả chủ đề</button>
    `;

    visibleTags.forEach(tag => {
      const active = state.selectedTag === tag;
      html += `
        <button class="tag-btn text-xs font-medium px-3 py-1.5 rounded-full transition-all border ${
          active
            ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
            : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-teal-500'
        }" data-tag="${tag}">${tag}</button>
      `;
    });

    if (hasMore) {
      html += `
        <button id="btn-toggle-tags" type="button" class="text-xs font-semibold px-3 py-1.5 rounded-full transition-all border border-dashed border-teal-400 dark:border-teal-700 text-teal-700 dark:text-teal-300 bg-teal-50/70 dark:bg-teal-950/40 hover:bg-teal-100 dark:hover:bg-teal-900/60">
          ${state.tagsExpanded ? 'Thu gọn' : `Xem thêm (+${remainingCount})`}
        </button>
      `;
    }

    DOM.tagContainer.innerHTML = html;

    DOM.tagContainer.querySelectorAll('.tag-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const tag = btn.getAttribute('data-tag');
        state.selectedTag = tag === 'ALL' ? null : tag;
        state.displayedAppCount = state.appsPageSize;
        renderTags();
        renderFilteredApps();
      });
    });

    const toggleTagsBtn = document.getElementById('btn-toggle-tags');
    if (toggleTagsBtn) {
      toggleTagsBtn.addEventListener('click', () => {
        state.tagsExpanded = !state.tagsExpanded;
        renderTags();
      });
    }
  }

  // Helper: Xác định app thuộc phân hệ Công việc Giáo viên (linh hoạt theo từ khóa Tiếng Việt hoặc Tiếng Anh)
  function isTeacherCategory(category, categoryName = '') {
    const combined = (String(category || '') + ' ' + String(categoryName || '')).toLowerCase().trim();
    if (combined.includes('giáo viên') || combined.includes('teacher') || combined.includes('công việc')) return true;
    if (combined.includes('học sinh') || combined.includes('lớp') || combined.includes('trò chơi') || combined.includes('classroom')) return false;
    return true; // mặc định
  }

  // Helper: Xác định app thuộc phân hệ Lớp học & Trò chơi / Dành cho Học sinh
  function isClassroomCategory(category, categoryName = '') {
    const combined = (String(category || '') + ' ' + String(categoryName || '')).toLowerCase().trim();
    if (combined.includes('học sinh') || combined.includes('lớp') || combined.includes('trò chơi') || combined.includes('classroom')) return true;
    return false;
  }

  // Helper: Lọc danh sách ứng dụng theo điều kiện hiện tại
  function getFilteredApps() {
    const apps = state.data.apps || [];
    return apps.filter(app => {
      if (app.status === 'Ẩn') return false;

      if (state.currentTab === 'teacher' && !isTeacherCategory(app.category, app.category_name)) return false;
      if (state.currentTab === 'classroom' && !isClassroomCategory(app.category, app.category_name)) return false;
      if (state.currentTab === 'favorites' && !state.favorites.includes(app.id)) return false;

      if (state.searchQuery) {
        const q = state.searchQuery.toLowerCase();
        const matchName = (app.name || '').toLowerCase().includes(q);
        const matchDesc = (app.short_desc || '').toLowerCase().includes(q) || (app.desc || '').toLowerCase().includes(q);
        const matchTags = (app.tags || []).some(t => t.toLowerCase().includes(q));
        if (!matchName && !matchDesc && !matchTags) return false;
      }

      if (state.selectedTag) {
        if (!(app.tags || []).includes(state.selectedTag)) return false;
      }

      return true;
    });
  }

  // Helper: Tạo mã HTML cho 1 thẻ ứng dụng kèm animation mờ hiện dần
  function generateAppCardHtml(app, indexInBatch = 0) {
    const isFav = state.favorites.includes(app.id);
    const isTeacher = isTeacherCategory(app.category, app.category_name);

    const categoryBadge = isTeacher
      ? `<span class="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800/40"><i data-lucide="graduation-cap" class="w-3 h-3"></i> Dành Cho Giáo Viên</span>`
      : `<span class="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-pink-50 dark:bg-pink-950/60 text-pink-700 dark:text-pink-300 border border-pink-200 dark:border-pink-800/40"><i data-lucide="gamepad-2" class="w-3 h-3"></i> Dành Cho Giảng Dạy</span>`;

    const tagBadges = (app.tags || []).slice(0, 2).map(t =>
      `<span class="text-[10px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">#${t}</span>`
    ).join('');

    const animDelay = (indexInBatch * 0.05).toFixed(2);

    return `
      <div class="app-card app-card-fade-in flex flex-col bg-white dark:bg-slate-800/90 rounded-2xl border border-slate-200/90 dark:border-slate-700/60 shadow-sm overflow-hidden group" style="animation-delay: ${animDelay}s;">
        <div class="relative h-40 w-full overflow-hidden bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900">
          <img 
            src="${app.img || 'https://res.cloudinary.com/dejnvixvn/image/upload/v1770181393/1_kfr9et.png'}" 
            alt="${app.name}" 
            class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
            onerror="this.onerror=null; this.src='https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=600&auto=format&fit=crop';"
          />
          <div class="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent"></div>
          
          <div class="absolute top-3 left-3 flex flex-wrap gap-1.5 z-10">
            ${categoryBadge}
            ${app.badge ? `<span class="pulse-badge text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500 text-white shadow-sm">${app.badge}</span>` : ''}
          </div>

          <button 
            class="btn-favorite absolute top-3 right-3 w-8 h-8 rounded-full bg-white/80 dark:bg-slate-900/80 backdrop-blur-md flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-red-500 transition-colors shadow-sm z-10" 
            data-id="${app.id}" 
            title="${isFav ? 'Bỏ lưu' : 'Lưu ứng dụng'}"
          >
            <i data-lucide="heart" class="w-4 h-4 ${isFav ? 'fill-red-500 text-red-500' : ''}"></i>
          </button>
        </div>

        <div class="p-5 flex-1 flex flex-col justify-between">
          <div>
            <div class="flex items-center gap-1.5 mb-2">
              ${tagBadges}
            </div>
            <h3 class="font-bold text-base text-slate-800 dark:text-slate-100 group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors line-clamp-1">
              ${app.name}
            </h3>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-2 line-clamp-2 leading-relaxed">
              ${app.short_desc || app.desc}
            </p>
          </div>

          <div class="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/60 flex items-center gap-2">
            <button 
              class="btn-launch flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold text-white transition-all shadow-sm ${
                isTeacher
                  ? 'bg-teal-600 hover:bg-teal-700 active:scale-[0.98]'
                  : 'bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98]'
              }"
              data-id="${app.id}"
            >
              <i data-lucide="play" class="w-3.5 h-3.5"></i>
              Sử dụng ngay
            </button>
            <button 
              class="btn-share-card p-2 rounded-xl border border-teal-200 dark:border-teal-800/60 text-teal-600 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/40 transition-colors"
              data-id="${app.id}"
              title="Chia sẻ liên kết ứng dụng"
            >
              <i data-lucide="share-2" class="w-4 h-4"></i>
            </button>
            <button 
              class="btn-detail p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
              data-id="${app.id}"
              title="Thông tin chi tiết"
            >
              <i data-lucide="info" class="w-4 h-4"></i>
            </button>
          </div>
        </div>
      </div>
    `;
  }

  // Helper: Gắn sự kiện cho các thẻ ứng dụng
  function attachCardListeners(targetContainer) {
    if (!targetContainer) return;

    targetContainer.querySelectorAll('.btn-share-card').forEach(btn => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = 'true';
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-id');
        openShareModal(id);
      });
    });

    targetContainer.querySelectorAll('.btn-launch').forEach(btn => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = 'true';
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        launchApp(id);
      });
    });

    targetContainer.querySelectorAll('.btn-detail').forEach(btn => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = 'true';
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        showAppDetail(id);
      });
    });

    targetContainer.querySelectorAll('.btn-favorite').forEach(btn => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = 'true';
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-id');
        toggleFavorite(id);
      });
    });

    refreshLucideIcons();
  }

  // Cập nhật giao diện thanh tải thêm / cuộn vô hạn
  function updateLoadMoreUI(currentCount, totalFiltered) {
    if (!DOM.loadMoreContainer) return;

    if (state.currentTab === 'videos' || totalFiltered === 0) {
      DOM.loadMoreContainer.classList.add('hidden');
      return;
    }

    DOM.loadMoreContainer.classList.remove('hidden');

    if (DOM.loadMoreCounter) {
      DOM.loadMoreCounter.textContent = `Đang hiển thị ${currentCount} / ${totalFiltered} công cụ`;
    }

    const hasMore = currentCount < totalFiltered;

    if (hasMore) {
      const remaining = totalFiltered - currentCount;
      const nextBatch = Math.min(state.appsPageSize, remaining);
      if (DOM.loadMoreBtnText) {
        DOM.loadMoreBtnText.textContent = `Xem thêm ${nextBatch} công cụ (còn lại ${remaining})`;
      }
      if (DOM.loadMoreActionWrap) DOM.loadMoreActionWrap.classList.remove('hidden');
      if (DOM.loadMoreFinished) {
        DOM.loadMoreFinished.classList.add('hidden');
        DOM.loadMoreFinished.classList.remove('flex');
      }
      if (DOM.loadMoreSentinel) DOM.loadMoreSentinel.classList.remove('hidden');
    } else {
      // Đã xem hết toàn bộ ứng dụng
      if (DOM.loadMoreActionWrap) DOM.loadMoreActionWrap.classList.add('hidden');
      if (DOM.loadMoreFinished) {
        DOM.loadMoreFinished.classList.remove('hidden');
        DOM.loadMoreFinished.classList.add('flex');
      }
      if (DOM.loadMoreSentinel) DOM.loadMoreSentinel.classList.add('hidden');
    }
  }

  // 9. Render Apps Grid với Progressive Loading & Hiệu ứng mờ hiện dần
  function renderFilteredApps(isAppend = false) {
    const filtered = getFilteredApps();
    const totalFiltered = filtered.length;

    if (!isAppend) {
      // Khi lọc hoặc đổi tab: hiển thị từ đầu
      if (state.displayedAppCount > state.appsPageSize) {
        state.displayedAppCount = state.appsPageSize;
      }
    }

    const currentCount = Math.min(state.displayedAppCount, totalFiltered);

    if (DOM.appsCountBadge && state.currentTab !== 'videos') {
      DOM.appsCountBadge.textContent = `${totalFiltered} công cụ`;
    }

    if (totalFiltered === 0 && state.currentTab !== 'videos') {
      DOM.appsGrid.innerHTML = '';
      DOM.emptyState.classList.remove('hidden');
      if (DOM.loadMoreContainer) DOM.loadMoreContainer.classList.add('hidden');
      return;
    }

    if (state.currentTab !== 'videos') {
      DOM.emptyState.classList.add('hidden');
      if (DOM.loadMoreContainer) DOM.loadMoreContainer.classList.remove('hidden');
    }

    if (isAppend) {
      // Chỉ nạp các thẻ mới từ vị trí cũ đến vị trí mới
      const previousCount = DOM.appsGrid.children.length;
      const newItems = filtered.slice(previousCount, currentCount);
      let newHtml = '';
      newItems.forEach((app, idx) => {
        newHtml += generateAppCardHtml(app, idx);
      });

      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = newHtml;
      const fragment = document.createDocumentFragment();
      while (tempDiv.firstChild) {
        fragment.appendChild(tempDiv.firstChild);
      }
      DOM.appsGrid.appendChild(fragment);
      attachCardListeners(DOM.appsGrid);
    } else {
      // Render fresh
      const itemsToRender = filtered.slice(0, currentCount);
      let html = '';
      itemsToRender.forEach((app, idx) => {
        html += generateAppCardHtml(app, idx);
      });
      DOM.appsGrid.innerHTML = html;
      attachCardListeners(DOM.appsGrid);
    }

    // Cập nhật trạng thái thanh tải thêm
    updateLoadMoreUI(currentCount, totalFiltered);
  }

  // Nạp thêm ứng dụng khi cuộn xuống hoặc bấm nút
  function loadMoreApps() {
    if (state.isLoadingMore) return;
    const filtered = getFilteredApps();
    if (state.displayedAppCount >= filtered.length) return;

    state.isLoadingMore = true;
    if (DOM.loadMoreSpinner) {
      DOM.loadMoreSpinner.classList.remove('hidden');
      DOM.loadMoreSpinner.classList.add('flex');
    }
    if (DOM.loadMoreActionWrap) DOM.loadMoreActionWrap.classList.add('hidden');

    // Chờ 250ms để tạo hiệu ứng chuyển tiếp mượt mà, tự nhiên
    setTimeout(() => {
      state.displayedAppCount += state.appsPageSize;
      renderFilteredApps(true);
      state.isLoadingMore = false;
      if (DOM.loadMoreSpinner) {
        DOM.loadMoreSpinner.classList.add('hidden');
        DOM.loadMoreSpinner.classList.remove('flex');
      }
    }, 250);
  }

  // 10. Render Videos Grid
  function renderVideos() {
    if (!DOM.videosGrid) return;
    const videos = state.data.videos || [];

    let filtered = videos.filter(v => {
      if (v.status === 'Ẩn') return false;
      if (state.searchQuery) {
        const q = state.searchQuery.toLowerCase();
        const matchTitle = (v.title || '').toLowerCase().includes(q);
        const matchDesc = (v.desc || '').toLowerCase().includes(q);
        if (!matchTitle && !matchDesc) return false;
      }
      return true;
    });

    if (state.currentTab === 'videos' && DOM.appsCountBadge) {
      DOM.appsCountBadge.textContent = `${filtered.length} video`;
    }

    if (filtered.length === 0) {
      DOM.videosGrid.innerHTML = '';
      if (state.currentTab === 'videos') DOM.emptyState.classList.remove('hidden');
    } else {
      if (state.currentTab === 'videos') DOM.emptyState.classList.add('hidden');

      let html = '';
      filtered.forEach(v => {
        const thumb = v.thumbnail || (v.youtubeId ? `https://img.youtube.com/vi/${v.youtubeId}/hqdefault.jpg` : '');
        html += `
          <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/90 dark:border-slate-700/60 overflow-hidden shadow-sm flex flex-col justify-between app-card group">
            <div class="relative h-48 bg-slate-900 overflow-hidden cursor-pointer btn-play-video" data-id="${v.youtubeId}" data-vid-id="${v.id}" data-title="${v.title}" data-desc="${v.desc}">
              <img src="${thumb}" alt="${v.title}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" onerror="this.onerror=null; this.src='https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=600&auto=format&fit=crop';" />
              <div class="absolute inset-0 bg-black/40 flex items-center justify-center group-hover:bg-black/20 transition-colors">
                <div class="w-14 h-14 rounded-full bg-red-600/90 text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                  <i data-lucide="play" class="w-6 h-6 fill-white text-white ml-0.5"></i>
                </div>
              </div>
            </div>
            <div class="p-5 flex-1 flex flex-col justify-between">
              <div>
                <h4 class="font-bold text-base text-slate-800 dark:text-slate-100 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors line-clamp-2">
                  ${v.title}
                </h4>
                <p class="text-xs text-slate-500 dark:text-slate-400 mt-2 line-clamp-3 leading-relaxed">
                  ${v.desc}
                </p>
              </div>
              <div class="mt-5 pt-3 border-t border-slate-100 dark:border-slate-700/60">
                <button class="btn-play-video w-full py-2 px-3 rounded-xl text-xs font-semibold text-center bg-red-600 hover:bg-red-700 text-white transition-colors flex items-center justify-center gap-1.5" data-id="${v.youtubeId}" data-vid-id="${v.id}" data-title="${v.title}" data-desc="${v.desc}">
                  <i data-lucide="play" class="w-3.5 h-3.5"></i>
                  Xem video bài giảng
                </button>
              </div>
            </div>
          </div>
        `;
      });
      DOM.videosGrid.innerHTML = html;

      DOM.videosGrid.querySelectorAll('.btn-play-video').forEach(btn => {
        btn.addEventListener('click', () => {
          const ytId = btn.getAttribute('data-id');
          const vidId = btn.getAttribute('data-vid-id');
          const title = btn.getAttribute('data-title');
          const desc = btn.getAttribute('data-desc');
          openVideoModal(ytId, title, desc, vidId);
        });
      });
    }

    refreshLucideIcons();
  }

  // 11. Modal Phát Video & Đếm lượt xem thực tế
  function openVideoModal(youtubeId, title, desc, vidId) {
    if (!youtubeId) {
      alert('Video chưa có mã YouTube');
      return;
    }
    DOM.videoModalTitle.textContent = title || 'Video Bài Giảng';
    DOM.videoModalDesc.textContent = desc || '';
    DOM.videoIframe.src = `https://www.youtube.com/embed/${youtubeId}?autoplay=1`;
    DOM.videoModal.classList.remove('hidden');
    document.body.classList.add('overflow-hidden');
    refreshLucideIcons();
  }

  function closeVideoModal() {
    DOM.videoModal.classList.add('hidden');
    DOM.videoIframe.src = 'about:blank';
    document.body.classList.remove('overflow-hidden');
  }

  // 12. Modal Mời Cà Phê / Donate
  function openDonateModal() {
    const cfgData = state.data.config || {};
    const bank = cfgData.bankName || 'VIETCOMBANK';
    const acc = cfgData.bankAccountNo || '1022936211';
    const name = encodeURIComponent(cfgData.bankAccountName || 'TRAN HONG QUAN');
    const memo = encodeURIComponent('MOI CA PHE THAY QUAN');
    const qrUrl = `https://img.vietqr.io/image/${bank}-${acc}-compact2.png?addInfo=${memo}&accountName=${name}`;

    DOM.donateQrImg.src = qrUrl;
    DOM.donateBankInfo.innerHTML = `
      <div><strong>Ngân hàng:</strong> ${bank}</div>
      <div><strong>Số tài khoản:</strong> <span class="font-mono font-bold text-teal-600">${acc}</span></div>
      <div><strong>Chủ tài khoản:</strong> ${cfgData.bankAccountName || 'TRẦN HỒNG QUÂN'}</div>
      <div><strong>Nội dung:</strong> <span class="font-mono bg-amber-50 dark:bg-amber-950/50 px-2 py-0.5 rounded text-amber-700 dark:text-amber-300 font-bold">MOI CA PHE THAY QUAN</span></div>
    `;

    DOM.donateModal.classList.remove('hidden');
    document.body.classList.add('overflow-hidden');
    refreshLucideIcons();
  }

  function closeDonateModal() {
    DOM.donateModal.classList.add('hidden');
    if (!state.activeApp) {
      document.body.classList.remove('overflow-hidden');
    }
  }

  // 12b. Modal Chia Sẻ Ứng Dụng (Liên kết riêng kèm ảnh xem trước Open Graph)
  function getAppShareUrl(appId) {
    const origin = window.location.origin;
    // Link /share?app=UD... tối ưu sinh thẻ Open Graph ảnh xem trước khi gửi Zalo / Facebook / Messenger
    return `${origin}/share?app=${encodeURIComponent(appId)}`;
  }

  function openShareModal(appId) {
    const app = (state.data.apps || []).find(a => String(a.id) === String(appId));
    if (!app) return;

    const shareUrl = getAppShareUrl(app.id);
    const isTeacher = isTeacherCategory(app.category, app.category_name);

    if (DOM.shareModalImg) {
      DOM.shareModalImg.src = app.img || 'https://res.cloudinary.com/dejnvixvn/image/upload/v1770181393/1_kfr9et.png';
      DOM.shareModalImg.onerror = function() { this.src = 'logo.jpg'; };
    }
    if (DOM.shareModalCategory) {
      DOM.shareModalCategory.textContent = isTeacher ? 'Dành Cho Giáo Viên' : 'Dành Cho Giảng Dạy';
      DOM.shareModalCategory.className = isTeacher 
        ? 'text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-teal-100 dark:bg-teal-900/60 text-teal-700 dark:text-teal-300 inline-block mb-1'
        : 'text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-pink-100 dark:bg-pink-900/60 text-pink-700 dark:text-pink-300 inline-block mb-1';
    }
    if (DOM.shareModalTitle) DOM.shareModalTitle.textContent = app.name;
    if (DOM.shareModalDesc) DOM.shareModalDesc.textContent = app.short_desc || app.desc || '';

    if (DOM.shareLinkInput) {
      DOM.shareLinkInput.value = shareUrl;
    }

    if (DOM.shareViaZalo) {
      DOM.shareViaZalo.href = `https://zalo.me/share?url=${encodeURIComponent(shareUrl)}`;
    }
    if (DOM.shareViaFacebook) {
      DOM.shareViaFacebook.href = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;
    }

    // Reset giao diện nút sao chép
    if (DOM.btnCopyText) DOM.btnCopyText.textContent = 'Sao chép';
    if (DOM.btnCopyShareLink) {
      DOM.btnCopyShareLink.classList.remove('bg-emerald-600', 'hover:bg-emerald-700');
      DOM.btnCopyShareLink.classList.add('bg-teal-600', 'hover:bg-teal-700');
    }

    if (DOM.shareModal) {
      DOM.shareModal.classList.remove('hidden');
      document.body.classList.add('overflow-hidden');
    }
    refreshLucideIcons();
  }

  function closeShareModal() {
    if (DOM.shareModal) DOM.shareModal.classList.add('hidden');
    if (!state.activeApp) {
      document.body.classList.remove('overflow-hidden');
    }
  }

  async function copyShareLink() {
    if (!DOM.shareLinkInput) return;
    const url = DOM.shareLinkInput.value;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        DOM.shareLinkInput.select();
        document.execCommand('copy');
      }

      if (DOM.btnCopyText) DOM.btnCopyText.textContent = 'Đã chép! ✓';
      if (DOM.btnCopyShareLink) {
        DOM.btnCopyShareLink.classList.remove('bg-teal-600', 'hover:bg-teal-700');
        DOM.btnCopyShareLink.classList.add('bg-emerald-600', 'hover:bg-emerald-700');
      }
      showToast('Đã sao chép liên kết chia sẻ ứng dụng! 🔗');
    } catch (err) {
      DOM.shareLinkInput.select();
      document.execCommand('copy');
      showToast('Đã sao chép liên kết chia sẻ ứng dụng! 🔗');
    }
  }

  // 13. Khởi Chạy Ứng Dụng
  function launchApp(appId, updateHistory = true) {
    const app = (state.data.apps || []).find(a => a.id === appId);
    if (!app) return;

    state.activeApp = app;
    const isTeacher = isTeacherCategory(app.category, app.category_name);
    const catDisplayName = isTeacher ? 'Dành Cho Giáo Viên' : 'Dành Cho Giảng Dạy';

    DOM.modalTitle.textContent = app.name;
    DOM.modalCategory.textContent = catDisplayName;
    DOM.appDescriptionText.textContent = app.desc || app.short_desc;

    DOM.iframeLoader.classList.remove('hidden');
    DOM.modalIframe.src = app.link;
    DOM.modalIframe.onload = () => {
      DOM.iframeLoader.classList.add('hidden');
    };

    DOM.appModal.classList.remove('hidden');
    document.body.classList.add('overflow-hidden');
    refreshLucideIcons();

    // Cập nhật URL trình duyệt để lưu lại trạng thái deep link
    if (updateHistory && window.history && window.history.pushState) {
      const url = new URL(window.location);
      url.searchParams.set('app', app.id);
      window.history.pushState({ appId: app.id }, '', url.toString());
    }
  }

  function closeModal(updateHistory = true) {
    DOM.appModal.classList.add('hidden');
    DOM.modalIframe.src = 'about:blank';
    document.body.classList.remove('overflow-hidden');
    state.isZenMode = false;
    state.activeApp = null;

    if (updateHistory && window.history && window.history.pushState) {
      const url = new URL(window.location);
      url.searchParams.delete('app');
      url.searchParams.delete('id');
      window.history.pushState(null, '', url.pathname + (url.search ? url.search : ''));
    }
  }

  function toggleZenMode() {
    state.isZenMode = !state.isZenMode;
    if (DOM.btnZenMode) {
      if (state.isZenMode) {
        DOM.modalDialog.classList.add('zen-mode');
        DOM.btnZenMode.innerHTML = `<i data-lucide="minimize" class="w-4 h-4"></i>`;
      } else {
        DOM.modalDialog.classList.remove('zen-mode');
        DOM.btnZenMode.innerHTML = `<i data-lucide="maximize" class="w-4 h-4"></i>`;
      }
      refreshLucideIcons();
    }
  }

  function showAppDetail(appId) {
    launchApp(appId);
  }

  function toggleFavorite(appId) {
    const index = state.favorites.indexOf(appId);
    if (index > -1) {
      state.favorites.splice(index, 1);
      showToast('Đã xóa khỏi danh sách yêu thích');
    } else {
      state.favorites.push(appId);
      showToast('Đã thêm vào danh sách yêu thích! ❤️');
    }
    localStorage.setItem('ai_gd_favorites', JSON.stringify(state.favorites));
    renderFilteredApps();
  }

  function openFeedbackModal() {
    if (state.activeApp) {
      DOM.feedbackContent.value = `[Báo lỗi ứng dụng: ${state.activeApp.name}]\n`;
    }
    DOM.feedbackModal.classList.remove('hidden');
    document.body.classList.add('overflow-hidden');
    refreshLucideIcons();
  }

  function closeFeedbackModal() {
    DOM.feedbackModal.classList.add('hidden');
    if (!state.activeApp) {
      document.body.classList.remove('overflow-hidden');
    }
  }

  // 14b. Modal Chính Sách Bảo Mật & Điều Khoản Sử Dụng (Tuân thủ AdSense)
  function openPrivacyModal() {
    if (DOM.privacyModal) {
      DOM.privacyModal.classList.remove('hidden');
      document.body.classList.add('overflow-hidden');
      refreshLucideIcons();
    }
  }

  function closePrivacyModal() {
    if (DOM.privacyModal) {
      DOM.privacyModal.classList.add('hidden');
      if (!state.activeApp) {
        document.body.classList.remove('overflow-hidden');
      }
    }
  }
  window.closePrivacyModal = closePrivacyModal;

  // ================= 14. LOGIC QUẢNG CÁO & THÔNG BÁO THÔNG MINH =================
  function initPromoModal() {
    const ads = state.data.ads || [];
    const activeAd = ads.find(a => a.status !== 'Ẩn');
    if (!activeAd) {
      if (DOM.btnFloatingGift) DOM.btnFloatingGift.classList.add('hidden');
      return;
    }

    // Đổ dữ liệu
    DOM.promoTitle.textContent = activeAd.title || 'Thông Báo Nổi Bật';
    DOM.promoContent.textContent = activeAd.content || '';

    if (activeAd.img) {
      DOM.promoImg.src = activeAd.img;
      DOM.promoImgContainer.classList.remove('hidden');
    } else {
      DOM.promoImgContainer.classList.add('hidden');
    }

    if (activeAd.attachment) {
      DOM.promoAttachmentBtn.href = activeAd.attachment;
    }

    // Tự động mở popup sau 800ms với đếm ngược 5s
    setTimeout(() => {
      openPromoModal(true); // true = có đếm ngược 5s ban đầu
    }, 800);
  }

  // Mở Popup Quảng cáo
  // isCountdown: true = có đếm ngược 5s ban đầu; false = chế độ xem chi tiết không thời gian
  function openPromoModal(isCountdown = false) {
    DOM.promoModal.classList.remove('hidden');
    document.body.classList.add('overflow-hidden');

    if (isCountdown) {
      // Chế độ tóm tắt đếm ngược 5s
      DOM.promoHeaderBadge.textContent = 'Thông Báo Nổi Bật';
      DOM.promoTimerBadge.classList.remove('hidden');
      DOM.btnViewNowPromo.classList.remove('hidden');
      DOM.promoAttachmentBtn.classList.add('hidden');
      startPromoTimer(5);
    } else {
      // Chế độ xem chi tiết KHÔNG GIỚI HẠN THỜI GIAN
      stopPromoTimer();
      DOM.promoHeaderBadge.textContent = '📢 Bản Tin Chi Tiết';
      DOM.promoTimerBadge.classList.add('hidden');
      DOM.btnViewNowPromo.classList.add('hidden');
      
      const activeAd = (state.data.ads || []).find(a => a.status !== 'Ẩn');
      if (activeAd && activeAd.attachment) {
        DOM.promoAttachmentBtn.classList.remove('hidden');
      }
    }
  }

  function startPromoTimer(seconds = 5) {
    stopPromoTimer();
    state.promoSecondsLeft = seconds;
    updatePromoTimerUI();

    state.promoTimer = setInterval(() => {
      state.promoSecondsLeft -= 1;
      updatePromoTimerUI();

      if (state.promoSecondsLeft <= 0) {
        stopPromoTimer();
        closePromoModal();
      }
    }, 1000);
  }

  function stopPromoTimer() {
    if (state.promoTimer) {
      clearInterval(state.promoTimer);
      state.promoTimer = null;
    }
  }

  function updatePromoTimerUI() {
    if (DOM.promoTimerText) {
      DOM.promoTimerText.textContent = `${state.promoSecondsLeft}s`;
    }
  }

  function closePromoModal() {
    stopPromoTimer();
    DOM.promoModal.classList.add('hidden');
    document.body.classList.remove('overflow-hidden');
  }

  // Thiết lập sự kiện cho Popup Quảng cáo (Đã bỏ tự dừng khi rê chuột)
  function setupPromoInteraction() {
    // Nút "XEM NGAY CHI TIẾT": Hủy đếm ngược và mở trang quảng cáo không còn thời gian
    if (DOM.btnViewNowPromo) {
      DOM.btnViewNowPromo.addEventListener('click', () => {
        openPromoModal(false); // Chuyển sang chế độ không thời gian
      });
    }

    // Nút Đóng
    if (DOM.btnClosePromo) DOM.btnClosePromo.addEventListener('click', closePromoModal);
    if (DOM.btnDismissPromo) DOM.btnDismissPromo.addEventListener('click', closePromoModal);

    // Nút Floating ở góc màn hình: Mở thẳng chế độ xem chi tiết KHÔNG CÓ THỜI GIAN
    if (DOM.btnFloatingGift) {
      DOM.btnFloatingGift.addEventListener('click', () => {
        openPromoModal(false); // Mở xem thoải mái, bấm đóng mới đóng
      });
    }
  }

  function refreshLucideIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      try {
        window.lucide.createIcons();
      } catch (err) {
        console.warn('Lucide icon warning:', err);
      }
    }
  }

  // 15. Setup Tabs
  function setupTabs() {
    DOM.tabButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = btn.getAttribute('data-tab');
        state.currentTab = tab;
        state.selectedTag = null;
        state.tagsExpanded = false;
        state.displayedAppCount = state.appsPageSize;

        DOM.tabButtons.forEach(b => {
          const isMatch = b.getAttribute('data-tab') === tab;
          if (isMatch) {
            b.classList.add('active-tab', 'bg-teal-600', 'text-white', 'shadow-sm');
            b.classList.remove('text-slate-600', 'dark:text-slate-300', 'bg-slate-100', 'dark:bg-slate-800');
          } else {
            b.classList.remove('active-tab', 'bg-teal-600', 'text-white', 'shadow-sm');
            b.classList.add('text-slate-600', 'dark:text-slate-300');
          }
        });

        if (tab === 'videos') {
          DOM.appsGrid.classList.add('hidden');
          DOM.tagContainer.classList.add('hidden');
          if (DOM.loadMoreContainer) DOM.loadMoreContainer.classList.add('hidden');
          DOM.videosSection.classList.remove('hidden');
          renderVideos();
        } else {
          DOM.appsGrid.classList.remove('hidden');
          DOM.tagContainer.classList.remove('hidden');
          DOM.videosSection.classList.add('hidden');
          renderTags();
          renderFilteredApps();
        }

        const appsSec = document.getElementById('apps-section');
        if (appsSec) {
          appsSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }

  // 16. Setup Search
  function setupSearch() {
    if (!DOM.searchInput) return;

    DOM.searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value.trim();
      state.displayedAppCount = state.appsPageSize;
      if (state.searchQuery) {
        DOM.clearSearchBtn.classList.remove('hidden');
      } else {
        DOM.clearSearchBtn.classList.add('hidden');
      }
      if (state.currentTab === 'videos') {
        renderVideos();
      } else {
        renderFilteredApps();
      }
    });

    if (DOM.clearSearchBtn) {
      DOM.clearSearchBtn.addEventListener('click', () => {
        DOM.searchInput.value = '';
        state.searchQuery = '';
        state.displayedAppCount = state.appsPageSize;
        DOM.clearSearchBtn.classList.add('hidden');
        if (state.currentTab === 'videos') {
          renderVideos();
        } else {
          renderFilteredApps();
        }
      });
    }
  }

  // 17. Setup Infinite Scroll & Load More
  function setupInfiniteScroll() {
    if (DOM.btnLoadMore) {
      DOM.btnLoadMore.addEventListener('click', () => {
        loadMoreApps();
      });
    }

    if (!DOM.loadMoreSentinel) return;

    if ('IntersectionObserver' in window) {
      if (state.infiniteScrollObserver) {
        state.infiniteScrollObserver.disconnect();
      }

      state.infiniteScrollObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting && !state.isLoadingMore && state.currentTab !== 'videos') {
            const filtered = getFilteredApps();
            if (state.displayedAppCount < filtered.length) {
              loadMoreApps();
            }
          }
        });
      }, {
        rootMargin: '200px 0px',
        threshold: 0.1
      });

      state.infiniteScrollObserver.observe(DOM.loadMoreSentinel);
    }
  }

  // 17. Setup Events
  function setupEvents() {
    if (DOM.btnCloseModal) DOM.btnCloseModal.addEventListener('click', closeModal);
    if (DOM.modalBackdrop) DOM.modalBackdrop.addEventListener('click', closeModal);
    if (DOM.btnZenMode) DOM.btnZenMode.addEventListener('click', toggleZenMode);
    if (DOM.btnReloadIframe) {
      DOM.btnReloadIframe.addEventListener('click', () => {
        if (state.activeApp) {
          DOM.iframeLoader.classList.remove('hidden');
          DOM.modalIframe.src = state.activeApp.link;
        }
      });
    }
    if (DOM.btnReportIssue) DOM.btnReportIssue.addEventListener('click', openFeedbackModal);

    // Donate buttons
    if (DOM.btnHeaderDonate) DOM.btnHeaderDonate.addEventListener('click', openDonateModal);
    if (DOM.btnIframeDonate) DOM.btnIframeDonate.addEventListener('click', openDonateModal);
    if (DOM.btnCloseDonate) DOM.btnCloseDonate.addEventListener('click', closeDonateModal);

    // Video modal
    if (DOM.btnCloseVideo) DOM.btnCloseVideo.addEventListener('click', closeVideoModal);

    // Force sync (bấm nút đám mây hoặc bấm trực tiếp vào huy hiệu Dữ liệu sẵn sàng)
    if (DOM.btnForceSync) {
      DOM.btnForceSync.addEventListener('click', () => {
        loadAllJsonData(true);
      });
    }
    if (DOM.syncStatusBadge) {
      DOM.syncStatusBadge.addEventListener('click', () => {
        loadAllJsonData(true);
      });
    }

    // Feedback
    if (DOM.btnCloseFeedback) DOM.btnCloseFeedback.addEventListener('click', closeFeedbackModal);
    if (DOM.feedbackForm) {
      DOM.feedbackForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = DOM.feedbackName.value.trim();
        const email = DOM.feedbackEmail.value.trim();
        const content = DOM.feedbackContent.value.trim();
        if (!content) {
          alert('Vui lòng nhập nội dung');
          return;
        }
        submitFeedback(name, email, content);
      });
    }

    // Share modal events
    if (DOM.btnIframeShare) {
      DOM.btnIframeShare.addEventListener('click', () => {
        if (state.activeApp) openShareModal(state.activeApp.id);
      });
    }
    if (DOM.btnCloseShare) DOM.btnCloseShare.addEventListener('click', closeShareModal);
    if (DOM.btnCopyShareLink) DOM.btnCopyShareLink.addEventListener('click', copyShareLink);

    // Privacy & Terms Modal Events
    if (DOM.btnOpenPrivacy) DOM.btnOpenPrivacy.addEventListener('click', openPrivacyModal);
    if (DOM.btnOpenTerms) DOM.btnOpenTerms.addEventListener('click', openPrivacyModal);
    if (DOM.btnClosePrivacy) DOM.btnClosePrivacy.addEventListener('click', closePrivacyModal);

    // Escape key (Đóng popup con trước, nếu không có popup con mới đóng ứng dụng)
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (DOM.privacyModal && !DOM.privacyModal.classList.contains('hidden')) {
          closePrivacyModal();
          return;
        }
        if (DOM.shareModal && !DOM.shareModal.classList.contains('hidden')) {
          closeShareModal();
          return;
        }
        if (DOM.feedbackModal && !DOM.feedbackModal.classList.contains('hidden')) {
          closeFeedbackModal();
          return;
        }
        if (DOM.donateModal && !DOM.donateModal.classList.contains('hidden')) {
          closeDonateModal();
          return;
        }
        if (DOM.videoModal && !DOM.videoModal.classList.contains('hidden')) {
          closeVideoModal();
          return;
        }
        if (DOM.promoModal && !DOM.promoModal.classList.contains('hidden')) {
          closePromoModal(true);
          return;
        }
        if (DOM.appModal && !DOM.appModal.classList.contains('hidden')) {
          closeModal();
        }
      }
    });

    setupPromoInteraction();
  }

  // Tự động mở app nếu người dùng truy cập từ liên kết chia sẻ (?app=UD...)
  async function checkUrlDirectAppLaunch() {
    const params = new URLSearchParams(window.location.search);
    const directAppId = params.get('app') || params.get('id');
    if (!directAppId || state.activeApp) return;

    const cleanId = directAppId.trim().toLowerCase();
    const foundApp = (state.data.apps || []).find(a => String(a.id).trim().toLowerCase() === cleanId);
    if (foundApp) {
      setTimeout(() => {
        launchApp(foundApp.id, false);
      }, 350);
      return;
    }

    // Nếu không tìm thấy app trong danh mục lưu sẵn (app mới thêm như UD22):
    // Tự động tải dữ liệu trực tiếp từ Google Sheet để mở ngay công cụ!
    showToast('Đang mở công cụ chia sẻ từ đám mây...');
    try {
      await loadAllJsonData(true);
      const freshlyFound = (state.data.apps || []).find(a => String(a.id).trim().toLowerCase() === cleanId);
      if (freshlyFound) {
        setTimeout(() => {
          launchApp(freshlyFound.id, false);
        }, 200);
      } else {
        showToast('Không tìm thấy công cụ theo liên kết.');
      }
    } catch(err) {
      console.warn('Lỗi khi nạp công cụ trực tiếp:', err);
    }
  }

  function setupDeepLinking() {
    window.addEventListener('popstate', () => {
      const params = new URLSearchParams(window.location.search);
      const appId = params.get('app') || params.get('id');
      if (appId) {
        launchApp(appId, false);
      } else if (state.activeApp) {
        closeModal(false);
      }
    });
  }

  function init() {
    initTheme();
    renderAllViews();
    renderTeacherProfileSection();
    setupTabs();
    setupSearch();
    setupEvents();
    setupDeepLinking();
    setupInfiniteScroll();
    refreshLucideIcons();

    loadAllJsonData(false).then(() => {
      initPromoModal();
      checkUrlDirectAppLaunch();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
