const state = {
  token: localStorage.getItem('sms_token') || '',
  user: JSON.parse(localStorage.getItem('sms_user') || 'null'),
  products: [],
  customers: [],
  suppliers: [],
  promotions: [],
  posCategory: '',
  posTabs: [{ id: 1, name: 'Đơn #1', cart: [], promo: null, customerId: '' }],
  activeTabIdx: 0
};

const getActiveTab = () => state.posTabs[state.activeTabIdx];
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
  const isForm = options.body instanceof FormData;
  const headers = isForm ? { ...(options.headers || {}) } : { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  const res = await fetch(`/api${path}`, { ...options, headers });
  const data = await res.json();
  if (!res.ok) {
    if (res.status === 401 && state.token && !path.startsWith('/auth/')) logout();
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

if (localStorage.getItem('sms_theme') === 'dark') document.body.classList.add('dark');
document.getElementById('theme-toggle').addEventListener('click', () => {
  document.body.classList.toggle('dark');
  const isDark = document.body.classList.contains('dark');
  localStorage.setItem('sms_theme', isDark ? 'dark' : 'light');
  document.getElementById('theme-toggle').textContent = isDark ? 'Chế độ sáng' : 'Chế độ tối';
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'F2' && !document.getElementById('view-pos').classList.contains('hidden')) {
    e.preventDefault();
    document.getElementById('pos-search').focus();
  }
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

function switchView(view) {
  document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.view === view));
  document.querySelectorAll('.view').forEach((v) => v.classList.add('hidden'));
  document.getElementById(`view-${view}`).classList.remove('hidden');
  const activeBtn = document.querySelector(`.nav-btn[data-view="${view}"]`);
  if (activeBtn) {
    const group = activeBtn.dataset.group || 'Operations';
    const label = activeBtn.dataset.label || activeBtn.textContent.trim();
    document.getElementById('view-breadcrumb').innerHTML = `${esc(group)} / <strong>${esc(label)}</strong>`;
  }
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
  checkStripeConfig();
  await Promise.all([loadProducts(), loadCustomers()]);
  switchView('dashboard');
}

async function checkHealth() {
  try {
    const h = await api('/health');
    const badge = document.getElementById('health-badge');
    badge.innerHTML = `<span class="dot"></span> API: ${esc(h.status)}`;
    badge.classList.add('ok');
  } catch {
    document.getElementById('health-badge').innerHTML = '<span class="dot"></span> API: Offline';
  }
}

async function checkStripeConfig() {
  try {
    const res = await api('/payments/config');
    const b = document.getElementById('stripe-badge');
    b.textContent = `Stripe (${res.data.mode === 'live' ? 'Live' : 'Test'})`;
  } catch { /* ignore */ }
}

async function loadView(view) {
  if (view === 'dashboard') await loadDashboard();
  if (view === 'pos') { await loadProducts(); renderPOS(); }
  if (view === 'shifts') await loadShifts();
  if (view === 'orders') await loadOrders();
  if (view === 'purchase-orders') await loadPurchaseOrders();
  if (view === 'products') await loadProducts();
  if (view === 'inventory') await loadInventory();
  if (view === 'suppliers') await loadSuppliers();
  if (view === 'customers') await loadCustomers();
  if (view === 'promotions') await loadPromotions();
  if (view === 'finance') await loadFinance();
  if (view === 'reports') initReports();
  if (view === 'users') await loadUsers();
  if (view === 'settings') await loadSettings();
  if (view === 'audit') await loadAuditLogs();
}

function renderBarChart(containerId, items) {
  const el = document.getElementById(containerId);
  if (!items.length) {
    el.innerHTML = '<p class="muted-sm">Chưa có dữ liệu doanh thu trong 7 ngày qua.</p>';
    return;
  }
  const max = Math.max(...items.map((i) => i.revenue ?? i.totalRevenue ?? 0), 1);
  const w = 460;
  const h = 180;
  const barW = Math.max(22, Math.min(44, Math.floor((w - 50) / items.length) - 12));
  const gridLines = [35, 70, 105, 140].map((y) => `<line x1="16" y1="${y}" x2="${w - 16}" y2="${y}" stroke="#e2e8f0" stroke-width="1" />`).join('');
  const bars = items
    .map((item, idx) => {
      const val = item.revenue ?? item.totalRevenue ?? 0;
      const barH = Math.max(6, Math.round((val / max) * 105));
      const x = 28 + idx * (barW + 14);
      const y = 140 - barH;
      return `
        <g>
          <title>${esc(item._id)}: ${fmt(val)}</title>
          <rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="4" fill="#2563eb"></rect>
          <text x="${x + barW / 2}" y="${y - 6}" text-anchor="middle" fill="#64748b" font-size="10">${Math.round(val / 1000)}k</text>
          <text x="${x + barW / 2}" y="160" text-anchor="middle" fill="#64748b" font-size="10">${esc(String(item._id).slice(5))}</text>
        </g>`;
    })
    .join('');
  el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="100%" height="185">${gridLines}${bars}</svg>`;
}

function renderPaymentChart(containerId, breakdown) {
  const el = document.getElementById(containerId);
  if (!breakdown.length) {
    el.innerHTML = '<p class="muted-sm">Chưa có giao dịch thanh toán.</p>';
    return;
  }
  const total = breakdown.reduce((s, b) => s + b.revenue, 0) || 1;
  const colors = { cash: '#10b981', card: '#3b82f6', transfer: '#f59e0b', ewallet: '#a855f7', mixed: '#ec4899' };
  const labels = { cash: 'Tiền mặt', card: 'Thẻ / Stripe', transfer: 'Chuyển khoản', ewallet: 'Ví điện tử', mixed: 'Kết hợp' };
  el.innerHTML = `<div style="width:100%;display:flex;flex-direction:column;gap:.7rem;">${breakdown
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
    const end = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const start = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);

    const [dashRes, val, alerts, sales] = await Promise.all([
      api('/reports/dashboard').catch(() => ({ data: {} })),
      api('/inventory/valuation'),
      api('/inventory/alerts'),
      api(`/reports/sales?startDate=${start}&endDate=${end}&groupBy=day`).catch(() => ({ data: { salesData: [], paymentBreakdown: [] } }))
    ]);

    const d = dashRes.data || {};
    const s = val.data.summary;
    document.getElementById('alert-count').textContent = alerts.data.summary.totalAlerts;

    document.getElementById('dashboard-kpis').innerHTML = `
      <div class="stat-card"><div class="label">Doanh thu hôm nay</div><div class="value" style="color:var(--success)">${fmt(d.todaySales?.totalRevenue)}</div><div class="sub">${d.todaySales?.totalOrders || 0} đơn hoàn thành</div></div>
      <div class="stat-card"><div class="label">Doanh thu tháng này</div><div class="value">${fmt(d.monthSales?.totalRevenue)}</div><div class="sub">${d.monthSales?.totalOrders || 0} đơn trong tháng</div></div>
      <div class="stat-card"><div class="label">Giá trị tồn kho (vốn)</div><div class="value">${fmt(s.totalCostValue)}</div><div class="sub">${s.productCount} SKU • ${s.totalUnits} đơn vị</div></div>
      <div class="stat-card"><div class="label">Khách hàng &amp; VIP</div><div class="value">${d.customers?.total || 0}</div><div class="sub">${d.customers?.vip || 0} VIP (${d.customers?.vipPercentage || 0}%)</div></div>
    `;

    renderBarChart('chart-revenue', d.salesTrend?.length ? d.salesTrend : (sales.data.salesData || []));
    renderPaymentChart('chart-payments', sales.data.paymentBreakdown || []);

    const top = d.topProducts || [];
    document.getElementById('dashboard-top-products').innerHTML = top.length
      ? `<table><tr><th>Mã SP</th><th>Tên sản phẩm</th><th>SL bán</th><th>Doanh thu</th></tr>${top
          .map((p) => `<tr><td><strong>${esc(p._id)}</strong></td><td>${esc(p.name)}</td><td>${p.totalQty}</td><td style="color:var(--success)"><strong>${fmt(p.totalRevenue)}</strong></td></tr>`)
          .join('')}</table>`
      : '<p class="muted-sm">Chưa có dữ liệu sản phẩm bán chạy.</p>';

    const lowList = [...alerts.data.outOfStock, ...alerts.data.lowStock];
    document.getElementById('low-stock-list').innerHTML = lowList.length
      ? `<table><tr><th>Mã</th><th>Tên SP</th><th>Tồn</th><th>Tối thiểu</th></tr>${lowList
          .slice(0, 6)
          .map((p) => `<tr><td>${esc(p.code)}</td><td>${esc(p.name)}</td><td><span class="pill ${p.currentStock === 0 ? 'danger' : 'warning'}">${p.currentStock}</span></td><td>${p.minStockLevel}</td></tr>`)
          .join('')}</table>`
      : '<p class="muted-sm">Tất cả sản phẩm đều đủ định mức tồn kho.</p>';
  } catch (err) {
    showToast(err.message, true);
  }
}
