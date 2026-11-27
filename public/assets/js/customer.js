/* ============ Customer menu page (index.php) ============ */

let ACTIVE_CATEGORY = 'all';
let LAST_ITEMS_STATE = {}; // item_id -> qty, used to render steppers after re-render

function itemEmoji(name) {
    const n = name.toLowerCase();
    if (n.includes('tea') || n.includes('chai')) return '🍵';
    if (n.includes('coffee')) return '☕';
    if (n.includes('juice') || n.includes('soda') || n.includes('lime')) return '🥤';
    if (n.includes('dosa')) return '🥞';
    if (n.includes('idli')) return '🍘';
    if (n.includes('biryani') || n.includes('rice')) return '🍛';
    if (n.includes('sandwich') || n.includes('roll') || n.includes('wrap')) return '🌯';
    if (n.includes('fries')) return '🍟';
    if (n.includes('samosa')) return '🥟';
    if (n.includes('ice cream') || n.includes('gulab') || n.includes('dessert')) return '🍮';
    if (n.includes('chicken')) return '🍗';
    if (n.includes('paneer') || n.includes('curry')) return '🍲';
    return '🍽️';
}

async function loadMenu() {
    const search = document.getElementById('searchInput').value.trim();
    const vegOnly = document.getElementById('vegOnly').checked;
    const params = new URLSearchParams({ category: ACTIVE_CATEGORY, search, veg: vegOnly ? '1' : '' });

    const data = await fetchJSON('api/get_menu.php?' + params.toString());
    if (!data.success) return;

    renderCategoryPills(data.categories);
    renderMenu(data.categories, data.by_category, data.items, search);
}

function renderCategoryPills(categories) {
    const row = document.getElementById('catRow');
    let html = `<button class="cat-pill ${ACTIVE_CATEGORY === 'all' ? 'active' : ''}" data-cat="all">🍽️ All</button>`;
    categories.forEach(c => {
        html += `<button class="cat-pill ${ACTIVE_CATEGORY == c.id ? 'active' : ''}" data-cat="${c.id}">${c.icon || '🍽️'} ${escapeHtml(c.name)}</button>`;
    });
    row.innerHTML = html;
    row.querySelectorAll('.cat-pill').forEach(btn => {
        btn.addEventListener('click', () => {
            ACTIVE_CATEGORY = btn.dataset.cat;
            loadMenu();
        });
    });
}

function itemThumbInner(item) {
    if (item.has_image) {
        return `<img src="../image.php?id=${item.id}&v=${encodeURIComponent(item.updated_at || '')}" alt="${escapeHtml(item.name)}" class="thumb-img">`;
    }
    return itemEmoji(item.name);
}

function itemCardHtml(item) {
    const outOfStock = !item.is_available || item.stock_qty <= 0;
    const lowStock = !outOfStock && item.stock_qty <= 5;
    const qty = LAST_ITEMS_STATE[item.id] || 0;

    let footRight = '';
    if (outOfStock) {
        footRight = `<span class="btn btn-outline btn-sm" style="opacity:.5;pointer-events:none;">Sold out</span>`;
    } else if (qty > 0) {
        footRight = `
            <div class="qty-stepper" data-item="${item.id}">
                <button type="button" class="qty-minus">−</button>
                <span>${qty}</span>
                <button type="button" class="qty-plus">+</button>
            </div>`;
    } else {
        footRight = `<button type="button" class="qty-add-btn" data-add="${item.id}">Add +</button>`;
    }

    const ratingHtml = item.rating_count > 0
        ? `<div class="fav-rating">⭐ ${parseFloat(item.rating_avg).toFixed(1)}</div>`
        : '';

    return `
    <div class="item-card" data-card="${item.id}">
        <div class="item-thumb ${item.has_image ? 'has-photo' : ''}">
            <span class="veg-mark">${item.is_veg == 1 ? '<span class="dot dot-veg"></span>' : '<span class="dot dot-nonveg"></span>'}</span>
            ${itemThumbInner(item)}
            ${ratingHtml}
        </div>
        <div class="item-body">
            <div class="item-name">${escapeHtml(item.name)}</div>
            <div class="item-desc">${escapeHtml(item.description || '')}</div>
            ${lowStock ? `<div class="stock-low">Only ${item.stock_qty} left</div>` : ''}
            <div class="item-foot">
                <div class="item-price">${fmtMoney(item.price)}</div>
                ${footRight}
            </div>
        </div>
    </div>`;
}

function renderMenu(categories, byCategory, flatItems, search) {
    const wrap = document.getElementById('menuWrap');

    if (flatItems.length === 0) {
        wrap.innerHTML = `<div class="center-empty"><span class="emoji">🍽️</span>No dishes found${search ? ' for "' + escapeHtml(search) + '"' : ''}.</div>`;
        return;
    }

    let html = '';
    if (ACTIVE_CATEGORY === 'all') {
        categories.forEach(cat => {
            const items = byCategory[cat.id];
            if (!items || !items.length) return;
            html += `<h2 class="menu-section-title">${cat.icon || ''} ${escapeHtml(cat.name)}</h2>`;
            html += `<div class="menu-grid">${items.map(itemCardHtml).join('')}</div>`;
        });
    } else {
        html += `<div class="menu-grid" style="margin-top:20px;">${flatItems.map(itemCardHtml).join('')}</div>`;
    }
    wrap.innerHTML = html;
    bindItemCardEvents();
}

function bindItemCardEvents() {
    document.querySelectorAll('[data-add]').forEach(btn => {
        btn.addEventListener('click', async () => {
            const id = btn.dataset.add;
            const res = await fetchJSON('api/cart_add.php', { item_id: id, qty: 1 });
            if (res.success) {
                LAST_ITEMS_STATE[id] = (LAST_ITEMS_STATE[id] || 0) + 1;
                updateCartBadge(res.count);
                toast(res.message, 'success');
                refreshItemCardQty(id);
                renderCartDrawer(res);
            } else {
                toast(res.message, 'error');
            }
        });
    });
    document.querySelectorAll('.qty-plus').forEach(btn => {
        btn.addEventListener('click', () => stepQty(btn.closest('.qty-stepper').dataset.item, 1));
    });
    document.querySelectorAll('.qty-minus').forEach(btn => {
        btn.addEventListener('click', () => stepQty(btn.closest('.qty-stepper').dataset.item, -1));
    });
}

async function stepQty(itemId, delta) {
    const newQty = Math.max(0, (LAST_ITEMS_STATE[itemId] || 0) + delta);
    const res = await fetchJSON('api/cart_update.php', { item_id: itemId, qty: newQty });
    if (res.success) {
        LAST_ITEMS_STATE[itemId] = newQty;
        updateCartBadge(res.count);
        refreshItemCardQty(itemId);
        renderCartDrawer(res);
    } else {
        toast(res.message, 'error');
    }
}

function refreshItemCardQty(itemId) {
    const card = document.querySelector(`[data-card="${itemId}"]`);
    if (!card) return;
    const foot = card.querySelector('.item-foot');
    const qty = LAST_ITEMS_STATE[itemId] || 0;
    const addBtn = foot.querySelector('[data-add]');
    const stepper = foot.querySelector('.qty-stepper');
    if (qty > 0) {
        if (stepper) {
            stepper.querySelector('span').textContent = qty;
        } else if (addBtn) {
            addBtn.outerHTML = `<div class="qty-stepper" data-item="${itemId}"><button type="button" class="qty-minus">−</button><span>${qty}</span><button type="button" class="qty-plus">+</button></div>`;
            bindItemCardEvents();
        }
    } else if (stepper) {
        stepper.outerHTML = `<button type="button" class="qty-add-btn" data-add="${itemId}">Add +</button>`;
        bindItemCardEvents();
    }
}

function updateCartBadge(count) {
    const badge = document.getElementById('cartCount');
    if (badge) badge.textContent = count;
}

function renderCartDrawer(cartData) {
    const itemsWrap = document.getElementById('cartItems');
    const foot = document.getElementById('cartFoot');

    if (!cartData.lines || cartData.lines.length === 0) {
        itemsWrap.innerHTML = `<div class="center-empty"><span class="emoji">🛒</span>Your cart is empty</div>`;
        foot.style.display = 'none';
        return;
    }

    itemsWrap.innerHTML = cartData.lines.map(l => `
        <div class="cart-line" data-line="${l.item_id}">
            <div class="ci-thumb">${l.has_image ? `<img src="../image.php?id=${l.item_id}" alt="${escapeHtml(l.name)}">` : itemEmoji(l.name)}</div>
            <div class="ci-info">
                <div class="ci-name">${escapeHtml(l.name)}</div>
                <div class="ci-price">${fmtMoney(l.price)} × ${l.qty} = ${fmtMoney(l.subtotal)}</div>
                <div class="ci-remove" data-remove="${l.item_id}">Remove</div>
            </div>
            <div class="qty-stepper" data-item="${l.item_id}" style="align-self:center;">
                <button type="button" class="qty-minus">−</button>
                <span>${l.qty}</span>
                <button type="button" class="qty-plus">+</button>
            </div>
        </div>
    `).join('');

    foot.style.display = 'block';
    document.getElementById('cfSubtotal').textContent = fmtMoney(cartData.subtotal);
    document.getElementById('cfTax').textContent = fmtMoney(cartData.tax);
    document.getElementById('cfTotal').textContent = fmtMoney(cartData.total);

    itemsWrap.querySelectorAll('.qty-plus').forEach(btn => btn.addEventListener('click', () => stepQty(btn.closest('.qty-stepper').dataset.item, 1)));
    itemsWrap.querySelectorAll('.qty-minus').forEach(btn => btn.addEventListener('click', () => stepQty(btn.closest('.qty-stepper').dataset.item, -1)));
    itemsWrap.querySelectorAll('[data-remove]').forEach(el => el.addEventListener('click', () => stepQty(el.dataset.remove, -9999)));
}

function openCart() {
    document.getElementById('cartDrawer').classList.add('open');
    document.getElementById('cartOverlay').classList.add('open');
    fetchJSON('api/cart_get.php').then(res => { if (res.success) renderCartDrawer(res); });
}
function closeCart() {
    document.getElementById('cartDrawer').classList.remove('open');
    document.getElementById('cartOverlay').classList.remove('open');
}

document.addEventListener('DOMContentLoaded', () => {
    loadMenu();
    fetchJSON('api/cart_get.php').then(res => {
        if (res.success) {
            res.lines.forEach(l => LAST_ITEMS_STATE[l.item_id] = l.qty);
        }
    });

    document.getElementById('searchInput').addEventListener('input', debounce(loadMenu, 350));
    document.getElementById('vegOnly').addEventListener('change', loadMenu);
    document.getElementById('openCartBtn')?.addEventListener('click', openCart);
    document.getElementById('closeCartBtn').addEventListener('click', closeCart);
    document.getElementById('cartOverlay').addEventListener('click', closeCart);

    // Keep the menu live: new photos, availability toggles, and stock changes
    // made on the owner side show up here automatically, no refresh needed.
    setInterval(loadMenu, 20000);
});
