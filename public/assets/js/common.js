/* ============ Shared helpers (customer + owner) ============ */

function toast(message, type = 'info') {
    const host = document.getElementById('toastHost');
    if (!host) { console.log(message); return; }
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    el.innerHTML = message;
    host.appendChild(el);
    setTimeout(() => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(-6px)';
        el.style.transition = 'all .25s ease';
        setTimeout(() => el.remove(), 250);
    }, 3200);
}

function fmtMoney(n) {
    const v = parseFloat(n || 0);
    return '₹' + v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function debounce(fn, wait = 350) {
    let t;
    return (...args) => {
        clearTimeout(t);
        t = setTimeout(() => fn(...args), wait);
    };
}

/**
 * fetchJSON: small wrapper around fetch() + form-encoded POST bodies.
 * usage: fetchJSON(url) or fetchJSON(url, {a:1, b:2})
 */
async function fetchJSON(url, postData = null) {
    const opts = {};
    if (postData) {
        opts.method = 'POST';
        opts.headers = {
            'Content-Type': 'application/x-www-form-urlencoded',
            'X-Requested-With': 'XMLHttpRequest',
        };
        opts.body = new URLSearchParams(postData).toString();
    } else {
        opts.headers = { 'X-Requested-With': 'XMLHttpRequest' };
    }
    const res = await fetch(url, opts);
    let data;
    try { data = await res.json(); } catch (e) { data = { success: false, message: 'Unexpected server response.' }; }
    if (res.status === 401 && data.message) {
        // session expired
    }
    return data;
}

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str ?? '';
    return div.innerHTML;
}
