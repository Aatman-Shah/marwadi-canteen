const KANBAN_COLUMNS = ['Placed', 'Accepted', 'Preparing', 'Ready'];
const KANBAN_NEXT = { Placed: 'Accepted', Accepted: 'Preparing', Preparing: 'Ready', Ready: 'Completed' };
const KANBAN_NEXT_LABEL = { Placed: 'Accept →', Accepted: 'Start prep →', Preparing: 'Mark ready →', Ready: 'Complete ✓' };

function kCardHtml(o) {
    const itemsHtml = o.items.map(it => `<li>${escapeHtml(it.item_name)} ×${it.quantity}</li>`).join('');
    const minsAgo = Math.max(0, Math.floor((Date.now() - new Date(o.created_at.replace(' ', 'T'))) / 60000));
    return `
    <div class="k-card" data-kcard="${o.id}">
        <div><span class="k-token">${o.token_no}</span><span class="k-time">${minsAgo}m ago</span></div>
        <div class="muted" style="font-size:11.5px;">${escapeHtml(o.customer_name)}</div>
        <ul>${itemsHtml}</ul>
        ${o.special_note ? `<div class="k-note">📝 ${escapeHtml(o.special_note)}</div>` : ''}
        <div class="k-actions">
            <button class="btn btn-primary btn-sm k-advance" data-order="${o.id}" data-next="${KANBAN_NEXT[o.order_status]}" style="flex:1;">${KANBAN_NEXT_LABEL[o.order_status]}</button>
        </div>
    </div>`;
}

async function loadKitchenBoard() {
    const res = await fetchJSON('api/get_orders.php?status=all');
    if (!res.success) return;

    const buckets = { Placed: [], Accepted: [], Preparing: [], Ready: [] };
    res.orders.forEach(o => { if (buckets[o.order_status]) buckets[o.order_status].push(o); });

    KANBAN_COLUMNS.forEach(col => {
        const colEl = document.querySelector(`.kanban-col[data-col="${col}"]`);
        colEl.querySelector('.cnt').textContent = buckets[col].length;
        const body = colEl.querySelector('.col-body');
        body.innerHTML = buckets[col].length
            ? buckets[col].map(kCardHtml).join('')
            : `<p class="muted" style="font-size:12.5px;">No orders here.</p>`;
    });

    document.querySelectorAll('.k-advance').forEach(btn => {
        btn.addEventListener('click', async () => {
            btn.disabled = true;
            const res = await fetchJSON('api/update_order_status.php', { order_id: btn.dataset.order, status: btn.dataset.next });
            if (res.success) { toast(res.message, 'success'); loadKitchenBoard(); }
            else { toast(res.message, 'error'); btn.disabled = false; }
        });
    });
}

document.addEventListener('DOMContentLoaded', () => {
    loadKitchenBoard();
    setInterval(loadKitchenBoard, 15000);
});
