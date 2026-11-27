function historyStatusColor(status) {
    return {
        Placed: '#6b7280', Accepted: '#2563eb', Preparing: '#e8a33d',
        Ready: '#16a34a', Completed: '#0f766e', Cancelled: '#dc2626',
    }[status] || '#6b7280';
}

async function loadHistory() {
    const res = await fetchJSON('api/order_history.php');
    const wrap = document.getElementById('historyWrap');

    if (!res.success || res.orders.length === 0) {
        wrap.innerHTML = `<div class="center-empty"><span class="emoji">🧾</span>No orders yet. <a href="index.php" style="color:var(--sky);font-weight:600;">Browse the menu →</a></div>`;
        return;
    }

    wrap.innerHTML = res.orders.map(o => {
        const itemsLine = o.items.map(it => `${escapeHtml(it.item_name)} ×${it.quantity}`).join(', ');
        return `
        <div class="order-hist-card">
            <div>
                <div style="font-weight:700;font-family:var(--font-mono);">${o.token_no}</div>
                <div class="muted" style="font-size:12.5px;margin:3px 0;">${itemsLine}</div>
                <div class="muted" style="font-size:11.5px;">${new Date(o.created_at).toLocaleString()}</div>
            </div>
            <div style="text-align:right;">
                <div class="badge" style="background:${historyStatusColor(o.order_status)};color:#fff;">${o.order_status}</div>
                <div style="font-weight:700;margin-top:6px;">${fmtMoney(o.total_amount)}</div>
                <a href="track.php?order_id=${o.id}" class="btn btn-outline btn-sm" style="margin-top:8px;">View →</a>
            </div>
        </div>`;
    }).join('');
}

document.addEventListener('DOMContentLoaded', loadHistory);
