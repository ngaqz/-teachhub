/* ===================================================
   QUIZM — APP.JS (Shared utilities)
   =================================================== */

'use strict';

// ===== LocalStorage Helpers =====
const Store = {
  get: (key, fallback = null) => {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : fallback;
    } catch { return fallback; }
  },
  set: (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  },
  remove: (key) => localStorage.removeItem(key),
  clear: () => localStorage.clear()
};

// ===== Auth =====
const Auth = {
  getCurrentUser: () => Store.get('currentUser'),
  setCurrentUser: (user) => Store.set('currentUser', user),
  logout: () => {
    Store.remove('currentUser');
    window.location.href = 'index.html';
  },
  isLoggedIn: () => !!Store.get('currentUser'),
  guard: () => {
    if (!Auth.isLoggedIn()) {
      window.location.href = 'index.html';
      return false;
    }
    return true;
  }
};

// ===== Sidebar =====
function initSidebar() {
  const user = Auth.getCurrentUser();
  if (!user) return;

  // Set user info in sidebar
  const nameEl = document.getElementById('sidebar-user-name');
  const roleEl = document.getElementById('sidebar-user-role');
  const avatarEl = document.getElementById('sidebar-avatar');
  const headerAvatarEl = document.getElementById('header-avatar');

  if (nameEl) nameEl.textContent = user.name;
  if (roleEl) roleEl.textContent = `${user.subject || 'Educator'} Teacher`;
  if (avatarEl) {
    if (user.avatar) {
      avatarEl.innerHTML = `<img src="${user.avatar}" alt="${user.name}">`;
    } else {
      avatarEl.textContent = getInitials(user.name);
    }
  }
  if (headerAvatarEl) {
    if (user.avatar) {
      headerAvatarEl.innerHTML = `<img src="${user.avatar}" alt="${user.name}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`;
    } else {
      headerAvatarEl.textContent = getInitials(user.name);
    }
  }

  // Highlight active nav item
  const currentPage = window.location.pathname.split('/').pop();
  document.querySelectorAll('.nav-item[data-page]').forEach(item => {
    item.classList.remove('active');
    const page = item.getAttribute('data-page');
    if (page === currentPage) {
      item.classList.add('active');
    }
  });

  // Logout
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      showConfirmDialog({
        title: 'Sign Out',
        message: 'Are you sure you want to sign out?',
        confirmText: 'Sign Out',
        type: 'warning',
        onConfirm: () => Auth.logout()
      });
    });
  }

  // Mobile sidebar toggle (shared across all pages)
  const menuBtn = document.getElementById('mobile-menu-btn');
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebar-overlay');

  if (menuBtn && sidebar) {
    menuBtn.addEventListener('click', () => {
      sidebar.classList.toggle('open');
      if (overlay) overlay.classList.toggle('active');
    });
  }

  if (overlay && sidebar) {
    overlay.addEventListener('click', () => {
      sidebar.classList.remove('open');
      overlay.classList.remove('active');
    });
  }

  // Close sidebar on nav link click (mobile)
  document.querySelectorAll('.nav-item[data-page]').forEach(item => {
    item.addEventListener('click', () => {
      if (window.innerWidth <= 768 && sidebar) {
        sidebar.classList.remove('open');
        if (overlay) overlay.classList.remove('active');
      }
    });
  });
}

// ===== Toast Notifications =====
function showToast(options) {
  const { type = 'info', title, message, duration = 4000 } = options;

  const icons = {
    success: 'ri-check-line',
    error: 'ri-close-circle-line',
    warning: 'ri-alert-line',
    info: 'ri-information-line'
  };

  const titles = {
    success: title || 'Success',
    error: title || 'Error',
    warning: title || 'Warning',
    info: title || 'Info'
  };

  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <div class="toast-icon"><i class="${icons[type]}"></i></div>
    <div class="toast-content">
      <div class="toast-title">${titles[type]}</div>
      ${message ? `<div class="toast-msg">${message}</div>` : ''}
    </div>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('removing');
    toast.addEventListener('animationend', () => toast.remove(), { once: true });
  }, duration);
}

// ===== Confirm Dialog =====
function showConfirmDialog({ title, message, confirmText = 'Xác nhận', type = 'danger', onConfirm }) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal modal-sm confirm-modal">
      <div class="modal-header">
        <div>
          <div class="modal-title">${title}</div>
        </div>
        <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
          <i class="ri-close-line"></i>
        </button>
      </div>
      <div class="modal-body" style="text-align:center;padding:0 1.5rem 1rem">
        <div class="confirm-icon" style="${type === 'danger' ? '' : 'background:var(--warning-bg);color:var(--warning)'}">
          <i class="${type === 'danger' ? 'ri-delete-bin-line' : 'ri-logout-box-line'}"></i>
        </div>
        <p style="color:var(--text-secondary);font-size:0.9rem;line-height:1.6">${message}</p>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="this.closest('.modal-overlay').remove()">Hủy</button>
        <button class="btn btn-${type === 'danger' ? 'danger' : 'primary'}" id="confirm-action-btn">${confirmText}</button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  overlay.querySelector('#confirm-action-btn').addEventListener('click', () => {
    overlay.remove();
    if (onConfirm) onConfirm();
  });

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) overlay.remove();
  });
}

// ===== Modal Helpers =====
function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add('hidden');
    document.body.style.overflow = '';
  }
}

function initModals() {
  document.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-overlay')) {
      e.target.classList.add('hidden');
      document.body.style.overflow = '';
    }
    if (e.target.closest('.modal-close')) {
      const overlay = e.target.closest('.modal-overlay');
      if (overlay) {
        overlay.classList.add('hidden');
        document.body.style.overflow = '';
      }
    }
  });
}

// ===== Utility Functions =====
function getInitials(name = '') {
  return name.split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase();
}

function formatDate(date) {
  const d = new Date(date);
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function formatTime(date) {
  const d = new Date(date);
  return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

function timeAgo(date) {
  const now = Date.now();
  const diff = now - new Date(date).getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}

function randomBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function getAvatarColor(name = '') {
  const colors = [
    '#0F172A',
    '#334155',
    '#475569',
    '#4F46E5',
    '#059669',
    '#D97706'
  ];
  const idx = name.charCodeAt(0) % colors.length;
  return colors[idx];
}

// ===== Sample Data Initializer =====
function initSampleData() {
  // Classes
  if (!Store.get('classes')) {
    Store.set('classes', [
      { id: 'c1', name: '10A1', subject: 'Math', room: 'Room 201', students: 38, year: '2024-2025', color: '#6366F1', emoji: '<i class="fa-solid fa-calculator"></i>', schedule: 'Mon, Wed, Fri' },
      { id: 'c2', name: '11B2', subject: 'Physics', room: 'Room 305', students: 35, year: '2024-2025', color: '#06B6D4', emoji: '<i class="fa-solid fa-bolt"></i>', schedule: 'Tue, Thu' },
      { id: 'c3', name: '12C3', subject: 'Chemistry', room: 'Lab 1', students: 32, year: '2024-2025', color: '#EC4899', emoji: '<i class="fa-solid fa-vial"></i>', schedule: 'Mon, Thu, Sat' },
      { id: 'c4', name: '10D4', subject: 'Literature', room: 'Room 102', students: 40, year: '2024-2025', color: '#10B981', emoji: '<i class="fa-solid fa-book"></i>', schedule: 'Tue, Fri' },
    ]);
  }

  // Students
  if (!Store.get('students')) {
    const classes = ['10A1', '11B2', '12C3', '10D4'];
    const firstNames = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Đặng', 'Bùi'];
    const middleNames = ['Văn', 'Thị', 'Hữu', 'Minh', 'Quốc', 'Ngọc', 'Thanh', 'Kim', 'Bảo', 'Gia'];
    const lastNames = ['An', 'Bình', 'Châu', 'Dũng', 'Hoa', 'Hùng', 'Lan', 'Long', 'Mai', 'Nam', 'Ngân', 'Phong', 'Quân', 'Sơn', 'Tâm', 'Thành', 'Uyên', 'Việt', 'Xuân', 'Yến'];
    const students = [];

    classes.forEach((cls, ci) => {
      const count = [38, 35, 32, 40][ci];
      for (let i = 0; i < count; i++) {
        const fn = firstNames[randomBetween(0, firstNames.length - 1)];
        const mn = middleNames[randomBetween(0, middleNames.length - 1)];
        const ln = lastNames[randomBetween(0, lastNames.length - 1)];
        const gpa = (randomBetween(55, 100) / 10).toFixed(1);
        const dob = `${randomBetween(2006, 2008)}-${String(randomBetween(1, 12)).padStart(2, '0')}-${String(randomBetween(1, 28)).padStart(2, '0')}`;
        students.push({
          id: generateId(),
          name: `${fn} ${mn} ${ln}`,
          class: cls,
          dob,
          gender: randomBetween(0, 1) ? 'Nam' : 'Nữ',
          email: `phuhuynh_${fn.toLowerCase()}${i}@gmail.com`,
          phone: `09${randomBetween(10000000, 99999999)}`,
          gpa: parseFloat(gpa),
          status: randomBetween(0, 9) > 1 ? 'active' : 'inactive'
        });
      }
    });

    Store.set('students', students);
  }

  // Schedule
  if (!Store.get('schedule')) {
    Store.set('schedule', [
      { id: 's1', class: '10A1', subject: 'Toán', room: 'P.201', day: 1, period: 1, color: '#6C63FF' },
      { id: 's2', class: '10A1', subject: 'Toán', room: 'P.201', day: 3, period: 2, color: '#6C63FF' },
      { id: 's3', class: '11B2', subject: 'Lý', room: 'P.305', day: 2, period: 1, color: '#00D4FF' },
      { id: 's4', class: '12C3', subject: 'Hóa', room: 'P.Lab1', day: 1, period: 3, color: '#FF6B9D' },
      { id: 's5', class: '10D4', subject: 'Văn', room: 'P.102', day: 4, period: 1, color: '#00E96A' },
      { id: 's6', class: '11B2', subject: 'Lý', room: 'P.305', day: 4, period: 2, color: '#00D4FF' },
      { id: 's7', class: '12C3', subject: 'Hóa', room: 'P.Lab1', day: 5, period: 3, color: '#FF6B9D' },
    ]);
  }
}

// ===== Init =====
document.addEventListener('DOMContentLoaded', () => {
  initSampleData();
  initModals();

  // Only run sidebar init if not on auth page
  if (!document.body.classList.contains('auth-page')) {
    if (!Auth.guard()) return;
    initSidebar();
  }
});
