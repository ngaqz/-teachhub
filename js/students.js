'use strict';

// ===== Students Management =====
let editingStudentId = null;
let currentClassFilter = 'all';
let currentPage = 1;
const PER_PAGE = 15;

function getFilteredStudents(search = '', classFilter = 'all') {
  let students = Store.get('students', []);
  if (classFilter !== 'all') students = students.filter(s => s.class === classFilter);
  if (search) {
    const q = search.toLowerCase();
    students = students.filter(s => s.name.toLowerCase().includes(q) || s.class.toLowerCase().includes(q) || (s.email || '').toLowerCase().includes(q));
  }
  return students;
}

function renderStudents() {
  const search = document.getElementById('student-search')?.value || '';
  const students = getFilteredStudents(search, currentClassFilter);
  const total = students.length;
  const start = (currentPage - 1) * PER_PAGE;
  const paginated = students.slice(start, start + PER_PAGE);

  const tbody = document.getElementById('students-tbody');
  if (!tbody) return;

  // Update count
  const countEl = document.getElementById('student-count');
  if (countEl) countEl.textContent = `${total} học sinh`;

  if (paginated.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><div class="empty-state-icon"><i class="ri-group-line"></i></div><h3>Không có học sinh</h3><p>Thử thay đổi bộ lọc hoặc thêm học sinh mới</p></div></td></tr>`;
    return;
  }

  tbody.innerHTML = paginated.map(s => {
    const gpa = parseFloat(s.gpa) || 0;
    const gpaClass = gpa >= 8 ? 'success' : gpa >= 6.5 ? 'info' : gpa >= 5 ? 'warning' : 'error';
    const statusClass = s.status === 'active' ? 'success' : 'gray';
    const statusText = s.status === 'active' ? 'Đang học' : 'Nghỉ học';

    return `
    <tr>
      <td>
        <div class="flex items-center gap-2">
          <div class="avatar-initials" style="width:36px;height:36px;font-size:0.75rem;background:${getAvatarColor(s.name)}">${getInitials(s.name)}</div>
          <div>
            <div style="font-weight:600;font-size:0.875rem">${s.name}</div>
            <div style="font-size:0.72rem;color:var(--text-muted)">${s.gender || 'N/A'}</div>
          </div>
        </div>
      </td>
      <td><span class="badge badge-primary">${s.class}</span></td>
      <td style="color:var(--text-secondary);font-size:0.825rem">${s.dob ? formatDate(s.dob) : '—'}</td>
      <td style="color:var(--text-secondary);font-size:0.825rem">${s.email || '—'}</td>
      <td style="color:var(--text-secondary);font-size:0.825rem">${s.phone || '—'}</td>
      <td><span class="badge badge-${gpaClass}">${gpa.toFixed(1)}</span></td>
      <td><span class="badge badge-${statusClass}">${statusText}</span></td>
      <td>
        <div class="table-actions">
          <button class="btn btn-ghost btn-icon btn-sm" title="Xem" onclick="viewStudent('${s.id}')"><i class="ri-eye-line"></i></button>
          <button class="btn btn-ghost btn-icon btn-sm" title="Sửa" onclick="editStudent('${s.id}')"><i class="ri-edit-line"></i></button>
          <button class="btn btn-ghost btn-icon btn-sm" title="Xóa" onclick="deleteStudent('${s.id}')" style="color:var(--error)"><i class="ri-delete-bin-line"></i></button>
        </div>
      </td>
    </tr>`;
  }).join('');

  renderPagination(total);
}

function renderPagination(total) {
  const container = document.getElementById('pagination');
  if (!container) return;
  const pages = Math.ceil(total / PER_PAGE);
  if (pages <= 1) { container.innerHTML = ''; return; }

  let html = `<button class="btn btn-ghost btn-sm" ${currentPage === 1 ? 'disabled' : ''} onclick="goPage(${currentPage - 1})"><i class="ri-arrow-left-line"></i></button>`;
  for (let i = 1; i <= pages; i++) {
    if (i === 1 || i === pages || Math.abs(i - currentPage) <= 1) {
      html += `<button class="btn ${i === currentPage ? 'btn-primary' : 'btn-ghost'} btn-sm" onclick="goPage(${i})">${i}</button>`;
    } else if (Math.abs(i - currentPage) === 2) {
      html += `<span style="color:var(--text-muted);padding:0 4px">...</span>`;
    }
  }
  html += `<button class="btn btn-ghost btn-sm" ${currentPage === pages ? 'disabled' : ''} onclick="goPage(${currentPage + 1})"><i class="ri-arrow-right-line"></i></button>`;
  container.innerHTML = html;
}

function goPage(page) {
  currentPage = page;
  renderStudents();
}

function renderClassFilter() {
  const container = document.getElementById('class-filter-bar');
  if (!container) return;
  const classes = Store.get('classes', []);

  container.innerHTML = `
    <div class="filter-chip${currentClassFilter === 'all' ? ' active' : ''}" onclick="filterByClass('all')">Tất cả</div>
    ${classes.map(c => `<div class="filter-chip${currentClassFilter === c.name ? ' active' : ''}" onclick="filterByClass('${c.name}')">${c.name}</div>`).join('')}
  `;
}

function filterByClass(cls) {
  currentClassFilter = cls;
  currentPage = 1;
  renderClassFilter();
  renderStudents();
}

function openAddStudentModal() {
  editingStudentId = null;
  document.getElementById('student-form')?.reset();
  document.getElementById('modal-student-title').textContent = 'Thêm học sinh';
  populateClassSelect();
  openModal('student-modal');
}

function editStudent(id) {
  const students = Store.get('students', []);
  const s = students.find(st => st.id === id);
  if (!s) return;

  editingStudentId = id;
  document.getElementById('modal-student-title').textContent = 'Chỉnh sửa học sinh';
  populateClassSelect(s.class);

  document.getElementById('stu-name').value = s.name;
  document.getElementById('student-class').value = s.class;
  document.getElementById('stu-dob').value = s.dob || '';
  document.getElementById('stu-gender').value = s.gender || 'Nam';
  document.getElementById('stu-email').value = s.email || '';
  document.getElementById('stu-phone').value = s.phone || '';
  document.getElementById('stu-status').value = s.status || 'active';

  openModal('student-modal');
}

function saveStudent() {
  const name = document.getElementById('stu-name').value.trim();
  const cls = document.getElementById('student-class').value;
  const dob = document.getElementById('stu-dob').value;
  const gender = document.getElementById('stu-gender').value;
  const email = document.getElementById('stu-email').value.trim();
  const phone = document.getElementById('stu-phone').value.trim();
  const status = document.getElementById('stu-status').value;

  if (!name || !cls) {
    showToast({ type: 'warning', message: 'Vui lòng điền tên và chọn lớp' });
    return;
  }

  let students = Store.get('students', []);

  if (editingStudentId) {
    students = students.map(s => s.id === editingStudentId ? { ...s, name, class: cls, dob, gender, email, phone, status } : s);
    showToast({ type: 'success', message: `Đã cập nhật ${name}` });
  } else {
    students.push({ id: generateId(), name, class: cls, dob, gender, email, phone, status, gpa: (randomBetween(55, 100) / 10) });
    showToast({ type: 'success', message: `Đã thêm ${name} vào lớp ${cls}` });
  }

  Store.set('students', students);
  closeModal('student-modal');
  renderStudents();
}

function deleteStudent(id) {
  const students = Store.get('students', []);
  const s = students.find(st => st.id === id);
  if (!s) return;

  showConfirmDialog({
    title: 'Xóa học sinh',
    message: `Bạn có chắc muốn xóa <strong>${s.name}</strong> khỏi hệ thống?`,
    confirmText: 'Xóa',
    type: 'danger',
    onConfirm: () => {
      Store.set('students', students.filter(st => st.id !== id));
      showToast({ type: 'success', message: `Đã xóa ${s.name}` });
      renderStudents();
    }
  });
}

function viewStudent(id) {
  const s = Store.get('students', []).find(st => st.id === id);
  if (!s) return;
  const gpa = parseFloat(s.gpa) || 0;
  const rank = gpa >= 8.5 ? '<i class="fa-solid fa-trophy"></i> Học sinh Giỏi' : gpa >= 7 ? '<i class="fa-solid fa-star"></i> Học sinh Khá' : gpa >= 5 ? '<i class="fa-solid fa-check"></i> Học sinh Trung bình' : '<i class="fa-solid fa-triangle-exclamation"></i> Học sinh Yếu';

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal modal-sm">
      <div class="modal-header">
        <div class="modal-title">Hồ sơ học sinh</div>
        <button class="modal-close" onclick="this.closest('.modal-overlay').remove()"><i class="ri-close-line"></i></button>
      </div>
      <div class="modal-body" style="padding:0 1.5rem 1.5rem">
        <div style="text-align:center;margin-bottom:1.5rem">
          <div class="avatar-initials" style="width:72px;height:72px;font-size:1.5rem;margin:0 auto 0.75rem;background:${getAvatarColor(s.name)}">${getInitials(s.name)}</div>
          <h3 style="font-size:1.1rem;font-weight:700">${s.name}</h3>
          <p style="color:var(--text-muted);font-size:0.8rem">${rank}</p>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.75rem">
          ${[
            ['ri-group-line', 'Lớp', s.class],
            ['ri-calendar-line', 'Ngày sinh', s.dob ? formatDate(s.dob) : '—'],
            ['ri-user-line', 'Giới tính', s.gender || '—'],
            ['ri-mail-line', 'Email', s.email || '—'],
            ['ri-phone-line', 'SĐT', s.phone || '—'],
            ['ri-bar-chart-line', 'Điểm TB', gpa.toFixed(1)],
          ].map(([icon, label, val]) => `
            <div style="background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-sm);padding:0.75rem">
              <div style="font-size:0.7rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.05em;margin-bottom:0.25rem"><i class="${icon}"></i> ${label}</div>
              <div style="font-size:0.875rem;font-weight:600">${val}</div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });
}

function populateClassSelect(selected = '') {
  const select = document.getElementById('student-class');
  if (!select) return;
  const classes = Store.get('classes', []);
  select.innerHTML = '<option value="">Chọn lớp</option>' +
    classes.map(c => `<option value="${c.name}" ${c.name === selected ? 'selected' : ''}>${c.name}</option>`).join('');
}

function exportCSV() {
  const students = getFilteredStudents('', currentClassFilter);
  const headers = ['Họ tên', 'Lớp', 'Ngày sinh', 'Giới tính', 'Email', 'SĐT', 'Điểm TB', 'Trạng thái'];
  const rows = students.map(s => [s.name, s.class, s.dob || '', s.gender || '', s.email || '', s.phone || '', s.gpa || '', s.status === 'active' ? 'Đang học' : 'Nghỉ học']);
  const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `hoc_sinh_${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast({ type: 'success', message: `Đã xuất ${students.length} học sinh` });
}

let studentSearchTimeout;
document.addEventListener('DOMContentLoaded', () => {
  // Check URL param
  const urlClass = new URLSearchParams(window.location.search).get('class');
  if (urlClass) currentClassFilter = urlClass;

  renderClassFilter();
  renderStudents();

  const searchInput = document.getElementById('student-search');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      clearTimeout(studentSearchTimeout);
      studentSearchTimeout = setTimeout(() => { currentPage = 1; renderStudents(); }, 300);
    });
  }
});
