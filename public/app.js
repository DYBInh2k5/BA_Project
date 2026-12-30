const state = {
  token: localStorage.getItem('sms_token') || '',
  user: JSON.parse(localStorage.getItem('sms_user') || 'null'),
  products: [],
  customers: [],
  suppliers: [],
  promotions: [],
  cart: [],
  appliedPromo: null
};

const fmt = (n) => new Intl.NumberFormat('vi-VN').format(Math.round(n || 0)) + ' ₫';
const fmtDate = (d) => (d ? new Date(d).toLocaleString('vi-VN') : '-');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function showToast(msg, isError = false) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.style.background = isError ? 'var(--danger)' : 'var(--primary)';
  el.classList.remove('hidden');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => el.classList.add('hidden'), 3500);
}

async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  const res = await fetch(`/api${path}`, { ...options, headers });
  const data = await res.json();
  if (!res.ok) {
    if (res.status === 401 && state.token && !path.startsWith('/auth/')) {
      logout();
    }
    throw new Error(data.message || 'Lỗi yêu cầu');
  }
  return data;
}

function openModal(title, html) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = html;
  document.getElementById('modal-backdrop').classList.remove('hidden');
}

function closeModal() {
  document.getElementById('modal-backdrop').classList.add('hidden');
  document.getElementById('modal-body').innerHTML = '';
}

document.getElementById('modal-close').addEventListener('click', closeModal);
document.getElementById('modal-backdrop').addEventListener('click', (e) => {
  if (e.target.id === 'modal-backdrop') closeModal();
});

// Theme toggle
if (localStorage.getItem('sms_theme') === 'light') {
  document.body.classList.add('light');
}
document.getElementById('theme-toggle').addEventListener('click', () => {
  document.body.classList.toggle('light');
  localStorage.setItem('sms_theme', document.body.classList.contains('light') ? 'light' : 'dark');
});

// Auth Tabs
document.getElementById('tab-login').addEventListener('click', () => {
  document.getElementById('tab-login').classList.add('active');
  document.getElementById('tab-register').classList.remove('active');
  document.getElementById('login-form').classList.remove('hidden');
  document.getElementById('register-form').classList.add('hidden');
});

document.getElementById('tab-register').addEventListener('click', () => {
  document.getElementById('tab-register').classList.add('active');
  document.getElementById('tab-login').classList.remove('active');
  document.getElementById('register-form').classList.remove('hidden');
  document.getElementById('login-form').classList.add('hidden');
});

document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const data = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        username: document.getElementById('login-username').value,
        password: document.getElementById('login-password').value
      })
    });
    state.token = data.data.token;
    state.user = data.data.user;
    localStorage.setItem('sms_token', state.token);
    localStorage.setItem('sms_user', JSON.stringify(state.user));
    enterApp();
  } catch (err) {
    document.getElementById('auth-msg').textContent = err.message;
  }
});

document.getElementById('register-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const data = await api('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        fullName: document.getElementById('reg-fullname').value,
        username: document.getElementById('reg-username').value,
        email: document.getElementById('reg-email').value,
        password: document.getElementById('reg-password').value,
        role: 'admin'
      })
    });
    state.token = data.data.token;
    state.user = data.data.user;
    localStorage.setItem('sms_token', state.token);
    localStorage.setItem('sms_user', JSON.stringify(state.user));
    enterApp();
  } catch (err) {
    document.getElementById('auth-msg').textContent = err.message;
  }
});

function logout() {
  localStorage.removeItem('sms_token');
  localStorage.removeItem('sms_user');
  state.token = '';
  state.user = null;
  document.getElementById('app-screen').classList.add('hidden');
  document.getElementById('auth-screen').classList.remove('hidden');
}
document.getElementById('logout-btn').addEventListener('click', logout);

// Navigation
function switchView(view) {
  document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.view === view));
  document.querySelectorAll('.view').forEach((v) => v.classList.add('hidden'));
  document.getElementById(`view-${view}`).classList.remove('hidden');
  const activeBtn = document.querySelector(`.nav-btn[data-view="${view}"]`);
  if (activeBtn) document.getElementById('view-title').textContent = activeBtn.textContent;
  loadView(view);
}

document.querySelectorAll('.nav-btn').forEach((btn) => {
  btn.addEventListener('click', () => switchView(btn.dataset.view));
});

document.getElementById('alert-bell-btn').addEventListener('click', () => switchView('inventory'));

document.getElementById('seed-btn').addEventListener('click', async () => {
  try {
    const res = await api('/seed', { method: 'POST', body: JSON.stringify({ force: true }) });
    showToast(res.message);
    await Promise.all([loadProducts(), loadCustomers()]);
    loadDashboard();
  } catch (err) {
    showToast(err.message, true);
  }
});

async function enterApp() {
  document.getElementById('auth-screen').classList.add('hidden');
  document.getElementById('app-screen').classList.remove('hidden');
  document.getElementById('user-info').innerHTML = `<strong>${esc(state.user?.fullName)}</strong><br/>Vai trò: <span class="pill info">${esc(state.user?.role)}</span>`;
  checkHealth();
  await Promise.all([loadProducts(), loadCustomers()]);
  switchView('dashboard');
}

async function checkHealth() {
  try {
    const h = await api('/health');
    const badge = document.getElementById('health-badge');
    badge.textContent = `API: ${h.status}`;
    badge.classList.add('ok');
  } catch {
    document.getElementById('health-badge').textContent = 'Offline';
  }
}

async function loadView(view) {
  if (view === 'dashboard') await loadDashboard();
  if (view === 'pos') { await loadProducts(); renderPOS(); }
  if (view === 'orders') await loadOrders();
  if (view === 'products') await loadProducts();
  if (view === 'inventory') await loadInventory();
  if (view === 'suppliers') await loadSuppliers();
  if (view === 'customers') await loadCustomers();
  if (view === 'promotions') await loadPromotions();
  if (view === 'reports') initReports();
  if (view === 'users') await loadUsers();
  if (view === 'audit') await loadAuditLogs();
}

function renderBarChart(containerId, items) {
  const el = document.getElementById(containerId);
  if (!items.length) {
    el.innerHTML = '<p class="muted-sm">Chưa có dữ liệu doanh thu trong khoảng thời gian này.</p>';
    return;
  }
  const max = Math.max(...items.map((i) => i.totalRevenue), 1);
  const w = 440;
  const h = 170;
  const barW = Math.max(20, Math.min(44, Math.floor((w - 40) / items.length) - 8));
  const bars = items
    .map((item, idx) => {
      const barH = Math.max(6, Math.round((item.totalRevenue / max) * 120));
      const x = 24 + idx * (barW + 12);
      const y = 135 - barH;
      return `
        <rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="4" fill="#3b82f6"></rect>
        <text x="${x + barW / 2}" y="152" text-anchor="middle" fill="#94a3b8" font-size="10">${esc(String(item._id).slice(5))}</text>
      `;
    })
    .join('');
  el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="100%" height="180">${bars}</svg>`;
}

function renderPaymentChart(containerId, breakdown) {
  const el = document.getElementById(containerId);
  if (!breakdown.length) {
    el.innerHTML = '<p class="muted-sm">Chưa có giao dịch thanh toán.</p>';
    return;
  }
  const total = breakdown.reduce((s, b) => s + b.revenue, 0) || 1;
  const colors = { cash: '#10b981', card: '#3b82f6', transfer: '#f59e0b', ewallet: '#a855f7', mixed: '#ec4899' };
  const labels = { cash: 'Tiền mặt', card: 'Thẻ', transfer: 'Chuyển khoản', ewallet: 'Ví điện tử', mixed: 'Kết hợp' };
  el.innerHTML = `<div style="width:100%;display:flex;flex-direction:column;gap:.65rem;">${breakdown
    .map((b) => {
      const pct = Math.round((b.revenue / total) * 100);
      return `<div>
        <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;">
          <span>${labels[b._id] || b._id} (${b.count} đơn)</span>
          <strong>${fmt(b.revenue)} (${pct}%)</strong>
        </div>
        <div style="height:8px;background:var(--bg);border-radius:99px;overflow:hidden;">
          <div style="width:${pct}%;height:100%;background:${colors[b._id] || '#3b82f6'};"></div>
        </div>
      </div>`;
    })
    .join('')}</div>`;
}

async function loadDashboard() {
  try {
    const end = new Date();
    const start = new Date(end.getTime() - 7 * 86400000);
    const sStr = start.toISOString().slice(0, 10);
    const eStr = new Date(end.getTime() + 86400000).toISOString().slice(0, 10);

    const [val, alerts, sales, ordersRes] = await Promise.all([
      api('/inventory/valuation'),
      api('/inventory/alerts'),
      api(`/reports/sales?startDate=${sStr}&endDate=${eStr}&groupBy=day`).catch(() => ({ data: { salesData: [], summary: {}, paymentBreakdown: [] } })),
      api('/orders?limit=5').catch(() => ({ data: { orders: [] } }))
    ]);

    const s = val.data.summary;
    const salesSum = sales.data.summary || { totalRevenue: 0, totalOrders: 0, averageOrderValue: 0 };
    document.getElementById('alert-count').textContent = alerts.data.summary.totalAlerts;

    document.getElementById('dashboard-kpis').innerHTML = `
      <div class="stat-card"><div class="label">Doanh thu 7 ngày</div><div class="value" style="color:var(--success)">${fmt(salesSum.totalRevenue)}</div><div class="sub">${salesSum.totalOrders || 0} đơn hoàn thành</div></div>
      <div class="stat-card"><div class="label">Giá trị đơn TB</div><div class="value">${fmt(salesSum.averageOrderValue)}</div><div class="sub">Trung bình mỗi hóa đơn</div></div>
      <div class="stat-card"><div class="label">Giá trị tồn kho (vốn)</div><div class="value">${fmt(s.totalCostValue)}</div><div class="sub">${s.productCount} SP • ${s.totalUnits} đơn vị</div></div>
      <div class="stat-card"><div class="label">Cảnh báo tồn kho</div><div class="value" style="color:var(--warning)">${alerts.data.summary.totalAlerts}</div><div class="sub">${alerts.data.summary.outOfStockCount} hết hàng • ${alerts.data.summary.lowStockCount} sắp hết</div></div>
    `;

    renderBarChart('chart-revenue', sales.data.salesData || []);
    renderPaymentChart('chart-payments', sales.data.paymentBreakdown || []);

    const recentOrders = ordersRes.data.orders || [];
    document.getElementById('dashboard-top-products').innerHTML = recentOrders.length
      ? `<table><tr><th>Mã ĐH</th><th>Thu ngân</th><th>Tổng</th><th>Trạng thái</th></tr>${recentOrders
          .map((o) => `<tr><td>${esc(o.orderNumber)}</td><td>${esc(o.cashierName)}</td><td>${fmt(o.totalAmount)}</td><td><span class="pill ${o.status === 'completed' ? 'success' : 'warning'}">${esc(o.status)}</span></td></tr>`)
          .join('')}</table>`
      : '<p class="muted-sm">Chưa có đơn hàng nào.</p>';

    const lowList = [...alerts.data.outOfStock, ...alerts.data.lowStock];
    document.getElementById('low-stock-list').innerHTML = lowList.length
      ? `<table><tr><th>Mã</th><th>Tên SP</th><th>Tồn</th><th>Mức tối thiểu</th></tr>${lowList
          .slice(0, 6)
          .map((p) => `<tr><td>${esc(p.code)}</td><td>${esc(p.name)}</td><td><span class="pill ${p.currentStock === 0 ? 'danger' : 'warning'}">${p.currentStock}</span></td><td>${p.minStockLevel}</td></tr>`)
          .join('')}</table>`
      : '<p class="muted-sm">Tất cả sản phẩm đều đủ định mức tồn kho.</p>';
  } catch (err) {
    showToast(err.message, true);
  }
}

if (state.token && state.user) {
  enterApp();
}
