const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { Pool } = require('pg');

// Đọc file .env nếu có ở thư mục gốc (không bắt buộc cài thêm thư viện)
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eqIdx = trimmed.indexOf('=');
        if (eqIdx > 0) {
            const k = trimmed.slice(0, eqIdx).trim();
            const v = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
            if (!process.env[k]) process.env[k] = v;
        }
    }
}

const app = express();
app.use(cors());
app.use(express.json());

const publicDir = fs.existsSync(path.join(__dirname, 'public', 'index.html'))
    ? path.join(__dirname, 'public')
    : path.join(__dirname, 'public', 'public');
app.use(express.static(publicDir));

if (!process.env.DATABASE_URL) {
    console.error('❌ Thiếu biến môi trường DATABASE_URL. Hãy cấu hình DATABASE_URL trước khi chạy server.');
    process.exit(1);
}

const useSSL = !/localhost|127\.0\.0\.1/i.test(process.env.DATABASE_URL);
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: useSSL ? { rejectUnauthorized: false } : false
});

const SEED_NHAN_SU = [
    { MaNV: 'NV00', HoTen: 'Phạm Quốc Huy', VaiTro: 'Quản lí', HinhThucLamViec: 'Toàn thời gian', NgayVaoLam: '05/02/2024', DonGiaGio: 55000, TrangThai: 'Đang làm', MatKhau: '123456' },
    { MaNV: 'NV01', HoTen: 'Trần Gia Hân', VaiTro: 'Nhân viên', HinhThucLamViec: 'Bán thời gian', NgayVaoLam: '08/12/2025', DonGiaGio: 25000, TrangThai: 'Đang làm', MatKhau: '123456' },
    { MaNV: 'NV02', HoTen: 'Nguyễn Đức Khang', VaiTro: 'Nhân viên', HinhThucLamViec: 'Bán thời gian', NgayVaoLam: '20/03/2025', DonGiaGio: 25000, TrangThai: 'Đang làm', MatKhau: '123456' },
    { MaNV: 'NV03', HoTen: 'Lê Ngọc Trâm', VaiTro: 'Nhân viên', HinhThucLamViec: 'Bán thời gian', NgayVaoLam: '09/06/2025', DonGiaGio: 25000, TrangThai: 'Đang làm', MatKhau: '123456' },
    { MaNV: 'NV04', HoTen: 'Võ Minh Nhật', VaiTro: 'Nhân viên', HinhThucLamViec: 'Bán thời gian', NgayVaoLam: '15/11/2024', DonGiaGio: 25000, TrangThai: 'Đang làm', MatKhau: '123456' },
    { MaNV: 'NV05', HoTen: 'Phan Thảo Vy', VaiTro: 'Nhân viên', HinhThucLamViec: 'Bán thời gian', NgayVaoLam: '10/10/2025', DonGiaGio: 25000, TrangThai: 'Đang làm', MatKhau: '123456' },
    { MaNV: 'NV06', HoTen: 'Đặng Tuấn Kiệt', VaiTro: 'Nhân viên', HinhThucLamViec: 'Bán thời gian', NgayVaoLam: '06/02/2025', DonGiaGio: 25000, TrangThai: 'Đang làm', MatKhau: '123456' },
    { MaNV: 'NV07', HoTen: 'Bùi Khánh Linh', VaiTro: 'Nhân viên', HinhThucLamViec: 'Bán thời gian', NgayVaoLam: '25/07/2025', DonGiaGio: 25000, TrangThai: 'Đang làm', MatKhau: '123456' },
    { MaNV: 'NV08', HoTen: 'Huỳnh Hoàng Phúc', VaiTro: 'Nhân viên', HinhThucLamViec: 'Bán thời gian', NgayVaoLam: '18/10/2025', DonGiaGio: 25000, TrangThai: 'Đang làm', MatKhau: '123456' }
];

const CA_LAM = {
    SANG: { MaCa: 'SANG', TenCa: 'Ca Sáng', KhungGio: '06:00 - 12:00', ThoiLuong: 6, ThuTu: 1 },
    TRUA: { MaCa: 'TRUA', TenCa: 'Ca Trưa', KhungGio: '12:00 - 17:00', ThoiLuong: 5, ThuTu: 2 },
    CHIEU: { MaCa: 'CHIEU', TenCa: 'Ca Chiều', KhungGio: '17:00 - 23:00', ThoiLuong: 6, ThuTu: 3 }
};

const BASE_START_ISO = '2026-12-21';
const THU_VN = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

function sanitizeUser(row) {
    return {
        MaNV: row.ma_nv,
        HoTen: row.ho_ten,
        VaiTro: row.vai_tro,
        HinhThucLamViec: row.hinh_thuc_lam_viec,
        NgayVaoLam: row.ngay_vao_lam,
        DonGiaGio: Number(row.don_gia_gio),
        TrangThai: row.trang_thai
    };
}

function getNowFormatted() {
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function getTodayVN() {
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

function addDaysISO(isoDate, days) {
    const [y, m, d] = isoDate.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + days));
    const yy = dt.getUTCFullYear();
    const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(dt.getUTCDate()).padStart(2, '0');
    return `${yy}-${mm}-${dd}`;
}

function formatDateVN(isoDate) {
    if (!isoDate || typeof isoDate !== 'string') return '';
    const parts = isoDate.split('-');
    if (parts.length !== 3) return isoDate;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function getThuTrongTuan(isoDate) {
    const [y, m, d] = isoDate.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return THU_VN[dt.getUTCDay()];
}

function buildWeekDays(startISO) {
    const days = [];
    for (let i = 0; i < 7; i++) {
        const ngayISO = addDaysISO(startISO, i);
        days.push({
            NgayISO: ngayISO,
            NgayHienThi: formatDateVN(ngayISO),
            ThuTrongTuan: getThuTrongTuan(ngayISO)
        });
    }
    return days;
}

function buildNhuCau(days) {
    const list = [];
    let id = 1;
    const caKeys = ['SANG', 'TRUA', 'CHIEU'];

    for (const day of days) {
        const isWeekend = day.ThuTrongTuan === 'Thứ Bảy' || day.ThuTrongTuan === 'Chủ nhật';
        const isFriday = day.ThuTrongTuan === 'Thứ Sáu';

        for (const maCa of caKeys) {
            let soNhanVienCan = 2;
            if (isWeekend || (isFriday && maCa === 'CHIEU')) {
                soNhanVienCan = 3;
            }
            list.push({
                MaNhuCau: id++,
                NgayISO: day.NgayISO,
                NgayHienThi: day.NgayHienThi,
                ThuTrongTuan: day.ThuTrongTuan,
                MaCa: maCa,
                TenCa: CA_LAM[maCa].TenCa,
                KhungGio: CA_LAM[maCa].KhungGio,
                ThoiLuong: CA_LAM[maCa].ThoiLuong,
                SoNhanVienCan: soNhanVienCan
            });
        }
    }
    return list;
}

async function initDatabase() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS nhan_su (
            ma_nv TEXT PRIMARY KEY,
            ho_ten TEXT NOT NULL,
            vai_tro TEXT NOT NULL,
            hinh_thuc_lam_viec TEXT NOT NULL,
            ngay_vao_lam TEXT NOT NULL,
            don_gia_gio INTEGER NOT NULL,
            trang_thai TEXT NOT NULL,
            mat_khau TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS phien_dang_nhap (
            token TEXT PRIMARY KEY,
            ma_nv TEXT NOT NULL REFERENCES nhan_su(ma_nv) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS cau_hinh_tuan (
            id INTEGER PRIMARY KEY,
            start_date TEXT NOT NULL,
            is_published BOOLEAN NOT NULL DEFAULT FALSE
        );

        CREATE TABLE IF NOT EXISTS dang_ki_ca (
            ma_dang_ki SERIAL PRIMARY KEY,
            ma_nv TEXT NOT NULL,
            ngay_dang_ki TEXT NOT NULL,
            ma_ca TEXT NOT NULL,
            thoi_diem_gui TEXT NOT NULL,
            trang_thai TEXT NOT NULL DEFAULT 'Hợp lệ'
        );

        CREATE TABLE IF NOT EXISTS lich_su_dang_ki (
            ma_lich_su SERIAL PRIMARY KEY,
            ma_dang_ki INTEGER,
            ma_nv TEXT NOT NULL,
            ngay_dang_ki TEXT NOT NULL,
            ma_ca TEXT NOT NULL,
            thoi_diem_gui TEXT NOT NULL,
            thoi_diem_xoa TEXT,
            trang_thai_lich_su TEXT NOT NULL DEFAULT 'Đang xếp'
        );

        CREATE TABLE IF NOT EXISTS lich_phan_ca (
            ma_phan_ca SERIAL PRIMARY KEY,
            ngay_iso TEXT NOT NULL,
            ngay_hien_thi TEXT NOT NULL,
            thu_trong_tuan TEXT NOT NULL,
            ma_ca TEXT NOT NULL,
            ma_nv TEXT NOT NULL,
            ho_ten TEXT NOT NULL,
            trang_thai_lich TEXT NOT NULL DEFAULT 'Đang xếp'
        );

        CREATE TABLE IF NOT EXISTS chuyen_nhuong_ca (
            ma_yeu_cau SERIAL PRIMARY KEY,
            ma_phan_ca INTEGER NOT NULL,
            ngay_iso TEXT NOT NULL,
            ma_ca TEXT NOT NULL,
            ma_nv_gui TEXT NOT NULL,
            ma_nv_nhan TEXT,
            ly_do TEXT NOT NULL,
            thoi_gian_gui TEXT NOT NULL,
            trang_thai TEXT NOT NULL
        );
    `);

    for (const u of SEED_NHAN_SU) {
        await pool.query(
            `INSERT INTO nhan_su (ma_nv, ho_ten, vai_tro, hinh_thuc_lam_viec, ngay_vao_lam, don_gia_gio, trang_thai, mat_khau)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             ON CONFLICT (ma_nv) DO NOTHING`,
            [u.MaNV, u.HoTen, u.VaiTro, u.HinhThucLamViec, u.NgayVaoLam, u.DonGiaGio, u.TrangThai, u.MatKhau]
        );
    }

    await pool.query(
        `INSERT INTO cau_hinh_tuan (id, start_date, is_published)
         VALUES (1, $1, FALSE)
         ON CONFLICT (id) DO NOTHING`,
        [BASE_START_ISO]
    );
}

async function getSessionUser(req) {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) return null;

    const { rows } = await pool.query(
        `SELECT ns.*
         FROM phien_dang_nhap p
         JOIN nhan_su ns ON ns.ma_nv = p.ma_nv
         WHERE p.token = $1`,
        [token]
    );
    if (!rows.length || rows[0].trang_thai !== 'Đang làm') return null;
    return sanitizeUser(rows[0]);
}

async function getWeekConfig() {
    const { rows } = await pool.query(`SELECT start_date, is_published FROM cau_hinh_tuan WHERE id = 1`);
    if (!rows.length) {
        return { startDate: BASE_START_ISO, isPublished: false };
    }
    return {
        startDate: rows[0].start_date,
        isPublished: Boolean(rows[0].is_published)
    };
}

async function rebuildScheduleInDB(options = {}) {
    const keepPasses = Boolean(options.keepPasses);
    const { startDate, isPublished } = await getWeekConfig();
    const weekDays = buildWeekDays(startDate);
    const validDates = new Set(weekDays.map(d => d.NgayISO));
    const nhuCau = buildNhuCau(weekDays);
    const statusLabel = isPublished ? 'Đã xếp' : 'Đang xếp';

    const { rows: staffRows } = await pool.query(`SELECT * FROM nhan_su`);
    const staffMap = new Map(staffRows.map(r => [r.ma_nv, r]));

    const { rows: regRows } = await pool.query(`SELECT * FROM dang_ki_ca ORDER BY ma_dang_ki ASC`);
    const activeRegs = regRows.filter(dk => validDates.has(dk.ngay_dang_ki));

    let prevPasses = [];
    if (keepPasses) {
        const { rows: passRows } = await pool.query(`SELECT * FROM chuyen_nhuong_ca ORDER BY ma_yeu_cau ASC`);
        prevPasses = passRows;
    }

    const sortedNhuCau = [...nhuCau].sort((a, b) => {
        if (a.NgayISO !== b.NgayISO) return a.NgayISO.localeCompare(b.NgayISO);
        return CA_LAM[a.MaCa].ThuTu - CA_LAM[b.MaCa].ThuTu;
    });

    const newAssignments = [];
    for (const nc of sortedNhuCau) {
        for (let i = 0; i < nc.SoNhanVienCan; i++) {
            const candidates = activeRegs
                .filter(dk => {
                    const nv = staffMap.get(dk.ma_nv);
                    const alreadyAssigned = newAssignments.some(
                        lpc => lpc.ngay_iso === nc.NgayISO && lpc.ma_ca === nc.MaCa && lpc.ma_nv === dk.ma_nv
                    );
                    return (
                        dk.ngay_dang_ki === nc.NgayISO &&
                        dk.ma_ca === nc.MaCa &&
                        dk.trang_thai === 'Hợp lệ' &&
                        nv &&
                        nv.vai_tro === 'Nhân viên' &&
                        nv.trang_thai === 'Đang làm' &&
                        !alreadyAssigned
                    );
                })
                .sort((a, b) => {
                    const countA = newAssignments.filter(lpc => lpc.ma_nv === a.ma_nv).length;
                    const countB = newAssignments.filter(lpc => lpc.ma_nv === b.ma_nv).length;
                    if (countA !== countB) return countA - countB;
                    return String(a.thoi_diem_gui).localeCompare(String(b.thoi_diem_gui));
                });

            if (candidates.length > 0) {
                const chosen = candidates[0];
                const nv = staffMap.get(chosen.ma_nv);
                newAssignments.push({
                    ngay_iso: nc.NgayISO,
                    ngay_hien_thi: formatDateVN(nc.NgayISO),
                    thu_trong_tuan: getThuTrongTuan(nc.NgayISO),
                    ma_ca: nc.MaCa,
                    ma_nv: chosen.ma_nv,
                    ho_ten: nv ? nv.ho_ten : chosen.ma_nv,
                    trang_thai_lich: statusLabel
                });
            }
        }
    }

    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        await client.query('DELETE FROM lich_phan_ca');
        if (!keepPasses) {
            await client.query('DELETE FROM chuyen_nhuong_ca');
        }

        const insertedShifts = [];
        for (const item of newAssignments) {
            const { rows } = await client.query(
                `INSERT INTO lich_phan_ca (ngay_iso, ngay_hien_thi, thu_trong_tuan, ma_ca, ma_nv, ho_ten, trang_thai_lich)
                 VALUES ($1, $2, $3, $4, $5, $6, $7)
                 RETURNING *`,
                [item.ngay_iso, item.ngay_hien_thi, item.thu_trong_tuan, item.ma_ca, item.ma_nv, item.ho_ten, item.trang_thai_lich]
            );
            insertedShifts.push(rows[0]);
        }

        if (keepPasses && prevPasses.length > 0) {
            await client.query('DELETE FROM chuyen_nhuong_ca');
            for (const cn of prevPasses) {
                const matched = insertedShifts.find(
                    s => s.ngay_iso === cn.ngay_iso && s.ma_ca === cn.ma_ca && s.ma_nv === cn.ma_nv_gui
                );
                if (matched) {
                    await client.query(
                        `INSERT INTO chuyen_nhuong_ca (ma_phan_ca, ngay_iso, ma_ca, ma_nv_gui, ma_nv_nhan, ly_do, thoi_gian_gui, trang_thai)
                         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
                        [matched.ma_phan_ca, cn.ngay_iso, cn.ma_ca, cn.ma_nv_gui, cn.ma_nv_nhan, cn.ly_do, cn.thoi_gian_gui, cn.trang_thai]
                    );
                }
            }
        }

        await client.query('COMMIT');
        return insertedShifts.length;
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        client.release();
    }
}

app.post('/api/login', async (req, res) => {
    try {
        const { MaNV, MatKhau } = req.body || {};
        if (!MaNV || !MatKhau) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập mã nhân viên và mật khẩu.' });
        }
        const code = String(MaNV).trim().toUpperCase();
        const { rows } = await pool.query(
            `SELECT * FROM nhan_su WHERE ma_nv = $1 AND mat_khau = $2`,
            [code, String(MatKhau)]
        );
        if (!rows.length) {
            return res.status(401).json({ success: false, message: 'Mã nhân viên hoặc mật khẩu không đúng.' });
        }
        if (rows[0].trang_thai !== 'Đang làm') {
            return res.status(403).json({ success: false, message: 'Tài khoản không khả dụng.' });
        }

        const token = crypto.randomBytes(24).toString('hex');
        await pool.query(
            `INSERT INTO phien_dang_nhap (token, ma_nv) VALUES ($1, $2)`,
            [token, rows[0].ma_nv]
        );

        const safeUser = sanitizeUser(rows[0]);
        res.json({
            success: true,
            message: `Chào ${safeUser.HoTen}.`,
            token,
            user: safeUser
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Lỗi máy chủ khi đăng nhập.' });
    }
});

app.post('/api/register', async (req, res) => {
    try {
        const { MaNV, HoTen, MatKhau } = req.body || {};
        const code = String(MaNV || '').trim().toUpperCase();
        const name = String(HoTen || '').trim();
        const password = String(MatKhau || '').trim();

        if (!code || !name || !password) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập mã nhân viên, họ tên và mật khẩu.' });
        }
        if (password.length < 4) {
            return res.status(400).json({ success: false, message: 'Mật khẩu tối thiểu 4 ký tự.' });
        }

        const existed = await pool.query(`SELECT ma_nv FROM nhan_su WHERE ma_nv = $1`, [code]);
        if (existed.rows.length) {
            return res.status(409).json({ success: false, message: `Mã nhân viên ${code} đã tồn tại.` });
        }

        const { rows } = await pool.query(
            `INSERT INTO nhan_su (ma_nv, ho_ten, vai_tro, hinh_thuc_lam_viec, ngay_vao_lam, don_gia_gio, trang_thai, mat_khau)
             VALUES ($1, $2, 'Nhân viên', 'Bán thời gian', $3, 25000, 'Đang làm', $4)
             RETURNING *`,
            [code, name, getTodayVN(), password]
        );

        const token = crypto.randomBytes(24).toString('hex');
        await pool.query(`INSERT INTO phien_dang_nhap (token, ma_nv) VALUES ($1, $2)`, [token, code]);

        const safeUser = sanitizeUser(rows[0]);
        res.json({
            success: true,
            message: `Tạo tài khoản thành công. Chào ${safeUser.HoTen} (${safeUser.MaNV}).`,
            token,
            user: safeUser
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Lỗi máy chủ khi tạo tài khoản.' });
    }
});

app.get('/api/me', async (req, res) => {
    try {
        const user = await getSessionUser(req);
        if (!user) {
            return res.status(401).json({ success: false, message: 'Chưa đăng nhập.' });
        }
        res.json({ success: true, user });
    } catch {
        res.status(500).json({ success: false, message: 'Lỗi kiểm tra phiên.' });
    }
});

app.post('/api/logout', async (req, res) => {
    try {
        const authHeader = req.headers.authorization || '';
        const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
        if (token) {
            await pool.query(`DELETE FROM phien_dang_nhap WHERE token = $1`, [token]);
        }
        res.json({ success: true, message: 'Đã đăng xuất.' });
    } catch {
        res.json({ success: true, message: 'Đã đăng xuất.' });
    }
});

app.get('/api/nhansu', async (req, res) => {
    try {
        const { rows } = await pool.query(`SELECT * FROM nhan_su ORDER BY ma_nv ASC`);
        res.json(rows.map(sanitizeUser));
    } catch (err) {
        console.error(err);
        res.status(500).json([]);
    }
});

app.post('/api/nhansu', async (req, res) => {
    try {
        const caller = await getSessionUser(req);
        if (!caller || caller.VaiTro !== 'Quản lí') {
            return res.status(403).json({ success: false, message: 'Chỉ quản lí mới có quyền tạo tài khoản mới.' });
        }

        const { MaNV, HoTen, VaiTro, HinhThucLamViec, DonGiaGio, MatKhau } = req.body || {};
        const code = String(MaNV || '').trim().toUpperCase();
        const name = String(HoTen || '').trim();
        const role = VaiTro === 'Quản lí' ? 'Quản lí' : 'Nhân viên';
        const workType = String(HinhThucLamViec || 'Bán thời gian').trim() || 'Bán thời gian';
        const rawRate = Number(DonGiaGio);
        const rate = Number.isFinite(rawRate) && rawRate > 0 ? Math.round(rawRate) : (role === 'Quản lí' ? 55000 : 25000);
        const password = String(MatKhau || '').trim();

        if (!code || !name || !password) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập đầy đủ mã nhân viên, họ tên và mật khẩu.' });
        }
        if (password.length < 4) {
            return res.status(400).json({ success: false, message: 'Mật khẩu tối thiểu 4 ký tự.' });
        }

        const existed = await pool.query(`SELECT ma_nv FROM nhan_su WHERE ma_nv = $1`, [code]);
        if (existed.rows.length) {
            return res.status(409).json({ success: false, message: `Mã nhân viên ${code} đã tồn tại.` });
        }

        const { rows } = await pool.query(
            `INSERT INTO nhan_su (ma_nv, ho_ten, vai_tro, hinh_thuc_lam_viec, ngay_vao_lam, don_gia_gio, trang_thai, mat_khau)
             VALUES ($1, $2, $3, $4, $5, $6, 'Đang làm', $7)
             RETURNING *`,
            [code, name, role, workType, getTodayVN(), rate, password]
        );

        res.json({
            success: true,
            message: `Đã tạo tài khoản ${rows[0].ho_ten} (${rows[0].ma_nv}) thành công.`,
            user: sanitizeUser(rows[0])
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Lỗi máy chủ khi tạo tài khoản.' });
    }
});

app.get('/api/lich-tuan', async (req, res) => {
    try {
        const { startDate, isPublished } = await getWeekConfig();
        const weekDays = buildWeekDays(startDate);
        const validDates = new Set(weekDays.map(d => d.NgayISO));
        const nhuCau = buildNhuCau(weekDays);

        const [nsRes, shiftRes, regRes, histRes] = await Promise.all([
            pool.query(`SELECT * FROM nhan_su`),
            pool.query(`SELECT * FROM lich_phan_ca ORDER BY ma_phan_ca ASC`),
            pool.query(`SELECT * FROM dang_ki_ca ORDER BY ma_dang_ki DESC`),
            pool.query(`SELECT * FROM lich_su_dang_ki ORDER BY ma_lich_su DESC`)
        ]);

        const staffList = nsRes.rows;
        const nameByCode = new Map(staffList.map(u => [u.ma_nv, u.ho_ten]));

        const phancaEnriched = shiftRes.rows
            .filter(lpc => validDates.has(lpc.ngay_iso))
            .map(lpc => ({
                MaPhanCa: lpc.ma_phan_ca,
                NgayISO: lpc.ngay_iso,
                NgayHienThi: formatDateVN(lpc.ngay_iso),
                ThuTrongTuan: getThuTrongTuan(lpc.ngay_iso),
                MaCa: lpc.ma_ca,
                MaNV: lpc.ma_nv,
                HoTen: nameByCode.get(lpc.ma_nv) || lpc.ma_nv,
                TenCa: CA_LAM[lpc.ma_ca]?.TenCa || lpc.ma_ca,
                KhungGio: CA_LAM[lpc.ma_ca]?.KhungGio || '',
                ThoiLuong: CA_LAM[lpc.ma_ca]?.ThoiLuong || 0,
                TrangThaiLich: isPublished ? 'Đã xếp' : 'Đang xếp'
            }));

        const luongTheoKhung = staffList
            .filter(ns => ns.vai_tro === 'Nhân viên' && ns.trang_thai === 'Đang làm')
            .map(ns => {
                const myShifts = phancaEnriched.filter(p => p.MaNV === ns.ma_nv);
                const rate = Number(ns.don_gia_gio);
                const khungChiTiet = ['SANG', 'TRUA', 'CHIEU'].map(maCa => {
                    const shiftsInSlot = myShifts.filter(s => s.MaCa === maCa);
                    const soCa = shiftsInSlot.length;
                    const gio = soCa * CA_LAM[maCa].ThoiLuong;
                    const tien = gio * rate;
                    return {
                        MaCa: maCa,
                        TenCa: CA_LAM[maCa].TenCa,
                        KhungGio: CA_LAM[maCa].KhungGio,
                        SoCa: soCa,
                        SoGio: gio,
                        ThanhTien: tien
                    };
                });

                const tongSoCa = myShifts.length;
                const tongGio = khungChiTiet.reduce((acc, k) => acc + k.SoGio, 0);
                const tongLuong = khungChiTiet.reduce((acc, k) => acc + k.ThanhTien, 0);

                return {
                    MaNV: ns.ma_nv,
                    HoTen: ns.ho_ten,
                    DonGiaGio: rate,
                    TongSoCa: tongSoCa,
                    TongGio: tongGio,
                    TongLuong: tongLuong,
                    khungChiTiet
                };
            });

        const activeRegIds = new Set(regRes.rows.map(r => r.ma_dang_ki));

        const dangKiEnriched = regRes.rows
            .filter(dk => validDates.has(dk.ngay_dang_ki))
            .map(dk => ({
                MaDangKi: dk.ma_dang_ki,
                MaNV: dk.ma_nv,
                HoTen: nameByCode.get(dk.ma_nv) || dk.ma_nv,
                NgayDangKi: dk.ngay_dang_ki,
                NgayHienThi: formatDateVN(dk.ngay_dang_ki),
                ThuTrongTuan: getThuTrongTuan(dk.ngay_dang_ki),
                MaCa: dk.ma_ca,
                TenCa: CA_LAM[dk.ma_ca]?.TenCa || dk.ma_ca,
                KhungGio: CA_LAM[dk.ma_ca]?.KhungGio || '',
                ThoiDiemGui: dk.thoi_diem_gui,
                TrangThai: dk.trang_thai,
                TrangThaiXep: isPublished ? 'Đã xếp' : 'Đang xếp'
            }));

        const lichSuEnriched = histRes.rows
            .filter(ls => validDates.has(ls.ngay_dang_ki))
            .map(ls => {
                const stillActive = activeRegIds.has(ls.ma_dang_ki);
                let trangThaiHienThi = ls.trang_thai_lich_su;
                if (stillActive) {
                    trangThaiHienThi = isPublished ? 'Đã xếp' : 'Đang xếp';
                }
                return {
                    MaLichSu: ls.ma_lich_su,
                    MaDangKi: ls.ma_dang_ki,
                    MaNV: ls.ma_nv,
                    HoTen: nameByCode.get(ls.ma_nv) || ls.ma_nv,
                    NgayDangKi: ls.ngay_dang_ki,
                    NgayHienThi: formatDateVN(ls.ngay_dang_ki),
                    ThuTrongTuan: getThuTrongTuan(ls.ngay_dang_ki),
                    MaCa: ls.ma_ca,
                    TenCa: CA_LAM[ls.ma_ca]?.TenCa || ls.ma_ca,
                    KhungGio: CA_LAM[ls.ma_ca]?.KhungGio || '',
                    ThoiDiemGui: ls.thoi_diem_gui,
                    ThoiDiemXoa: ls.thoi_diem_xoa,
                    TrangThaiHienThi: trangThaiHienThi
                };
            });

        res.json({
            startDate,
            weekDays,
            isPublished,
            nhucau: nhuCau,
            phanca: phancaEnriched,
            luongTheoKhung,
            dangki: dangKiEnriched,
            lichSuDangKi: lichSuEnriched
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Lỗi tải lịch tuần từ database.' });
    }
});

app.post('/api/next-week', async (req, res) => {
    try {
        const { startDate } = await getWeekConfig();
        const nextStart = addDaysISO(startDate, 7);

        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            await client.query(`UPDATE cau_hinh_tuan SET start_date = $1, is_published = FALSE WHERE id = 1`, [nextStart]);
            await client.query('DELETE FROM dang_ki_ca');
            await client.query('DELETE FROM lich_su_dang_ki');
            await client.query('DELETE FROM lich_phan_ca');
            await client.query('DELETE FROM chuyen_nhuong_ca');
            await client.query('COMMIT');
        } catch (e) {
            await client.query('ROLLBACK');
            throw e;
        } finally {
            client.release();
        }

        res.json({
            success: true,
            message: `Đã sang tuần mới bắt đầu Thứ Hai (${formatDateVN(nextStart)}) và làm mới toàn bộ đăng ký.`
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Lỗi chuyển tuần mới.' });
    }
});

app.post('/api/publish-schedule', async (req, res) => {
    try {
        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            await client.query(`UPDATE cau_hinh_tuan SET is_published = TRUE WHERE id = 1`);
            await client.query(`UPDATE lich_phan_ca SET trang_thai_lich = 'Đã xếp'`);
            await client.query(
                `UPDATE lich_su_dang_ki ls
                 SET trang_thai_lich_su = 'Đã xếp'
                 WHERE EXISTS (SELECT 1 FROM dang_ki_ca dk WHERE dk.ma_dang_ki = ls.ma_dang_ki)`
            );
            await client.query('COMMIT');
        } catch (e) {
            await client.query('ROLLBACK');
            throw e;
        } finally {
            client.release();
        }

        res.json({
            success: true,
            message: 'Đã công bố lịch. Toàn bộ ca Đang xếp đã chuyển thành Đã xếp.'
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Lỗi công bố lịch.' });
    }
});

app.post('/api/dang-ki-ca', async (req, res) => {
    try {
        const { MaNV, NgayDangKi, MaCa } = req.body || {};
        if (!MaNV || !NgayDangKi || !MaCa) {
            return res.json({ success: false, message: 'Thiếu thông tin ngày hoặc ca làm.' });
        }
        const { startDate } = await getWeekConfig();
        const validDay = buildWeekDays(startDate).some(d => d.NgayISO === NgayDangKi);
        if (!validDay) {
            return res.json({ success: false, message: 'Ngày chọn không thuộc tuần đăng ký hiện tại.' });
        }
        if (!CA_LAM[MaCa]) {
            return res.json({ success: false, message: 'Khung giờ ca không hợp lệ.' });
        }

        const existed = await pool.query(
            `SELECT ma_dang_ki FROM dang_ki_ca WHERE ma_nv = $1 AND ngay_dang_ki = $2 AND ma_ca = $3`,
            [MaNV, NgayDangKi, MaCa]
        );
        if (existed.rows.length) {
            return res.json({ success: false, message: 'Ca này đã được đăng ký.' });
        }

        const nowText = getNowFormatted();
        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            const insReg = await client.query(
                `INSERT INTO dang_ki_ca (ma_nv, ngay_dang_ki, ma_ca, thoi_diem_gui, trang_thai)
                 VALUES ($1, $2, $3, $4, 'Hợp lệ')
                 RETURNING ma_dang_ki`,
                [MaNV, NgayDangKi, MaCa, nowText]
            );
            const newId = insReg.rows[0].ma_dang_ki;

            await client.query(
                `INSERT INTO lich_su_dang_ki (ma_dang_ki, ma_nv, ngay_dang_ki, ma_ca, thoi_diem_gui, thoi_diem_xoa, trang_thai_lich_su)
                 VALUES ($1, $2, $3, $4, $5, NULL, 'Đang xếp')`,
                [newId, MaNV, NgayDangKi, MaCa, nowText]
            );

            await client.query(`UPDATE cau_hinh_tuan SET is_published = FALSE WHERE id = 1`);
            await client.query('COMMIT');
        } catch (e) {
            await client.query('ROLLBACK');
            throw e;
        } finally {
            client.release();
        }

        await rebuildScheduleInDB({ keepPasses: true });

        res.json({
            success: true,
            message: `Đã đăng ký ${CA_LAM[MaCa].TenCa} ngày ${formatDateVN(NgayDangKi)} (Đang xếp).`
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Lỗi đăng ký ca.' });
    }
});

app.post('/api/xoa-ca-xem-truoc', async (req, res) => {
    try {
        const { MaNV, NgayISO, MaCa } = req.body || {};
        if (!MaNV || !NgayISO || !MaCa) {
            return res.json({ success: false, message: 'Thiếu thông tin ca cần xóa.' });
        }

        const found = await pool.query(
            `SELECT * FROM dang_ki_ca WHERE ma_nv = $1 AND ngay_dang_ki = $2 AND ma_ca = $3`,
            [MaNV, NgayISO, MaCa]
        );
        if (!found.rows.length) {
            return res.json({ success: false, message: 'Không tìm thấy ca đã đăng ký để xóa.' });
        }

        const targetId = found.rows[0].ma_dang_ki;
        const deletedAt = getNowFormatted();

        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            await client.query(`DELETE FROM dang_ki_ca WHERE ma_dang_ki = $1`, [targetId]);
            await client.query(
                `UPDATE lich_su_dang_ki
                 SET trang_thai_lich_su = 'Đã xóa bởi quản lí', thoi_diem_xoa = $1
                 WHERE ma_dang_ki = $2`,
                [deletedAt, targetId]
            );
            await client.query('COMMIT');
        } catch (e) {
            await client.query('ROLLBACK');
            throw e;
        } finally {
            client.release();
        }

        await rebuildScheduleInDB({ keepPasses: true });

        const nsRow = await pool.query(`SELECT ho_ten FROM nhan_su WHERE ma_nv = $1`, [MaNV]);
        const hoTen = nsRow.rows[0]?.ho_ten || MaNV;

        res.json({
            success: true,
            message: `Đã xóa ca ${CA_LAM[MaCa]?.TenCa || MaCa} ngày ${formatDateVN(NgayISO)} của ${hoTen}. Nhân viên có thể đăng ký lại ca này.`
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Lỗi xóa ca trên lịch xem trước.' });
    }
});

app.get('/api/chuyen-nhuong', async (req, res) => {
    try {
        const { startDate } = await getWeekConfig();
        const validDates = new Set(buildWeekDays(startDate).map(d => d.NgayISO));

        const [nsRes, cnRes, shiftRes] = await Promise.all([
            pool.query(`SELECT ma_nv, ho_ten FROM nhan_su`),
            pool.query(`SELECT * FROM chuyen_nhuong_ca ORDER BY ma_yeu_cau DESC`),
            pool.query(`SELECT * FROM lich_phan_ca`)
        ]);

        const nameByCode = new Map(nsRes.rows.map(u => [u.ma_nv, u.ho_ten]));
        const shiftById = new Map(shiftRes.rows.map(s => [Number(s.ma_phan_ca), s]));

        const list = cnRes.rows
            .filter(cn => validDates.has(cn.ngay_iso))
            .map(cn => {
                const lpc = shiftById.get(Number(cn.ma_phan_ca));
                const ngayISO = lpc ? lpc.ngay_iso : cn.ngay_iso;
                const maCa = lpc ? lpc.ma_ca : cn.ma_ca;
                return {
                    MaYeuCau: cn.ma_yeu_cau,
                    MaPhanCa: cn.ma_phan_ca,
                    MaNVGui: cn.ma_nv_gui,
                    TenNguoiGui: nameByCode.get(cn.ma_nv_gui) || cn.ma_nv_gui,
                    MaNVNhan: cn.ma_nv_nhan || null,
                    TenNguoiNhan: cn.ma_nv_nhan ? (nameByCode.get(cn.ma_nv_nhan) || cn.ma_nv_nhan) : null,
                    LyDo: cn.ly_do,
                    ThoiGianGui: cn.thoi_gian_gui,
                    TrangThai: cn.trang_thai,
                    NgayLam: formatDateVN(ngayISO),
                    NgayISO: ngayISO,
                    MaCa: maCa,
                    TenCa: CA_LAM[maCa]?.TenCa || maCa,
                    KhungGio: CA_LAM[maCa]?.KhungGio || ''
                };
            });

        res.json(list);
    } catch (err) {
        console.error(err);
        res.status(500).json([]);
    }
});

app.post('/api/chuyen-nhuong/gui', async (req, res) => {
    try {
        const { MaPhanCa, MaNVGui, LyDo } = req.body || {};
        const lyDoClean = String(LyDo || '').trim();
        if (!lyDoClean) {
            return res.json({ success: false, message: 'Vui lòng nhập lý do pass ca.' });
        }

        const shiftRes = await pool.query(
            `SELECT * FROM lich_phan_ca WHERE ma_phan_ca = $1 AND ma_nv = $2`,
            [Number(MaPhanCa), MaNVGui]
        );
        if (!shiftRes.rows.length) {
            return res.json({ success: false, message: 'Không tìm thấy ca làm của bạn.' });
        }
        const shift = shiftRes.rows[0];

        const activeRes = await pool.query(
            `SELECT ma_yeu_cau FROM chuyen_nhuong_ca
             WHERE ma_phan_ca = $1 AND trang_thai IN ('Chờ quản lí duyệt', 'Đã thông qua (Mời nhận)')`,
            [Number(MaPhanCa)]
        );
        if (activeRes.rows.length) {
            return res.json({ success: false, message: 'Ca này đang được xử lý pass.' });
        }

        await pool.query(
            `INSERT INTO chuyen_nhuong_ca (ma_phan_ca, ngay_iso, ma_ca, ma_nv_gui, ma_nv_nhan, ly_do, thoi_gian_gui, trang_thai)
             VALUES ($1, $2, $3, $4, NULL, $5, $6, 'Chờ quản lí duyệt')`,
            [Number(MaPhanCa), shift.ngay_iso, shift.ma_ca, MaNVGui, lyDoClean, getNowFormatted()]
        );

        res.json({ success: true, message: 'Đã gửi lý do pass ca lên quản lí.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Lỗi gửi yêu cầu pass ca.' });
    }
});

app.post('/api/chuyen-nhuong/duyet', async (req, res) => {
    try {
        const { MaYeuCau, QuyetDinh } = req.body || {};
        const found = await pool.query(`SELECT * FROM chuyen_nhuong_ca WHERE ma_yeu_cau = $1`, [Number(MaYeuCau)]);
        if (!found.rows.length) {
            return res.json({ success: false, message: 'Không tìm thấy yêu cầu pass ca.' });
        }

        if (QuyetDinh === 'THONG_QUA') {
            await pool.query(
                `UPDATE chuyen_nhuong_ca SET trang_thai = 'Đã thông qua (Mời nhận)' WHERE ma_yeu_cau = $1`,
                [Number(MaYeuCau)]
            );
            return res.json({
                success: true,
                message: 'Đã thông qua đơn pass ca. Thông báo đã hiện cho các nhân viên khác nhận ca.'
            });
        }
        if (QuyetDinh === 'TU_CHOI') {
            await pool.query(
                `UPDATE chuyen_nhuong_ca SET trang_thai = 'Không thông qua' WHERE ma_yeu_cau = $1`,
                [Number(MaYeuCau)]
            );
            return res.json({
                success: true,
                message: 'Đã từ chối đơn pass ca. Ca vẫn thuộc về người gửi ban đầu.'
            });
        }
        res.json({ success: false, message: 'Lựa chọn không hợp lệ.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Lỗi duyệt đơn pass ca.' });
    }
});

app.post('/api/chuyen-nhuong/nhan', async (req, res) => {
    try {
        const { MaYeuCau, MaNVNhan } = req.body || {};
        const found = await pool.query(
            `SELECT * FROM chuyen_nhuong_ca WHERE ma_yeu_cau = $1 AND trang_thai = 'Đã thông qua (Mời nhận)'`,
            [Number(MaYeuCau)]
        );
        if (!found.rows.length) {
            return res.json({ success: false, message: 'Đơn pass ca này không còn mở nhận.' });
        }
        const item = found.rows[0];
        if (item.ma_nv_gui === MaNVNhan) {
            return res.json({ success: false, message: 'Bạn không thể tự nhận ca do chính mình pass.' });
        }

        const shiftRes = await pool.query(`SELECT * FROM lich_phan_ca WHERE ma_phan_ca = $1`, [item.ma_phan_ca]);
        if (!shiftRes.rows.length) {
            return res.json({ success: false, message: 'Không tìm thấy ca làm.' });
        }
        const lpc = shiftRes.rows[0];

        const conflictRes = await pool.query(
            `SELECT ma_phan_ca FROM lich_phan_ca WHERE ma_nv = $1 AND ngay_iso = $2 AND ma_ca = $3`,
            [MaNVNhan, lpc.ngay_iso, lpc.ma_ca]
        );
        if (conflictRes.rows.length) {
            return res.json({ success: false, message: 'Bạn đã có ca làm trùng ngày và khung giờ này.' });
        }

        const nsRes = await pool.query(`SELECT ho_ten FROM nhan_su WHERE ma_nv = $1`, [MaNVNhan]);
        const tenNhan = nsRes.rows[0]?.ho_ten || MaNVNhan;

        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            await client.query(
                `UPDATE lich_phan_ca SET ma_nv = $1, ho_ten = $2 WHERE ma_phan_ca = $3`,
                [MaNVNhan, tenNhan, lpc.ma_phan_ca]
            );
            await client.query(
                `UPDATE chuyen_nhuong_ca SET ma_nv_nhan = $1, trang_thai = 'Đã có người nhận' WHERE ma_yeu_cau = $2`,
                [MaNVNhan, Number(MaYeuCau)]
            );
            await client.query('COMMIT');
        } catch (e) {
            await client.query('ROLLBACK');
            throw e;
        } finally {
            client.release();
        }

        res.json({ success: true, message: 'Nhận ca thành công.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Lỗi nhận ca pass.' });
    }
});

const PORT = process.env.PORT || 3000;

initDatabase()
    .then(() => rebuildScheduleInDB({ keepPasses: true }))
    .then(() => {
        app.listen(PORT, () => {
            console.log(`🚀 Website Yes Cafe đang chạy tại: http://localhost:${PORT}`);
        });
    })
    .catch(err => {
        console.error('❌ Không thể khởi tạo database PostgreSQL:', err);
        process.exit(1);
    });