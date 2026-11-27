let INV_FILTER = 'all';

function invRowHtml(item) {
    const stockColor = item.stock_qty === 0 ? 'var(--tomato)' : (item.stock_qty <= item.low_stock_threshold ? 'var(--saffron-dark)' : 'var(--ink-soft)');
    return `
    <tr data-row="${item.id}">
        <td><strong>${escapeHtml(item.name)}</strong></td>
        <td class="muted">${escapeHtml(item.category_name)}</td>
        <td style="font-family:var(--font-mono);font-weight:700;color:${stockColor};" id="qtyCell-${item.id}">${item.stock_qty}</td>
        <td class="muted">${item.low_stock_threshold}</td>
        <td>
            <div style="display:flex;gap:6px;">
                <button class="btn btn-outline btn-sm adjust-btn" data-id="${item.id}" data-delta="-5">−5</button>
                <button class="btn btn-outline btn-sm adjust-btn" data-id="${item.id}" data-delta="-1">−1</button>
                <button class="btn btn-outline btn-sm adjust-btn" data-id="${item.id}" data-delta="1">+1</button>
                <button class="btn btn-outline btn-sm adjust-btn" data-id="${item.id}" data-delta="10">+10</button>
            </div>
        </td>
        <td>
            <div style="display:flex;gap:6px;">
                <input type="number" min="0" style="width:80px;padding:7px 8px;" id="setInput-${item.id}" placeholder="qty">
                <button class="btn btn-primary btn-sm set-btn" data-id="${item.id}">Set</button>
            </div>
        </td>
    </tr>`;
}

async function loadInventory() {
    const res = await fetchJSON('api/update_stock.php?filter=' + INV_FILTER);
    const tbody = document.getElementById('invTableBody');
    if (!res.success) return;

    if (res.items.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="muted" style="text-align:center;padding:24px;">Nothing to show here.</td></tr>`;
        return;
    }
    tbody.innerHTML = res.items.map(invRowHtml).join('');

    tbody.querySelectorAll('.adjust-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const res = await fetchJSON('api/update_stock.php', { id: btn.dataset.id, mode: 'adjust', value: btn.dataset.delta });
            if (res.success) {
                document.getElementById('qtyCell-' + btn.dataset.id).textContent = res.new_qty;
                toast('Stock updated', 'success');
            }
        });
    });
    tbody.querySelectorAll('.set-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const input = document.getElementById('setInput-' + btn.dataset.id);
            if (input.value === '') { toast('Enter a quantity first.', 'error'); return; }
            const res = await fetchJSON('api/update_stock.php', { id: btn.dataset.id, mode: 'set', value: input.value });
            if (res.success) {
                document.getElementById('qtyCell-' + btn.dataset.id).textContent = res.new_qty;
                input.value = '';
                toast('Stock set to ' + res.new_qty, 'success');
            }
        });
    });
}

document.addEventListener('DOMContentLoaded', () => {
    loadInventory();
    setInterval(loadInventory, 20000);

    document.querySelectorAll('#invTabs .tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('#invTabs .tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            INV_FILTER = btn.dataset.filter;
            loadInventory();
        });
    });
});
