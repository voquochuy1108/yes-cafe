const AUTH_TOKEN_KEY = 'yes_cafe_auth_token';
const AUTH_USER_KEY = 'yes_cafe_auth_user';

const SHIFT_SLOTS = [
    { MaCa: 'SANG', TenCa: 'Ca Sáng', KhungGio: '06:00 - 12:00', Gio: 6 },
    { MaCa: 'TRUA', TenCa: 'Ca Trưa', KhungGio: '12:00 - 17:00', Gio: 5 },
    { MaCa: 'CHIEU', TenCa: 'Ca Chiều', KhungGio: '17:00 - 23:00', Gio: 6 }
];

const SHIFT_LABEL = {
    SANG: 'Ca Sáng (06:00 - 12:00)',
    TRUA: 'Ca Trưa (12:00 - 17:00)',
    CHIEU: 'Ca Chiều (17:00 - 23:00)'
};

const THU_VN = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

function fallbackWeekDays(startISO = '2026-12-21') {
    const [y, m, d] = startISO.split('-').map(Number);
    const out = [];
    for (let i = 0; i < 7; i++) {
        const dt = new Date(Date.UTC(y, m - 1, d + i));
        const yy = dt.getUTCFullYear();
        const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
        const dd = String(dt.getUTCDate()).padStart(2, '0');
        out.push({
            NgayISO: `${yy}-${mm}-${dd}`,
            NgayHienThi: `${dd}/${mm}/${yy}`,
            ThuTrongTuan: THU_VN[dt.getUTCDay()]
        });
    }
    return out;
}

let state = {
    startDate: '2026-12-21',
    weekDays: fallbackWeekDays('2026-12-21'),
    isPublished: false,
    nhansu: [],
    nhucau: [],
    phanca: [],
    luongTheoKhung: [],
    chuyenNhuong: [],
    dangki: [],
    lichSuDangKi: []
};

let selectedStaffDayISO = null;
let managerPreviewOpen = false;
let selectedManagerDayISO = null;
let pendingConfirmAction = null;
let pendingPassShift = null;

function formatDateVNFromISO(isoDate) {
    if (!isoDate || typeof isoDate !== 'string') return '';
    const parts = isoDate.split('-');
    if (parts.length !== 3) return isoDate;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function formatNowClock() {
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    const thu = THU_VN[d.getDay()];
    return `${thu}, ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} · ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function updateLiveClocks() {
    const text = formatNowClock();
    const topClock = document.getElementById('live-clock');
    const loginClock = document.getElementById('login-live-clock');
    if (topClock) topClock.textContent = text;
    if (loginClock) loginClock.textContent = `Thời gian hiện tại: ${text}`;
}

function getAuthToken() {
    return localStorage.getItem(AUTH_TOKEN_KEY) || '';
}

function getCurrentUser() {
    try {
        return JSON.parse(localStorage.getItem(AUTH_USER_KEY) || 'null');
    } catch {
        return null;
    }
}

function showMessage(text, isError = false) {
    const box = document.getElementById('message-box');
    if (!box) return;
    box.textContent = text;
    box.className = isError ? 'error' : '';
    box.style.display = 'block';
}

function openConfirmModal(message, onOk, title = 'Xác nhận') {
    pendingConfirmAction = onOk;
    const titleEl = document.getElementById('confirm-title');
    const textEl = document.getElementById('confirm-text');
    const modal = document.getElementById('confirm-modal');
    if (titleEl) titleEl.textContent = title;
    if (textEl) textEl.textContent = message;
    if (modal) modal.style.display = 'flex';
}

function closeConfirmModal() {
    pendingConfirmAction = null;
    const modal = document.getElementById('confirm-modal');
    if (modal) modal.style.display = 'none';
}

function openPassModal(shift) {
    pendingPassShift = shift;
    const dateLabel = shift.NgayHienThi || formatDateVNFromISO(shift.NgayISO);
    const infoEl = document.getElementById('pass-shift-info');
    const inputEl = document.getElementById('pass-reason-input');
    const errEl = document.getElementById('pass-modal-error');
    const modal = document.getElementById('pass-modal');
    if (infoEl) {
        infoEl.textContent = `Ca: ${SHIFT_LABEL[shift.MaCa] || shift.MaCa} · Ngày ${dateLabel}`;
    }
    if (inputEl) inputEl.value = '';
    if (errEl) errEl.textContent = '';
    if (modal) modal.style.display = 'flex';
}

function closePassModal() {
    pendingPassShift = null;
    const modal = document.getElementById('pass-modal');
    if (modal) modal.style.display = 'none';
}

async function submitPassReason() {
    const user = getCurrentUser();
    const inputEl = document.getElementById('pass-reason-input');
    const errEl = document.getElementById('pass-modal-error');
    if (!user || !pendingPassShift) return;

    const lyDo = inputEl ? inputEl.value.trim() : '';
    if (!lyDo) {
        if (errEl) errEl.textContent = 'Vui lòng nhập lý do pass ca.';
        return;
    }

    const shift = pendingPassShift;
    closePassModal();

    const res = await fetch('/api/chuyen-nhuong/gui', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            MaPhanCa: shift.MaPhanCa,
            MaNVGui: user.MaNV,
            LyDo: lyDo
        })
    });
    const data = await res.json();
    showMessage(data.message, !data.success);
    await loadAllData();
}

document.addEventListener('DOMContentLoaded', () => {
    updateLiveClocks();
    setInterval(updateLiveClocks, 1000);

    const okBtn = document.getElementById('confirm-ok-btn');
    if (okBtn) {
        okBtn.addEventListener('click', async () => {
            const action = pendingConfirmAction;
            closeConfirmModal();
            if (typeof action === 'function') {
                await action();
            }
        });
    }

    restoreSessionOnLoad();
});

function clearLoginInputs() {
    const codeInput = document.getElementById('login-manv');
    const passInput = document.getElementById('login-matkhau');
    if (codeInput) codeInput.value = '';
    if (passInput) passInput.value = '';
}

function applyScreensByUser(user) {
    const loginScreen = document.getElementById('login-screen');
    const appScreen = document.getElementById('app-screen');
    const managerView = document.getElementById('manager-view');
    const staffView = document.getElementById('staff-view');
    const statusEl = document.getElementById('auth-status');
    const badgeEl = document.getElementById('role-badge');

    if (!user) {
        clearLoginInputs();
        if (loginScreen) loginScreen.style.display = 'flex';
        if (appScreen) appScreen.style.display = 'none';
        return;
    }

    if (loginScreen) loginScreen.style.display = 'none';
    if (appScreen) appScreen.style.display = 'block';
    if (statusEl) statusEl.textContent = `${user.HoTen} (${user.MaNV})`;
    if (badgeEl) badgeEl.textContent = user.VaiTro;

    if (user.VaiTro === 'Quản lí') {
        if (managerView) managerView.style.display = 'block';
        if (staffView) staffView.style.display = 'none';
    } else {
        if (managerView) managerView.style.display = 'none';
        if (staffView) staffView.style.display = 'block';
    }
}

function setAuthSession(token, user) {
    if (token && user) {
        localStorage.setItem(AUTH_TOKEN_KEY, token);
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
    } else {
        localStorage.removeItem(AUTH_TOKEN_KEY);
        localStorage.removeItem(AUTH_USER_KEY);
    }
    applyScreensByUser(user);
}

async function submitLogin() {
    const codeInput = document.getElementById('login-manv');
    const passInput = document.getElementById('login-matkhau');
    const errEl = document.getElementById('login-error');
    if (errEl) errEl.textContent = '';

    const MaNV = codeInput ? codeInput.value.trim() : '';
    const MatKhau = passInput ? passInput.value : '';

    try {
        const res = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ MaNV, MatKhau })
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
            if (errEl) errEl.textContent = data.message || 'Đăng nhập thất bại.';
            return;
        }
        setAuthSession(data.token, data.user);
        await loadAllData();
        showMessage(data.message);
    } catch {
        if (errEl) errEl.textContent = 'Không thể kết nối tới máy chủ.';
    }
}

async function logoutUser() {
    const token = getAuthToken();
    try {
        await fetch('/api/logout', {
            method: 'POST',
            headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
    } catch {}
    setAuthSession('', null);
}

async function restoreSessionOnLoad() {
    const token = getAuthToken();
    if (!token) {
        applyScreensByUser(null);
        return;
    }
    try {
        const res = await fetch('/api/me', {
            headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        if (res.ok && data.success && data.user) {
            setAuthSession(token, data.user);
            await loadAllData();
        } else {
            setAuthSession('', null);
        }
    } catch {
        applyScreensByUser(null);
    }
}

function renderApprovedPassNotices(user) {
    const banner = document.getElementById('approved-pass-notices');
    const listEl = document.getElementById('approved-pass-list');
    if (!banner || !listEl || !user) return;

    const approvedList = state.chuyenNhuong.filter(
        cn => cn.TrangThai === 'Đã thông qua (Mời nhận)' && cn.MaNVGui !== user.MaNV
    );

    if (!approvedList.length || user.VaiTro === 'Quản lí') {
        banner.style.display = 'none';
        listEl.innerHTML = '';
        return;
    }

    banner.style.display = 'block';
    listEl.innerHTML = approvedList.map(cn => `
        <div class="notice-item">
            <div>
                <strong>${cn.NgayLam || formatDateVNFromISO(cn.NgayISO)}</strong> · ${SHIFT_LABEL[cn.MaCa] || cn.TenCa} · Người pass: <strong>${cn.TenNguoiGui}</strong> · Lý do: "${cn.LyDo}"
            </div>
            <button type="button" class="sm" onclick="nhanCaPass(${cn.MaYeuCau}, '${user.MaNV}')">Nhận ca</button>
        </div>
    `).join('');
}

function formatSlotLines(khungChiTiet = []) {
    return khungChiTiet
        .map(k => `<div>${k.TenCa}: ${k.SoCa} ca (${k.SoGio}h) · ${Number(k.ThanhTien).toLocaleString('vi-VN')} đ</div>`)
        .join('');
}

function toggleManagerPreviewCalendar(forceState) {
    if (typeof forceState === 'boolean') {
        managerPreviewOpen = forceState;
    } else {
        managerPreviewOpen = !managerPreviewOpen;
    }
    renderManagerPreviewCalendar();
}

function selectManagerDay(ngayISO) {
    selectedManagerDayISO = ngayISO;
    renderManagerPreviewCalendar();
}

function confirmManagerDeleteShift(maNV, hoTen, ngayISO, ngayHienThi, maCa, tenCa) {
    openConfirmModal(
        `Xóa ca ${tenCa} ngày ${ngayHienThi} của ${hoTen} (${maNV}) khỏi lịch xem trước? Nhân viên sẽ được mở khóa đăng ký lại ca này.`,
        async () => {
            const res = await fetch('/api/xoa-ca-xem-truoc', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ MaNV: maNV, NgayISO: ngayISO, MaCa: maCa })
            });
            const data = await res.json();
            showMessage(data.message, !data.success);
            await loadAllData();
        },
        'Xóa ca trên lịch xem trước'
    );
}

function renderManagerPreviewCalendar() {
    const card = document.getElementById('manager-preview-card');
    const grid = document.getElementById('manager-big-calendar');
    const detailPanel = document.getElementById('manager-day-detail');
    if (!card || !grid || !detailPanel) return;

    if (!managerPreviewOpen) {
        card.style.display = 'none';
        return;
    }
    card.style.display = 'block';

    if (!selectedManagerDayISO && state.weekDays.length) {
        selectedManagerDayISO = state.weekDays[0].NgayISO;
    }

    grid.innerHTML = state.weekDays.map(day => {
        const dayRegs = state.dangki.filter(d => d.NgayDangKi === day.NgayISO);
        const isSelected = day.NgayISO === selectedManagerDayISO;
        return `
            <button type="button" class="day-tile ${isSelected ? 'selected' : ''}" onclick="selectManagerDay('${day.NgayISO}')">
                <div class="day-num">${day.NgayHienThi}</div>
                <div class="day-thu">${day.ThuTrongTuan}</div>
                <div class="day-meta">${dayRegs.length} đăng ký · ${state.isPublished ? 'Đã xếp' : 'Đang xếp'}</div>
            </button>
        `;
    }).join('');

    const activeDay = state.weekDays.find(d => d.NgayISO === selectedManagerDayISO);
    if (!activeDay) {
        detailPanel.style.display = 'none';
        return;
    }

    detailPanel.style.display = 'block';
    const slotsHtml = SHIFT_SLOTS.map(slot => {
        const req = state.nhucau.find(n => n.NgayISO === activeDay.NgayISO && n.MaCa === slot.MaCa);
        const need = req ? req.SoNhanVienCan : 2;
        const regsInSlot = state.dangki.filter(
            d => d.NgayDangKi === activeDay.NgayISO && d.MaCa === slot.MaCa
        );

        const membersHtml = regsInSlot.length
            ? regsInSlot.map(item => `
                <div class="assigned-row">
                    <span><strong>${item.HoTen}</strong> (${item.MaNV})</span>
                    <button
                        type="button"
                        class="danger-ghost sm"
                        onclick="confirmManagerDeleteShift('${item.MaNV}', '${item.HoTen.replace(/'/g, "\\'")}', '${activeDay.NgayISO}', '${activeDay.NgayHienThi}', '${slot.MaCa}', '${slot.TenCa}')"
                    >
                        Xóa
                    </button>
                </div>
            `).join('')
            : '<span style="color:var(--muted);font-size:13px;">Chưa có nhân viên đăng ký</span>';

        return `
            <div class="shift-box">
                <div class="shift-box-title">${slot.TenCa}</div>
                <div class="shift-box-time">${slot.KhungGio} · Đăng ký ${regsInSlot.length}/${need}</div>
                <div>${membersHtml}</div>
            </div>
        `;
    }).join('');

    detailPanel.innerHTML = `
        <div class="day-detail-head">
            <div>
                <strong>Ngày ${activeDay.NgayHienThi} (${activeDay.ThuTrongTuan})</strong>
                <span class="badge ${state.isPublished ? 'ok' : 'preview'}" style="margin-left:8px;">
                    ${state.isPublished ? 'Đã xếp' : 'Đang xếp'}
                </span>
            </div>
        </div>
        <div class="shift-choices-grid">${slotsHtml}</div>
    `;
}

function renderManagerView() {
    const startLabel = formatDateVNFromISO(state.startDate);
    const noteEl = document.getElementById('manager-schedule-note');
    if (noteEl) {
        noteEl.textContent = state.isPublished
            ? `Tuần từ ${startLabel} · Đã công bố (Đã xếp)`
            : `Tuần từ ${startLabel} · Chưa công bố (Đang xếp)`;
    }

    renderManagerPreviewCalendar();

    const passBody = document.getElementById('manager-pass-body');
    if (passBody) {
        if (!state.chuyenNhuong.length) {
            passBody.innerHTML = '<tr><td colspan="5" style="color:var(--muted);">Chưa có đơn pass ca nào.</td></tr>';
        } else {
            passBody.innerHTML = state.chuyenNhuong.map(cn => {
                let badgeClass = 'preview';
                if (cn.TrangThai === 'Đã thông qua (Mời nhận)' || cn.TrangThai === 'Đã có người nhận') {
                    badgeClass = 'ok';
                } else if (cn.TrangThai === 'Không thông qua') {
                    badgeClass = 'reject';
                }

                let actionHtml = `<span style="color:var(--muted);">${cn.TenNguoiNhan ? `Đã nhận: ${cn.TenNguoiNhan}` : cn.TrangThai}</span>`;
                if (cn.TrangThai === 'Chờ quản lí duyệt') {
                    actionHtml = `
                        <div class="actions-row">
                            <button type="button" class="sm" onclick="duyetPassCa(${cn.MaYeuCau}, 'THONG_QUA')">Thông qua</button>
                            <button type="button" class="ghost sm" onclick="duyetPassCa(${cn.MaYeuCau}, 'TU_CHOI')">Từ chối</button>
                        </div>
                    `;
                }

                return `
                    <tr>
                        <td><strong>${cn.NgayLam || formatDateVNFromISO(cn.NgayISO)}</strong> · ${cn.TenCa}</td>
                        <td><strong>${cn.TenNguoiGui}</strong> (${cn.MaNVGui})</td>
                        <td>${cn.LyDo}</td>
                        <td><span class="badge ${badgeClass}">${cn.TrangThai}</span></td>
                        <td>${actionHtml}</td>
                    </tr>
                `;
            }).join('');
        }
    }

    const luongBody = document.getElementById('manager-luong-body');
    if (luongBody) {
        luongBody.innerHTML = state.luongTheoKhung.map(item => `
            <tr>
                <td><strong>${item.HoTen}</strong> <span style="color:var(--muted);">(${item.MaNV})</span></td>
                <td><div class="slot-lines">${formatSlotLines(item.khungChiTiet)}</div></td>
                <td>${item.TongSoCa}</td>
                <td>${item.TongGio}h</td>
                <td><strong>${Number(item.TongLuong).toLocaleString('vi-VN')} đ</strong></td>
            </tr>
        `).join('');
    }
}

function selectStaffDay(ngayISO) {
    selectedStaffDayISO = ngayISO;
    renderStaffCalendar(getCurrentUser());
}

function renderStaffCalendar(user) {
    const grid = document.getElementById('staff-big-calendar');
    const panel = document.getElementById('staff-day-panel');
    if (!grid || !panel || !user) return;

    const days = Array.isArray(state.weekDays) && state.weekDays.length
        ? state.weekDays
        : fallbackWeekDays(state.startDate);

    grid.innerHTML = days.map(day => {
        const myDayRegs = state.dangki.filter(
            dk => dk.MaNV === user.MaNV && dk.NgayDangKi === day.NgayISO
        );
        const isSelected = day.NgayISO === selectedStaffDayISO;
        const metaText = myDayRegs.length
            ? `Đã đăng ký ${myDayRegs.length} ca (${state.isPublished ? 'Đã xếp' : 'Đang xếp'})`
            : 'Chưa đăng ký';

        return `
            <button type="button" class="day-tile ${isSelected ? 'selected' : ''}" onclick="selectStaffDay('${day.NgayISO}')">
                <div class="day-num">${day.NgayHienThi}</div>
                <div class="day-thu">${day.ThuTrongTuan}</div>
                <div class="day-meta">${metaText}</div>
            </button>
        `;
    }).join('');

    if (!selectedStaffDayISO) {
        panel.style.display = 'none';
        panel.innerHTML = '';
        return;
    }

    const activeDay = days.find(d => d.NgayISO === selectedStaffDayISO);
    if (!activeDay) {
        panel.style.display = 'none';
        return;
    }

    panel.style.display = 'block';
    const choicesHtml = SHIFT_SLOTS.map(slot => {
        const registered = state.dangki.some(
            dk => dk.MaNV === user.MaNV && dk.NgayDangKi === activeDay.NgayISO && dk.MaCa === slot.MaCa
        );
        return `
            <div class="shift-box">
                <div class="shift-box-title">${slot.TenCa}</div>
                <div class="shift-box-time">${slot.KhungGio} (${slot.Gio}h)</div>
                <button
                    type="button"
                    class="sm ${registered ? 'locked-gray' : ''}"
                    ${registered ? 'disabled aria-disabled="true"' : ''}
                    onclick="${registered ? 'void(0)' : `confirmRegisterShift('${activeDay.NgayISO}', '${activeDay.NgayHienThi}', '${slot.MaCa}')`}"
                >
                    ${registered ? 'Đã đăng ký ca' : 'Đăng ký ca'}
                </button>
            </div>
        `;
    }).join('');

    panel.innerHTML = `
        <div class="day-detail-head">
            <div>
                <strong>Ngày ${activeDay.NgayHienThi} (${activeDay.ThuTrongTuan})</strong>
                <span style="color:var(--muted);font-size:13px;margin-left:8px;">Ca đã đăng ký chuyển màu xám và khóa không bấm được</span>
            </div>
            <button type="button" class="ghost sm" onclick="selectStaffDay(null)">Đóng ngày</button>
        </div>
        <div class="shift-choices-grid">${choicesHtml}</div>
    `;
}

function confirmRegisterShift(ngayISO, ngayHienThi, maCa) {
    const user = getCurrentUser();
    if (!user) return;

    const already = state.dangki.some(
        dk => dk.MaNV === user.MaNV && dk.NgayDangKi === ngayISO && dk.MaCa === maCa
    );
    if (already) {
        renderStaffCalendar(user);
        return;
    }

    openConfirmModal(
        `Xác nhận đăng ký ${SHIFT_LABEL[maCa] || maCa} vào ngày ${ngayHienThi}?`,
        async () => {
            const res = await fetch('/api/dang-ki-ca', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    MaNV: user.MaNV,
                    NgayDangKi: ngayISO,
                    MaCa: maCa
                })
            });
            const data = await res.json();
            showMessage(data.message, !data.success);
            await loadAllData();
        },
        'Xác nhận đăng ký ca'
    );
}

function renderStaffView(user) {
    const weekTitle = document.getElementById('staff-week-title');
    if (weekTitle) {
        weekTitle.textContent = `Đăng ký ca — Tuần từ ${formatDateVNFromISO(state.startDate)}`;
    }

    renderStaffCalendar(user);

    const validDates = new Set(
        (Array.isArray(state.weekDays) && state.weekDays.length
            ? state.weekDays
            : fallbackWeekDays(state.startDate)
        ).map(d => d.NgayISO)
    );

    const myRegs = state.dangki.filter(dk => dk.MaNV === user.MaNV && validDates.has(dk.NgayDangKi));
    const myShifts = state.phanca.filter(p => p.MaNV === user.MaNV && validDates.has(p.NgayISO));
    const myHistory = state.lichSuDangKi.filter(ls => ls.MaNV === user.MaNV && validDates.has(ls.NgayDangKi));

    const myBody = document.getElementById('staff-my-shifts-body');
    const historyBody = document.getElementById('staff-history-body');
    const luongBody = document.getElementById('staff-luong-body');

    if (myBody && user) {
        if (!myRegs.length) {
            myBody.innerHTML = '<tr><td colspan="4" style="color:var(--muted);">Chưa có ca đăng ký. Bấm vào một ngày trên lịch để đăng ký ca.</td></tr>';
        } else {
            myBody.innerHTML = myRegs.map(dk => {
                const dateLabel = dk.NgayHienThi || formatDateVNFromISO(dk.NgayDangKi);
                const matchedShift = myShifts.find(s => s.NgayISO === dk.NgayDangKi && s.MaCa === dk.MaCa);

                let passControl = `<span style="color:var(--muted);">Chờ công bố lịch</span>`;
                if (state.isPublished && matchedShift) {
                    const safeShift = {
                        MaPhanCa: matchedShift.MaPhanCa,
                        NgayISO: matchedShift.NgayISO,
                        NgayHienThi: dateLabel,
                        MaCa: matchedShift.MaCa
                    };
                    const latestPass = state.chuyenNhuong.find(cn => Number(cn.MaPhanCa) === Number(matchedShift.MaPhanCa));
                    passControl = `<button type="button" class="ghost sm" onclick='openPassModal(${JSON.stringify(safeShift)})'>Pass ca</button>`;

                    if (latestPass && latestPass.TrangThai === 'Chờ quản lí duyệt') {
                        passControl = `<span class="badge preview">Chờ quản lí duyệt</span>`;
                    } else if (latestPass && latestPass.TrangThai === 'Đã thông qua (Mời nhận)') {
                        passControl = `<span class="badge ok">Đã thông qua</span>`;
                    } else if (latestPass && latestPass.TrangThai === 'Không thông qua') {
                        passControl = `
                            <div class="actions-row">
                                <span class="badge reject">Không thông qua</span>
                                <button type="button" class="ghost sm" onclick='openPassModal(${JSON.stringify(safeShift)})'>Pass lại</button>
                            </div>
                        `;
                    } else if (latestPass && latestPass.TrangThai === 'Đã có người nhận') {
                        passControl = `<span class="badge ok">Đã chuyển</span>`;
                    }
                }

                const statusText = state.isPublished ? 'Đã xếp' : 'Đang xếp';
                return `
                    <tr>
                        <td>${dateLabel}</td>
                        <td>${SHIFT_LABEL[dk.MaCa] || dk.MaCa}</td>
                        <td><span class="badge ${state.isPublished ? 'ok' : 'preview'}">${statusText}</span></td>
                        <td>${passControl}</td>
                    </tr>
                `;
            }).join('');
        }
    }

    if (historyBody) {
        if (!myHistory.length) {
            historyBody.innerHTML = '<tr><td colspan="5" style="color:var(--muted);">Chưa có lịch sử đăng ký ca trong tuần này.</td></tr>';
        } else {
            historyBody.innerHTML = myHistory.map(ls => {
                const dateLabel = ls.NgayHienThi || formatDateVNFromISO(ls.NgayDangKi);
                let badgeClass = 'preview';
                if (ls.TrangThaiHienThi === 'Đã xếp') {
                    badgeClass = 'ok';
                } else if (ls.TrangThaiHienThi === 'Đã xóa bởi quản lí') {
                    badgeClass = 'reject';
                }

                const noteText = ls.ThoiDiemXoa
                    ? `Đã xóa lúc ${ls.ThoiDiemXoa} · Mở khóa đăng ký lại`
                    : 'Đang theo dõi trong lịch tuần';

                return `
                    <tr>
                        <td>${dateLabel}</td>
                        <td>${SHIFT_LABEL[ls.MaCa] || ls.MaCa}</td>
                        <td>${ls.ThoiDiemGui}</td>
                        <td><span class="badge ${badgeClass}">${ls.TrangThaiHienThi}</span></td>
                        <td style="color:var(--muted);">${noteText}</td>
                    </tr>
                `;
            }).join('');
        }
    }

    if (luongBody && user) {
        const mine = state.luongTheoKhung.find(x => x.MaNV === user.MaNV);
        if (!mine) {
            luongBody.innerHTML = '<tr><td colspan="4" style="color:var(--muted);">Chưa có dữ liệu lương.</td></tr>';
        } else {
            luongBody.innerHTML = `
                <tr>
                    <td><div class="slot-lines">${formatSlotLines(mine.khungChiTiet)}</div></td>
                    <td>${mine.TongSoCa}</td>
                    <td>${mine.TongGio}h</td>
                    <td><strong>${Number(mine.TongLuong).toLocaleString('vi-VN')} đ</strong></td>
                </tr>
            `;
        }
    }
}

async function loadAllData() {
    const user = getCurrentUser();
    if (!user) return;

    try {
        const [nsRes, lichRes, cnRes] = await Promise.all([
            fetch(`/api/nhansu?t=${Date.now()}`, { cache: 'no-store' }),
            fetch(`/api/lich-tuan?t=${Date.now()}`, { cache: 'no-store' }),
            fetch(`/api/chuyen-nhuong?t=${Date.now()}`, { cache: 'no-store' })
        ]);
        state.nhansu = await nsRes.json();
        const lichData = await lichRes.json();
        state.startDate = lichData.startDate || '2026-12-21';
        state.weekDays = (Array.isArray(lichData.weekDays) && lichData.weekDays.length)
            ? lichData.weekDays
            : fallbackWeekDays(state.startDate);
        state.isPublished = Boolean(lichData.isPublished);
        state.nhucau = lichData.nhucau || [];
        state.phanca = lichData.phanca || [];
        state.luongTheoKhung = lichData.luongTheoKhung || [];
        state.dangki = lichData.dangki || [];
        state.lichSuDangKi = lichData.lichSuDangKi || [];
        state.chuyenNhuong = await cnRes.json();

        if (selectedManagerDayISO && !state.weekDays.some(d => d.NgayISO === selectedManagerDayISO)) {
            selectedManagerDayISO = null;
        }
        if (selectedStaffDayISO && !state.weekDays.some(d => d.NgayISO === selectedStaffDayISO)) {
            selectedStaffDayISO = null;
        }

        renderApprovedPassNotices(user);
        if (user.VaiTro === 'Quản lí') {
            renderManagerView();
        } else {
            renderStaffView(user);
        }
    } catch {
        showMessage('Không thể tải dữ liệu.', true);
    }
}

async function moveToNextWeek() {
    const res = await fetch('/api/next-week', { method: 'POST' });
    const data = await res.json();
    selectedManagerDayISO = null;
    selectedStaffDayISO = null;
    showMessage(data.message, !data.success);
    await loadAllData();
}

async function publishSchedule() {
    const res = await fetch('/api/publish-schedule', { method: 'POST' });
    const data = await res.json();
    showMessage(data.message, !data.success);
    await loadAllData();
}

async function duyetPassCa(MaYeuCau, QuyetDinh) {
    const res = await fetch('/api/chuyen-nhuong/duyet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ MaYeuCau, QuyetDinh })
    });
    const data = await res.json();
    showMessage(data.message, !data.success);
    await loadAllData();
}

async function nhanCaPass(MaYeuCau, MaNVNhan) {
    const res = await fetch('/api/chuyen-nhuong/nhan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ MaYeuCau, MaNVNhan })
    });
    const data = await res.json();
    showMessage(data.message, !data.success);
    await loadAllData();
}