function ownerStatusColor(status) {
    return {
        Placed: '#6b7280', Accepted: '#2563eb', Preparing: '#e8a33d',
        Ready: '#16a34a', Completed: '#0f766e', Cancelled: '#dc2626',
    }[status] || '#6b7280';
}

async function loadDashboard() {
    const res = await fetchJSON('api/get_dashboard_stats.php');
    if (!res.success) return;

    const grid = document.getElementById('statGrid');
    grid.innerHTML = `
        <div class="stat-card"><div class="st-label">Today's orders</div><div class="st-value">${res.stats.today_orders}</div></div>
        <div class="stat-card"><div class="st-label">Today's revenue</div><div class="st-value">${fmtMoney(res.stats.today_revenue)}</div></div>
        <div class="stat-card"><div class="st-label">Pending orders</div><div class="st-value" style="color:var(--saffron-dark);">${res.stats.pending}</div></div>
        <div class="stat-card"><div class="st-label">Completed today</div><div class="st-value" style="color:var(--leaf);">${res.stats.completed_today}</div></div>
    `;

    const tbody = document.querySelector('#recentOrdersTable tbody');
    if (res.recent.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="muted" style="text-align:center;padding:24px;">No orders yet.</td></tr>';
    } else {
        tbody.innerHTML = res.recent.map(o => `
            <tr>
                <td class="mono">${o.token_no}</td>
                <td>${escapeHtml(o.customer_name)}</td>
                <td>${o.item_count} item(s)</td>
                <td>${fmtMoney(o.total_amount)}</td>
                <td><span class="status-chip" style="background:${ownerStatusColor(o.order_status)}">${o.order_status}</span></td>
                <td class="muted">${new Date(o.created_at.replace(' ', 'T')).toLocaleTimeString()}</td>
            </tr>
        `).join('');
    }

    const lowWrap = document.getElementById('lowStockWrap');
    if (res.low_stock.length === 0) {
        lowWrap.innerHTML = '<p style="font-size:13px;">✅ All items are well stocked.</p>';
    } else {
        lowWrap.innerHTML = res.low_stock.map(i => `
            <div class="flex-between" style="padding:8px 0;border-bottom:1px dashed var(--steel);font-size:13px;">
                <span>${escapeHtml(i.name)}</span>
                <span style="font-weight:700;color:${i.stock_qty == 0 ? 'var(--tomato)' : 'var(--saffron-dark)'};">${i.stock_qty} left</span>
            </div>
        `).join('');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    loadDashboard();
    setInterval(loadDashboard, 20000);
});
