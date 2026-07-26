'use strict';

// ===== Dashboard JS =====
let lineChart, barChart, doughnutChart;

const PERIOD_TIMES = ['07:00', '07:50', '08:40', '09:30', '10:30', '11:20', '13:00', '13:50', '14:40', '15:30'];

const ACTIVITIES = [
  { icon: 'ri-user-add-line', bg: 'rgba(99,102,241,0.12)', color: '#818CF8', text: (n, c) => `<strong>${n}</strong> just enrolled in class <strong>${c}</strong>` },
  { icon: 'ri-checkbox-circle-line', bg: 'rgba(16,185,129,0.1)', color: '#10B981', text: (n, c) => `Attendance for class <strong>${c}</strong> completed — <strong>${randomBetween(85, 100)}%</strong>` },
  { icon: 'ri-file-text-line', bg: 'rgba(6,182,212,0.1)', color: '#06B6D4', text: (n, c) => `Quiz results for class <strong>${c}</strong>: avg <strong>${(randomBetween(60, 95) / 10).toFixed(1)}</strong>` },
  { icon: 'ri-alarm-warning-line', bg: 'rgba(245,158,11,0.1)', color: '#F59E0B', text: (n, c) => `<strong>${n}</strong> was absent without notice — class <strong>${c}</strong>` },
  { icon: 'ri-trophy-line', bg: 'rgba(245,158,11,0.1)', color: '#F59E0B', text: (n, c) => `<strong>${n}</strong> achieved top student of the month — class <strong>${c}</strong>` },
  { icon: 'ri-calendar-event-line', bg: 'rgba(236,72,153,0.1)', color: '#EC4899', text: () => `Staff meeting: <strong>Friday, 3:00 PM</strong> — Room A` },
  { icon: 'ri-notification-3-line', bg: 'rgba(99,102,241,0.12)', color: '#818CF8', text: (n, c) => `Reminder: Submit semester report for class <strong>${c}</strong> by May 30` },
  { icon: 'ri-pencil-line', bg: 'rgba(6,182,212,0.1)', color: '#06B6D4', text: (n, c) => `<strong>${n}</strong> submitted assignment late — class <strong>${c}</strong>` },
];

function getRandomActivity() {
  const classes = Store.get('classes', []);
  const students = Store.get('students', []);
  const cls = classes[randomBetween(0, classes.length - 1)]?.name || '10A1';
  const student = students[randomBetween(0, Math.min(students.length - 1, 20))]?.name || 'Học sinh';
  const act = ACTIVITIES[randomBetween(0, ACTIVITIES.length - 1)];
  return {
    icon: act.icon,
    bg: act.bg,
    color: act.color,
    text: act.text(student, cls),
    time: new Date().toISOString()
  };
}

// ===== Stats =====
function renderStats() {
  const classes = Store.get('classes', []);
  const students = Store.get('students', []);
  const totalStudents = students.length;
  const totalClasses = classes.length;
  const attendanceRate = randomBetween(88, 97);
  const avgGpa = students.length
    ? (students.reduce((s, st) => s + (st.gpa || 0), 0) / students.length).toFixed(1)
    : '0.0';

  animateNumber('stat-classes', totalClasses);
  animateNumber('stat-students', totalStudents);
  animateNumber('stat-attendance', attendanceRate, '%');
  animateNumber('stat-gpa', avgGpa);

  // Trend badges
  const trends = {
    'trend-classes':    { val: `+${randomBetween(1, 3)} lớp`, up: true },
    'trend-students':   { val: `+${randomBetween(3, 15)} HS`, up: true },
    'trend-attendance': { val: `${randomBetween(0, 1) ? '+' : '-'}${(randomBetween(1, 8) / 10).toFixed(1)}%`, up: randomBetween(0, 1) },
    'trend-gpa':        { val: `${randomBetween(0, 1) ? '+' : '-'}${(randomBetween(1, 5) / 10).toFixed(1)}`, up: randomBetween(0, 1) },
  };

  Object.entries(trends).forEach(([id, t]) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = t.val;
    const parent = el.parentElement;
    parent.className = `stat-change ${t.up ? 'up' : 'down'}`;
    parent.innerHTML = `<i class="ri-arrow-${t.up ? 'up' : 'down'}-line"></i> ${t.val} from last month`;
  });
}

function animateNumber(id, target, suffix = '') {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add('updating');
  const start = parseFloat(el.textContent) || 0;
  const end = parseFloat(target);
  const duration = 900;
  const startTime = performance.now();

  function update(now) {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = start + (end - start) * eased;
    el.textContent = Number.isInteger(end)
      ? Math.round(current) + suffix
      : current.toFixed(1) + suffix;
    if (progress < 1) requestAnimationFrame(update);
    else {
      el.textContent = target + suffix;
      el.classList.remove('updating');
    }
  }

  requestAnimationFrame(update);
}

// ===== Charts =====
function initCharts() {
  const chartDefaults = {
    color: '#9090B0',
    borderColor: 'rgba(255,255,255,0.06)',
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#0D0D24',
        borderColor: 'rgba(255,255,255,0.1)',
        borderWidth: 1,
        titleColor: '#F0F0FF',
        bodyColor: '#9090B0',
        padding: 10,
        cornerRadius: 10,
      }
    },
    scales: {
      x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#50506A', font: { size: 11 } } },
      y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#50506A', font: { size: 11 } } }
    }
  };

  // Line Chart - Attendance trend
  const lineCtx = document.getElementById('line-chart')?.getContext('2d');
  if (lineCtx) {
    const gradient1 = lineCtx.createLinearGradient(0, 0, 0, 220);
    gradient1.addColorStop(0, 'rgba(99, 102, 241, 0.35)');
    gradient1.addColorStop(1, 'rgba(99, 102, 241, 0)');
    const gradient2 = lineCtx.createLinearGradient(0, 0, 0, 220);
    gradient2.addColorStop(0, 'rgba(6, 182, 212, 0.2)');
    gradient2.addColorStop(1, 'rgba(6, 182, 212, 0)');

    lineChart = new Chart(lineCtx, {
      type: 'line',
      data: {
        labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        datasets: [
          {
            label: 'Attendance Rate',
            data: generateWeekData(),
            borderColor: '#6366F1',
            backgroundColor: gradient1,
            fill: true,
            tension: 0.4,
            pointRadius: 4,
            pointHoverRadius: 7,
            pointBackgroundColor: '#6366F1',
            pointBorderColor: '#070711',
            pointBorderWidth: 2,
            borderWidth: 2.5,
          },
          {
            label: 'Last Week',
            data: generateWeekData(),
            borderColor: '#06B6D4',
            backgroundColor: gradient2,
            fill: true,
            tension: 0.4,
            pointRadius: 3,
            pointHoverRadius: 5,
            pointBackgroundColor: '#06B6D4',
            pointBorderColor: '#070711',
            pointBorderWidth: 2,
            borderWidth: 1.5,
            borderDash: [5, 5],
          }
        ]
      },
      options: {
        ...chartDefaults,
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: { ...chartDefaults.scales.x },
          y: {
            ...chartDefaults.scales.y,
            min: 70, max: 100,
            ticks: { ...chartDefaults.scales.y.ticks, callback: v => v + '%' }
          }
        }
      }
    });
  }

  // Bar Chart - GPA by class
  const barCtx = document.getElementById('bar-chart')?.getContext('2d');
  if (barCtx) {
    const classes = Store.get('classes', []);
    const COLORS = ['rgba(99,102,241,0.8)', 'rgba(6,182,212,0.8)', 'rgba(236,72,153,0.8)', 'rgba(16,185,129,0.8)'];
    const BORDER = ['#6366F1', '#06B6D4', '#EC4899', '#10B981'];

    barChart = new Chart(barCtx, {
      type: 'bar',
      data: {
        labels: classes.length ? classes.map(c => c.name) : ['10A1', '11B2', '12C3', '10D4'],
        datasets: [{
          label: 'Avg Grade',
          data: (classes.length ? classes : [1, 2, 3, 4]).map(() => (randomBetween(65, 95) / 10).toFixed(1)),
          backgroundColor: COLORS,
          borderColor: BORDER,
          borderWidth: 1.5,
          borderRadius: 8,
          borderSkipped: false,
        }]
      },
      options: {
        ...chartDefaults,
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: { ...chartDefaults.scales.x },
          y: { ...chartDefaults.scales.y, min: 0, max: 10 }
        }
      }
    });
  }

  // Doughnut Chart - Student distribution
  const doughnutCtx = document.getElementById('doughnut-chart')?.getContext('2d');
  if (doughnutCtx) {
    const classes = Store.get('classes', []);
    const COLORS = ['#6C63FF', '#00D4FF', '#FF6B9D', '#00E96A'];
    const labels = classes.length ? classes.map(c => c.name) : ['10A1', '11B2', '12C3', '10D4'];
    const data = classes.length ? classes.map(c => c.students) : [38, 35, 32, 40];

    doughnutChart = new Chart(doughnutCtx, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{
          data,
          backgroundColor: COLORS,
          borderColor: '#08081A',
          borderWidth: 3,
          hoverOffset: 8,
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '72%',
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0D0D24',
            borderColor: 'rgba(255,255,255,0.1)',
            borderWidth: 1,
            titleColor: '#F0F0FF',
            bodyColor: '#9090B0',
            padding: 10,
            cornerRadius: 10,
          }
        }
      }
    });

    // Doughnut legend
    const legend = document.getElementById('doughnut-legend');
    if (legend) {
      const total = data.reduce((s, v) => s + v, 0);
      legend.innerHTML = labels.map((lbl, i) => `
        <div class="legend-item" style="justify-content:space-between;width:100%">
          <div style="display:flex;align-items:center;gap:0.4rem">
            <span class="legend-dot" style="background:${COLORS[i]};border-radius:3px"></span>
            <span>${lbl}</span>
          </div>
          <strong style="color:var(--text-primary)">${data[i]} HS · ${Math.round(data[i]/total*100)}%</strong>
        </div>
      `).join('');
    }
  }
}

function generateWeekData() {
  return Array.from({ length: 6 }, () => randomBetween(78, 99));
}

function updateCharts() {
  if (lineChart) {
    lineChart.data.datasets[0].data = generateWeekData();
    lineChart.data.datasets[1].data = generateWeekData();
    lineChart.update('active');
  }
  if (barChart) {
    barChart.data.datasets[0].data = barChart.data.datasets[0].data.map(() =>
      (randomBetween(65, 95) / 10).toFixed(1)
    );
    barChart.update('active');
  }
}

// ===== Today's Schedule =====
function renderTodaySchedule() {
  const container = document.getElementById('today-schedule');
  if (!container) return;

  const schedule = Store.get('schedule', []);
  const today = new Date().getDay(); // 0=Sun, 1=Mon...
  // Map: 1=T2, 2=T3, 3=T4, 4=T5, 5=T6, 6=T7
  const todaySlots = schedule.filter(s => s.day === today);

  if (!todaySlots.length) {
    container.innerHTML = `
      <div class="schedule-empty">
        <i class="ri-calendar-check-line"></i>
        <span>No classes today</span>
      </div>`;
    return;
  }

  const sorted = [...todaySlots].sort((a, b) => a.period - b.period);
  container.innerHTML = sorted.map(slot => `
    <div class="schedule-slot">
      <div class="schedule-time">${PERIOD_TIMES[slot.period - 1] || `T${slot.period}`}</div>
      <div class="schedule-dot" style="background:${slot.color || '#6C63FF'}"></div>
      <div class="schedule-info">
        <div class="schedule-subject">${slot.subject}</div>
        <div class="schedule-class"><i class="ri-building-4-line"></i> ${slot.class} · ${slot.room}</div>
      </div>
    </div>
  `).join('');
}

// ===== Activity Feed =====
let activities = [];

function initActivities() {
  activities = Array.from({ length: 6 }, (_, i) => ({
    ...getRandomActivity(),
    time: new Date(Date.now() - i * randomBetween(3, 10) * 60000).toISOString()
  }));
  renderActivities();
}

function renderActivities() {
  const container = document.getElementById('activity-feed');
  if (!container) return;
  container.innerHTML = activities.map(a => `
    <div class="activity-item">
      <div class="activity-icon" style="background:${a.bg}; color:${a.color}">
        <i class="${a.icon}"></i>
      </div>
      <div class="activity-content">
        <div class="activity-text">${a.text}</div>
        <div class="activity-time"><i class="ri-time-line"></i> ${timeAgo(a.time)}</div>
      </div>
    </div>
  `).join('');
}

function addNewActivity() {
  const newAct = getRandomActivity();
  activities.unshift(newAct);
  activities = activities.slice(0, 8);
  renderActivities();
}

// ===== Recent Classes =====
function renderRecentClasses() {
  const container = document.getElementById('recent-classes');
  if (!container) return;
  const classes = Store.get('classes', []).slice(0, 4);
  const EMOJIS = ['<i class="fa-solid fa-calculator"></i>', '<i class="fa-solid fa-bolt"></i>', '<i class="fa-solid fa-vial"></i>', '<i class="fa-solid fa-book"></i>'];

  if (!classes.length) {
    container.innerHTML = `
      <div class="schedule-empty">
        <i class="ri-building-4-line"></i>
        <span>No classes yet</span>
      </div>`;
    return;
  }

  container.innerHTML = classes.map((c, i) => `
    <div class="class-item" onclick="location.href='classes.html'" title="Xem lớp ${c.name}">
      <div class="class-color" style="background:${c.color}20; border: 1px solid ${c.color}33">
        <span>${c.emoji || EMOJIS[i % EMOJIS.length]}</span>
      </div>
      <div class="class-info">
        <div class="class-name">Class ${c.name}</div>
        <div class="class-meta">
          <i class="ri-book-open-line"></i> ${c.subject}
          <span style="opacity:0.4">·</span>
          <i class="ri-door-open-line"></i> ${c.room}
        </div>
      </div>
      <div class="class-stats">
        <div class="class-count">${c.students}</div>
        <div class="class-label">Students</div>
      </div>
    </div>
  `).join('');
}

// ===== Welcome Card =====
function renderWelcome() {
  const user = Auth.getCurrentUser();
  const nameEl = document.getElementById('welcome-name');
  const greetEl = document.getElementById('welcome-greeting');
  const dateEl = document.getElementById('welcome-date');
  const timeLabelEl = document.getElementById('welcome-time-label');
  const wqsDateEl = document.getElementById('wqs-date');

  const hour = new Date().getHours();
  const greeting = hour < 5 ? 'Good evening' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const timeLabel = hour < 12 ? '<i class="fa-solid fa-sun" style="color: #FCD34D"></i> Morning' : hour < 18 ? '<i class="fa-solid fa-cloud-sun" style="color: #FCD34D"></i> Afternoon' : '<i class="fa-solid fa-moon" style="color: #FCD34D"></i> Evening';

  if (user && nameEl) nameEl.textContent = user.name.split(' ').pop();
  if (greetEl) greetEl.textContent = greeting;
  if (timeLabelEl) timeLabelEl.textContent = timeLabel;
  if (dateEl) dateEl.textContent = new Date().toLocaleDateString('en-US', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
  if (wqsDateEl) {
    wqsDateEl.innerHTML = new Date().toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }

  // Update welcome card stats from schedule
  const schedule = Store.get('schedule', []);
  const today = new Date().getDay();
  const todayLessons = schedule.filter(s => s.day === today);
  const lessonsEl = document.getElementById('wc-lessons');
  if (lessonsEl) {
    const count = todayLessons.length;
    lessonsEl.textContent = count ? `${count} lesson${count !== 1 ? 's' : ''}` : 'no lessons today';
  }

  // Next lesson
  const nextEl = document.getElementById('wqs-next');
  if (nextEl && todayLessons.length) {
    const sorted = [...todayLessons].sort((a, b) => a.period - b.period);
    const next = sorted[0];
    const time = PERIOD_TIMES[next.period - 1] || `T${next.period}`;
    nextEl.innerHTML = `Next: <strong>${time} ${next.subject} ${next.class}</strong>`;
  } else if (nextEl) {
    nextEl.innerHTML = `You have a free day today <i class="fa-solid fa-face-smile" style="color: #FCD34D"></i>`;
  }
}

// ===== Notification Panel Toggle =====
function initNotifPanel() {
  const btn = document.getElementById('notif-btn');
  const panel = document.getElementById('notif-panel');
  const wrapper = document.getElementById('notif-wrapper');

  if (!btn || !panel) return;

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    panel.classList.toggle('hidden');
  });

  document.addEventListener('click', (e) => {
    if (!wrapper.contains(e.target)) {
      panel.classList.add('hidden');
    }
  });

  // Mark all read
  const markAllBtn = document.getElementById('mark-all-read');
  if (markAllBtn) {
    markAllBtn.addEventListener('click', () => {
      document.querySelectorAll('.notif-item.unread').forEach(el => el.classList.remove('unread'));
      const dot = document.querySelector('.notif-dot');
      if (dot) dot.style.display = 'none';
      showToast({ type: 'success', title: 'All read', message: 'All notifications have been marked as read' });
    });
  }
}

// ===== Mobile Sidebar =====
function initMobileSidebar() {
  const btn = document.getElementById('mobile-menu-btn');
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebar-overlay');

  if (!btn) return;

  btn.addEventListener('click', () => {
    sidebar.classList.toggle('open');
    overlay.classList.toggle('active');
  });

  if (overlay) {
    overlay.addEventListener('click', () => {
      sidebar.classList.remove('open');
      overlay.classList.remove('active');
    });
  }
}

// ===== Auto-update every 30 seconds =====
let updateInterval;
let countdown = 30;

function startAutoUpdate() {
  const timerEl = document.getElementById('update-countdown');

  updateInterval = setInterval(() => {
    countdown--;
    if (timerEl) timerEl.textContent = countdown;

    if (countdown <= 0) {
      countdown = 30;
      renderStats();
      updateCharts();
      addNewActivity();
      showToast({
        type: 'info',
        title: 'Data refreshed',
        message: 'Latest statistics have been loaded',
        duration: 2500
      });
    }
  }, 1000);
}

// ===== Init =====
document.addEventListener('DOMContentLoaded', () => {
  renderWelcome();
  renderStats();
  renderRecentClasses();
  renderTodaySchedule();
  initActivities();
  initNotifPanel();
  initMobileSidebar();

  // Wait for Chart.js
  if (typeof Chart !== 'undefined') {
    initCharts();
  } else {
    window.addEventListener('load', initCharts);
  }

  startAutoUpdate();
});

window.addEventListener('beforeunload', () => clearInterval(updateInterval));
