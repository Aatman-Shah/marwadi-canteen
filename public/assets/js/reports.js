let CURRENT_RANGE = 'week';
let CURRENT_FROM = '';
let CURRENT_TO = '';

const METHOD_LABEL = { demo_card: 'Card (demo)', demo_upi: 'UPI (demo)', cash: 'Cash' };
const METHOD_COLOR = { demo_card: '#2563eb', demo_upi: '#e8a33d', cash: '#3f8f5f' };

function drawTrendChart(trend) {
    const canvas = document.getElementById('trendCanvas');
    const dpr = window.devicePixelRatio || 1;
    const cssWidth = canvas.parentElement.clientWidth;
    const cssHeight = 220;
    canvas.width = cssWidth * dpr;
    canvas.height = cssHeight * dpr;
    canvas.style.width = cssWidth + 'px';
    canvas.style.height = cssHeight + 'px';
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, cssWidth, cssHeight);

    if (trend.length === 0) return;

    const padding = { left: 46, right: 14, top: 14, bottom: 30 };
    const chartW = cssWidth - padding.left - padding.right;
    const chartH = cssHeight - padding.top - padding.bottom;
    const maxVal = Math.max(...trend.map(t => t.total), 1);
    const barGap = 8;
    const barW = Math.max(6, (chartW / trend.length) - barGap);

    // y-axis gridlines
    ctx.strokeStyle = '#e2ded1';
    ctx.fillStyle = '#33474d';
    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'right';
    const steps = 4;
    for (let s = 0; s <= steps; s++) {
        const y = padding.top + chartH - (chartH * s / steps);
        ctx.beginPath();
        ctx.moveTo(padding.left, y);
        ctx.lineTo(padding.left + chartW, y);
        ctx.stroke();
        const val = (maxVal * s / steps);
        ctx.fillText('₹' + Math.round(val), padding.left - 8, y + 4);
    }

    // bars
    trend.forEach((t, i) => {
        const barH = maxVal > 0 ? (t.total / maxVal) * chartH : 0;
        const x = padding.left + i * (barW + barGap) + barGap / 2;
        const y = padding.top + chartH - barH;
        ctx.fillStyle = '#e8a33d';
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(x, y, barW, barH, 4) : ctx.rect(x, y, barW, barH);
        ctx.fill();

        // date label (skip some if too many bars)
        if (trend.length <= 10 || i % Math.ceil(trend.length / 10) === 0) {
            ctx.fillStyle = '#33474d';
            ctx.textAlign = 'center';
            const label = t.date.slice(5); // MM-DD
            ctx.fillText(label, x + barW / 2, cssHeight - 10);
        }
    });
}

async function loadReports() {
    const params = new URLSearchParams({ range: CURRENT_RANGE });
    if (CURRENT_RANGE === 'custom') {
        params.set('from', CURRENT_FROM);
        params.set('to', CURRENT_TO);
    }
    const res = await fetchJSON('api/reports_data.php?' + params.toString());
    if (!res.success) return;

    document.getElementById('repOrders').textContent = res.summary.orders;
    document.getElementById('repRevenue').textContent = fmtMoney(res.summary.revenue);
    document.getElementById('repAvg').textContent = fmtMoney(res.summary.avg_order);

    drawTrendChart(res.trend);

    const topBody = document.getElementById('topItemsBody');
    topBody.innerHTML = res.top_items.length
        ? res.top_items.map(t => `<tr><td>${escapeHtml(t.item_name)}</td><td>${t.qty}</td><td>${fmtMoney(t.revenue)}</td></tr>`).join('')
        : `<tr><td colspan="3" class="muted" style="text-align:center;padding:20px;">No sales in this range.</td></tr>`;

    const methodWrap = document.getElementById('methodBreakdownWrap');
    const maxMethodTotal = Math.max(...res.method_breakdown.map(m => parseFloat(m.total)), 1);
    methodWrap.innerHTML = res.method_breakdown.length ? res.method_breakdown.map(m => `
        <div style="margin-bottom:12px;">
            <div class="flex-between" style="font-size:12.5px;margin-bottom:5px;">
                <span>${METHOD_LABEL[m.payment_method] || m.payment_method}</span>
                <span style="font-weight:700;">${fmtMoney(m.total)} · ${m.cnt} orders</span>
            </div>
            <div style="background:var(--paper-dim);border-radius:100px;height:8px;overflow:hidden;">
                <div style="width:${(m.total / maxMethodTotal) * 100}%;height:100%;background:${METHOD_COLOR[m.payment_method] || '#999'};"></div>
            </div>
        </div>
    `).join('') : '<p class="muted" style="font-size:13px;">No payment data in this range.</p>';

    document.getElementById('exportCsvBtn').href = 'api/reports_export.php?from=' + res.from + '&to=' + res.to;
}

document.addEventListener('DOMContentLoaded', () => {
    loadReports();

    document.querySelectorAll('#rangeTabs .tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('#rangeTabs .tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            CURRENT_RANGE = btn.dataset.range;
            document.getElementById('customRangeRow').style.display = CURRENT_RANGE === 'custom' ? 'flex' : 'none';
            if (CURRENT_RANGE !== 'custom') loadReports();
        });
    });

    document.getElementById('applyCustomBtn').addEventListener('click', () => {
        CURRENT_FROM = document.getElementById('fromDate').value;
        CURRENT_TO = document.getElementById('toDate').value;
        if (!CURRENT_FROM || !CURRENT_TO) { toast('Pick both dates first.', 'error'); return; }
        loadReports();
    });

    window.addEventListener('resize', debounce(loadReports, 400));
});
