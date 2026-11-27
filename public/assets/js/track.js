let LAST_STATUS = null;
let LAST_PAYMENT_STATUS = null;
let POLL_TIMER = null;
let REVIEWED_ITEMS = new Set();

function renderTimeline(step, cancelled) {
    document.querySelectorAll('.tl-step').forEach(el => {
        const s = parseInt(el.dataset.step);
        el.classList.remove('done', 'current');
        if (cancelled) return;
        if (s < step) el.classList.add('done');
        else if (s === step) el.classList.add('current');
    });
}

function renderOrder(data) {
    const order = data.order;
    const cancelled = order.order_status === 'Cancelled';

    document.getElementById('statusBadge').textContent = order.order_status;
    document.getElementById('statusBadge').style.background = statusColorJS(order.order_status);
    document.getElementById('statusBadge').style.color = '#fff';

    renderTimeline(data.step, cancelled);

    const counterNote = document.getElementById('counterNote');
    const cancelledNote = document.getElementById('cancelledNote');
    if (cancelled) {
        cancelledNote.style.display = 'block';
        counterNote.style.display = 'none';
    } else if (order.counter_name && ['Accepted', 'Preparing', 'Ready', 'Completed'].includes(order.order_status)) {
        counterNote.style.display = 'block';
        counterNote.textContent = '📍 Pickup at ' + order.counter_name + (order.order_status === 'Ready' ? ' — your order is ready now!' : '');
    }

    document.getElementById('orderItemsWrap').innerHTML = data.items.map(it => `
        <div class="summary-line"><span>${escapeHtml(it.item_name)} × ${it.quantity}</span><span>${fmtMoney(it.subtotal)}</span></div>
    `).join('');

    const payLabel = { demo_card: 'Card (demo)', demo_upi: 'UPI (demo)', cash: 'Cash at counter' }[order.payment_method] || order.payment_method;
    const payStatus = order.payment_status === 'paid'
        ? '<span style="color:var(--leaf);font-weight:700;">Paid ✓</span>'
        : '<span style="color:var(--tomato);font-weight:700;">Pending</span>';
    document.getElementById('paymentInfo').innerHTML = payLabel + ' — ' + payStatus;

    if (order.order_status === 'Completed') {
        document.getElementById('reviewCard').style.display = 'block';
        renderReviewForm(data.items);
    }

    // toast on status change (after first load)
    if (LAST_STATUS && LAST_STATUS !== order.order_status) {
        toast('Order status updated: <b>' + order.order_status + '</b>', 'success');
    }
    LAST_STATUS = order.order_status;

    // toast the moment a pending cash payment gets confirmed by the owner
    if (LAST_PAYMENT_STATUS && LAST_PAYMENT_STATUS !== order.payment_status && order.payment_status === 'paid') {
        toast('Payment confirmed ✓', 'success');
    }
    LAST_PAYMENT_STATUS = order.payment_status;

    // Keep polling until the order is cancelled, or it's both Completed AND
    // paid — a cash order can reach Completed before the owner confirms cash
    // was received, and we still want that confirmation to show up live.
    if (cancelled || (order.order_status === 'Completed' && order.payment_status === 'paid')) {
        clearInterval(POLL_TIMER);
    }
}

function statusColorJS(status) {
    return {
        Placed: '#6b7280', Accepted: '#2563eb', Preparing: '#e8a33d',
        Ready: '#16a34a', Completed: '#0f766e', Cancelled: '#dc2626',
    }[status] || '#6b7280';
}

function renderReviewForm(items) {
    const wrap = document.getElementById('reviewItemsWrap');
    wrap.innerHTML = items.map(it => `
        <div style="padding:12px 0;border-top:1px dashed var(--steel);" data-review-item="${it.menu_item_id}">
            <div class="flex-between">
                <span style="font-weight:600;font-size:14px;">${escapeHtml(it.item_name)}</span>
                <div class="star-input" data-rating="0">
                    ${[1,2,3,4,5].map(n => `<span data-star="${n}">★</span>`).join('')}
                </div>
            </div>
            <textarea rows="1" placeholder="Optional comment..." class="review-comment" style="margin-top:8px;font-size:13px;"></textarea>
            <button class="btn btn-outline btn-sm submit-review-btn" style="margin-top:8px;">Submit rating</button>
        </div>
    `).join('');

    wrap.querySelectorAll('.star-input').forEach(starsEl => {
        starsEl.querySelectorAll('span').forEach(star => {
            star.addEventListener('click', () => {
                const val = parseInt(star.dataset.star);
                starsEl.dataset.rating = val;
                starsEl.querySelectorAll('span').forEach(s => {
                    s.classList.toggle('active', parseInt(s.dataset.star) <= val);
                });
            });
        });
    });

    wrap.querySelectorAll('.submit-review-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const block = btn.closest('[data-review-item]');
            const menuItemId = block.dataset.reviewItem;
            const rating = parseInt(block.querySelector('.star-input').dataset.rating || '0');
            const comment = block.querySelector('.review-comment').value.trim();
            if (rating < 1) { toast('Please select a star rating first.', 'error'); return; }

            const res = await fetchJSON('api/submit_review.php', {
                order_id: ORDER_ID, menu_item_id: menuItemId, rating, comment,
            });
            if (res.success) {
                toast(res.message, 'success');
                block.innerHTML = '<p class="muted" style="font-size:13px;">✓ Thanks — your rating was submitted.</p>';
            } else {
                toast(res.message, 'error');
            }
        });
    });
}

async function pollStatus() {
    const res = await fetchJSON('api/order_status.php?order_id=' + ORDER_ID);
    if (res.success) renderOrder(res);
}

document.addEventListener('DOMContentLoaded', () => {
    pollStatus();
    POLL_TIMER = setInterval(pollStatus, 15000);
});