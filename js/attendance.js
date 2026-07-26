'use strict';

// ===== Attendance Management =====
let selectedClass = '';
let selectedDate = new Date().toISOString().slice(0, 10);
let attendanceData = {}; // { studentId: { present: bool, note: string } }

function initAttendance() {
  populateClassSelect();
  setDateInput();
  setupEventListeners();
}

function setDateInput() {
  const dateInput = document.getElementById('att-date');
  if (dateInput) {
    dateInput.value = selectedDate;
    dateInput.addEventListener('change', () => {
      selectedDate = dateInput.value;
      if (selectedClass) loadAttendance();
    });
  }
}

function populateClassSelect() {
  const select = document.getElementById('att-class-select');
  if (!select) return;
  const classes = Store.get('classes', []);
  select.innerHTML = '<option value="">Chọn lớp...</option>' +
    classes.map(c => `<option value="${c.name}">${c.name} — ${c.subject}</option>`).join('');

  select.addEventListener('change', () => {
    selectedClass = select.value;
    if (selectedClass) loadAttendance();
    else clearAttendanceView();
  });
}

function getAttendanceKey(cls, date) {
  return `attendance_${cls}_${date}`;
}

function loadAttendance() {
  const students = Store.get('students', []).filter(s => s.class === selectedClass);

  // Load saved attendance
  const saved = Store.get(getAttendanceKey(selectedClass, selectedDate), {});
  attendanceData = {};

  students.forEach(s => {
    attendanceData[s.id] = saved[s.id] || { present: true, note: '' };
  });

  renderAttendanceList(students);
  updateStats();
}

function renderAttendanceList(students) {
  const container = document.getElementById('att-tbody');
  const emptyState = document.getElementById('attendance-empty');

  if (!container) return;

  if (!selectedClass) {
    container.innerHTML = '';
    if (emptyState) emptyState.classList.remove('hidden');
    return;
  }

  if (emptyState) emptyState.classList.add('hidden');

  if (students.length === 0) {
    container.innerHTML = `<div class="empty-state"><div class="empty-state-icon"><i class="ri-group-line"></i></div><h3>Lớp chưa có học sinh</h3></div>`;
    return;
  }

  container.innerHTML = students.map((s, i) => {
    const isPresent = attendanceData[s.id]?.present !== false;
    const note = attendanceData[s.id]?.note || '';
    return `
    <div class="attendance-row ${isPresent ? 'present' : 'absent'}" id="att-row-${s.id}">
      <div class="att-num">${i + 1}</div>
      <div class="att-avatar avatar-initials" style="width:38px;height:38px;font-size:0.75rem;background:${getAvatarColor(s.name)}">${getInitials(s.name)}</div>
      <div class="att-info">
        <div class="att-name">${s.name}</div>
        <div class="att-class">${s.gender || ''}</div>
      </div>
      <div class="att-toggle-group">
        <button class="att-btn present-btn ${isPresent ? 'active' : ''}" onclick="setAttendance('${s.id}', true)" title="Có mặt">
          <i class="ri-check-line"></i> Có mặt
        </button>
        <button class="att-btn absent-btn ${!isPresent ? 'active' : ''}" onclick="setAttendance('${s.id}', false)" title="Vắng">
          <i class="ri-close-line"></i> Vắng
        </button>
      </div>
      <input class="att-note form-input" style="width:200px;font-size:0.8rem;padding:0.4rem 0.75rem" placeholder="Ghi chú..." value="${note}"
        oninput="setNote('${s.id}', this.value)">
    </div>`;
  }).join('');
}

function setAttendance(studentId, present) {
  if (!attendanceData[studentId]) attendanceData[studentId] = { present: true, note: '' };
  attendanceData[studentId].present = present;

  const row = document.getElementById(`att-row-${studentId}`);
  if (row) {
    row.classList.toggle('present', present);
    row.classList.toggle('absent', !present);
    row.querySelector('.present-btn').classList.toggle('active', present);
    row.querySelector('.absent-btn').classList.toggle('active', !present);
  }

  updateStats();
}

function setNote(studentId, note) {
  if (!attendanceData[studentId]) attendanceData[studentId] = { present: true, note: '' };
  attendanceData[studentId].note = note;
}

function updateStats() {
  const students = Store.get('students', []).filter(s => s.class === selectedClass);
  const total = students.length;
  const present = Object.values(attendanceData).filter(d => d.present !== false).length;
  const absent = total - present;
  const rate = total > 0 ? Math.round((present / total) * 100) : 0;

  const setEl = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setEl('stat-total', total);
  setEl('stat-present', present);
  setEl('stat-absent', absent);
  setEl('stat-rate', rate + '%');

  // Progress bar
  const bar = document.getElementById('att-progress-bar');
  if (bar) bar.style.width = rate + '%';

  // Color the rate
  const rateEl = document.getElementById('stat-rate');
  if (rateEl) rateEl.style.color = rate >= 90 ? 'var(--success)' : rate >= 75 ? 'var(--warning)' : 'var(--error)';
}

function markAllPresent() {
  const students = Store.get('students', []).filter(s => s.class === selectedClass);
  students.forEach(s => { if (!attendanceData[s.id]) attendanceData[s.id] = {}; attendanceData[s.id].present = true; });
  loadAttendance();
  showToast({ type: 'success', message: 'Đã đánh dấu tất cả có mặt' });
}

function markAllAbsent() {
  const students = Store.get('students', []).filter(s => s.class === selectedClass);
  students.forEach(s => { if (!attendanceData[s.id]) attendanceData[s.id] = {}; attendanceData[s.id].present = false; });
  loadAttendance();
  showToast({ type: 'warning', message: 'Đã đánh dấu tất cả vắng mặt' });
}

function saveAttendance() {
  if (!selectedClass) { showToast({ type: 'warning', message: 'Vui lòng chọn lớp' }); return; }
  Store.set(getAttendanceKey(selectedClass, selectedDate), attendanceData);

  // Save to history
  let history = Store.get('attendance_history', []);
  const existIdx = history.findIndex(h => h.class === selectedClass && h.date === selectedDate);
  const total = Object.keys(attendanceData).length;
  const present = Object.values(attendanceData).filter(d => d.present !== false).length;
  const record = { class: selectedClass, date: selectedDate, total, present, absent: total - present, rate: total > 0 ? Math.round(present/total*100) : 0, savedAt: new Date().toISOString() };

  if (existIdx >= 0) history[existIdx] = record;
  else history.unshift(record);
  Store.set('attendance_history', history.slice(0, 100));

  showToast({ type: 'success', title: 'Đã lưu điểm danh', message: `${selectedClass} — ${formatDate(selectedDate)}: ${present}/${total} có mặt` });
  renderHistory();
}

function renderHistory() {
  const container = document.getElementById('att-history');
  if (!container) return;
  const history = Store.get('attendance_history', []).filter(h => !selectedClass || h.class === selectedClass).slice(0, 10);

  if (history.length === 0) {
    container.innerHTML = `<div style="text-align:center;padding:1.5rem;color:var(--text-muted)">Chưa có lịch sử điểm danh</div>`;
    return;
  }

  container.innerHTML = history.map(h => `
    <div class="history-row">
      <div>
        <div style="font-weight:600;font-size:0.875rem">Lớp ${h.class}</div>
        <div style="font-size:0.75rem;color:var(--text-muted)">${formatDate(h.date)}</div>
      </div>
      <div style="text-align:center">
        <div style="font-size:0.875rem;font-weight:600">${h.present}/${h.total}</div>
        <div style="font-size:0.7rem;color:var(--text-muted)">có mặt</div>
      </div>
      <div>
        <span class="badge badge-${h.rate >= 90 ? 'success' : h.rate >= 75 ? 'warning' : 'error'}">${h.rate}%</span>
      </div>
      <button class="btn btn-ghost btn-icon btn-sm" onclick="loadHistoryRecord('${h.class}','${h.date}')" title="Xem">
        <i class="ri-eye-line"></i>
      </button>
    </div>`).join('');
}

function loadHistoryRecord(cls, date) {
  selectedClass = cls;
  selectedDate = date;
  const classSelect = document.getElementById('att-class-select');
  const dateInput = document.getElementById('att-date');
  if (classSelect) classSelect.value = cls;
  if (dateInput) dateInput.value = date;
  loadAttendance();
}

function clearAttendanceView() {
  const container = document.getElementById('att-tbody');
  if (container) container.innerHTML = '';
  const emptyState = document.getElementById('attendance-empty');
  if (emptyState) emptyState.classList.remove('hidden');
  ['stat-total', 'stat-present', 'stat-absent', 'stat-rate'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = id === 'stat-rate' ? '0%' : '0';
  });
}

function setupEventListeners() {
  document.getElementById('btn-mark-all-present')?.addEventListener('click', markAllPresent);
  document.getElementById('btn-mark-all-absent')?.addEventListener('click', markAllAbsent);
  document.getElementById('btn-save-attendance')?.addEventListener('click', saveAttendance);
}

document.addEventListener('DOMContentLoaded', () => {
  initAttendance();
  renderHistory();
});


function markAll(type) { if(type==='present') markAllPresent(); else markAllAbsent(); }
