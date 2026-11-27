let MENU_CATEGORIES = [];
let MENU_ITEMS = [];
let ACTIVE_MENU_CAT = 'all';

function miThumbHtml(item) {
    if (item.has_image) {
        return `<img src="../image.php?id=${item.id}&v=${encodeURIComponent(item.updated_at || '')}" alt="${escapeHtml(item.name)}" class="mi-thumb-img">`;
    }
    return `<div class="mi-thumb-placeholder">🍽️</div>`;
}

function miCardHtml(item, catName) {
    const outOfStock = item.stock_qty <= 0;
    return `
    <div class="mi-card" data-mi="${item.id}">
        <div class="mi-thumb">${miThumbHtml(item)}</div>
        <div class="mi-top">
            <div>
                <div class="mi-name">${item.is_veg == 1 ? '<span class="dot dot-veg"></span>' : '<span class="dot dot-nonveg"></span>'} ${escapeHtml(item.name)}</div>
                <div class="mi-cat">${escapeHtml(catName)}${item.is_featured == 1 ? ' · ⭐ Featured' : ''}</div>
            </div>
            <button class="toggle ${item.is_available == 1 ? 'on' : ''}" data-toggle="${item.id}" title="Toggle availability"></button>
        </div>
        <div class="mi-price">${fmtMoney(item.price)}</div>
        <div class="mi-stock" style="color:${outOfStock ? 'var(--tomato)' : (item.stock_qty <= item.low_stock_threshold ? 'var(--saffron-dark)' : 'var(--ink-soft)')}">
            ${outOfStock ? 'Out of stock' : item.stock_qty + ' in stock'}
        </div>
        <div class="mi-actions">
            <button class="btn btn-outline btn-sm edit-item-btn" data-id="${item.id}" style="flex:1;">Edit</button>
            <button class="btn btn-danger btn-sm delete-item-btn" data-id="${item.id}">Delete</button>
        </div>
    </div>`;
}

async function loadMenuManage() {
    const res = await fetchJSON('api/menu_crud.php?action=list');
    if (!res.success) return;
    MENU_CATEGORIES = res.categories;
    MENU_ITEMS = res.items;

    renderCategoryTabs();
    renderMenuGrid();
    populateCategorySelect();
}

function renderCategoryTabs() {
    const wrap = document.getElementById('categoryTabs');
    let html = `<button class="tab-btn ${ACTIVE_MENU_CAT === 'all' ? 'active' : ''}" data-cat="all">All items</button>`;
    MENU_CATEGORIES.forEach(c => {
        html += `<button class="tab-btn ${ACTIVE_MENU_CAT == c.id ? 'active' : ''}" data-cat="${c.id}">${c.icon} ${escapeHtml(c.name)}</button>`;
    });
    wrap.innerHTML = html;
    wrap.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            ACTIVE_MENU_CAT = btn.dataset.cat;
            renderCategoryTabs();
            renderMenuGrid();
        });
    });
}

function renderMenuGrid() {
    const grid = document.getElementById('menuManageGrid');
    const catNameById = {};
    MENU_CATEGORIES.forEach(c => catNameById[c.id] = c.name);

    const filtered = ACTIVE_MENU_CAT === 'all' ? MENU_ITEMS : MENU_ITEMS.filter(i => i.category_id == ACTIVE_MENU_CAT);
    if (filtered.length === 0) {
        grid.innerHTML = `<div class="center-empty"><span class="emoji">🍽️</span>No items in this category yet.</div>`;
        return;
    }
    grid.innerHTML = filtered.map(i => miCardHtml(i, catNameById[i.category_id] || '')).join('');

    grid.querySelectorAll('[data-toggle]').forEach(btn => {
        btn.addEventListener('click', async () => {
            const res = await fetchJSON('api/menu_crud.php', { action: 'toggle_availability', id: btn.dataset.toggle });
            if (res.success) {
                btn.classList.toggle('on', res.is_available == 1);
                const item = MENU_ITEMS.find(i => i.id == btn.dataset.toggle);
                if (item) item.is_available = res.is_available;
                toast('Availability updated', 'success');
            }
        });
    });
    grid.querySelectorAll('.edit-item-btn').forEach(btn => {
        btn.addEventListener('click', () => openItemModal(btn.dataset.id));
    });
    grid.querySelectorAll('.delete-item-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            if (!confirm('Delete this item permanently?')) return;
            const res = await fetchJSON('api/menu_crud.php', { action: 'delete_item', id: btn.dataset.id });
            if (res.success) { toast(res.message, 'success'); loadMenuManage(); }
            else toast(res.message, 'error');
        });
    });
}

function populateCategorySelect() {
    const sel = document.getElementById('itemCategory');
    sel.innerHTML = MENU_CATEGORIES.map(c => `<option value="${c.id}">${c.icon} ${escapeHtml(c.name)}</option>`).join('');
}

function resetImagePreview() {
    document.getElementById('itemImagePreviewImg').style.display = 'none';
    document.getElementById('itemImagePreviewImg').src = '';
    document.getElementById('itemImagePlaceholder').style.display = 'flex';
    document.getElementById('removePhotoBtn').style.display = 'none';
    document.getElementById('itemImage').value = '';
}

function showImagePreview(url) {
    document.getElementById('itemImagePreviewImg').src = url;
    document.getElementById('itemImagePreviewImg').style.display = 'block';
    document.getElementById('itemImagePlaceholder').style.display = 'none';
}

function openItemModal(itemId) {
    const form = document.getElementById('itemForm');
    form.reset();
    document.getElementById('itemId').value = '';
    document.getElementById('itemModalTitle').textContent = 'Add item';
    document.getElementById('itemStock').closest('.field').style.display = 'block';
    resetImagePreview();

    if (itemId) {
        const item = MENU_ITEMS.find(i => i.id == itemId);
        if (!item) return;
        document.getElementById('itemModalTitle').textContent = 'Edit item';
        document.getElementById('itemId').value = item.id;
        document.getElementById('itemCategory').value = item.category_id;
        document.getElementById('itemName').value = item.name;
        document.getElementById('itemDesc').value = item.description;
        document.getElementById('itemPrice').value = item.price;
        document.getElementById('itemThreshold').value = item.low_stock_threshold;
        document.getElementById('itemVeg').checked = item.is_veg == 1;
        document.getElementById('itemFeatured').checked = item.is_featured == 1;
        // stock is managed on the Inventory page once an item exists
        document.getElementById('itemStock').closest('.field').style.display = 'none';

        // show the existing photo (if any) and let the owner remove it explicitly —
        // it stays exactly as-is unless a new file is chosen or "Remove" is clicked
        if (item.has_image) {
            showImagePreview('../image.php?id=' + item.id + '&v=' + encodeURIComponent(item.updated_at || ''));
            document.getElementById('removePhotoBtn').style.display = 'inline-flex';
            document.getElementById('removePhotoBtn').dataset.id = item.id;
        }
    }
    document.getElementById('itemModal').classList.add('open');
}

document.addEventListener('DOMContentLoaded', () => {
    loadMenuManage();

    document.getElementById('addItemBtn').addEventListener('click', () => openItemModal(null));
    document.getElementById('itemModalClose').addEventListener('click', () => document.getElementById('itemModal').classList.remove('open'));

    // live preview the instant a new photo is chosen — before it's even uploaded
    document.getElementById('itemImage').addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > 10 * 1024 * 1024) {
            toast('That photo is larger than 10MB — please choose a smaller image.', 'error');
            e.target.value = '';
            return;
        }
        showImagePreview(URL.createObjectURL(file));
        document.getElementById('removePhotoBtn').style.display = 'none'; // a fresh file replaces "remove"
    });

    // explicit, discrete action — removes the saved photo right away, independent of Save
    document.getElementById('removePhotoBtn').addEventListener('click', async () => {
        const id = document.getElementById('removePhotoBtn').dataset.id;
        if (!id || !confirm('Remove this item\'s photo? It will go back to the default icon.')) return;
        const res = await fetchJSON('api/menu_crud.php', { action: 'remove_image', id });
        if (res.success) {
            toast(res.message, 'success');
            resetImagePreview();
            const item = MENU_ITEMS.find(i => i.id == id);
            if (item) item.has_image = false;
            renderMenuGrid();
        } else {
            toast(res.message, 'error');
        }
    });

    document.getElementById('itemForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const form = e.target;
        const id = document.getElementById('itemId').value;
        const fd = new FormData(form);
        fd.set('action', id ? 'edit_item' : 'add_item');
        fd.set('is_veg', document.getElementById('itemVeg').checked ? '1' : '');
        fd.set('is_featured', document.getElementById('itemFeatured').checked ? '1' : '');

        const submitBtn = form.querySelector('button[type="submit"]');
        submitBtn.disabled = true;
        const originalLabel = submitBtn.textContent;
        submitBtn.textContent = 'Saving...';

        try {
            const res = await fetch('api/menu_crud.php', { method: 'POST', body: fd, headers: { 'X-Requested-With': 'XMLHttpRequest' } });
            let data;
            try {
                data = await res.json();
            } catch (parseErr) {
                throw new Error('Server returned an unexpected response (HTTP ' + res.status + '). Check the PHP error log.');
            }
            if (data.success) {
                toast(data.message, 'success');
                document.getElementById('itemModal').classList.remove('open');
                loadMenuManage();
            } else {
                toast(data.message || 'Could not save this item.', 'error');
            }
        } catch (err) {
            toast(err.message || 'Network error while saving the item.', 'error');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = originalLabel;
        }
    });

    // ---- Category modal ----
    document.getElementById('manageCatsBtn').addEventListener('click', () => {
        renderCategoryModalList();
        document.getElementById('catModal').classList.add('open');
    });
    document.getElementById('catModalClose').addEventListener('click', () => document.getElementById('catModal').classList.remove('open'));

    document.getElementById('catForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('catId').value;
        const res = await fetchJSON('api/menu_crud.php', {
            action: id ? 'edit_category' : 'add_category',
            id, name: document.getElementById('catName').value, icon: document.getElementById('catIcon').value,
        });
        if (res.success) {
            toast(res.message, 'success');
            document.getElementById('catForm').reset();
            document.getElementById('catId').value = '';
            document.getElementById('catIcon').value = '🍽️';
            document.getElementById('catSaveBtn').textContent = '+ Add category';
            await loadMenuManage();
            renderCategoryModalList();
        } else {
            toast(res.message, 'error');
        }
    });
});

function renderCategoryModalList() {
    const wrap = document.getElementById('catListWrap');
    wrap.innerHTML = MENU_CATEGORIES.map(c => `
        <div class="flex-between" style="padding:8px 0;border-bottom:1px dashed var(--steel);">
            <span>${c.icon} ${escapeHtml(c.name)}</span>
            <div style="display:flex;gap:8px;">
                <button class="btn btn-outline btn-sm" data-editcat="${c.id}">Edit</button>
                <button class="btn btn-danger btn-sm" data-delcat="${c.id}">Delete</button>
            </div>
        </div>
    `).join('');

    wrap.querySelectorAll('[data-editcat]').forEach(btn => {
        btn.addEventListener('click', () => {
            const c = MENU_CATEGORIES.find(x => x.id == btn.dataset.editcat);
            document.getElementById('catId').value = c.id;
            document.getElementById('catName').value = c.name;
            document.getElementById('catIcon').value = c.icon;
            document.getElementById('catSaveBtn').textContent = 'Save changes';
        });
    });
    wrap.querySelectorAll('[data-delcat]').forEach(btn => {
        btn.addEventListener('click', async () => {
            if (!confirm('Delete this category?')) return;
            const res = await fetchJSON('api/menu_crud.php', { action: 'delete_category', id: btn.dataset.delcat });
            if (res.success) { toast(res.message, 'success'); await loadMenuManage(); renderCategoryModalList(); }
            else toast(res.message, 'error');
        });
    });
}
