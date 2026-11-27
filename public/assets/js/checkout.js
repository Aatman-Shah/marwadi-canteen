let SELECTED_METHOD = 'demo_card';

function checkoutEmoji(name) {
    return '🍽️';
}

async function loadCheckoutCart() {
    const res = await fetchJSON('api/cart_get.php');
    const linesWrap = document.getElementById('checkoutLines');
    const summaryWrap = document.getElementById('checkoutSummary');
    const placeBtn = document.getElementById('placeOrderBtn');

    if (!res.success || res.lines.length === 0) {
        linesWrap.innerHTML = `<div class="center-empty"><span class="emoji">🛒</span>Your cart is empty. <a href="index.php" style="color:var(--sky);font-weight:600;">Go to menu →</a></div>`;
        summaryWrap.innerHTML = '';
        placeBtn.disabled = true;
        return;
    }

    linesWrap.innerHTML = res.lines.map(l => `
        <div class="cart-line" data-line="${l.item_id}">
            <div class="ci-thumb">${l.has_image ? `<img src="../image.php?id=${l.item_id}" alt="${escapeHtml(l.name)}">` : '🍽️'}</div>
            <div class="ci-info">
                <div class="ci-name">${escapeHtml(l.name)}</div>
                <div class="ci-price">${fmtMoney(l.price)} × ${l.qty}</div>
            </div>
            <div class="qty-stepper" data-item="${l.item_id}">
                <button type="button" class="qty-minus">−</button>
                <span>${l.qty}</span>
                <button type="button" class="qty-plus">+</button>
            </div>
        </div>
    `).join('');

    summaryWrap.innerHTML = `
        <div class="summary-line"><span>Subtotal</span><span>${fmtMoney(res.subtotal)}</span></div>
        <div class="summary-line"><span>Tax (5%)</span><span>${fmtMoney(res.tax)}</span></div>
        <div class="summary-line" style="font-weight:700;font-size:16px;font-family:var(--font-mono);"><span>Total</span><span>${fmtMoney(res.total)}</span></div>
    `;

    placeBtn.disabled = false;

    linesWrap.querySelectorAll('.qty-plus').forEach(btn => btn.addEventListener('click', () => stepCheckoutQty(btn.closest('.qty-stepper').dataset.item, 1)));
    linesWrap.querySelectorAll('.qty-minus').forEach(btn => btn.addEventListener('click', () => stepCheckoutQty(btn.closest('.qty-stepper').dataset.item, -1)));
}

async function stepCheckoutQty(itemId, delta) {
    const stepperSpan = document.querySelector(`[data-line="${itemId}"] .qty-stepper span`);
    const current = stepperSpan ? parseInt(stepperSpan.textContent) : 0;
    const newQty = Math.max(0, current + delta);
    const res = await fetchJSON('api/cart_update.php', { item_id: itemId, qty: newQty });
    if (res.success) {
        loadCheckoutCart();
    } else {
        toast(res.message, 'error');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    loadCheckoutCart();

    document.querySelectorAll('.pay-option').forEach(opt => {
        opt.addEventListener('click', () => {
            document.querySelectorAll('.pay-option').forEach(o => o.classList.remove('selected'));
            opt.classList.add('selected');
            SELECTED_METHOD = opt.dataset.method;
        });
    });

    document.getElementById('placeOrderBtn').addEventListener('click', async () => {
        const btn = document.getElementById('placeOrderBtn');
        btn.disabled = true;
        btn.textContent = 'Placing order...';

        const res = await fetchJSON('api/place_order.php', {
            payment_method: SELECTED_METHOD,
            special_note: document.getElementById('specialNote').value.trim(),
        });

        if (res.success) {
            if (SELECTED_METHOD === 'cash') {
                window.location.href = 'track.php?order_id=' + res.order_id;
            } else {
                window.location.href = 'payment.php?order_id=' + res.order_id;
            }
        } else {
            toast(res.message, 'error');
            btn.disabled = false;
            btn.textContent = 'Place order →';
        }
    });
});
