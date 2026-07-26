'use strict';

// ===== Schedule (Timetable) =====
const DAYS = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
const PERIODS = Array.from({ length: 10 }, (_, i) => i + 1);
const PERIOD_TIMES = ['07:00', '07:50', '08:45', '09:40', '10:30', '13:00', '13:50', '14:45', '15:35', '16:25'];
let editingScheduleId = null;

function renderTimetable() {
  const tbody = document.getElementById('timetable-body');
  if (!tbody) return;

  const schedule = Store.get('schedule', []);

  tbody.innerHTML = PERIODS.map(period => `
    <tr>
      <td class="period-cell">
        <div class="period-num">Tiết ${period}</div>
        <div class="period-time">${PERIOD_TIMES[period - 1]}</div>
      </td>
      ${DAYS.map((_, dayIdx) => {
        const item = schedule.find(s => s.day === dayIdx && s.period === period);
        if (item) {
          return `
          <td class="timetable-cell has-class" style="background:${item.color}12;border-color:${item.color}30">
            <div class="schedule-item" style="border-left:3px solid ${item.color}">
              <div class="schedule-item-class" style="color:${item.color}">${item.class}</div>
              <div class="schedule-item-subject">${item.subject}</div>
              <div class="schedule-item-room"><i class="ri-map-pin-2-line"></i>${item.room}</div>
              <div class="schedule-item-actions">
                <button class="sched-btn" onclick="editScheduleItem('${item.id}')" title="Sửa"><i class="ri-edit-line"></i></button>
                <button class="sched-btn danger" onclick="deleteScheduleItem('${item.id}')" title="Xóa"><i class="ri-delete-bin-line"></i></button>
              </div>
            </div>
          </td>`;
        }
        return `<td class="timetable-cell empty-cell" onclick="openAddSchedule(${dayIdx}, ${period})" title="Thêm tiết học">
          <div class="add-cell-hint"><i class="ri-add-line"></i></div>
        </td>`;
      }).join('')}
    </tr>
  `).join('');
}

function openAddSchedule(day = 0, period = 1) {
  editingScheduleId = null;
  document.getElementById('schedule-form')?.reset();
  document.getElementById('modal-schedule-title').textContent = 'Thêm tiết học';

  // Pre-fill day and period
  if (document.getElementById('sched-day')) document.getElementById('sched-day').value = day;
  if (document.getElementById('sched-period')) document.getElementById('sched-period').value = period;

  populateScheduleSelects();
  openModal('schedule-modal');
}

function editScheduleItem(id) {
  const schedule = Store.get('schedule', []);
  const item = schedule.find(s => s.id === id);
  if (!item) return;

  editingScheduleId = id;
  populateScheduleSelects(item.class);
  document.getElementById('modal-schedule-title').textContent = 'Chỉnh sửa tiết học';
  document.getElementById('sched-class').value = item.class;
  document.getElementById('sched-subject').value = item.subject;
  const subjSum = document.getElementById('sched-subject-summary-text');
  if (subjSum) subjSum.textContent = item.subject || 'Chọn môn học';
  document.getElementById('sched-room').value = item.room;
  document.getElementById('sched-day').value = item.day;
  document.getElementById('sched-period').value = item.period;

  openModal('schedule-modal');
}

function saveScheduleItem() {
  const cls = document.getElementById('sched-class').value;
  const subject = document.getElementById('sched-subject').value;
  const room = document.getElementById('sched-room').value.trim();
  const day = parseInt(document.getElementById('sched-day').value);
  const period = parseInt(document.getElementById('sched-period').value);

  if (!cls || !subject || !room || isNaN(day) || isNaN(period)) {
    showToast({ type: 'warning', message: 'Vui lòng điền đầy đủ thông tin' });
    return;
  }

  let schedule = Store.get('schedule', []);

  // Check conflict
  const conflict = schedule.find(s => s.day === day && s.period === period && s.id !== editingScheduleId);
  if (conflict) {
    showToast({ type: 'error', message: `Tiết ${period} ngày ${DAYS[day]} đã có lớp ${conflict.class}` });
    return;
  }

  const classData = Store.get('classes', []).find(c => c.name === cls);
  const color = classData?.color || '#6C63FF';

  if (editingScheduleId) {
    schedule = schedule.map(s => s.id === editingScheduleId ? { ...s, class: cls, subject, room, day, period, color } : s);
    showToast({ type: 'success', message: 'Đã cập nhật tiết học' });
  } else {
    schedule.push({ id: generateId(), class: cls, subject, room, day, period, color });
    showToast({ type: 'success', message: `Đã thêm tiết ${subject} — ${cls}` });
  }

  Store.set('schedule', schedule);
  closeModal('schedule-modal');
  renderTimetable();
  renderScheduleStats();
}

function deleteScheduleItem(id) {
  const schedule = Store.get('schedule', []);
  const item = schedule.find(s => s.id === id);
  if (!item) return;

  showConfirmDialog({
    title: 'Xóa tiết học',
    message: `Xóa tiết <strong>${item.subject}</strong> — Lớp <strong>${item.class}</strong>?`,
    confirmText: 'Xóa',
    type: 'danger',
    onConfirm: () => {
      Store.set('schedule', schedule.filter(s => s.id !== id));
      showToast({ type: 'success', message: 'Đã xóa tiết học' });
      renderTimetable();
      renderScheduleStats();
    }
  });
}

function populateScheduleSelects(selectedClass = '') {
  const classSelect = document.getElementById('sched-class');
  if (!classSelect) return;
  const classes = Store.get('classes', []);
  classSelect.innerHTML = '<option value="">Chọn lớp</option>' +
    classes.map(c => `<option value="${c.name}" ${c.name === selectedClass ? 'selected' : ''}>${c.name} — ${c.subject}</option>`).join('');

  // Auto-fill subject/room when class selected
  classSelect.addEventListener('change', () => {
    const cls = classes.find(c => c.name === classSelect.value);
    if (cls) {
      document.getElementById('sched-subject').value = cls.subject;
      const subjSum = document.getElementById('sched-subject-summary-text');
      if (subjSum) subjSum.textContent = cls.subject || 'Chọn môn học';
      document.getElementById('sched-room').value = cls.room;
    }
  });
}

function renderScheduleStats() {
  const schedule = Store.get('schedule', []);
  const el = (id) => document.getElementById(id);

  if (el('sched-total-periods')) el('sched-total-periods').textContent = schedule.length;
  if (el('sched-days')) {
    const activeDays = [...new Set(schedule.map(s => s.day))].length;
    el('sched-days').textContent = activeDays;
  }
  if (el('sched-classes')) {
    const activeClasses = [...new Set(schedule.map(s => s.class))].length;
    el('sched-classes').textContent = activeClasses;
  }

  // Render legend
  const legend = document.getElementById('schedule-legend');
  if (legend) {
    const classes = Store.get('classes', []);
    legend.innerHTML = classes.map(c => `
      <div class="legend-item">
        <span class="legend-dot" style="background:${c.color}"></span>
        <span>Lớp ${c.name}</span>
      </div>
    `).join('');
  }
}

function clearSchedule() {
  showConfirmDialog({
    title: 'Xóa toàn bộ lịch',
    message: 'Bạn có chắc muốn xóa toàn bộ thời khóa biểu không?',
    confirmText: 'Xóa tất cả',
    type: 'danger',
    onConfirm: () => {
      Store.set('schedule', []);
      renderTimetable();
      renderScheduleStats();
      showToast({ type: 'success', message: 'Đã xóa toàn bộ lịch' });
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  renderTimetable();
  renderScheduleStats();
});
