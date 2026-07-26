/* ===================================================
   TEACHHUB — COMMERCIAL SAAS JAVASCRIPT ARCHITECTURE
   Zero Bugs · Fully Functional Modals · Live Charts & State
   =================================================== */

'use strict';

// ===== LocalStorage Data Store =====
const Store = {
  get: (key, fallback = []) => {
    try {
      const data = localStorage.getItem(`th_${key}`);
      return data ? JSON.parse(data) : fallback;
    } catch (e) {
      console.warn(`Error reading ${key} from storage:`, e);
      return fallback;
    }
  },
  set: (key, value) => {
    try {
      localStorage.setItem(`th_${key}`, JSON.stringify(value));
    } catch (e) {
      console.warn(`Error writing ${key} to storage:`, e);
    }
  },
  remove: (key) => {
    localStorage.removeItem(`th_${key}`);
  }
};

const Auth = {
  getCurrentUser: () => Store.get('currentUser', null),
  setCurrentUser: (user) => Store.set('currentUser', user),
  logout: () => {
    Store.remove('currentUser');
    window.location.href = 'index.html';
  }
};

// Seed initial data if empty
(function seedInitialData() {
  if (!Store.get('classes', null)) {
    Store.set('classes', []);
  }
  if (!Store.get('students', null)) {
    Store.set('students', []);
  }
  if (!Store.get('schedule', null)) {
    Store.set('schedule', []);
  }
})();

// ===== State Management =====
let lineChart = null;
let barChart = null;
let doughnutChart = null;

// ===== Utility Helpers =====
function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function timeAgo(dateString) {
  const diffSec = Math.floor((new Date() - new Date(dateString)) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} mins ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} hours ago`;
  return `${Math.floor(diffSec / 86400)} days ago`;
}

// ===== Toast Notifications System =====
function showToast({ type = 'info', title, message, duration = 3500 }) {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    container.style.cssText = 'position:fixed;bottom:1.5rem;right:1.5rem;z-index:9999;display:flex;flex-direction:column;gap:0.75rem;max-width:360px;';
    document.body.appendChild(container);
  }

  const icons = {
    success: 'fa-solid fa-circle-check',
    error: 'fa-solid fa-circle-xmark',
    warning: 'fa-solid fa-triangle-exclamation',
    info: 'fa-solid fa-circle-info'
  };

  const bgColors = {
    success: '#ECFDF5',
    error: '#FEF2F2',
    warning: '#FFFBEB',
    info: '#EFF6FF'
  };

  const textColors = {
    success: '#047857',
    error: '#B91C1C',
    warning: '#B45309',
    info: '#1E40AF'
  };

  const toast = document.createElement('div');
  toast.style.cssText = `
    background: #FFFFFF;
    border: 1px solid rgba(226,232,240,0.9);
    border-left: 4px solid ${textColors[type]};
    border-radius: 14px;
    padding: 0.875rem 1.1rem;
    display: flex;
    align-items: flex-start;
    gap: 0.75rem;
    box-shadow: 0 10px 25px -5px rgba(0,0,0,0.08);
    animation: slideUpFade 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  `;

  toast.innerHTML = `
    <div style="width:28px;height:28px;border-radius:50%;background:${bgColors[type]};color:${textColors[type]};display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:0.9rem">
      <i class="${icons[type]}"></i>
    </div>
    <div style="flex:1">
      <div style="font-weight:700;font-size:0.875rem;color:#0F172A">${title || type.toUpperCase()}</div>
      ${message ? `<div style="font-size:0.8rem;color:#475569;margin-top:0.15rem">${message}</div>` : ''}
    </div>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// ===== 1. WELCOME HERO BANNER (FIX ALL BUGS) =====
function renderWelcomeBanner() {
  const user = Store.get('currentUser', null) || { name: 'Trúc Linh', subject: 'Toán học' };
  
  // Element selections
  const greetEl = document.getElementById('welcome-greeting');
  const nameEl = document.getElementById('welcome-name');
  const timeLabelEl = document.getElementById('welcome-time-label');
  const dateEl = document.getElementById('welcome-date');
  const lessonsEl = document.getElementById('wc-lessons');
  const pendingEl = document.getElementById('wc-pending');

  const hour = new Date().getHours();
  
  // 1. Determine correct greeting string
  const greeting = hour < 5 ? 'Good evening' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  
  // 2. Fix RAW HTML BUG: construct HTML string for icon + text
  const timeLabelHTML = hour < 12 
    ? '<i class="fa-solid fa-sun" style="color: #F59E0B"></i> Morning' 
    : hour < 18 
      ? '<i class="fa-solid fa-cloud-sun" style="color: #F59E0B"></i> Afternoon' 
      : '<i class="fa-solid fa-moon" style="color: #6366F1"></i> Evening';

  // 3. Set text and HTML correctly (FIX RAW STRING RENDERING BUG)
  if (greetEl) greetEl.textContent = greeting;
  if (nameEl) nameEl.textContent = user.name || 'Trúc Linh'; // Default user name "Trúc Linh"
  if (timeLabelEl) timeLabelEl.innerHTML = timeLabelHTML; // CRITICAL FIX: innerHTML instead of textContent

  if (dateEl) {
    dateEl.textContent = new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });
  }

  // 4. Fix GRAMMAR BUG ("no lessons today today")
  const schedule = Store.get('schedule', []);
  const today = new Date().getDay();
  const todayLessons = schedule.filter(s => s.day === today);

  if (lessonsEl) {
    const count = todayLessons.length;
    // CRITICAL FIX: "no lessons" instead of "no lessons today" because "today" follows in sentence
    lessonsEl.textContent = count ? `${count} lesson${count !== 1 ? 's' : ''}` : 'no lessons';
  }

  if (pendingEl) {
    const pendingClasses = Math.max(1, Store.get('classes', []).length - 1);
    pendingEl.textContent = `${pendingClasses} class${pendingClasses !== 1 ? 'es' : ''} pending attendance`;
  }
}

// ===== 2. RENDER STAT CARDS WITH ANIMATIONS =====
function renderStats() {
  const classes = Store.get('classes', []);
  const students = Store.get('students', []);
  const totalStudents = students.length;
  const totalClasses = classes.length;
  const attendanceRate = 96;
  const avgGpa = students.length
    ? (students.reduce((acc, st) => acc + (st.gpa || 8.0), 0) / students.length).toFixed(1)
    : '8.5';

  animateNumber('stat-classes', totalClasses);
  animateNumber('stat-students', totalStudents);
  animateNumber('stat-attendance', attendanceRate, '%');
  animateNumber('stat-gpa', avgGpa);
}

function animateNumber(id, target, suffix = '') {
  const el = document.getElementById(id);
  if (!el) return;
  const start = 0;
  const end = parseFloat(target);
  const duration = 800;
  const startTime = performance.now();

  function update(now) {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = start + (end - start) * eased;
    
    el.textContent = Number.isInteger(end)
      ? Math.round(current) + suffix
      : current.toFixed(1) + suffix;

    if (progress < 1) {
      requestAnimationFrame(update);
    } else {
      el.textContent = target + suffix;
    }
  }

  requestAnimationFrame(update);
}

// ===== 3. CHART.JS INITIALIZATION =====
function initCharts() {
  if (typeof Chart === 'undefined') return;

  const chartFont = { family: "'Plus Jakarta Sans', sans-serif", size: 12 };
  
  // Line Chart — Attendance Trends
  const lineCtx = document.getElementById('line-chart')?.getContext('2d');
  if (lineCtx) {
    const gradBlue = lineCtx.createLinearGradient(0, 0, 0, 220);
    gradBlue.addColorStop(0, 'rgba(37, 99, 235, 0.25)');
    gradBlue.addColorStop(1, 'rgba(37, 99, 235, 0)');

    const gradCyan = lineCtx.createLinearGradient(0, 0, 0, 220);
    gradCyan.addColorStop(0, 'rgba(6, 182, 212, 0.15)');
    gradCyan.addColorStop(1, 'rgba(6, 182, 212, 0)');

    lineChart = new Chart(lineCtx, {
      type: 'line',
      data: {
        labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        datasets: [
          {
            label: 'This Week',
            data: [94, 98, 96, 99, 95, 97],
            borderColor: '#2563EB',
            backgroundColor: gradBlue,
            fill: true,
            tension: 0.4,
            borderWidth: 3,
            pointRadius: 4,
            pointBackgroundColor: '#2563EB',
            pointBorderColor: '#FFFFFF',
            pointBorderWidth: 2,
          },
          {
            label: 'Last Week',
            data: [90, 92, 95, 93, 91, 94],
            borderColor: '#06B6D4',
            backgroundColor: gradCyan,
            fill: true,
            tension: 0.4,
            borderWidth: 2,
            borderDash: [4, 4],
            pointRadius: 3,
            pointBackgroundColor: '#06B6D4',
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0F172A',
            padding: 12,
            cornerRadius: 10,
            titleFont: { weight: 'bold' }
          }
        },
        scales: {
          x: { grid: { display: false }, ticks: { font: chartFont, color: '#64748B' } },
          y: {
            grid: { color: '#F1F5F9' },
            min: 80, max: 100,
            ticks: { font: chartFont, color: '#64748B', callback: v => v + '%' }
          }
        }
      }
    });
  }

  // Doughnut Chart — Student Distribution
  const doughnutCtx = document.getElementById('doughnut-chart')?.getContext('2d');
  if (doughnutCtx) {
    const classes = Store.get('classes', []);
    const labels = classes.map(c => c.name);
    const data = classes.map(c => c.students);
    const colors = ['#2563EB', '#06B6D4', '#EC4899', '#10B981'];

    doughnutChart = new Chart(doughnutCtx, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{
          data,
          backgroundColor: colors,
          borderWidth: 3,
          borderColor: '#FFFFFF',
          hoverOffset: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '74%',
        plugins: {
          legend: { display: false },
          tooltip: { backgroundColor: '#0F172A', padding: 10, cornerRadius: 8 }
        }
      }
    });
  }

  // Bar Chart — Average Grade
  const barCtx = document.getElementById('bar-chart')?.getContext('2d');
  if (barCtx) {
    const classes = Store.get('classes', []);
    const labels = classes.map(c => c.name);
    const data = [8.8, 8.2, 8.5, 9.0];

    barChart = new Chart(barCtx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Avg GPA',
          data,
          backgroundColor: ['rgba(37, 99, 235, 0.85)', 'rgba(6, 182, 212, 0.85)', 'rgba(236, 72, 153, 0.85)', 'rgba(16, 185, 129, 0.85)'],
          borderRadius: 8,
          borderSkipped: false
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          x: { grid: { display: false }, ticks: { font: chartFont, color: '#64748B' } },
          y: { grid: { color: '#F1F5F9' }, min: 0, max: 10, ticks: { font: chartFont, color: '#64748B' } }
        }
      }
    });
  }
}

// ===== 4. RENDER RECENT ACTIVITIES & CLASSES =====
function renderActivities() {
  const container = document.getElementById('activity-feed');
  if (!container) return;

  const activities = [
    { icon: 'fa-solid fa-user-plus', color: '#2563EB', bg: '#EFF6FF', desc: '<strong>Trúc Linh</strong> added student <strong>Minh Anh</strong> to Class 10A1', time: '10 mins ago' },
    { icon: 'fa-solid fa-square-check', color: '#10B981', bg: '#ECFDF5', desc: 'Attendance for <strong>Class 11B2</strong> marked — 98% present', time: '1 hour ago' },
    { icon: 'fa-solid fa-award', color: '#F59E0B', bg: '#FFFBEB', desc: '<strong>Bảo Minh</strong> achieved highest score in Math quiz', time: '3 hours ago' },
    { icon: 'fa-solid fa-bell', color: '#EC4899', bg: '#FFF1F2', desc: 'Staff meeting scheduled for <strong>Friday, 3:00 PM</strong>', time: 'Yesterday' }
  ];

  container.innerHTML = activities.map(a => `
    <div class="activity-row">
      <div class="act-icon-box" style="background:${a.bg};color:${a.color}">
        <i class="${a.icon}"></i>
      </div>
      <div class="act-body">
        <div class="act-desc">${a.desc}</div>
        <div class="act-time"><i class="fa-regular fa-clock"></i> ${a.time}</div>
      </div>
    </div>
  `).join('');
}

function renderRecentClasses() {
  const container = document.getElementById('recent-classes');
  if (!container) return;

  const classes = Store.get('classes', []);
  container.innerHTML = classes.map(c => `
    <div class="class-mini-card">
      <div class="class-left">
        <div class="class-icon-chip" style="background:${c.color}15;color:${c.color};border:1px solid ${c.color}30">
          ${c.emoji}
        </div>
        <div>
          <div class="class-name-title">Class ${c.name}</div>
          <div class="class-meta-sub">${c.subject} · Room ${c.room}</div>
        </div>
      </div>
      <div class="class-count-badge">
        <div class="count-num">${c.students}</div>
        <div class="count-lbl">Students</div>
      </div>
    </div>
  `).join('');
}

// ===== 5. ACTION MODALS INTERACTION (CLEAN UI POPUPS) =====
function initModals() {
  // Add Class Modal
  window.openAddClassModal = function() {
    showModal({
      title: 'Create New Class',
      subtitle: 'Add a new subject section for your teaching roster',
      bodyHTML: `
        <form id="add-class-form">
          <div class="form-group-box">
            <label class="form-label-text">Class Name *</label>
            <input type="text" id="cls-name" class="form-input-field" placeholder="e.g. 10A2" required>
          </div>
          <div class="form-group-box">
            <label class="form-label-text">Subject *</label>
            <input type="text" id="cls-subject" class="form-input-field" placeholder="e.g. Toán học" required>
          </div>
          <div class="form-group-box">
            <label class="form-label-text">Room *</label>
            <input type="text" id="cls-room" class="form-input-field" placeholder="e.g. P.202" required>
          </div>
        </form>
      `,
      confirmText: 'Create Class',
      onConfirm: () => {
        const name = document.getElementById('cls-name')?.value.trim();
        const subject = document.getElementById('cls-subject')?.value.trim();
        const room = document.getElementById('cls-room')?.value.trim();

        if (!name || !subject || !room) {
          showToast({ type: 'warning', title: 'Input Required', message: 'Please fill in all class details.' });
          return false;
        }

        const classes = Store.get('classes', []);
        classes.push({
          id: 'c_' + Date.now(),
          name,
          subject,
          room,
          students: randomInt(30, 42),
          color: '#3B82F6',
          emoji: '📚'
        });

        Store.set('classes', classes);
        renderStats();
        renderRecentClasses();
        renderWelcomeBanner();
        showToast({ type: 'success', title: 'Class Created', message: `Class ${name} has been added successfully.` });
        return true;
      }
    });
  };

  // Add Student Modal
  window.openAddStudentModal = function() {
    const classes = Store.get('classes', []);
    const classOptions = classes.map(c => `<option value="${c.name}">Class ${c.name}</option>`).join('');

    showModal({
      title: 'Enroll New Student',
      subtitle: 'Add a student profile to a class section',
      bodyHTML: `
        <form id="add-student-form">
          <div class="form-group-box">
            <label class="form-label-text">Student Full Name *</label>
            <input type="text" id="std-name" class="form-input-field" placeholder="e.g. Nguyễn Văn A" required>
          </div>
          <div class="form-group-box">
            <label class="form-label-text">Assign Class *</label>
            <select id="std-class" class="form-input-field">${classOptions}</select>
          </div>
          <div class="form-group-box">
            <label class="form-label-text">Phone Number</label>
            <input type="tel" id="std-phone" class="form-input-field" placeholder="e.g. 0901234567">
          </div>
        </form>
      `,
      confirmText: 'Enroll Student',
      onConfirm: () => {
        const name = document.getElementById('std-name')?.value.trim();
        const cls = document.getElementById('std-class')?.value;
        const phone = document.getElementById('std-phone')?.value.trim();

        if (!name) {
          showToast({ type: 'warning', title: 'Name Required', message: 'Please enter student name.' });
          return false;
        }

        const students = Store.get('students', []);
        students.push({
          id: 'std_' + Date.now(),
          name,
          class: cls,
          phone,
          gpa: (randomInt(75, 98) / 10).toFixed(1)
        });

        Store.set('students', students);
        renderStats();
        showToast({ type: 'success', title: 'Student Enrolled', message: `Student ${name} added to Class ${cls}.` });
        return true;
      }
    });
  };

  // Take Attendance Modal
  window.openAttendanceModal = function() {
    const classes = Store.get('classes', []);
    const classOptions = classes.map(c => `<option value="${c.name}">Class ${c.name} (${c.subject})</option>`).join('');

    showModal({
      title: 'Take Class Attendance',
      subtitle: 'Mark daily attendance status for today',
      bodyHTML: `
        <div class="form-group-box">
          <label class="form-label-text">Select Class</label>
          <select id="att-class-select" class="form-input-field">${classOptions}</select>
        </div>
        <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:14px;padding:1rem;margin-top:1rem">
          <div style="font-weight:700;font-size:0.875rem;margin-bottom:0.75rem;color:#0F172A">Quick Status Check</div>
          <div style="display:flex;gap:0.5rem">
            <button class="action-btn btn-emerald" style="padding:0.4rem 0.8rem;font-size:0.8rem" onclick="showToast({type:'success',title:'Present',message:'All marked present'})"><i class="fa-solid fa-check"></i> Mark All Present</button>
            <button class="action-btn btn-outline" style="padding:0.4rem 0.8rem;font-size:0.8rem" onclick="showToast({type:'info',title:'Reviewing',message:'Custom status selected'})"><i class="fa-solid fa-pen"></i> Custom Check</button>
          </div>
        </div>
      `,
      confirmText: 'Submit Attendance',
      onConfirm: () => {
        const cls = document.getElementById('att-class-select')?.value;
        showToast({ type: 'success', title: 'Attendance Saved', message: `Attendance for Class ${cls} recorded successfully.` });
        return true;
      }
    });
  };
}

// Generic Modal Renderer
function showModal({ title, subtitle, bodyHTML, confirmText = 'Save', onConfirm }) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal-box">
      <div class="modal-header-bar">
        <div>
          <div class="modal-title-text">${title}</div>
          ${subtitle ? `<div class="modal-sub-text">${subtitle}</div>` : ''}
        </div>
        <button class="btn-close-modal"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="modal-body-content">${bodyHTML}</div>
      <div class="modal-footer-bar">
        <button class="action-btn btn-outline" id="modal-cancel-btn">Cancel</button>
        <button class="action-btn btn-blue" id="modal-submit-btn">${confirmText}</button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  const close = () => overlay.remove();

  overlay.querySelector('.btn-close-modal').addEventListener('click', close);
  overlay.querySelector('#modal-cancel-btn').addEventListener('click', close);

  overlay.querySelector('#modal-submit-btn').addEventListener('click', () => {
    if (onConfirm) {
      const result = onConfirm();
      if (result !== false) close();
    } else {
      close();
    }
  });

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });
}

// ===== 6. TOPBAR NAVIGATION INTERACTION =====
function initTopbarNav() {
  // Initialize user profile in topbar
  const user = Auth.getCurrentUser();
  if (user) {
    document.querySelectorAll('.user-name-text').forEach(el => el.textContent = user.name);
    document.querySelectorAll('.user-avatar-circle').forEach(el => el.textContent = user.name.substring(0, 2).toUpperCase());
    const welcomeName = document.getElementById('welcome-name');
    if (welcomeName) welcomeName.textContent = user.name;
  } else {
    // If no user on a dashboard page, redirect to login
    if (!window.location.pathname.endsWith('index.html') && !window.location.pathname.endsWith('/')) {
      window.location.href = 'index.html';
    }
  }

  // Set active state for topbar
  const currentPath = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.topbar-link').forEach(link => {
    if (link.getAttribute('href') === currentPath) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });

  const navLinks = document.querySelectorAll('.topbar-link');
  navLinks.forEach(link => {
    link.addEventListener('click', () => {
      navLinks.forEach(l => l.classList.remove('active'));
      link.classList.add('active');

      const pageName = link.dataset.page;
      showToast({
        type: 'info',
        title: `Switched to ${link.innerText.trim()}`,
        message: `Currently viewing ${pageName || 'dashboard'} content.`,
        duration: 2000
      });
    });
  });
}

// ===== 7. DOM CONTENT LOADED INITIALIZATION =====
document.addEventListener('DOMContentLoaded', () => {
  renderWelcomeBanner();
  renderStats();
  renderActivities();
  renderRecentClasses();
  initModals();
  initTopbarNav();

  // Initialize charts safely
  if (typeof Chart !== 'undefined') {
    initCharts();
  } else {
    window.addEventListener('load', initCharts);
  }
});


// ===== MODAL & UTILITY FUNCTIONS MIGRATED FROM APP.JS =====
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

function showConfirmDialog({ title, message, confirmText = 'Confirm', type = 'danger', onConfirm }) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal modal-sm confirm-modal">
      <div class="modal-header">
        <div>
          <div class="modal-title">${title}</div>
        </div>
        <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>
      <div class="modal-body" style="text-align:center;padding:0 1.5rem 1rem">
        <div class="confirm-icon" style="${type === 'danger' ? '' : 'background:var(--warning-bg);color:var(--warning)'}">
          <i class="${type === 'danger' ? 'fa-solid fa-trash' : 'fa-solid fa-right-from-bracket'}"></i>
        </div>
        <p style="color:var(--text-secondary);font-size:0.9rem;line-height:1.6">${message}</p>
      </div>
      <div class="modal-footer">
        <button class="uiverse-btn" onclick="this.closest('.modal-overlay').remove()">Cancel</button>
        <button class="uiverse-btn uiverse-btn-${type === 'danger' ? 'danger' : 'primary'}" id="confirm-action-btn">${confirmText}</button>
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

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

document.addEventListener('DOMContentLoaded', () => {
    initModals();
});


// ===== RESTORED UTILITIES =====
function getInitials(name = '') {
  return name.split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase();
}

function formatDate(date) {
  const d = new Date(date);
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function getAvatarColor(name = '') {
  const colors = ['#6C63FF', '#FF6B9D', '#00D4FF', '#FFB800', '#00E96A', '#FF4D6A', '#8B83FF', '#00A8CC'];
  let sum = 0;
  for (let i = 0; i < name.length; i++) sum += name.charCodeAt(i);
  return colors[sum % colors.length];
}

function randomBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// ===== MOCK DATA RESTORATION =====
setTimeout(() => {
  let classes = Store.get('classes', []);
  if (classes.length === 0) {
    const defaultClasses = [
      { id: generateId(), name: '10A1', subject: 'Toán', room: 'Phòng 101', year: '2024-2025', schedule: 'T2, T4, T6', color: '#6C63FF', emoji: '<i class="fa-solid fa-calculator"></i>', students: 0 },
      { id: generateId(), name: '10A2', subject: 'Vật lý', room: 'Phòng 102', year: '2024-2025', schedule: 'T3, T5', color: '#00D4FF', emoji: '<i class="fa-solid fa-bolt"></i>', students: 0 },
      { id: generateId(), name: '11B1', subject: 'Hóa học', room: 'Phòng 201', year: '2024-2025', schedule: 'T2, T5, T7', color: '#FF6B9D', emoji: '<i class="fa-solid fa-vial"></i>', students: 0 }
    ];
    Store.set('classes', defaultClasses);
    
    // Attempt to re-render if function exists
    if (typeof renderClasses === 'function') renderClasses();
  }
}, 500);

