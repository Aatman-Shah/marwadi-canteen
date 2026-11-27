/* ============ Shared across all owner pages ============ */

document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.getElementById('mobileNavToggle');
    const sidebar = document.getElementById('ownerSidebar');
    if (window.innerWidth <= 720 && toggle) toggle.style.display = 'inline-flex';
    toggle?.addEventListener('click', () => sidebar.classList.toggle('open'));

    const bellBtn = document.getElementById('bellBtn');
    const bellPanel = document.getElementById('bellPanel');
    bellBtn?.addEventListener('click', () => {
        bellPanel.style.display = bellPanel.style.display === 'none' ? 'block' : 'none';
    });
    document.addEventListener('click', (e) => {
        if (bellPanel && !bellBtn.contains(e.target) && !bellPanel.contains(e.target)) {
            bellPanel.style.display = 'none';
        }
    });

    pollOwnerNotifications();
    setInterval(pollOwnerNotifications, 20000);
});

let LAST_NOTIF_COUNT = 0;

async function pollOwnerNotifications() {
    const res = await fetchJSON('api/get_notifications.php');
    if (!res.success) return;

    const dot = document.getElementById('bellDot');
    const panel = document.getElementById('bellPanel');
    if (!dot || !panel) return;

    if (res.unread_count > 0) {
        dot.style.display = 'flex';
        dot.textContent = res.unread_count > 9 ? '9+' : res.unread_count;
    } else {
        dot.style.display = 'none';
    }

    if (res.unread_count > LAST_NOTIF_COUNT && LAST_NOTIF_COUNT !== 0) {
        toast('🔔 New order activity — check the bell.', 'info');
        playChime();
    }
    LAST_NOTIF_COUNT = res.unread_count;

    if (res.items.length === 0) {
        panel.innerHTML = '<div class="muted" style="padding:16px;font-size:13px;">No notifications yet.</div>';
    } else {
        panel.innerHTML = res.items.map(n => `
            <div style="padding:11px 14px;border-bottom:1px solid var(--steel);font-size:12.8px;${n.is_read ? 'opacity:.55;' : ''}">
                ${escapeHtml(n.message)}
                <div class="muted" style="font-size:11px;margin-top:2px;">${timeAgoJS(n.created_at)}</div>
            </div>
        `).join('');
    }
}

function timeAgoJS(datetime) {
    const diff = (Date.now() - new Date(datetime.replace(' ', 'T'))) / 1000;
    if (diff < 60) return 'just now';
    if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
    if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
    return Math.floor(diff / 86400) + 'd ago';
}

function playChime() {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 880;
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
        osc.connect(gain).connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.4);
    } catch (e) { /* audio not available, ignore */ }
}
