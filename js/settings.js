'use strict';

// ===== Settings Management =====

function initSettings() {
  loadUserData();
  setupTabs();
  setupAvatarUpload();
  setupThemeToggle();
  setupForms();
}

function loadUserData() {
  const user = Auth.getCurrentUser();
  if (!user) return;

  // Profile tab
  const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };
  setVal('settings-name', user.name);
  setVal('settings-email', user.email);
  setVal('settings-phone', user.phone || '');
  setVal('settings-subject', user.subject || '');
  setVal('settings-bio', user.bio || '');

  // Avatar preview
  const preview = document.getElementById('avatar-preview');
  if (preview) {
    if (user.avatar) {
      preview.innerHTML = `<img src="${user.avatar}" alt="Avatar" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`;
    } else {
      preview.textContent = getInitials(user.name);
      preview.style.background = getAvatarColor(user.name);
    }
  }

  // Load all users data (for the logged-in user's full record)
  const users = Store.get('all_users', []);
  const fullUser = users.find(u => u.id === user.id);
  if (fullUser) {
    setVal('settings-phone', fullUser.phone || '');
    setVal('settings-bio', fullUser.bio || '');
  }

  // Appearance
  const theme = Store.get('theme', 'dark');
  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) themeToggle.checked = theme === 'light';

  // Notifications
  const notifs = Store.get('notifications', { email: true, attendance: true, grade: true, announcement: false });
  Object.entries(notifs).forEach(([key, val]) => {
    const el = document.getElementById(`notif-${key}`);
    if (el) el.checked = val;
  });
}

function setupTabs() {
  document.querySelectorAll('.settings-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.getAttribute('data-tab');
      document.querySelectorAll('.settings-tab').forEach(t => t.classList.toggle('active', t === tab));
      document.querySelectorAll('.settings-panel').forEach(p => p.classList.toggle('hidden', p.id !== `panel-${target}`));
    });
  });
}

function setupAvatarUpload() {
  const input = document.getElementById('avatar-input');
  const preview = document.getElementById('avatar-preview');

  if (!input || !preview) return;

  input.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      showToast({ type: 'warning', message: 'Ảnh không được vượt quá 2MB' });
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target.result;
      preview.innerHTML = `<img src="${dataUrl}" alt="Avatar" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`;

      // Save to user
      const user = Auth.getCurrentUser();
      const users = Store.get('all_users', []);
      const idx = users.findIndex(u => u.id === user.id);
      if (idx >= 0) { users[idx].avatar = dataUrl; Store.set('all_users', users); }
      Auth.setCurrentUser({ ...user, avatar: dataUrl });
      showToast({ type: 'success', message: 'Đã cập nhật ảnh đại diện' });
    };
    reader.readAsDataURL(file);
  });
}

function setupThemeToggle() {
  const toggle = document.getElementById('theme-toggle');
  if (!toggle) return;

  toggle.addEventListener('change', () => {
    const theme = toggle.checked ? 'light' : 'dark';
    Store.set('theme', theme);
    applyTheme(theme);
    showToast({ type: 'info', message: `Đã chuyển sang chế độ ${theme === 'light' ? 'sáng' : 'tối'}` });
  });

  // Apply saved theme
  applyTheme(Store.get('theme', 'dark'));
}

function applyTheme(theme) {
  document.documentElement.style.setProperty('--bg', '#F8FAFC');
  document.documentElement.style.setProperty('--bg-secondary', '#FFFFFF');
  document.documentElement.style.setProperty('--bg-tertiary', '#F1F5F9');
  document.documentElement.style.setProperty('--text-primary', '#0F172A');
  document.documentElement.style.setProperty('--text-secondary', '#475569');
  document.documentElement.style.setProperty('--border', '#E2E8F0');
  document.documentElement.style.setProperty('--surface', '#FFFFFF');
}

function setupForms() {
  // Profile form
  document.getElementById('profile-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    saveProfile();
  });

  // Password form
  document.getElementById('password-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    changePassword();
  });

  // Notification form
  document.getElementById('notif-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    saveNotifications();
  });
}

function saveProfile() {
  const name = document.getElementById('settings-name')?.value.trim();
  const phone = document.getElementById('settings-phone')?.value.trim();
  const subject = document.getElementById('settings-subject')?.value;
  const bio = document.getElementById('settings-bio')?.value.trim();

  if (!name) { showToast({ type: 'warning', message: 'Tên không được để trống' }); return; }

  const user = Auth.getCurrentUser();
  const users = Store.get('all_users', []);
  const idx = users.findIndex(u => u.id === user.id);
  if (idx >= 0) {
    users[idx] = { ...users[idx], name, phone, subject, bio };
    Store.set('all_users', users);
  }
  Auth.setCurrentUser({ ...user, name, subject });

  // Update sidebar
  const nameEl = document.getElementById('sidebar-user-name');
  const roleEl = document.getElementById('sidebar-user-role');
  if (nameEl) nameEl.textContent = name;
  if (roleEl) roleEl.textContent = `Giáo viên ${subject}`;

  showToast({ type: 'success', title: 'Đã lưu', message: 'Thông tin cá nhân đã được cập nhật' });
}

function changePassword() {
  const current = document.getElementById('current-password')?.value;
  const newPass = document.getElementById('new-password')?.value;
  const confirm = document.getElementById('confirm-new-password')?.value;

  const user = Auth.getCurrentUser();
  const users = Store.get('all_users', []);
  const fullUser = users.find(u => u.id === user.id);

  if (!fullUser || fullUser.password !== current) {
    showToast({ type: 'error', message: 'Mật khẩu hiện tại không đúng' });
    return;
  }

  if (newPass.length < 6) { showToast({ type: 'warning', message: 'Mật khẩu mới phải có ít nhất 6 ký tự' }); return; }
  if (newPass !== confirm) { showToast({ type: 'warning', message: 'Mật khẩu xác nhận không khớp' }); return; }

  const idx = users.findIndex(u => u.id === user.id);
  users[idx].password = newPass;
  Store.set('all_users', users);

  document.getElementById('password-form')?.reset();
  showToast({ type: 'success', message: 'Đã đổi mật khẩu thành công' });
}

function saveNotifications() {
  const notifs = {
    email: document.getElementById('notif-email')?.checked,
    attendance: document.getElementById('notif-attendance')?.checked,
    grade: document.getElementById('notif-grade')?.checked,
    announcement: document.getElementById('notif-announcement')?.checked,
  };
  Store.set('notifications', notifs);
  showToast({ type: 'success', message: 'Đã lưu cài đặt thông báo' });
}

function deleteAccount() {
  showConfirmDialog({
    title: 'Xóa tài khoản',
    message: 'Thao tác này không thể hoàn tác. Toàn bộ dữ liệu của bạn sẽ bị xóa vĩnh viễn. Bạn có chắc chắn không?',
    confirmText: 'Xóa tài khoản',
    type: 'danger',
    onConfirm: () => {
      const user = Auth.getCurrentUser();
      let users = Store.get('all_users', []);
      users = users.filter(u => u.id !== user.id);
      Store.set('all_users', users);
      Store.clear();
      showToast({ type: 'info', message: 'Tài khoản đã được xóa' });
      setTimeout(() => { window.location.href = 'index.html'; }, 1500);
    }
  });
}

document.addEventListener('DOMContentLoaded', initSettings);
