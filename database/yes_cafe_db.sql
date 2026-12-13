CREATE DATABASE YesCafeDB;
GO
USE YesCafeDB;
GO

CREATE TABLE NhanSu (
    MaNV VARCHAR(10) PRIMARY KEY,
    HoTen NVARCHAR(100) NOT NULL,
    VaiTro NVARCHAR(50) NOT NULL,
    SDT VARCHAR(15) NULL,
    Email VARCHAR(100) UNIQUE NOT NULL,
    MatKhau VARCHAR(50) DEFAULT '123456',
    HinhThucLamViec NVARCHAR(50),
    NgayVaoLam DATE,
    DonGiaGio INT NOT NULL,
    TrangThai NVARCHAR(50) DEFAULT N'Đang làm'
);

CREATE TABLE CaLam (
    MaCa VARCHAR(10) PRIMARY KEY,
    TenCa NVARCHAR(50) NOT NULL,
    GioBatDau TIME NOT NULL,
    GioKetThuc TIME NOT NULL,
    ThoiLuong INT NOT NULL,
    TrangThai NVARCHAR(50) DEFAULT N'Đang áp dụng'
);

CREATE TABLE NhuCauNhanSu (
    MaNhuCau INT IDENTITY(1,1) PRIMARY KEY,
    NgayLam DATE NOT NULL,
    ThuTrongTuan NVARCHAR(20) NOT NULL,
    MaCa VARCHAR(10) FOREIGN KEY REFERENCES CaLam(MaCa),
    SoNhanVienCan INT NOT NULL,
    GhiChu NVARCHAR(200)
);

CREATE TABLE DangKiCa (
    MaDangKi INT IDENTITY(1,1) PRIMARY KEY,
    MaNV VARCHAR(10) FOREIGN KEY REFERENCES NhanSu(MaNV),
    NgayDangKi DATE NOT NULL,
    MaCa VARCHAR(10) FOREIGN KEY REFERENCES CaLam(MaCa),
    ThoiDiemGui DATETIME NOT NULL,
    TrangThai NVARCHAR(50) DEFAULT N'Hợp lệ'
);

CREATE TABLE LichPhanCa (
    MaPhanCa INT IDENTITY(1,1) PRIMARY KEY,
    NgayLam DATE NOT NULL,
    MaCa VARCHAR(10) FOREIGN KEY REFERENCES CaLam(MaCa),
    MaNV VARCHAR(10) FOREIGN KEY REFERENCES NhanSu(MaNV),
    TrangThaiLich NVARCHAR(50) DEFAULT N'Dự thảo',
    UNIQUE(NgayLam, MaCa, MaNV)
);

CREATE TABLE ChuyenNhuongCa (
    MaYeuCau INT IDENTITY(1,1) PRIMARY KEY,
    MaPhanCa INT FOREIGN KEY REFERENCES LichPhanCa(MaPhanCa),
    MaNVGui VARCHAR(10) FOREIGN KEY REFERENCES NhanSu(MaNV),
    MaNVNhan VARCHAR(10) NULL FOREIGN KEY REFERENCES NhanSu(MaNV),
    LyDo NVARCHAR(255) NOT NULL,
    TrangThai NVARCHAR(50) DEFAULT N'Chờ duyệt',
    NgayTao DATETIME DEFAULT GETDATE()
);

CREATE TABLE ChamCong (
    MaChamCong INT IDENTITY(1,1) PRIMARY KEY,
    MaPhanCa INT FOREIGN KEY REFERENCES LichPhanCa(MaPhanCa),
    GioVao DATETIME NULL,
    GioRa DATETIME NULL,
    SoGioThucTe FLOAT DEFAULT 0,
    TrangThai NVARCHAR(50) DEFAULT N'Chưa chấm công'
);
GO

INSERT INTO NhanSu (MaNV, HoTen, VaiTro, Email, HinhThucLamViec, NgayVaoLam, DonGiaGio, TrangThai) VALUES
('NV00', N'Phạm Quốc Huy', N'Quản lí', 'huy.pq@yescafe.vn', N'Toàn thời gian', '2024-02-05', 55000, N'Đang làm'),
('NV01', N'Trần Gia Hân', N'Nhân viên', 'han.tg@yescafe.vn', N'Bán thời gian', '2025-12-08', 25000, N'Đang làm'),
('NV02', N'Nguyễn Đức Khang', N'Nhân viên', 'khang.nd@yescafe.vn', N'Bán thời gian', '2025-03-20', 25000, N'Đang làm'),
('NV03', N'Lê Ngọc Trâm', N'Nhân viên', 'tram.ln@yescafe.vn', N'Bán thời gian', '2025-06-09', 25000, N'Đang làm'),
('NV04', N'Võ Minh Nhật', N'Nhân viên', 'nhat.vm@yescafe.vn', N'Bán thời gian', '2024-11-15', 25000, N'Đang làm'),
('NV05', N'Phan Thảo Vy', N'Nhân viên', 'vy.pt@yescafe.vn', N'Bán thời gian', '2025-10-10', 25000, N'Đang làm'),
('NV06', N'Đặng Tuấn Kiệt', N'Nhân viên', 'kiet.dt@yescafe.vn', N'Bán thời gian', '2025-02-06', 25000, N'Đang làm'),
('NV07', N'Bùi Khánh Linh', N'Nhân viên', 'linh.bk@yescafe.vn', N'Bán thời gian', '2025-07-25', 25000, N'Đang làm'),
('NV08', N'Huỳnh Hoàng Phúc', N'Nhân viên', 'phuc.hh@yescafe.vn', N'Bán thời gian', '2025-10-18', 25000, N'Đang làm');

INSERT INTO CaLam VALUES
('SANG', N'Sáng', '06:00:00', '12:00:00', 6, N'Đang áp dụng'),
('TRUA', N'Trưa', '12:00:00', '17:00:00', 5, N'Đang áp dụng'),
('CHIEU', N'Chiều', '17:00:00', '23:00:00', 6, N'Đang áp dụng');

INSERT INTO NhuCauNhanSu (NgayLam, ThuTrongTuan, MaCa, SoNhanVienCan, GhiChu) VALUES
('2026-12-14', N'Thứ Hai', 'SANG', 2, N'Nhu cầu ngày thường'), ('2026-12-14', N'Thứ Hai', 'TRUA', 2, N'Nhu cầu ngày thường'), ('2026-12-14', N'Thứ Hai', 'CHIEU', 2, N'Nhu cầu ngày thường'),
('2026-12-15', N'Thứ Ba', 'SANG', 2, N'Nhu cầu ngày thường'), ('2026-12-15', N'Thứ Ba', 'TRUA', 2, N'Nhu cầu ngày thường'), ('2026-12-15', N'Thứ Ba', 'CHIEU', 2, N'Nhu cầu ngày thường'),
('2026-12-16', N'Thứ Tư', 'SANG', 2, N'Nhu cầu ngày thường'), ('2026-12-16', N'Thứ Tư', 'TRUA', 2, N'Nhu cầu ngày thường'), ('2026-12-16', N'Thứ Tư', 'CHIEU', 2, N'Nhu cầu ngày thường'),
('2026-12-17', N'Thứ Năm', 'SANG', 2, N'Nhu cầu ngày thường'), ('2026-12-17', N'Thứ Năm', 'TRUA', 2, N'Nhu cầu ngày thường'), ('2026-12-17', N'Thứ Năm', 'CHIEU', 2, N'Nhu cầu ngày thường'),
('2026-12-18', N'Thứ Sáu', 'SANG', 2, N'Nhu cầu ngày thường'), ('2026-12-18', N'Thứ Sáu', 'TRUA', 2, N'Nhu cầu ngày thường'), ('2026-12-18', N'Thứ Sáu', 'CHIEU', 3, N'Chiều thứ Sáu tăng khách'),
('2026-12-19', N'Thứ Bảy', 'SANG', 3, N'Cuối tuần đông khách'), ('2026-12-19', N'Thứ Bảy', 'TRUA', 3, N'Cuối tuần đông khách'), ('2026-12-19', N'Thứ Bảy', 'CHIEU', 3, N'Cuối tuần đông khách'),
('2026-12-20', N'Chủ nhật', 'SANG', 3, N'Cuối tuần đông khách'), ('2026-12-20', N'Chủ nhật', 'TRUA', 3, N'Cuối tuần đông khách'), ('2026-12-20', N'Chủ nhật', 'CHIEU', 3, N'Cuối tuần đông khách');

INSERT INTO DangKiCa (MaNV, NgayDangKi, MaCa, ThoiDiemGui) VALUES
('NV01','2026-12-14','SANG','2026-12-08 19:24'),('NV02','2026-12-14','SANG','2026-12-09 12:16'),('NV03','2026-12-14','SANG','2026-12-08 21:08'),('NV07','2026-12-14','SANG','2026-12-11 14:26'),
('NV02','2026-12-14','TRUA','2026-12-09 12:16'),('NV04','2026-12-14','TRUA','2026-12-10 18:42'),('NV05','2026-12-14','TRUA','2026-12-09 20:35'),('NV08','2026-12-14','TRUA','2026-12-11 17:53'),
('NV01','2026-12-14','CHIEU','2026-12-08 19:24'),('NV05','2026-12-14','CHIEU','2026-12-09 20:35'),('NV06','2026-12-14','CHIEU','2026-12-10 09:17'),('NV07','2026-12-14','CHIEU','2026-12-11 14:26'),
('NV02','2026-12-15','SANG','2026-12-09 12:16'),('NV03','2026-12-15','SANG','2026-12-08 21:08'),('NV06','2026-12-15','SANG','2026-12-10 09:17'),('NV08','2026-12-15','SANG','2026-12-11 17:53'),
('NV01','2026-12-15','TRUA','2026-12-08 19:24'),('NV04','2026-12-15','TRUA','2026-12-10 18:42'),('NV05','2026-12-15','TRUA','2026-12-09 20:35'),('NV07','2026-12-15','TRUA','2026-12-11 14:26'),
('NV03','2026-12-15','CHIEU','2026-12-08 21:08'),('NV04','2026-12-15','CHIEU','2026-12-10 18:42'),('NV06','2026-12-15','CHIEU','2026-12-10 09:17'),('NV08','2026-12-15','CHIEU','2026-12-11 17:53'),
('NV01','2026-12-16','SANG','2026-12-08 19:24'),('NV03','2026-12-16','SANG','2026-12-08 21:08'),('NV05','2026-12-16','SANG','2026-12-09 20:35'),('NV08','2026-12-16','SANG','2026-12-11 17:53'),
('NV02','2026-12-16','TRUA','2026-12-09 12:16'),('NV04','2026-12-16','TRUA','2026-12-10 18:42'),('NV06','2026-12-16','TRUA','2026-12-10 09:17'),('NV07','2026-12-16','TRUA','2026-12-11 14:26'),
('NV01','2026-12-16','CHIEU','2026-12-08 19:24'),('NV05','2026-12-16','CHIEU','2026-12-09 20:35'),('NV07','2026-12-16','CHIEU','2026-12-11 14:26'),('NV08','2026-12-16','CHIEU','2026-12-11 17:53'),
('NV02','2026-12-17','SANG','2026-12-09 12:16'),('NV03','2026-12-17','SANG','2026-12-08 21:08'),('NV04','2026-12-17','SANG','2026-12-10 18:42'),('NV06','2026-12-17','SANG','2026-12-10 09:17'),
('NV01','2026-12-17','TRUA','2026-12-08 19:24'),('NV05','2026-12-17','TRUA','2026-12-09 20:35'),('NV07','2026-12-17','TRUA','2026-12-11 14:26'),('NV08','2026-12-17','TRUA','2026-12-11 17:53'),
('NV02','2026-12-17','CHIEU','2026-12-09 12:16'),('NV04','2026-12-17','CHIEU','2026-12-10 18:42'),('NV06','2026-12-17','CHIEU','2026-12-10 09:17'),('NV08','2026-12-17','CHIEU','2026-12-11 17:53'),
('NV01','2026-12-18','SANG','2026-12-08 19:24'),('NV03','2026-12-18','SANG','2026-12-08 21:08'),('NV05','2026-12-18','SANG','2026-12-09 20:35'),('NV07','2026-12-18','SANG','2026-12-11 14:26'),
('NV02','2026-12-18','TRUA','2026-12-09 12:16'),('NV04','2026-12-18','TRUA','2026-12-10 18:42'),('NV06','2026-12-18','TRUA','2026-12-10 09:17'),('NV08','2026-12-18','TRUA','2026-12-11 17:53'),
('NV01','2026-12-18','CHIEU','2026-12-08 19:24'),('NV03','2026-12-18','CHIEU','2026-12-08 21:08'),('NV05','2026-12-18','CHIEU','2026-12-09 20:35'),('NV06','2026-12-18','CHIEU','2026-12-10 09:17'),('NV07','2026-12-18','CHIEU','2026-12-11 14:26'),
('NV01','2026-12-19','SANG','2026-12-08 19:24'),('NV02','2026-12-19','SANG','2026-12-09 12:16'),('NV03','2026-12-19','SANG','2026-12-08 21:08'),('NV07','2026-12-19','SANG','2026-12-11 14:26'),('NV08','2026-12-19','SANG','2026-12-11 17:53'),
('NV02','2026-12-19','TRUA','2026-12-09 12:16'),('NV04','2026-12-19','TRUA','2026-12-10 18:42'),('NV05','2026-12-19','TRUA','2026-12-09 20:35'),('NV06','2026-12-19','TRUA','2026-12-10 09:17'),('NV08','2026-12-19','TRUA','2026-12-11 17:53'),
('NV01','2026-12-19','CHIEU','2026-12-08 19:24'),('NV03','2026-12-19','CHIEU','2026-12-08 21:08'),('NV04','2026-12-19','CHIEU','2026-12-10 18:42'),('NV06','2026-12-19','CHIEU','2026-12-10 09:17'),('NV07','2026-12-19','CHIEU','2026-12-11 14:26'),
('NV01','2026-12-20','SANG','2026-12-08 19:24'),('NV02','2026-12-20','SANG','2026-12-09 12:16'),('NV05','2026-12-20','SANG','2026-12-09 20:35'),('NV07','2026-12-20','SANG','2026-12-11 14:26'),('NV08','2026-12-20','SANG','2026-12-11 17:53'),
('NV02','2026-12-20','TRUA','2026-12-09 12:16'),('NV03','2026-12-20','TRUA','2026-12-08 21:08'),('NV04','2026-12-20','TRUA','2026-12-10 18:42'),('NV06','2026-12-20','TRUA','2026-12-10 09:17'),('NV08','2026-12-20','TRUA','2026-12-11 17:53'),
('NV01','2026-12-20','CHIEU','2026-12-08 19:24'),('NV04','2026-12-20','CHIEU','2026-12-10 18:42'),('NV05','2026-12-20','CHIEU','2026-12-09 20:35'),('NV06','2026-12-20','CHIEU','2026-12-10 09:17'),('NV07','2026-12-20','CHIEU','2026-12-11 14:26');
GO

CREATE PROCEDURE sp_PhanCaThamLam
AS
BEGIN
    SET NOCOUNT ON;
    DELETE FROM ChamCong;
    DELETE FROM ChuyenNhuongCa;
    DELETE FROM LichPhanCa;

    DECLARE @NgayLam DATE, @MaCa VARCHAR(10), @SoCan INT, @i INT, @SelectedNV VARCHAR(10);

    DECLARE cur_NhuCau CURSOR FOR 
    SELECT NgayLam, MaCa, SoNhanVienCan 
    FROM NhuCauNhanSu 
    ORDER BY NgayLam ASC, CASE MaCa WHEN 'SANG' THEN 1 WHEN 'TRUA' THEN 2 ELSE 3 END ASC;

    OPEN cur_NhuCau;
    FETCH NEXT FROM cur_NhuCau INTO @NgayLam, @MaCa, @SoCan;

    WHILE @@FETCH_STATUS = 0
    BEGIN
        SET @i = 1;
        WHILE @i <= @SoCan
        BEGIN
            SET @SelectedNV = NULL;

            SELECT TOP 1 @SelectedNV = dk.MaNV
            FROM DangKiCa dk
            JOIN NhanSu ns ON dk.MaNV = ns.MaNV
            WHERE dk.NgayDangKi = @NgayLam 
              AND dk.MaCa = @MaCa 
              AND dk.TrangThai = N'Hợp lệ'
              AND ns.VaiTro = N'Nhân viên'
              AND ns.TrangThai = N'Đang làm'
              AND NOT EXISTS (
                  SELECT 1 FROM LichPhanCa lpc 
                  WHERE lpc.NgayLam = @NgayLam AND lpc.MaCa = @MaCa AND lpc.MaNV = dk.MaNV
              )
            ORDER BY 
                (SELECT COUNT(*) FROM LichPhanCa lpc WHERE lpc.MaNV = dk.MaNV) ASC,
                dk.ThoiDiemGui ASC;

            IF @SelectedNV IS NOT NULL
            BEGIN
                INSERT INTO LichPhanCa (NgayLam, MaCa, MaNV, TrangThaiLich)
                VALUES (@NgayLam, @MaCa, @SelectedNV, N'Dự thảo');
            END

            SET @i = @i + 1;
        END
        FETCH NEXT FROM cur_NhuCau INTO @NgayLam, @MaCa, @SoCan;
    END

    CLOSE cur_NhuCau;
    DEALLOCATE cur_NhuCau;
END;
GO