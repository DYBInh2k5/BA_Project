// ===== 12. POS SHIFTS & Z-REPORT MODULE =====
async function loadShifts() {
  try {
    const [curRes, listRes] = await Promise.all([api('/shifts/current'), api('/shifts')]);
    const current = curRes.data.shift;
    const panel = document.getElementById('current-shift-panel');

    if (!current) {
      panel.innerHTML = `
        <div class="panel-head"><h3>Ca làm việc hiện tại: <span class="pill warning">Chưa mở ca</span></h3></div>
        <form id="open-shift-form" class="grid-form">
          <label>Tên quầy thu ngân <input id="sh-reg" value="Quầy Thu Ngân #1" required /></label>
          <label>Tiền mặt đầu ca (VNĐ) <input id="sh-open-cash" type="number" value="2000000" min="0" required /></label>
          <label>Ghi chú mở ca <input id="sh-notes" placeholder="VD: Ca sáng" /></label>
          <div class="form-actions"><button type="submit" class="btn primary">Mở ca làm việc</button></div>
        </form>
      `;
      document.getElementById('open-shift-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await api('/shifts/open', {
            method: 'POST',
            body: JSON.stringify({
              registerName: document.getElementById('sh-reg').value,
              openingCash: Number(document.getElementById('sh-open-cash').value),
              notes: document.getElementById('sh-notes').value
            })
          });
          showToast('Đã mở ca làm việc mới');
          loadShifts();
        } catch (err) { showToast(err.message, true); }
      });
    } else {
      panel.innerHTML = `
        <div class="panel-head">
          <h3>Ca đang hoạt động: <strong>${esc(current.shiftNumber)}</strong> (${esc(current.registerName)})</h3>
          <span class="pill success">Đang mở • Thu ngân: ${esc(current.cashierName)}</span>
        </div>
        <div class="stats-grid">
          <div class="stat-card"><div class="label">Quỹ đầu ca</div><div class="value">${fmt(current.openingCash)}</div></div>
          <div class="stat-card"><div class="label">Doanh thu tiền mặt</div><div class="value" style="color:var(--success)">${fmt(current.cashSales)}</div></div>
          <div class="stat-card"><div class="label">Thẻ / Stripe / CK / Ví</div><div class="value">${fmt(current.cardSales + current.transferSales + current.ewalletSales)}</div></div>
          <div class="stat-card"><div class="label">Tiền mặt kỳ vọng trong két</div><div class="value" style="color:var(--primary)">${fmt(current.expectedCash)}</div><div class="sub">${current.orderCount} đơn hàng trong ca</div></div>
        </div>
        <form id="close-shift-form" class="grid-form">
          <label>Tiền mặt thực đếm cuối ca (VNĐ) <input id="sh-actual-cash" type="number" value="${current.expectedCash}" min="0" required /></label>
          <label>Ghi chú đóng ca <input id="sh-close-notes" placeholder="Kiểm quỹ cuối ca" /></label>
          <div class="form-actions"><button type="submit" class="btn danger">Đóng ca &amp; Chốt Z-Report</button></div>
        </form>
      `;
      document.getElementById('close-shift-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await api(`/shifts/${current._id}/close`, {
            method: 'POST',
            body: JSON.stringify({
              actualCash: Number(document.getElementById('sh-actual-cash').value),
              notes: document.getElementById('sh-close-notes').value
            })
          });
          showToast('Đã đóng ca và lưu Z-Report');
          loadShifts();
        } catch (err) { showToast(err.message, true); }
      });
    }

    const shifts = listRes.data.shifts || [];
    document.getElementById('shifts-table').innerHTML = shifts.length
      ? `<table><tr><th>Mã Ca</th><th>Thu ngân</th><th>Mở ca</th><th>Đầu ca</th><th>Tổng bán</th><th>Kỳ vọng</th><th>Thực đếm</th><th>Chênh lệch</th><th>Trạng thái</th></tr>${shifts
          .map((s) => `<tr>
            <td><strong>${esc(s.shiftNumber)}</strong></td>
            <td>${esc(s.cashierName)}</td>
            <td>${fmtDate(s.openedAt)}</td>
            <td>${fmt(s.openingCash)}</td>
            <td>${fmt(s.totalSales)}</td>
            <td>${fmt(s.expectedCash)}</td>
            <td>${s.actualCash !== undefined ? fmt(s.actualCash) : '-'}</td>
            <td><span class="pill ${s.variance === 0 ? 'success' : 'warning'}">${fmt(s.variance)}</span></td>
            <td><span class="pill ${s.status === 'open' ? 'info' : 'success'}">${s.status}</span></td>
          </tr>`)
          .join('')}</table>`
      : '<p class="muted-sm">Chưa có lịch sử ca làm việc.</p>';
  } catch (err) {
    showToast(err.message, true);
  }
}

// ===== 13. PURCHASE ORDERS (PROCURE-TO-PAY) =====
async function loadPurchaseOrders() {
  try {
    const status = document.getElementById('po-status-filter').value;
    const res = await api(`/purchase-orders${status ? `?status=${status}` : ''}`);
    const list = res.data.purchaseOrders || [];
    document.getElementById('po-table').innerHTML = list.length
      ? `<table><tr><th>Mã PO</th><th>Nhà cung cấp</th><th>Số mặt hàng</th><th>Tổng tiền</th><th>Trạng thái</th><th>Thanh toán</th><th>Thao tác</th></tr>${list
          .map((po) => `<tr>
            <td><strong>${esc(po.poNumber)}</strong></td>
            <td>${esc(po.supplierName)}</td>
            <td>${(po.items || []).length} SKU</td>
            <td>${fmt(po.totalAmount)}</td>
            <td><span class="pill ${po.status === 'received' ? 'success' : po.status === 'cancelled' ? 'danger' : 'warning'}">${esc(po.status)}</span></td>
            <td><span class="pill ${po.paymentStatus === 'paid' ? 'success' : 'warning'}">${esc(po.paymentStatus)}</span></td>
            <td>
              ${po.status === 'ordered' ? `<button class="btn primary sm" data-recv-po="${po._id}">Nhận hàng vào kho</button>` : ''}
              ${po.paymentStatus === 'unpaid' ? `<button class="btn outline sm" data-pay-po="${po._id}">Thanh toán NCC</button>` : ''}
            </td>
          </tr>`)
          .join('')}</table>`
      : '<p class="muted-sm">Chưa có đơn nhập hàng nào.</p>';

    document.querySelectorAll('[data-recv-po]').forEach((b) =>
      b.addEventListener('click', async () => {
        try {
          const r = await api(`/purchase-orders/${b.dataset.recvPo}/receive`, { method: 'POST', body: JSON.stringify({}) });
          showToast(r.message);
          loadPurchaseOrders();
          loadProducts();
        } catch (err) { showToast(err.message, true); }
      })
    );
    document.querySelectorAll('[data-pay-po]').forEach((b) =>
      b.addEventListener('click', async () => {
        try {
          await api(`/purchase-orders/${b.dataset.payPo}/pay`, { method: 'PUT', body: JSON.stringify({}) });
          showToast('Đã thanh toán công nợ NCC');
          loadPurchaseOrders();
        } catch (err) { showToast(err.message, true); }
      })
    );
  } catch (err) { showToast(err.message, true); }
}
document.getElementById('po-status-filter').addEventListener('change', loadPurchaseOrders);

document.getElementById('btn-open-po-modal').addEventListener('click', async () => {
  await Promise.all([loadSuppliers(), loadProducts()]);
  if (!state.suppliers.length || !state.products.length) {
    return showToast('Cần có ít nhất 1 Nhà cung cấp và 1 Sản phẩm', true);
  }
  openModal('Tạo Đơn đặt hàng Nhà cung cấp (PO)', `
    <form id="po-modal-form" class="grid-form">
      <label style="grid-column:1/-1;">Nhà cung cấp
        <select id="mpo-sup" required>${state.suppliers.map((s) => `<option value="${s._id}">${esc(s.code)} - ${esc(s.name)}</option>`).join('')}</select>
      </label>
      <label>Sản phẩm nhập
        <select id="mpo-prod" required>${state.products.map((p) => `<option value="${p._id}" data-cost="${p.costPrice}">${esc(p.code)} - ${esc(p.name)}</option>`).join('')}</select>
      </label>
      <label>Số lượng nhập <input id="mpo-qty" type="number" value="20" min="1" required /></label>
      <label>Đơn giá nhập (VNĐ) <input id="mpo-cost" type="number" value="${state.products[0]?.costPrice || 10000}" min="0" required /></label>
      <label>Ghi chú <input id="mpo-notes" placeholder="VD: Nhập bổ sung tồn kho" /></label>
      <div class="form-actions"><button type="submit" class="btn primary">Tạo đơn đặt hàng</button></div>
    </form>
  `);
  document.getElementById('mpo-prod').addEventListener('change', (e) => {
    const opt = e.target.selectedOptions[0];
    if (opt) document.getElementById('mpo-cost').value = opt.dataset.cost || 0;
  });
  document.getElementById('po-modal-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/purchase-orders', {
        method: 'POST',
        body: JSON.stringify({
          supplierId: document.getElementById('mpo-sup').value,
          items: [{
            product: document.getElementById('mpo-prod').value,
            quantity: Number(document.getElementById('mpo-qty').value),
            unitCost: Number(document.getElementById('mpo-cost').value)
          }],
          notes: document.getElementById('mpo-notes').value
        })
      });
      closeModal();
      showToast('Đã tạo đơn đặt hàng PO');
      loadPurchaseOrders();
    } catch (err) { showToast(err.message, true); }
  });
});

// ===== 14. FINANCE, EXPENSES & P&L STATEMENT =====
async function loadFinance() {
  try {
    const [pnlRes, expRes] = await Promise.all([api('/reports/pnl'), api('/expenses?limit=50')]);
    const p = pnlRes.data;
    document.getElementById('pnl-kpis').innerHTML = `
      <div class="stat-card"><div class="label">Doanh thu thuần (30 ngày)</div><div class="value">${fmt(p.netRevenue)}</div><div class="sub">${p.orderCount} đơn hoàn thành</div></div>
      <div class="stat-card"><div class="label">Giá vốn hàng bán (COGS)</div><div class="value">${fmt(p.cogs)}</div><div class="sub">Lợi nhuận gộp: ${fmt(p.grossProfit)} (${p.grossMarginPct}%)</div></div>
      <div class="stat-card"><div class="label">Chi phí vận hành (OPEX)</div><div class="value" style="color:var(--warning)">${fmt(p.operatingExpenses)}</div><div class="sub">${p.expenseCount} phiếu chi</div></div>
      <div class="stat-card"><div class="label">Lợi nhuận ròng (Net Profit)</div><div class="value" style="color:${p.netProfit >= 0 ? 'var(--success)' : 'var(--danger)'}">${fmt(p.netProfit)}</div><div class="sub">Biên lợi nhuận ròng: ${p.netMarginPct}%</div></div>
    `;

    document.getElementById('pnl-breakdown').innerHTML = `
      <table>
        <tr><th>Chỉ tiêu tài chính</th><th>Giá trị</th><th>Ghi chú</th></tr>
        <tr><td>1. Tổng tiền hàng (Gross Sales)</td><td><strong>${fmt(p.grossSales)}</strong></td><td>Chưa bao gồm VAT</td></tr>
        <tr><td>2. Giảm giá &amp; Khuyến mãi</td><td>-${fmt(p.totalDiscounts)}</td><td>Chiết khấu đơn hàng</td></tr>
        <tr><td>3. Thuế VAT thu hộ</td><td>${fmt(p.totalTax)}</td><td>Thuế GTGT</td></tr>
        <tr><td>4. Giá vốn hàng bán (COGS)</td><td>-${fmt(p.cogs)}</td><td>Tính theo giá vốn bình quân</td></tr>
        <tr><td>5. Lợi nhuận gộp (Gross Profit)</td><td><strong>${fmt(p.grossProfit)}</strong></td><td>Tỷ suất lãi gộp: ${p.grossMarginPct}%</td></tr>
        <tr><td>6. Chi phí vận hành (OPEX)</td><td>-${fmt(p.operatingExpenses)}</td><td>Mặt bằng, điện nước, nhân sự, vật tư</td></tr>
        <tr><td><strong>7. Lợi nhuận ròng (Net Profit)</strong></td><td><strong style="color:${p.netProfit >= 0 ? 'var(--success)' : 'var(--danger)'}">${fmt(p.netProfit)}</strong></td><td>Biên ròng: ${p.netMarginPct}%</td></tr>
      </table>
    `;

    const exps = expRes.data.expenses || [];
    document.getElementById('expenses-table').innerHTML = exps.length
      ? `<table><tr><th>Mã phiếu</th><th>Ngày chi</th><th>Nội dung chi</th><th>Danh mục</th><th>Phương thức</th><th>Số tiền</th><th>Người lập</th></tr>${exps
          .map((e) => `<tr><td><strong>${esc(e.voucherNumber)}</strong></td><td>${fmtDate(e.expenseDate)}</td><td>${esc(e.title)}</td><td><span class="pill info">${esc(e.category)}</span></td><td>${esc(e.paymentMethod)}</td><td style="color:var(--danger)">-${fmt(e.amount)}</td><td>${esc(e.createdByName)}</td></tr>`)
          .join('')}</table>`
      : '<p class="muted-sm">Chưa có phiếu chi nào.</p>';
  } catch (err) { showToast(err.message, true); }
}

document.getElementById('btn-open-expense-modal').addEventListener('click', () => {
  openModal('Lập Phiếu chi Vận hành', `
    <form id="exp-modal-form" class="grid-form">
      <label style="grid-column:1/-1;">Nội dung chi phí <input id="mexp-title" required placeholder="VD: Thanh toán tiền điện tháng 12" /></label>
      <label>Danh mục
        <select id="mexp-cat">
          <option value="rent">Mặt bằng</option>
          <option value="utilities">Điện nước / Internet</option>
          <option value="payroll">Lương nhân viên</option>
          <option value="marketing">Marketing</option>
          <option value="logistics">Vận chuyển</option>
          <option value="supplies">Vật tư / Bao bì</option>
          <option value="other">Khác</option>
        </select>
      </label>
      <label>Số tiền (VNĐ) <input id="mexp-amt" type="number" min="1000" required /></label>
      <label>Hình thức chi
        <select id="mexp-pay"><option value="transfer">Chuyển khoản</option><option value="cash">Tiền mặt</option><option value="card">Thẻ</option></select>
      </label>
      <label>Ghi chú <input id="mexp-notes" /></label>
      <div class="form-actions"><button type="submit" class="btn primary">Lưu phiếu chi</button></div>
    </form>
  `);
  document.getElementById('exp-modal-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/expenses', {
        method: 'POST',
        body: JSON.stringify({
          title: document.getElementById('mexp-title').value,
          category: document.getElementById('mexp-cat').value,
          amount: Number(document.getElementById('mexp-amt').value),
          paymentMethod: document.getElementById('mexp-pay').value,
          notes: document.getElementById('mexp-notes').value
        })
      });
      closeModal();
      showToast('Đã lập phiếu chi mới');
      loadFinance();
    } catch (err) { showToast(err.message, true); }
  });
});

// ===== 15. STORE SETTINGS =====
async function loadSettings() {
  try {
    const res = await api('/settings');
    const s = res.data.settings || {};
    document.getElementById('set-name').value = s.storeName || '';
    document.getElementById('set-tax').value = s.taxCode || '';
    document.getElementById('set-phone').value = s.phone || '';
    document.getElementById('set-email').value = s.email || '';
    document.getElementById('set-address').value = s.address || '';
    document.getElementById('set-vat').value = s.defaultTaxRate ?? 0.1;
    document.getElementById('set-earn').value = s.loyaltyEarnRate ?? 10000;
    document.getElementById('set-redeem').value = s.loyaltyRedeemValue ?? 1000;
    document.getElementById('set-low').value = s.lowStockThreshold ?? 10;
    document.getElementById('set-footer').value = s.receiptFooter || '';
  } catch (err) { showToast(err.message, true); }
}

document.getElementById('settings-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await api('/settings', {
      method: 'PUT',
      body: JSON.stringify({
        storeName: document.getElementById('set-name').value,
        taxCode: document.getElementById('set-tax').value,
        phone: document.getElementById('set-phone').value,
        email: document.getElementById('set-email').value,
        address: document.getElementById('set-address').value,
        defaultTaxRate: Number(document.getElementById('set-vat').value),
        loyaltyEarnRate: Number(document.getElementById('set-earn').value),
        loyaltyRedeemValue: Number(document.getElementById('set-redeem').value),
        lowStockThreshold: Number(document.getElementById('set-low').value),
        receiptFooter: document.getElementById('set-footer').value
      })
    });
    showToast('Đã lưu cấu hình cửa hàng');
  } catch (err) { showToast(err.message, true); }
});
