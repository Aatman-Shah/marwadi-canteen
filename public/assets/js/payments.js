const PAY_METHOD_LABEL = { demo_card: 'Card (demo)', demo_upi: 'UPI (demo)', cash: 'Cash' };

async function loadPayments() {
    const params = new URLSearchParams({
        status: document.getElementById('filterStatus').value,
        method: document.getElementById('filterMethod').value,
        date: document.getElementById('filterDate').value,
    });
    const res = await fetchJSON('api/get_payments.php?' + params.toString());
    if (!res.success) return;

    document.getElementById('sumPaid').textContent = fmtMoney(res.summary.total_paid);
    document.getElementById('sumPending').textContent = fmtMoney(res.summary.total_pending);
    document.getElementById('sumToday').textContent = fmtMoney(res.summary.today_paid);

    const tbody = document.getElementById('paymentsTableBody');
    if (res.rows.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" class="muted" style="text-align:center;padding:24px;">No transactions match these filters.</td></tr>`;
        return;
    }
    tbody.innerHTML = res.rows.map(r => {
        const canConfirm = r.payment_method === 'cash' && r.payment_status !== 'paid';
        return `
        <tr>
            <td class="mono">${r.token_no}</td>
            <td>${escapeHtml(r.customer_name)}<div class="muted" style="font-size:11.5px;">${escapeHtml(r.customer_phone)}</div></td>
            <td style="font-weight:700;">${fmtMoney(r.total_amount)}</td>
            <td>${PAY_METHOD_LABEL[r.payment_method] || r.payment_method}</td>
            <td><span class="status-chip" style="background:${r.payment_status === 'paid' ? 'var(--leaf)' : 'var(--tomato)'}">${r.payment_status}</span></td>
            <td class="muted mono" style="font-size:12px;">${r.transaction_id || '—'}</td>
            <td class="muted">${new Date(r.created_at.replace(' ', 'T')).toLocaleString()}</td>
            <td>${canConfirm ? `<button class="btn btn-accent btn-sm confirm-cash-row-btn" data-order="${r.id}">💵 Confirm</button>` : ''}</td>
        </tr>`;
    }).join('');

    tbody.querySelectorAll('.confirm-cash-row-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            btn.disabled = true;
            btn.textContent = '...';
            const res = await fetchJSON('api/confirm_cash_payment.php', { order_id: btn.dataset.order });
            if (res.success) {
                toast(res.message || 'Cash payment confirmed.', 'success');
                loadPayments();
            } else {
                toast(res.message, 'error');
                btn.disabled = false;
                btn.textContent = '💵 Confirm';
            }
        });
    });
}

document.addEventListener('DOMContentLoaded', () => {
    loadPayments();
    setInterval(loadPayments, 20000);

    ['filterStatus', 'filterMethod', 'filterDate'].forEach(id => {
        document.getElementById(id).addEventListener('change', loadPayments);
    });
    document.getElementById('clearFiltersBtn').addEventListener('click', () => {
        document.getElementById('filterStatus').value = 'all';
        document.getElementById('filterMethod').value = 'all';
        document.getElementById('filterDate').value = '';
        loadPayments();
    });
});