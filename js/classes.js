'use strict';

// ===== Classes Management =====
let editingClassId = null;

const CLASS_COLORS = ['#6C63FF', '#00D4FF', '#FF6B9D', '#00E96A', '#FFB800', '#FF4D6A', '#8B83FF', '#00A8CC'];
const CLASS_EMOJIS = ['<i class="fa-solid fa-calculator"></i>', '<i class="fa-solid fa-bolt"></i>', '<i class="fa-solid fa-vial"></i>', '<i class="fa-solid fa-book"></i>', '<i class="fa-solid fa-earth-americas"></i>', '<i class="fa-solid fa-leaf"></i>', '<i class="fa-solid fa-laptop-code"></i>', '<i class="fa-solid fa-map"></i>', '<i class="fa-solid fa-language"></i>', '<i class="fa-solid fa-palette"></i>', '<i class="fa-solid fa-person-running"></i>', '<i class="fa-solid fa-music"></i>'];
const SUBJECTS_LIST = ['Toán', 'Vật lý', 'Hóa học', 'Ngữ văn', 'Lịch sử', 'Địa lý', 'Sinh học', 'Tin học', 'Tiếng Anh', 'GDCD', 'Thể dục', 'Âm nhạc', 'Mỹ thuật'];

function renderClasses(filter = '') {
  const container = document.getElementById('classes-grid');
  if (!container) return;

  let classes = Store.get('classes', []);
  if (filter) {
    classes = classes.filter(c =>
      c.name.toLowerCase().includes(filter.toLowerCase()) ||
      c.subject.toLowerCase().includes(filter.toLowerCase())
    );
  }

  if (classes.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <div class="empty-state-icon"><i class="ri-building-line"></i></div>
        <h3>Chưa có lớp học</h3>
        <p>Nhấn "Thêm lớp mới" để tạo lớp đầu tiên</p>
      </div>`;
    return;
  }

  container.innerHTML = classes.map(cls => {
    const students = Store.get('students', []).filter(s => s.class === cls.name);
    return `
    <div class="class-card animate-fade-in" data-id="${cls.id}">
      <div class="class-card-header" style="background:${cls.color}18; border-bottom:1px solid ${cls.color}30">
        <div class="class-emoji-wrap" style="background:${cls.color}22">
          <span style="font-size:1.75rem">${cls.emoji || '<i class="fa-solid fa-book"></i>'}</span>
        </div>
        <div class="class-card-actions dropdown">
          <button class="btn btn-ghost btn-icon" onclick="toggleClassMenu('${cls.id}')">
            <i class="ri-more-2-line"></i>
          </button>
          <div class="dropdown-menu hidden" id="menu-${cls.id}">
            <div class="dropdown-item" onclick="viewClass('${cls.id}')"><i class="ri-eye-line"></i> Xem chi tiết</div>
            <div class="dropdown-item" onclick="editClass('${cls.id}')"><i class="ri-edit-line"></i> Chỉnh sửa</div>
            <div class="dropdown-divider"></div>
            <div class="dropdown-item danger" onclick="deleteClass('${cls.id}')"><i class="ri-delete-bin-line"></i> Xóa lớp</div>
          </div>
        </div>
      </div>
      <div class="class-card-body">
        <div class="class-card-name">Lớp ${cls.name}</div>
        <div class="class-card-subject">
          <i class="ri-book-open-line"></i> ${cls.subject}
        </div>
        <div class="class-card-meta">
          <span><i class="ri-map-pin-line"></i> ${cls.room}</span>
          <span><i class="ri-calendar-line"></i> ${cls.year || '2024-2025'}</span>
        </div>
        <div class="class-card-divider"></div>
        <div class="class-card-footer">
          <div class="class-stat">
            <div class="class-stat-value">${students.length || cls.students}</div>
            <div class="class-stat-label">Học sinh</div>
          </div>
          <div class="class-stat">
            <div class="class-stat-value">${randomBetween(85,98)}%</div>
            <div class="class-stat-label">Điểm danh</div>
          </div>
          <div class="class-stat">
            <div class="class-stat-value">${(randomBetween(65,95)/10).toFixed(1)}</div>
            <div class="class-stat-label">Điểm TB</div>
          </div>
        </div>
      </div>
      <div class="class-card-indicator" style="background:${cls.color}"></div>
    </div>`;
  }).join('');

  // Update count
  const countEl = document.getElementById('class-count');
  if (countEl) countEl.textContent = `${classes.length} lớp`;
}

function toggleClassMenu(id) {
  const allMenus = document.querySelectorAll('.dropdown-menu');
  allMenus.forEach(m => {
    if (m.id !== `menu-${id}`) m.classList.add('hidden');
  });
  document.getElementById(`menu-${id}`)?.classList.toggle('hidden');
}

// Close dropdowns on outside click
document.addEventListener('click', (e) => {
  if (!e.target.closest('.dropdown')) {
    document.querySelectorAll('.dropdown-menu').forEach(m => m.classList.add('hidden'));
  }
});

function openAddClassModal() {
  editingClassId = null;
  const form = document.getElementById('class-form');
  if (form) form.reset();
  document.getElementById('modal-class-title').textContent = 'Thêm lớp mới';

  document.getElementById('class-subject').value = '';
  const subjectSummary = document.getElementById('subject-summary-text');
  if (subjectSummary) subjectSummary.textContent = 'Chọn môn học';

  // Reset color/emoji pickers
  document.querySelectorAll('.color-option').forEach((el, i) => el.classList.toggle('selected', i === 0));
  document.querySelectorAll('.emoji-option').forEach((el, i) => el.classList.toggle('selected', i === 0));

  openModal('class-modal');
}

function editClass(id) {
  const classes = Store.get('classes', []);
  const cls = classes.find(c => c.id === id);
  if (!cls) return;

  editingClassId = id;
  document.getElementById('modal-class-title').textContent = 'Chỉnh sửa lớp';
  document.getElementById('class-name').value = cls.name;
  document.getElementById('class-subject').value = cls.subject;
  const subjectSummary = document.getElementById('subject-summary-text');
  if (subjectSummary) subjectSummary.textContent = cls.subject || 'Chọn môn học';
  document.getElementById('class-room').value = cls.room;
  document.getElementById('class-year').value = cls.year || '2024-2025';
  document.getElementById('class-schedule').value = cls.schedule || '';

  document.querySelectorAll('.color-option').forEach(el => {
    el.classList.toggle('selected', el.dataset.color === cls.color);
  });
  document.querySelectorAll('.emoji-option').forEach(el => {
    el.classList.toggle('selected', el.dataset.emoji === cls.emoji);
  });

  openModal('class-modal');
}

function saveClass() {
  const name = document.getElementById('class-name').value.trim();
  const subject = document.getElementById('class-subject').value;
  const room = document.getElementById('class-room').value.trim();
  const year = document.getElementById('class-year').value;
  const schedule = document.getElementById('class-schedule').value.trim();

  if (!name || !subject || !room) {
    showToast({ type: 'warning', message: 'Vui lòng điền đầy đủ thông tin bắt buộc' });
    return;
  }

  const color = document.querySelector('.color-option.selected')?.dataset.color || CLASS_COLORS[0];
  const emoji = document.querySelector('.emoji-option.selected')?.dataset.emoji || '<i class="fa-solid fa-book"></i>';

  let classes = Store.get('classes', []);

  if (editingClassId) {
    classes = classes.map(c => c.id === editingClassId ? { ...c, name, subject, room, year, schedule, color, emoji } : c);
    showToast({ type: 'success', message: `Đã cập nhật lớp ${name}` });
  } else {
    const exists = classes.find(c => c.name === name);
    if (exists) { showToast({ type: 'warning', message: 'Tên lớp đã tồn tại' }); return; }
    classes.push({ id: generateId(), name, subject, room, year, schedule, color, emoji, students: 0 });
    showToast({ type: 'success', message: `Đã thêm lớp ${name}` });
  }

  Store.set('classes', classes);
  closeModal('class-modal');
  renderClasses();
}

function deleteClass(id) {
  const classes = Store.get('classes', []);
  const cls = classes.find(c => c.id === id);
  if (!cls) return;

  showConfirmDialog({
    title: 'Xóa lớp học',
    message: `Bạn có chắc muốn xóa lớp <strong>${cls.name}</strong>? Toàn bộ dữ liệu liên quan sẽ bị xóa.`,
    confirmText: 'Xóa lớp',
    type: 'danger',
    onConfirm: () => {
      Store.set('classes', classes.filter(c => c.id !== id));
      showToast({ type: 'success', message: `Đã xóa lớp ${cls.name}` });
      renderClasses();
    }
  });
}

function viewClass(id) {
  window.location.href = `students.html?class=${Store.get('classes', []).find(c => c.id === id)?.name}`;
}

function initColorPicker() {
  const container = document.getElementById('color-picker');
  if (!container) return;
  CLASS_COLORS.forEach((color, i) => {
    const el = document.createElement('div');
    el.className = `color-option${i === 0 ? ' selected' : ''}`;
    el.dataset.color = color;
    el.style.cssText = `width:24px;height:24px;border-radius:50%;background:${color};cursor:pointer;border:2px solid transparent;transition:all 0.15s;flex-shrink:0`;
    el.addEventListener('click', () => {
      document.querySelectorAll('.color-option').forEach(c => c.style.border = '2px solid transparent');
      el.style.border = '2px solid white';
      document.querySelectorAll('.color-option').forEach(c => c.classList.remove('selected'));
      el.classList.add('selected');
    });
    container.appendChild(el);
  });
}

function initEmojiPicker() {
  const container = document.getElementById('emoji-picker');
  if (!container) return;
  CLASS_EMOJIS.forEach((emoji, i) => {
    const el = document.createElement('div');
    el.className = `emoji-option${i === 0 ? ' selected' : ''}`;
    el.dataset.emoji = emoji;
    el.innerHTML = emoji; // Fixed: was textContent
    el.style.cssText = `width:32px;height:32px;display:flex;align-items:center;justify-content:center;border-radius:6px;cursor:pointer;font-size:1.125rem;border:1px solid transparent;transition:all 0.15s`;
    el.addEventListener('click', () => {
      document.querySelectorAll('.emoji-option').forEach(e => { e.style.background=''; e.style.borderColor='transparent'; e.classList.remove('selected'); });
      el.style.background = 'rgba(108,99,255,0.2)';
      el.style.borderColor = 'rgba(108,99,255,0.5)';
      el.classList.add('selected');
    });
    container.appendChild(el);
  });
}

function initSubjectSelect() {
  const dropdownList = document.getElementById('subject-list');
  if (!dropdownList) return;
  dropdownList.innerHTML = SUBJECTS_LIST.map(s => 
    `<div class="dropdown-option" onclick="selectSubject('${s}')">${s}</div>`
  ).join('');
}

function selectSubject(val) {
  document.getElementById('class-subject').value = val;
  document.getElementById('subject-summary-text').textContent = val;
  document.getElementById('subject-dropdown').removeAttribute('open');
}

// Search
let searchTimeout;
document.addEventListener('DOMContentLoaded', () => {
  const searchInput = document.getElementById('class-search');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => renderClasses(searchInput.value), 300);
    });
  }

  initColorPicker();
  initEmojiPicker();
  initSubjectSelect();
  renderClasses();
});
