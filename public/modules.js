// ===== MULTI-TAB POS MODULE =====
function renderPosTabs() {
  const list = document.getElementById('pos-tabs-list');
  list.innerHTML = state.posTabs
    .map(
      (t, idx) => `<button class="pos-tab-btn ${idx === state.activeTabIdx ? 'active' : ''}" data-pos-tab="${idx}" type="button">
        ${esc(t.name)} (${t.cart.reduce((s, c) => s + c.quantity, 0)})
      </button>`
    )
    .join('');

  list.querySelectorAll('[data-pos-tab]').forEach((b) =>
    b.addEventListener('click', () => {
      state.activeTabIdx = Number(b.dataset.posTab);
      renderPosTabs();
      renderCart();
    })
  );
}

document.getElementById('pos-add-tab').addEventListener('click', () => {
  const nextId = state.posTabs.length + 1;
  state.posTabs.push({ id: nextId, name: `Đơn #${nextId}`, cart: [], promo: null, customerId: '' });
  state.activeTabIdx = state.posTabs.length - 1;
  renderPosTabs();
  renderCart();
});

document.querySelectorAll('#pos-cat-pills .cat-pill').forEach((pill) => {
  pill.addEventListener('click', () => {
    document.querySelectorAll('#pos-cat-pills .cat-pill').forEach((p) => p.classList.remove('active'));
    pill.classList.add('active');
    state.posCategory = pill.dataset.cat;
    renderPOS();
  });
});

function renderPOS() {
  const q = (document.getElementById('pos-search').value || '').toLowerCase();
  const cat = state.posCategory;
  const filtered = state.products.filter((p) => {
    const matchQ = !q || p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q) || (p.barcode || '').includes(q);
    const matchCat = !cat || p.category === cat;
    return matchQ && matchCat;
  });

  const box = document.getElementById('pos-products');
  box.innerHTML = filtered.length
    ? filtered
        .map((p) => {
          const imgUrl = p.primaryImage?.url || p.images?.[0]?.url;
          const thumb = imgUrl
            ? `<img class="tile-img" src="${esc(imgUrl)}" alt="${esc(p.name)}" />`
            : `<div class="tile-img">${esc(p.code)}</div>`;
          return `<div class="product-tile ${p.currentStock <= 0 ? 'disabled' : ''}" data-id="${p._id}">
            ${thumb}
            <div class="title">${esc(p.name)}</div>
            <div class="muted-sm">Tồn: ${p.currentStock} ${esc(p.unit)}</div>
            <div class="price">${fmt(p.sellingPrice)}</div>
          </div>`;
        })
        .join('')
    : '<p class="muted-sm">Không tìm thấy sản phẩm phù hợp.</p>';

  box.querySelectorAll('.product-tile:not(.disabled)').forEach((tile) => {
    tile.addEventListener('click', () => addToCart(tile.dataset.id));
  });
  renderPosTabs();
  renderCart();
}

document.getElementById('pos-search').addEventListener('input', renderPOS);

function addToCart(productId) {
  const prod = state.products.find((p) => p._id === productId);
  if (!prod || prod.currentStock <= 0) return;
  const tab = getActiveTab();
  const existing = tab.cart.find((c) => c.product === productId);
  if (existing) {
    if (existing.quantity >= prod.currentStock) return showToast('Đã đạt tối đa tồn kho!', true);
    existing.quantity += 1;
  } else {
    tab.cart.push({ product: prod._id, code: prod.code, name: prod.name, price: prod.sellingPrice, quantity: 1 });
  }
  renderPosTabs();
  renderCart();
}

function calcTabTotals(tab) {
  const subtotal = tab.cart.reduce((s, c) => s + c.price * c.quantity, 0);
  const vat = subtotal * 0.1;
  let discount = 0;
  if (tab.promo) {
    if (tab.promo.type === 'percentage') {
      discount = (subtotal * tab.promo.discountValue) / 100;
      if (tab.promo.maxDiscountAmount) discount = Math.min(discount, tab.promo.maxDiscountAmount);
    } else if (tab.promo.type === 'fixed_amount') {
      discount = tab.promo.discountValue;
    }
  }
  const grand = Math.max(0, subtotal - discount + vat);
  return { subtotal, vat, discount, grand };
}

function renderCart() {
  const tab = getActiveTab();
  const el = document.getElementById('pos-cart');
  document.getElementById('pos-customer').value = tab.customerId || '';
  document.getElementById('pos-promo').value = tab.promo?.code || '';
  document.getElementById('pos-promo-info').textContent = tab.promo ? `✓ Đã áp dụng: ${tab.promo.name}` : '';

  if (!tab.cart.length) {
    el.innerHTML = '<p class="muted-sm">Chưa có sản phẩm trong giỏ hàng.</p>';
    document.getElementById('pos-summary').innerHTML = '<div class="grand">Tổng thanh toán: 0 ₫</div>';
    return;
  }
  el.innerHTML = tab.cart
    .map(
      (c, idx) => `<div class="cart-item">
        <div><strong>${esc(c.name)}</strong><div class="muted-sm">${fmt(c.price)}</div></div>
        <div class="qty-ctrl">
          <button class="btn outline sm" data-dec="${idx}" type="button">-</button>
          <span>${c.quantity}</span>
          <button class="btn outline sm" data-inc="${idx}" type="button">+</button>
          <button class="btn outline sm" data-rm="${idx}" type="button">✕</button>
        </div>
      </div>`
    )
    .join('');

  el.querySelectorAll('[data-dec]').forEach((b) =>
    b.addEventListener('click', () => {
      const i = Number(b.dataset.dec);
      if (tab.cart[i].quantity > 1) tab.cart[i].quantity -= 1;
      else tab.cart.splice(i, 1);
      renderPosTabs();
      renderCart();
    })
  );
  el.querySelectorAll('[data-inc]').forEach((b) =>
    b.addEventListener('click', () => addToCart(tab.cart[Number(b.dataset.inc)].product))
  );
  el.querySelectorAll('[data-rm]').forEach((b) =>
    b.addEventListener('click', () => {
      tab.cart.splice(Number(b.dataset.rm), 1);
      renderPosTabs();
      renderCart();
    })
  );

  const { subtotal, vat, discount, grand } = calcTabTotals(tab);
  const cashRec = Number(document.getElementById('pos-cash-received').value || 0);
  const change = cashRec > grand ? cashRec - grand : 0;

  document.getElementById('pos-summary').innerHTML = `
    <div style="display:flex;justify-content:space-between;"><span>Tạm tính:</span><span>${fmt(subtotal)}</span></div>
    <div style="display:flex;justify-content:space-between;"><span>Thuế VAT (10%):</span><span>${fmt(vat)}</span></div>
    ${discount > 0 ? `<div style="display:flex;justify-content:space-between;color:var(--warning);"><span>Giảm giá:</span><span>-${fmt(discount)}</span></div>` : ''}
    <div class="grand" style="display:flex;justify-content:space-between;"><span>Tổng cộng:</span><span>${fmt(grand)}</span></div>
    ${cashRec > 0 ? `<div style="display:flex;justify-content:space-between;"><span>Tiền thối lại:</span><strong>${fmt(change)}</strong></div>` : ''}
  `;
}

document.getElementById('pos-customer').addEventListener('change', (e) => {
  getActiveTab().customerId = e.target.value;
});
document.getElementById('pos-cash-received').addEventListener('input', renderCart);
document.getElementById('pos-payment').addEventListener('change', (e) => {
  document.getElementById('cash-received-wrap').classList.toggle('hidden', e.target.value !== 'cash');
});

document.querySelectorAll('.quick-cash [data-cash]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const val = btn.dataset.cash;
    const { grand } = calcTabTotals(getActiveTab());
    document.getElementById('pos-cash-received').value = val === 'exact' ? Math.ceil(grand) : Number(val);
    renderCart();
  });
});

document.getElementById('pos-apply-promo').addEventListener('click', async () => {
  const tab = getActiveTab();
  const code = document.getElementById('pos-promo').value.trim().toUpperCase();
  if (!code) {
    tab.promo = null;
    return renderCart();
  }
  try {
    const res = await api('/promotions?limit=100');
    const found = (res.data.promotions || []).find((p) => p.code === code && p.isActive);
    if (!found) throw new Error('Mã khuyến mãi không tồn tại hoặc đã tắt');
    tab.promo = found;
    renderCart();
  } catch (err) {
    tab.promo = null;
    document.getElementById('pos-promo-info').textContent = err.message;
  }
});

document.getElementById('pos-checkout').addEventListener('click', async () => {
  const tab = getActiveTab();
  if (!tab.cart.length) return showToast('Giỏ hàng trống', true);
  const selectedMethod = document.getElementById('pos-payment').value;
  const orderPaymentMethod = selectedMethod === 'stripe' ? 'card' : selectedMethod;

  try {
    const orderRes = await api('/orders', {
      method: 'POST',
      body: JSON.stringify({
        items: tab.cart.map((c) => ({ product: c.product, quantity: c.quantity })),
        customer: tab.customerId || undefined,
        promotion: tab.promo?.code || document.getElementById('pos-promo').value.trim() || undefined,
        paymentMethod: orderPaymentMethod
      })
    });
    const orderId = orderRes.data.order._id;
    let paymentDetails = {};

    if (selectedMethod === 'stripe') {
      const stripeRes = await api('/payments/stripe/checkout', {
        method: 'POST',
        body: JSON.stringify({ orderId })
      });
      if (stripeRes.data.checkoutUrl) {
        window.open(stripeRes.data.checkoutUrl, '_blank');
      }
      paymentDetails = { cardTransactionId: stripeRes.data.paymentIntentId || stripeRes.data.sessionId };
      showToast(stripeRes.message);
    }

    const confirmRes = await api(`/orders/${orderId}/confirm`, {
      method: 'PUT',
      body: JSON.stringify({ paymentDetails })
    });
    const completedOrder = confirmRes.data.order;

    tab.cart = [];
    tab.promo = null;
    tab.customerId = '';
    document.getElementById('pos-cash-received').value = '';
    showToast('Thanh toán đơn hàng thành công!');
    await loadProducts();
    renderPOS();
    showReceiptModal(completedOrder);
  } catch (err) {
    showToast(err.message, true);
  }
});

function showReceiptModal(order) {
  const itemsHtml = (order.items || [])
    .map((i) => `<div class="receipt-row"><span>${esc(i.productName)} x${i.quantity}</span><span>${fmt(i.totalPrice)}</span></div>`)
    .join('');
  openModal('Hóa đơn bán hàng', `
    <div class="receipt">
      <h4>OMN RETAIL POS</h4>
      <div class="center">Số HĐ: ${esc(order.orderNumber)}</div>
      <div class="center">${fmtDate(order.createdAt)}</div>
      <hr/>
      <div>Thu ngân: ${esc(order.cashierName)}</div>
      <div>Thanh toán: ${esc(order.paymentMethod)}${order.paymentDetails?.cardTransactionId ? ` (${esc(order.paymentDetails.cardTransactionId)})` : ''}</div>
      <hr/>
      ${itemsHtml}
      <hr/>
      <div class="receipt-row"><span>Tạm tính:</span><span>${fmt(order.subtotal)}</span></div>
      <div class="receipt-row"><span>VAT:</span><span>${fmt(order.taxAmount)}</span></div>
      <div class="receipt-row"><span>Giảm giá:</span><span>-${fmt(order.discountAmount)}</span></div>
      <div class="receipt-row"><strong>TỔNG CỘNG:</strong><strong>${fmt(order.totalAmount)}</strong></div>
      <hr/>
      <div class="center">Cảm ơn quý khách &amp; Hẹn gặp lại!</div>
    </div>
    <div style="margin-top:1rem;display:flex;justify-content:flex-end;gap:.5rem;">
      <button id="btn-print-receipt" class="btn primary" type="button">In hóa đơn</button>
    </div>
  `);
  document.getElementById('btn-print-receipt').addEventListener('click', () => window.print());
}

// ===== ORDERS MODULE =====
async function loadOrders() {
  const status = document.getElementById('ord-status-filter').value;
  const pay = document.getElementById('ord-pay-filter').value;
  const qs = new URLSearchParams({ limit: '50', ...(status && { status }), ...(pay && { paymentMethod: pay }) });
  const res = await api(`/orders?${qs}`);
  const orders = res.data.orders || [];
  document.getElementById('orders-table').innerHTML = orders.length
    ? `<table><tr><th>Mã ĐH</th><th>Thời gian</th><th>Thu ngân</th><th>Tổng tiền</th><th>TT</th><th>Trạng thái</th><th>Thao tác</th></tr>${orders
        .map(
          (o) => `<tr>
            <td><strong>${esc(o.orderNumber)}</strong></td>
            <td>${fmtDate(o.createdAt)}</td>
            <td>${esc(o.cashierName)}</td>
            <td>${fmt(o.totalAmount)}</td>
            <td>${esc(o.paymentMethod)}</td>
            <td><span class="pill ${o.status === 'completed' ? 'success' : o.status === 'cancelled' || o.status === 'refunded' ? 'danger' : 'warning'}">${esc(o.status)}</span></td>
            <td>
              <button class="btn outline sm" data-print-ord="${o._id}">Hóa đơn</button>
              ${o.status === 'pending' ? `<button class="btn success sm" data-confirm-ord="${o._id}">Xác nhận</button>` : ''}
              ${o.status === 'completed' ? `<button class="btn danger sm" data-refund-ord="${o._id}">Hoàn tiền</button>` : ''}
            </td>
          </tr>`
        )
        .join('')}</table>`
    : '<p class="muted-sm">Chưa có đơn hàng nào.</p>';

  document.querySelectorAll('[data-print-ord]').forEach((b) =>
    b.addEventListener('click', () => {
      const ord = orders.find((o) => o._id === b.dataset.printOrd);
      if (ord) showReceiptModal(ord);
    })
  );
  document.querySelectorAll('[data-confirm-ord]').forEach((b) =>
    b.addEventListener('click', async () => {
      try {
        await api(`/orders/${b.dataset.confirmOrd}/confirm`, { method: 'PUT', body: JSON.stringify({}) });
        showToast('Đã xác nhận đơn hàng');
        loadOrders();
      } catch (err) { showToast(err.message, true); }
    })
  );
  document.querySelectorAll('[data-refund-ord]').forEach((b) =>
    b.addEventListener('click', async () => {
      try {
        await api(`/orders/${b.dataset.refundOrd}/refund`, { method: 'PUT', body: JSON.stringify({ reason: 'Khách yêu cầu hoàn tiền' }) });
        showToast('Đã hoàn tiền đơn hàng');
        loadOrders();
      } catch (err) { showToast(err.message, true); }
    })
  );
}
document.getElementById('ord-status-filter').addEventListener('change', loadOrders);
document.getElementById('ord-pay-filter').addEventListener('change', loadOrders);
document.getElementById('ord-refresh').addEventListener('click', loadOrders);

// ===== PRODUCTS MODULE (WITH IMAGE UPLOAD) =====
async function loadProducts() {
  const search = document.getElementById('prod-search')?.value || '';
  const category = document.getElementById('prod-cat-filter')?.value || '';
  const qs = new URLSearchParams({ limit: '100', ...(search && { search }), ...(category && { category }) });
  const res = await api(`/products?${qs}`);
  state.products = res.data.products || [];

  const tableEl = document.getElementById('products-table');
  if (tableEl) {
    tableEl.innerHTML = state.products.length
      ? `<table><tr><th>Ảnh</th><th>Mã</th><th>Tên sản phẩm</th><th>Danh mục</th><th>Giá vốn</th><th>Giá bán</th><th>Lãi (%)</th><th>Tồn kho</th><th>Thao tác</th></tr>${state.products
          .map((p) => {
            const imgUrl = p.primaryImage?.url || p.images?.[0]?.url;
            const imgHtml = imgUrl ? `<img class="thumb" src="${esc(imgUrl)}" alt="" />` : '<span class="pill">No img</span>';
            return `<tr>
              <td>${imgHtml}</td>
              <td><strong>${esc(p.code)}</strong></td>
              <td>${esc(p.name)}</td>
              <td>${esc(p.category)}</td>
              <td>${fmt(p.costPrice)}</td>
              <td>${fmt(p.sellingPrice)}</td>
              <td>${p.profitMargin || 0}%</td>
              <td><span class="pill ${p.currentStock === 0 ? 'danger' : p.currentStock <= p.minStockLevel ? 'warning' : 'success'}">${p.currentStock}</span></td>
              <td><button class="btn outline sm" data-edit-prod="${p._id}">Sửa / Ảnh</button></td>
            </tr>`;
          })
          .join('')}</table>`
      : '<p class="muted-sm">Chưa có sản phẩm nào.</p>';

    tableEl.querySelectorAll('[data-edit-prod]').forEach((b) =>
      b.addEventListener('click', () => {
        const p = state.products.find((x) => x._id === b.dataset.editProd);
        if (p) openProductModal(p);
      })
    );
  }
  const invSel = document.getElementById('inv-product');
  if (invSel) {
    invSel.innerHTML = state.products.map((p) => `<option value="${p._id}">${esc(p.code)} - ${esc(p.name)} (Tồn: ${p.currentStock})</option>`).join('');
  }
}

document.getElementById('prod-search').addEventListener('input', loadProducts);
document.getElementById('prod-cat-filter').addEventListener('change', loadProducts);
document.getElementById('btn-open-product-modal').addEventListener('click', () => openProductModal(null));

function openProductModal(prod) {
  openModal(prod ? `Cập nhật: ${prod.name}` : 'Thêm sản phẩm mới', `
    <form id="modal-product-form" class="grid-form">
      <label>Mã sản phẩm <input id="mp-code" value="${esc(prod?.code || '')}" ${prod ? 'readonly' : 'required'} placeholder="VD: BEV005" /></label>
      <label>Tên sản phẩm <input id="mp-name" value="${esc(prod?.name || '')}" required /></label>
      <label>Danh mục
        <select id="mp-cat">
          ${['beverage', 'food', 'electronics', 'clothing', 'books', 'health', 'other'].map((c) => `<option value="${c}" ${prod?.category === c ? 'selected' : ''}>${c}</option>`).join('')}
        </select>
      </label>
      <label>Đơn vị tính
        <select id="mp-unit">
          ${['piece', 'bottle', 'box', 'pack', 'kg', 'liter'].map((u) => `<option value="${u}" ${prod?.unit === u ? 'selected' : ''}>${u}</option>`).join('')}
        </select>
      </label>
      <label>Giá vốn <input type="number" id="mp-cost" value="${prod?.costPrice ?? 0}" min="0" required /></label>
      <label>Giá bán <input type="number" id="mp-price" value="${prod?.sellingPrice ?? 10000}" min="1" required /></label>
      <label>Tồn kho hiện tại <input type="number" id="mp-stock" value="${prod?.currentStock ?? 50}" min="0" /></label>
      <label>Tồn tối thiểu <input type="number" id="mp-min" value="${prod?.minStockLevel ?? 10}" min="0" /></label>
      <label style="grid-column:1/-1;">Upload hình ảnh sản phẩm <input type="file" id="mp-image" accept="image/*" /></label>
      <div class="form-actions"><button type="submit" class="btn primary">${prod ? 'Lưu thay đổi' : 'Tạo sản phẩm'}</button></div>
    </form>
  `);
  document.getElementById('modal-product-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      code: document.getElementById('mp-code').value,
      name: document.getElementById('mp-name').value,
      category: document.getElementById('mp-cat').value,
      unit: document.getElementById('mp-unit').value,
      costPrice: Number(document.getElementById('mp-cost').value),
      sellingPrice: Number(document.getElementById('mp-price').value),
      currentStock: Number(document.getElementById('mp-stock').value),
      minStockLevel: Number(document.getElementById('mp-min').value)
    };
    try {
      const saved = prod
        ? await api(`/products/${prod._id}`, { method: 'PUT', body: JSON.stringify(payload) })
        : await api('/products', { method: 'POST', body: JSON.stringify(payload) });

      const fileInput = document.getElementById('mp-image');
      if (fileInput.files?.length) {
        const fd = new FormData();
        fd.append('images', fileInput.files[0]);
        await api(`/products/${saved.data.product._id}/images`, { method: 'POST', body: fd });
      }
      closeModal();
      showToast(prod ? 'Đã cập nhật sản phẩm' : 'Đã thêm sản phẩm mới');
      loadProducts();
    } catch (err) { showToast(err.message, true); }
  });
}

// ===== INVENTORY MODULE =====
document.querySelectorAll('.sub-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.sub-tab').forEach((t) => t.classList.remove('active'));
    tab.classList.add('active');
    ['stock', 'action', 'movements'].forEach((k) => {
      document.getElementById(`inv-tab-${k}`).classList.toggle('hidden', tab.dataset.invtab !== k);
    });
  });
});

async function loadInventory() {
  await loadProducts();
  const search = document.getElementById('inv-search').value;
  const stockStatus = document.getElementById('inv-status-filter').value;
  const qs = new URLSearchParams({ limit: '100', ...(search && { search }), ...(stockStatus && { stockStatus }) });

  const [invRes, valRes, movRes] = await Promise.all([
    api(`/inventory?${qs}`),
    api('/inventory/valuation'),
    api('/inventory/movements?limit=40')
  ]);

  const vs = valRes.data.summary;
  document.getElementById('inv-valuation-cards').innerHTML = `
    <div class="stat-card"><div class="label">Tổng SKU đang bán</div><div class="value">${vs.productCount}</div></div>
    <div class="stat-card"><div class="label">Tổng số lượng tồn</div><div class="value">${vs.totalUnits}</div></div>
    <div class="stat-card"><div class="label">Tổng vốn tồn kho</div><div class="value">${fmt(vs.totalCostValue)}</div></div>
    <div class="stat-card"><div class="label">Lợi nhuận kỳ vọng</div><div class="value" style="color:var(--success)">${fmt(vs.potentialProfit)}</div></div>
  `;

  const items = invRes.data.items || [];
  document.getElementById('inventory-table').innerHTML = items.length
    ? `<table><tr><th>Mã</th><th>Tên SP</th><th>Tồn hiện tại</th><th>Đặt trước</th><th>Tối thiểu</th><th>Giá trị vốn</th></tr>${items
        .map((p) => `<tr><td>${esc(p.code)}</td><td>${esc(p.name)}</td><td><span class="pill ${p.currentStock === 0 ? 'danger' : p.currentStock <= p.minStockLevel ? 'warning' : 'success'}">${p.currentStock}</span></td><td>${p.reservedStock || 0}</td><td>${p.minStockLevel}</td><td>${fmt(p.currentStock * p.costPrice)}</td></tr>`)
        .join('')}</table>`
    : '<p class="muted-sm">Không có dữ liệu tồn kho.</p>';

  const movs = movRes.data.movements || [];
  document.getElementById('movements-table').innerHTML = movs.length
    ? `<table><tr><th>Thời gian</th><th>Mã SP</th><th>Nghiệp vụ</th><th>SL</th><th>Trước → Sau</th><th>Chứng từ / Lý do</th><th>Nhân viên</th></tr>${movs
        .map((m) => `<tr><td>${fmtDate(m.createdAt)}</td><td>${esc(m.productCode)}</td><td><span class="pill info">${esc(m.type)}</span></td><td>${m.quantity}</td><td>${m.previousStock} → ${m.newStock}</td><td>${esc(m.reference || m.reason || '-')}</td><td>${esc(m.performedByName)}</td></tr>`)
        .join('')}</table>`
    : '<p class="muted-sm">Chưa có biến động kho.</p>';
}
document.getElementById('inv-search').addEventListener('input', loadInventory);
document.getElementById('inv-status-filter').addEventListener('change', loadInventory);

document.getElementById('inventory-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const type = document.getElementById('inv-type').value;
  const productId = document.getElementById('inv-product').value;
  const qty = Number(document.getElementById('inv-qty').value);
  const unitCostVal = document.getElementById('inv-cost').value;
  const reference = document.getElementById('inv-ref').value;
  const reason = document.getElementById('inv-reason').value;
  try {
    if (type === 'in') {
      await api('/inventory/stock-in', { method: 'POST', body: JSON.stringify({ productId, quantity: qty, ...(unitCostVal && { unitCost: Number(unitCostVal) }), reference, notes: reason }) });
    } else if (type === 'out') {
      await api('/inventory/stock-out', { method: 'POST', body: JSON.stringify({ productId, quantity: qty, reference, reason }) });
    } else {
      await api('/inventory/adjustment', { method: 'POST', body: JSON.stringify({ productId, newQuantity: qty, type: 'stocktake', reason }) });
    }
    e.target.reset();
    showToast('Cập nhật kho thành công!');
    loadInventory();
  } catch (err) { showToast(err.message, true); }
});

// ===== SUPPLIERS MODULE =====
async function loadSuppliers() {
  const search = document.getElementById('sup-search').value;
  const res = await api(`/suppliers${search ? `?search=${encodeURIComponent(search)}` : ''}`);
  state.suppliers = res.data.suppliers || [];
  document.getElementById('suppliers-table').innerHTML = state.suppliers.length
    ? `<table><tr><th>Mã NCC</th><th>Tên nhà cung cấp</th><th>Liên hệ</th><th>SĐT</th><th>Thanh toán</th><th>Trạng thái</th></tr>${state.suppliers
        .map((s) => `<tr><td>${esc(s.code)}</td><td><strong>${esc(s.name)}</strong></td><td>${esc(s.contactPerson || '-')}</td><td>${esc(s.phone)}</td><td>${esc(s.paymentTerms)}</td><td><span class="pill ${s.isActive ? 'success' : 'danger'}">${s.isActive ? 'Hợp tác' : 'Ngừng'}</span></td></tr>`)
        .join('')}</table>`
    : '<p class="muted-sm">Chưa có nhà cung cấp nào.</p>';
}
document.getElementById('sup-search').addEventListener('input', loadSuppliers);
document.getElementById('btn-open-supplier-modal').addEventListener('click', () => {
  openModal('Thêm nhà cung cấp', `
    <form id="sup-modal-form" class="grid-form">
      <label>Mã NCC <input id="ms-code" placeholder="VD: SUP004" /></label>
      <label>Tên NCC <input id="ms-name" required /></label>
      <label>Người liên hệ <input id="ms-contact" /></label>
      <label>Số điện thoại <input id="ms-phone" required /></label>
      <label>Email <input type="email" id="ms-email" /></label>
      <label>Điều khoản TT <select id="ms-terms"><option value="cod">COD</option><option value="net15">Net 15</option><option value="net30">Net 30</option></select></label>
      <div class="form-actions"><button type="submit" class="btn primary">Lưu nhà cung cấp</button></div>
    </form>
  `);
  document.getElementById('sup-modal-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/suppliers', {
        method: 'POST',
        body: JSON.stringify({
          code: document.getElementById('ms-code').value || undefined,
          name: document.getElementById('ms-name').value,
          contactPerson: document.getElementById('ms-contact').value,
          phone: document.getElementById('ms-phone').value,
          email: document.getElementById('ms-email').value,
          paymentTerms: document.getElementById('ms-terms').value
        })
      });
      closeModal();
      showToast('Đã thêm nhà cung cấp');
      loadSuppliers();
    } catch (err) { showToast(err.message, true); }
  });
});

// ===== CUSTOMERS MODULE (WITH PURCHASE HISTORY DRAWER) =====
async function loadCustomers() {
  const search = document.getElementById('cust-search')?.value || '';
  const tier = document.getElementById('cust-tier-filter')?.value || '';
  const qs = new URLSearchParams({ limit: '100', ...(search && { search }), ...(tier && { membershipTier: tier }) });
  const res = await api(`/customers?${qs}`);
  state.customers = res.data.customers || [];

  const table = document.getElementById('customers-table');
  if (table) {
    table.innerHTML = state.customers.length
      ? `<table><tr><th>Mã KH</th><th>Họ tên</th><th>SĐT</th><th>Hạng</th><th>Điểm</th><th>Tổng chi tiêu</th><th>Thao tác</th></tr>${state.customers
          .map((c) => `<tr><td>${esc(c.customerCode)}</td><td><strong>${esc(c.lastName)} ${esc(c.firstName)}</strong></td><td>${esc(c.phone)}</td><td><span class="pill info">${esc(c.membershipTier)}</span></td><td>${c.loyaltyPoints}</td><td>${fmt(c.totalSpent)}</td><td><button class="btn outline sm" data-cust-hist="${c._id}">Lịch sử</button></td></tr>`)
          .join('')}</table>`
      : '<p class="muted-sm">Chưa có khách hàng nào.</p>';

    table.querySelectorAll('[data-cust-hist]').forEach((b) =>
      b.addEventListener('click', async () => {
        const cust = state.customers.find((x) => x._id === b.dataset.custHist);
        try {
          const ordRes = await api(`/orders?customer=${b.dataset.custHist}&limit=20`);
          const ords = ordRes.data.orders || [];
          openModal(`Lịch sử mua hàng: ${cust.lastName} ${cust.firstName}`, ords.length
            ? `<table><tr><th>Mã ĐH</th><th>Ngày</th><th>Tổng tiền</th><th>Trạng thái</th></tr>${ords
                .map((o) => `<tr><td>${esc(o.orderNumber)}</td><td>${fmtDate(o.createdAt)}</td><td>${fmt(o.totalAmount)}</td><td>${esc(o.status)}</td></tr>`)
                .join('')}</table>`
            : '<p class="muted-sm">Khách hàng chưa có đơn hàng nào.</p>');
        } catch (err) { showToast(err.message, true); }
      })
    );
  }
  const posCust = document.getElementById('pos-customer');
  if (posCust) {
    posCust.innerHTML = '<option value="">Khách lẻ</option>' + state.customers.map((c) => `<option value="${c._id}">${esc(c.lastName)} ${esc(c.firstName)} (${esc(c.phone)})</option>`).join('');
  }
}
document.getElementById('cust-search').addEventListener('input', loadCustomers);
document.getElementById('cust-tier-filter').addEventListener('change', loadCustomers);
document.getElementById('btn-open-customer-modal').addEventListener('click', () => {
  openModal('Thêm khách hàng mới', `
    <form id="cust-modal-form" class="grid-form">
      <label>Họ <input id="mc-last" required /></label>
      <label>Tên <input id="mc-first" required /></label>
      <label>Số điện thoại <input id="mc-phone" required pattern="[0-9]{10,11}" /></label>
      <label>Email <input type="email" id="mc-email" /></label>
      <div class="form-actions"><button type="submit" class="btn primary">Thêm khách hàng</button></div>
    </form>
  `);
  document.getElementById('cust-modal-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/customers', {
        method: 'POST',
        body: JSON.stringify({
          lastName: document.getElementById('mc-last').value,
          firstName: document.getElementById('mc-first').value,
          phone: document.getElementById('mc-phone').value,
          email: document.getElementById('mc-email').value || undefined
        })
      });
      closeModal();
      showToast('Đã thêm khách hàng');
      loadCustomers();
    } catch (err) { showToast(err.message, true); }
  });
});

// ===== PROMOTIONS MODULE =====
async function loadPromotions() {
  const search = document.getElementById('promo-search').value;
  const res = await api(`/promotions?limit=50${search ? `&search=${encodeURIComponent(search)}` : ''}`);
  state.promotions = res.data.promotions || [];
  document.getElementById('promotions-table').innerHTML = state.promotions.length
    ? `<table><tr><th>Mã KM</th><th>Tên chương trình</th><th>Loại</th><th>Giá trị</th><th>Đã dùng</th><th>Trạng thái</th></tr>${state.promotions
        .map((p) => `<tr><td><strong>${esc(p.code)}</strong></td><td>${esc(p.name)}</td><td>${esc(p.type)}</td><td>${p.type === 'percentage' ? p.discountValue + '%' : fmt(p.discountValue)}</td><td>${p.usageCount}${p.usageLimit ? '/' + p.usageLimit : ''}</td><td><span class="pill ${p.status === 'active' ? 'success' : 'warning'}">${esc(p.status)}</span></td></tr>`)
        .join('')}</table>`
    : '<p class="muted-sm">Chưa có chương trình khuyến mãi nào.</p>';
}
document.getElementById('promo-search').addEventListener('input', loadPromotions);
document.getElementById('btn-open-promo-modal').addEventListener('click', () => {
  const today = new Date().toISOString().slice(0, 10);
  const nextM = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  openModal('Tạo mã khuyến mãi', `
    <form id="promo-modal-form" class="grid-form">
      <label>Mã KM (chữ hoa &amp; số) <input id="mpr-code" required placeholder="SALE20" /></label>
      <label>Tên chương trình <input id="mpr-name" required /></label>
      <label>Loại <select id="mpr-type"><option value="percentage">Phần trăm (%)</option><option value="fixed_amount">Số tiền cố định</option></select></label>
      <label>Giá trị giảm <input type="number" id="mpr-val" required min="1" /></label>
      <label>Đơn tối thiểu <input type="number" id="mpr-min" value="0" min="0" /></label>
      <label>Giới hạn lượt <input type="number" id="mpr-limit" value="100" min="1" /></label>
      <label>Từ ngày <input type="date" id="mpr-start" value="${today}" required /></label>
      <label>Đến ngày <input type="date" id="mpr-end" value="${nextM}" required /></label>
      <div class="form-actions"><button type="submit" class="btn primary">Tạo khuyến mãi</button></div>
    </form>
  `);
  document.getElementById('promo-modal-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/promotions', {
        method: 'POST',
        body: JSON.stringify({
          code: document.getElementById('mpr-code').value.toUpperCase(),
          name: document.getElementById('mpr-name').value,
          type: document.getElementById('mpr-type').value,
          discountValue: Number(document.getElementById('mpr-val').value),
          minOrderAmount: Number(document.getElementById('mpr-min').value),
          usageLimit: Number(document.getElementById('mpr-limit').value),
          startDate: document.getElementById('mpr-start').value,
          endDate: document.getElementById('mpr-end').value
        })
      });
      closeModal();
      showToast('Đã tạo khuyến mãi');
      loadPromotions();
    } catch (err) { showToast(err.message, true); }
  });
});

// ===== REPORTS MODULE =====
function initReports() {
  const endEl = document.getElementById('rep-end');
  const startEl = document.getElementById('rep-start');
  if (!endEl.value) {
    endEl.value = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    startEl.value = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
  }
  runReport();
}

async function runReport() {
  const startDate = document.getElementById('rep-start').value;
  const endDate = document.getElementById('rep-end').value;
  const groupBy = document.getElementById('rep-group').value;
  try {
    const res = await api(`/reports/sales?startDate=${startDate}&endDate=${endDate}&groupBy=${groupBy}`);
    const s = res.data.summary || { totalRevenue: 0, totalOrders: 0, averageOrderValue: 0 };
    document.getElementById('report-summary').innerHTML = `
      <div class="stat-card"><div class="label">Tổng doanh thu</div><div class="value" style="color:var(--success)">${fmt(s.totalRevenue)}</div></div>
      <div class="stat-card"><div class="label">Tổng số đơn</div><div class="value">${s.totalOrders || 0}</div></div>
      <div class="stat-card"><div class="label">Giá trị đơn TB</div><div class="value">${fmt(s.averageOrderValue)}</div></div>
    `;
    const rows = res.data.salesData || [];
    document.getElementById('report-table').innerHTML = rows.length
      ? `<table><tr><th>Kỳ</th><th>Số đơn</th><th>Doanh thu</th><th>TB/Đơn</th></tr>${rows
          .map((r) => `<tr><td>${esc(r._id)}</td><td>${r.totalOrders}</td><td>${fmt(r.totalRevenue)}</td><td>${fmt(r.averageOrderValue)}</td></tr>`)
          .join('')}</table>`
      : '<p class="muted-sm">Không có dữ liệu bán hàng trong khoảng thời gian này.</p>';
  } catch (err) { showToast(err.message, true); }
}

async function downloadReport(format) {
  const startDate = document.getElementById('rep-start').value;
  const endDate = document.getElementById('rep-end').value;
  const groupBy = document.getElementById('rep-group').value;
  try {
    const res = await fetch(`/api/reports/sales?startDate=${startDate}&endDate=${endDate}&groupBy=${groupBy}&format=${format}`, {
      headers: { Authorization: `Bearer ${state.token}` }
    });
    if (!res.ok) throw new Error('Không thể xuất file báo cáo');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales-report.${format === 'excel' ? 'xlsx' : 'pdf'}`;
    a.click();
    URL.revokeObjectURL(url);
  } catch (err) { showToast(err.message, true); }
}

document.getElementById('rep-run').addEventListener('click', runReport);
document.getElementById('rep-export-excel').addEventListener('click', () => downloadReport('excel'));
document.getElementById('rep-export-pdf').addEventListener('click', () => downloadReport('pdf'));

// ===== USERS MODULE =====
async function loadUsers() {
  try {
    const res = await api('/users?limit=50');
    const users = res.data.users || [];
    document.getElementById('users-table').innerHTML = users.length
      ? `<table><tr><th>Username</th><th>Họ tên</th><th>Email</th><th>Vai trò</th><th>Trạng thái</th><th>Thao tác</th></tr>${users
          .map((u) => `<tr><td>${esc(u.username)}</td><td>${esc(u.fullName)}</td><td>${esc(u.email)}</td><td><span class="pill info">${esc(u.role)}</span></td><td><span class="pill ${u.isActive ? 'success' : 'danger'}">${u.isActive ? 'Hoạt động' : 'Khóa'}</span></td><td><button class="btn outline sm" data-toggle-usr="${u._id}" data-active="${u.isActive}">${u.isActive ? 'Khóa' : 'Mở'}</button></td></tr>`)
          .join('')}</table>`
      : '<p class="muted-sm">Chưa có nhân viên nào.</p>';

    document.querySelectorAll('[data-toggle-usr]').forEach((b) =>
      b.addEventListener('click', async () => {
        try {
          const next = b.dataset.active !== 'true';
          await api(`/users/${b.dataset.toggleUsr}`, { method: 'PUT', body: JSON.stringify({ isActive: next }) });
          showToast('Đã cập nhật trạng thái nhân viên');
          loadUsers();
        } catch (err) { showToast(err.message, true); }
      })
    );
  } catch (err) {
    document.getElementById('users-table').innerHTML = `<p class="muted-sm">${esc(err.message)}</p>`;
  }
}

document.getElementById('btn-open-user-modal').addEventListener('click', () => {
  openModal('Thêm nhân viên mới', `
    <form id="user-modal-form" class="grid-form">
      <label>Họ tên <input id="mu-name" required /></label>
      <label>Username <input id="mu-user" required /></label>
      <label>Email <input type="email" id="mu-email" required /></label>
      <label>Mật khẩu <input type="password" id="mu-pass" required minlength="6" /></label>
      <label>Vai trò <select id="mu-role"><option value="cashier">Thu ngân (Cashier)</option><option value="warehouse">Thủ kho (Warehouse)</option><option value="manager">Quản lý (Manager)</option><option value="admin">Admin</option></select></label>
      <div class="form-actions"><button type="submit" class="btn primary">Tạo tài khoản</button></div>
    </form>
  `);
  document.getElementById('user-modal-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          fullName: document.getElementById('mu-name').value,
          username: document.getElementById('mu-user').value,
          email: document.getElementById('mu-email').value,
          password: document.getElementById('mu-pass').value,
          role: document.getElementById('mu-role').value
        })
      });
      closeModal();
      showToast('Đã tạo tài khoản nhân viên');
      loadUsers();
    } catch (err) { showToast(err.message, true); }
  });
});

// ===== AUDIT LOGS MODULE =====
async function loadAuditLogs() {
  try {
    const res = await api('/audit?limit=40');
    const logs = res.data.logs || [];
    document.getElementById('audit-table').innerHTML = logs.length
      ? `<table><tr><th>Thời gian</th><th>Người dùng</th><th>Hành động</th><th>Tài nguyên</th><th>Endpoint</th><th>HTTP</th></tr>${logs
          .map((l) => `<tr><td>${fmtDate(l.createdAt)}</td><td>${esc(l.username)}</td><td>${esc(l.action)}</td><td>${esc(l.resource)}</td><td>${esc(l.method)} ${esc(l.path)}</td><td>${l.statusCode}</td></tr>`)
          .join('')}</table>`
      : '<p class="muted-sm">Chưa có nhật ký nào.</p>';
  } catch (err) {
    document.getElementById('audit-table').innerHTML = `<p class="muted-sm">${esc(err.message)}</p>`;
  }
}
document.getElementById('audit-refresh').addEventListener('click', loadAuditLogs);

if (state.token && state.user) {
  enterApp();
}
