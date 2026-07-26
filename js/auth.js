'use strict';

// ===== QUIZM Auth Logic =====

const SUBJECTS = [
  { emoji: '<i class="fa-solid fa-calculator"></i>', name: 'Math' },
  { emoji: '<i class="fa-solid fa-flask"></i>', name: 'Chemistry' },
  { emoji: '<i class="fa-solid fa-bolt"></i>', name: 'Physics' },
  { emoji: '<i class="fa-solid fa-book"></i>', name: 'Literature' },
  { emoji: '<i class="fa-solid fa-earth-americas"></i>', name: 'History' },
  { emoji: '<i class="fa-solid fa-leaf"></i>', name: 'Biology' },
  { emoji: '<i class="fa-solid fa-laptop-code"></i>', name: 'Computer Science' },
  { emoji: '<i class="fa-solid fa-map"></i>', name: 'Geography' },
  { emoji: '<i class="fa-solid fa-language"></i>', name: 'English' },
];

let selectedSubject = '';

function initAuth() {
  // Tab switching
  document.querySelectorAll('.auth-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.getAttribute('data-tab');
      switchTab(target);
    });
  });

  // Subject chips
  const subjectGrid = document.getElementById('subject-grid');
  if (subjectGrid) {
    SUBJECTS.forEach(s => {
      const chip = document.createElement('div');
      chip.className = 'subject-chip';
      chip.setAttribute('data-value', s.name);
      chip.innerHTML = `<span>${s.emoji}</span><span>${s.name}</span>`;
      chip.addEventListener('click', () => {
        document.querySelectorAll('.subject-chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        selectedSubject = s.name;
      });
      subjectGrid.appendChild(chip);
    });
  }

  // Login form
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', handleLogin);
  }

  // Register form
  const registerForm = document.getElementById('register-form');
  if (registerForm) {
    registerForm.addEventListener('submit', handleRegister);
  }

  // Password toggle visibility
  document.querySelectorAll('.input-action[data-toggle-pass]').forEach(btn => {
    btn.addEventListener('click', () => {
      const input = btn.closest('.input-wrapper').querySelector('input');
      const isPass = input.type === 'password';
      input.type = isPass ? 'text' : 'password';
      btn.querySelector('i').className = isPass ? 'ri-eye-off-line' : 'ri-eye-line';
    });
  });

  // Password strength meter
  const registerPass = document.getElementById('register-password');
  if (registerPass) {
    registerPass.addEventListener('input', updatePasswordStrength);
  }

  // If already logged in, redirect
  if (Auth.isLoggedIn()) {
    window.location.href = 'dashboard.html';
  }
}

function switchTab(tab) {
  document.querySelectorAll('.auth-tab').forEach(t => t.classList.toggle('active', t.getAttribute('data-tab') === tab));
  document.querySelectorAll('.auth-form').forEach(f => f.classList.toggle('active', f.id === `${tab}-form-container`));
}

function handleLogin(e) {
  e.preventDefault();
  clearErrors('login');

  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;

  // Validate
  let valid = true;
  if (!email) { showError('login-email', 'Please enter your email'); valid = false; }
  if (!password) { showError('login-password', 'Please enter your password'); valid = false; }
  if (!valid) return;

  // Check user
  const users = Store.get('users', []);
  const user = users.find(u => u.email === email);

  if (!user) {
    showError('login-email', 'Email not found');
    return;
  }

  if (user.password !== btoa(password)) {
    showError('login-password', 'Incorrect password');
    return;
  }

  const btn = e.target.querySelector('[type=submit]');
  setLoading(btn, true);

  setTimeout(() => {
    Auth.setCurrentUser({ id: user.id, name: user.name, email: user.email, subject: user.subject, avatar: user.avatar || null });
    showToast({ type: 'success', title: 'Signed in successfully', message: `Welcome back, ${user.name}!` });
    setTimeout(() => { window.location.href = 'dashboard.html'; }, 800);
  }, 1000);
}

function handleRegister(e) {
  e.preventDefault();
  clearErrors('register');

  const name = document.getElementById('register-name').value.trim();
  const email = document.getElementById('register-email').value.trim();
  const phone = document.getElementById('register-phone').value.trim();
  const password = document.getElementById('register-password').value;
  const confirmPass = document.getElementById('register-confirm-password').value;

  let valid = true;
  if (!name || name.length < 3) { showError('register-name', 'Name must be at least 3 characters'); valid = false; }
  if (!email || !email.includes('@')) { showError('register-email', 'Invalid email address'); valid = false; }
  if (!password || password.length < 6) { showError('register-password', 'Password must be at least 6 characters'); valid = false; }
  if (password !== confirmPass) { showError('register-confirm-password', 'Passwords do not match'); valid = false; }
  if (!selectedSubject) {
    showToast({ type: 'warning', message: 'Please select a subject you teach' });
    valid = false;
  }
  if (!valid) return;

  const users = Store.get('users', []);
  if (users.find(u => u.email === email)) {
    showError('register-email', 'Email already in use');
    return;
  }

  const btn = e.target.querySelector('[type=submit]');
  setLoading(btn, true);

  setTimeout(() => {
    const newUser = {
      id: generateId(),
      name,
      email,
      phone,
      subject: selectedSubject,
      password: btoa(password),
      avatar: null,
      createdAt: new Date().toISOString()
    };
    users.push(newUser);
    Store.set('users', users);
    Auth.setCurrentUser({ id: newUser.id, name: newUser.name, email: newUser.email, subject: newUser.subject, avatar: null });

    showToast({ type: 'success', title: 'Account created!', message: `Welcome to QUIZM, ${name}!` });
    setTimeout(() => { window.location.href = 'dashboard.html'; }, 800);
  }, 1200);
}

function showError(fieldId, msg) {
  const field = document.getElementById(fieldId);
  if (!field) return;
  field.classList.add('error');
  field.style.borderColor = 'var(--error)';
  const existing = field.closest('.form-group')?.querySelector('.form-error');
  if (existing) existing.remove();
  const errEl = document.createElement('div');
  errEl.className = 'form-error';
  errEl.innerHTML = `<i class="ri-error-warning-line"></i> ${msg}`;
  field.closest('.form-group')?.appendChild(errEl);
}

function clearErrors(prefix) {
  document.querySelectorAll('.form-error').forEach(e => e.remove());
  document.querySelectorAll('.form-input').forEach(i => {
    i.style.borderColor = '';
    i.classList.remove('error');
  });
}

function setLoading(btn, loading) {
  if (!btn) return;
  if (loading) {
    btn.dataset.originalText = btn.innerHTML;
    btn.innerHTML = '<span class="spinner" style="width:16px;height:16px;border-width:2px"></span> Processing...';
    btn.disabled = true;
  } else {
    btn.innerHTML = btn.dataset.originalText || '';
    btn.disabled = false;
  }
}

function updatePasswordStrength() {
  const val = document.getElementById('register-password').value;
  const bars = document.querySelectorAll('.strength-bar');
  const text = document.getElementById('strength-text');

  let strength = 0;
  if (val.length >= 6) strength++;
  if (val.match(/[A-Z]/)) strength++;
  if (val.match(/[0-9]/)) strength++;
  if (val.match(/[^A-Za-z0-9]/)) strength++;

  const levels = ['', 'weak', 'fair', 'fair', 'strong'];
  const labels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  const colors = ['', 'var(--error)', 'var(--warning)', 'var(--warning)', 'var(--success)'];

  bars.forEach((bar, i) => {
    bar.classList.toggle('filled', i < strength);
    if (i < strength) bar.classList.add(levels[strength]);
    else bar.className = 'strength-bar';
  });

  if (text) {
    text.textContent = val ? labels[strength] : '';
    text.style.color = colors[strength];
  }
}

document.addEventListener('DOMContentLoaded', initAuth);
