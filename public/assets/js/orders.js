let ORDER_STATUS_FILTER = 'all';
let ORDER_SEARCH = '';
let COUNTERS_CACHE = [];

const NEXT_STATUS = {
    Placed: 'Accepted',
    Accepted: 'Preparing',
    Preparing: 'Ready',
    Ready: 'Completed',
};
const NEXT_LABEL = {
    Placed: 'Accept order',
    Accepted: 'Start preparing',
    Preparing: 'Mark ready',
    Ready: 'Mark completed',
};

function orderStatusColor(status) {
    return {
        Placed: '#6b7280', Accepted: '#2563eb', Preparing: '#e8a33d',
        Ready: '#16a34a', Completed: '#0f766e', Cancelled: '#dc2626',
    }[status] || '#6b7280';
}

function counterOptionsHtml(selectedId) {
    let html = `<option value="">Assign counter...</option>`;
    COUNTERS_CACHE.forEach(c => {
        html += `<option value="${c.id}" ${c.id == selectedId ? 'selected' : ''}>${escapeHtml(c.name)}</option>`;
    });
    return html;
}

function orderCardHtml(o) {
    const itemsHtml = o.items.map(it => `${escapeHtml(it.item_name)} ×${it.quantity}`).join(', ');
    const nextStatus = NEXT_STATUS[o.order_status];
    const canCancel = ['Placed', 'Accepted'].includes(o.order_status);
    const payBadge = o.payment_status === 'paid'
        ? `<span style="color:var(--leaf);font-weight:700;font-size:12px;">Paid</span>`
        : `<span style="color:var(--tomato);font-weight:700;font-size:12px;">Payment pending</span>`;
    const showConfirmCash = o.payment_method === 'cash' && o.payment_status !== 'paid' && !['Cancelled'].includes(o.order_status);

    return `
    <div class="card" style="margin-bottom:12px;" data-order-card="${o.id}">
        <div class="flex-between" style="align-items:flex-start;">
            <div>
                <div style="font-family:var(--font-mono);font-weight:700;font-size:15px;">${o.token_no}</div>
                <div class="muted" style="font-size:12.5px;margin-top:2px;">${escapeHtml(o.customer_name)} · ${escapeHtml(o.customer_phone)}</div>
            </div>
            <span class="status-chip" style="background:${orderStatusColor(o.order_status)}">${o.order_status}</span>
        </div>
        <div style="font-size:13.5px;margin:10px 0;">${itemsHtml}</div>
        ${o.special_note ? `<div class="k-note">📝 ${escapeHtml(o.special_note)}</div>` : ''}
        <div class="flex-between" style="margin-top:10px;">
            <div style="font-weight:700;font-family:var(--font-mono);">${fmtMoney(o.total_amount)}</div>
            <div style="display:flex;align-items:center;gap:8px;">
                ${payBadge}
                ${showConfirmCash ? `<button class="btn btn-accent btn-sm confirm-cash-btn" data-order="${o.id}">💵 Confirm cash received</button>` : ''}
            </div>
        </div>
        <div class="flex-between" style="margin-top:12px;gap:10px;flex-wrap:wrap;">
            <select class="counter-select" data-order="${o.id}" style="width:auto;font-size:12.5px;padding:7px 10px;" ${['Completed','Cancelled'].includes(o.order_status) ? 'disabled' : ''}>
                ${counterOptionsHtml(o.counter_id)}
            </select>
            <div style="display:flex;gap:8px;">
                ${canCancel ? `<button class="btn btn-outline btn-sm cancel-btn" data-order="${o.id}">Cancel</button>` : ''}
                ${nextStatus ? `<button class="btn btn-primary btn-sm advance-btn" data-order="${o.id}" data-next="${nextStatus}">${NEXT_LABEL[o.order_status]} →</button>` : ''}
            </div>
        </div>
        <div class="muted" style="font-size:11px;margin-top:8px;">Placed ${new Date(o.created_at.replace(' ', 'T')).toLocaleString()}</div>
    </div>`;
}

async function loadOrders() {
    const params = new URLSearchParams({ status: ORDER_STATUS_FILTER, search: ORDER_SEARCH });
    const res = await fetchJSON('api/get_orders.php?' + params.toString());
    if (!res.success) return;
    COUNTERS_CACHE = res.counters;

    const wrap = document.getElementById('ordersWrap');
    if (res.orders.length === 0) {
        wrap.innerHTML = `<div class="center-empty"><span class="emoji">🧾</span>No orders in this view.</div>`;
        return;
    }
    wrap.innerHTML = res.orders.map(orderCardHtml).join('');
    bindOrderCardEvents();
}

function bindOrderCardEvents() {
    document.querySelectorAll('.advance-btn').forEach(btn => {
        btn.addEventListener('click', () => updateStatus(btn.dataset.order, btn.dataset.next));
    });
    document.querySelectorAll('.cancel-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            if (confirm('Cancel this order? Stock will be restored.')) updateStatus(btn.dataset.order, 'Cancelled');
        });
    });
    document.querySelectorAll('.counter-select').forEach(sel => {
        sel.addEventListener('change', () => assignCounter(sel.dataset.order, sel.value));
    });
    document.querySelectorAll('.confirm-cash-btn').forEach(btn => {
        btn.addEventListener('click', () => confirmCashPayment(btn.dataset.order, btn));
    });
}

async function confirmCashPayment(orderId, btn) {
    btn.disabled = true;
    btn.textContent = 'Confirming...';
    const res = await fetchJSON('api/confirm_cash_payment.php', { order_id: orderId });
    if (res.success) {
        toast(res.message || 'Cash payment confirmed.', 'success');
        loadOrders();
    } else {
        toast(res.message, 'error');
        btn.disabled = false;
        btn.textContent = '💵 Confirm cash received';
    }
}

async function updateStatus(orderId, status) {
    const counterSel = document.querySelector(`.counter-select[data-order="${orderId}"]`);
    const payload = { order_id: orderId, status };
    if (status === 'Accepted' && counterSel && counterSel.value) payload.counter_id = counterSel.value;

    const res = await fetchJSON('api/update_order_status.php', payload);
    if (res.success) {
        toast(res.message, 'success');
        loadOrders();
    } else {
        toast(res.message, 'error');
    }
}

async function assignCounter(orderId, counterId) {
    const res = await fetchJSON('api/update_order_status.php', {
        order_id: orderId,
        status: document.querySelector(`[data-order-card="${orderId}"] .status-chip`).textContent.trim(),
        counter_id: counterId,
    });
    if (res.success) toast('Counter updated', 'success');
}

document.addEventListener('DOMContentLoaded', () => {
    loadOrders();
    setInterval(loadOrders, 20000);

    document.querySelectorAll('#statusTabs .tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('#statusTabs .tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            ORDER_STATUS_FILTER = btn.dataset.status;
            loadOrders();
        });
    });

    document.getElementById('orderSearch').addEventListener('input', debounce(() => {
        ORDER_SEARCH = document.getElementById('orderSearch').value.trim();
        loadOrders();
    }, 350));
});