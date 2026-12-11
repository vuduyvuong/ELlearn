# Hướng dẫn Deploy Cloud (Hướng A: Neon / Supabase + Render + Vercel)

Kiến trúc đề xuất không cần quản trị VPS, có sẵn SSL, Connection Pooler, backup tự động và chi phí khởi đầu 0đ:

- **PostgreSQL Database**: [Neon](https://neon.tech) hoặc [Supabase](https://supabase.com) (Region: **Singapore** để tối ưu độ trễ cho người dùng Việt Nam).
- **Backend API (NestJS)**: [Render](https://render.com) (hoặc Railway), region **Singapore**.
- **Frontend Web (Next.js 16)**: [Vercel](https://vercel.com).

---

## Bước 1: Khởi tạo PostgreSQL trên Neon hoặc Supabase

### Chọn Supabase
1. Tạo Project mới tại **Singapore (`ap-southeast-1`)**.
2. Vào **Project Settings → Database → Connection String**:
   - **Transaction Pooler (cổng `6543`)** → copy làm `DATABASE_URL` (nhớ giữ `?pgbouncer=true&connection_limit=10`).
   - **Direct connection (cổng `5432`)** → copy làm `DIRECT_URL`.

### Hoặc chọn Neon
1. Tạo Project mới tại **AWS Asia Pacific (Singapore)**.
2. Copy 2 chuỗi kết nối trong tab **Connection Details**:
   - Bật **Connection pooling** (`-pooler` trong host) → dùng làm `DATABASE_URL`.
   - Tắt **Connection pooling** (direct host) → dùng làm `DIRECT_URL`.

---

## Bước 2: Chạy Migration & Nạp Học liệu IELTS an toàn (từ máy Local 1 lần đầu)

Tạm đặt `DATABASE_URL` và `DIRECT_URL` của Neon/Supabase vào shell rồi chạy:

```powershell
cd d:\personalproject\ELlearn\english-app\backend

# 1. Tạo toàn bộ bảng + extension pg_trgm + GIN indexes (1 lệnh duy nhất)
npx prisma migrate deploy

# 2. Nạp trọn bộ học liệu IELTS (100% upsert an toàn, không xóa dữ liệu học viên)
npm run seed:curriculum

# 3. Tạo tài khoản Quản trị viên Production với mật khẩu mạnh (>= 10 ký tự)
$env:ADMIN_EMAIL="admin@ten-mien-cua-ban.vn"
$env:ADMIN_PASSWORD="MatKhauManh!2026"
npm run seed:admin
```

> **Lưu ý an toàn**: KHÔNG chạy `npm run seed:demo` trên Production để tránh tạo tài khoản demo công khai. Sau này mỗi lần bạn thêm Unit/Từ vựng/Reading mới, chỉ cần chạy lại `npm run seed:curriculum` — toàn bộ `SrsCard`, `TestAttempt` và `UserProgress` của học viên được giữ nguyên 100%.

---

## Bước 3: Deploy Backend NestJS lên Render

1. Đẩy thư mục `english-app` lên GitHub.
2. Trên Render, chọn **New → Blueprint** và chọn repo (tự đọc sẵn [render.yaml](render.yaml)), hoặc tạo Web Service thủ công với:
   - **Root Directory**: `backend`
   - **Build Command**: `npm ci --include=dev && npm run build:prod`
   - **Start Command**: `npm run start:deploy` *(tự chạy `prisma migrate deploy` trước khi bật NestJS)*
   - **Health Check Path**: `/api/health`
3. Điền các **Environment Variables** trên Render (hoặc bấm **Add from .env** và dán nội dung từ file `.env.render.local` đã tạo sẵn ở máy):

| Biến | Giá trị |
| :--- | :--- |
| `NODE_ENV` | `production` |
| `DATABASE_URL` | Pooled PostgreSQL URL từ Neon (`-pooler` + `?sslmode=require`) |
| `DIRECT_URL` | Direct PostgreSQL URL từ Neon (không `-pooler` + `?sslmode=require`) |
| `JWT_SECRET` | Chuỗi ngẫu nhiên dài ≥ 32 ký tự *(phải trùng 100% với Vercel)* |
| `FRONTEND_URL` | `https://ten-app-cua-ban.vercel.app,https://*.vercel.app` |
| `GEMINI_API_KEY` | Khóa Google AI Studio (bật Coach Oliver Gemini + Gemini TTS) |
| `ENABLE_PRO_BILLING` | `false` |
| `DONATE_ENABLED` | `true` |
| `DONATE_BANK_CODE` | Mã ngân hàng nhận Donate (VD: `MB`, `VCB`, `TCB`, `ACB`...) |
| `DONATE_ACCOUNT_NUMBER` | Số tài khoản nhận Donate |
| `DONATE_ACCOUNT_NAME` | Tên chủ tài khoản không dấu |

4. Kiểm tra sau deploy: truy cập `https://<ten-backend>.onrender.com/api/health` → thấy `"status": "ok", "db": "connected"`.

---

## Bước 4: Deploy Frontend Next.js lên Vercel

1. Trên Vercel, chọn **Add New Project** → trỏ **Root Directory** vào `frontend`.
2. Điền **Environment Variables** trên Vercel:

| Biến | Giá trị |
| :--- | :--- |
| `NEXT_PUBLIC_API_URL` | `https://<ten-backend>.onrender.com/api` |
| `INTERNAL_API_URL` | `https://<ten-backend>.onrender.com/api` |
| `NEXT_PUBLIC_DIRECT_API_URL` | `https://<ten-backend>.onrender.com/api` *(tránh timeout Vercel Hobby cho `/api/ai/*` & `/api/audio/*`)* |
| `NEXT_PUBLIC_SITE_URL` | `https://<ten-app>.vercel.app` |
| `NEXTAUTH_URL` | `https://<ten-app>.vercel.app` |
| `NEXTAUTH_SECRET` | Chuỗi bí mật ngẫu nhiên ≥ 32 ký tự |
| `JWT_SECRET` | **Phải trùng khớp 100%** với `JWT_SECRET` trên Render |

3. Bấm **Deploy**. Sau khi có domain Vercel thật, quay lại Render cập nhật `FRONTEND_URL` cho khớp chính xác domain Vercel rồi restart Backend.

---

## Bước 5: Lưu trữ Upload & Backup khi tăng trưởng
- **Media Upload**: Khi cho phép Admin upload ảnh/audio mới trên Render, nên trỏ lưu trữ sang **Cloudflare R2** hoặc **Supabase Storage** (vì ổ đĩa cục bộ Render reset sau mỗi lần redeploy).
- **Backup DB**: Cả **Neon** (Point-in-Time Restore) và **Supabase** (Daily Backups) đều tự động sao lưu; bạn vẫn nên định kỳ xuất 1 bản `pg_dump` về máy trước khi chạy migration thay đổi lớn.
