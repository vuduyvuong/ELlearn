# ELlearn IELTS — Full-Stack IELTS Learning Platform (Foundation → Band 8.0+)

Nền tảng học tiếng Anh & luyện thi IELTS toàn diện dành riêng cho người Việt, thiết kế theo kiến trúc full-stack chuẩn sản xuất (lấy cảm hứng kiến trúc từ dự án Haru Japanese) kết hợp hệ thẩm mỹ **Oxford Editorial** và gia sư giọng nói **Coach Oliver AI**.

## 1. Công nghệ & Kiến trúc

- **Frontend (`frontend/`)**: Next.js 16 (App Router, Turbopack), React 19, TypeScript 5, Tailwind CSS 4, TanStack Query, Zustand, NextAuth (Credentials + Google OAuth), Framer Motion, Recharts, PWA Offline Sync.
- **Backend (`backend/`)**: NestJS 11, TypeScript 5, Prisma ORM 6, PostgreSQL (`pg_trgm`), Redis (fallback in-memory), JWT + Role Guards, `bcryptjs`, Zod, FSRS-5 Spaced Repetition, Dual-Accent TTS (`msedge-tts` UK/US/VN + Gemini Native Audio TTS), Coach Oliver AI (RAG + Voice Roleplay + Pronunciation Coach + AI Listening Generator).

## 2. Lộ trình 5 cấp độ IELTS (`IeltsLevel`)

| Cấp độ | Mã Enum | Mục tiêu | Trọng tâm |
| :--- | :--- | :--- | :--- |
| **Foundation** | `FOUNDATION` | Band 3.5 – 4.5 | 44 âm IPA, trọng âm từ, thì cốt lõi & giao tiếp cơ bản |
| **Band 5.5** | `BAND_5` | Band 5.0 – 5.5 | Câu ghép, IELTS Reading/Listening cơ bản & mở rộng từ vựng |
| **Band 6.5** | `BAND_6` | Band 6.0 – 6.5 | Academic Vocabulary, Paraphrasing, Cohesion & Coherence |
| **Band 7.5** | `BAND_7` | Band 7.0 – 7.5 | Đảo ngữ, mệnh đề phân từ, Collocations học thuật & Task 2 |
| **Band 8.0+** | `BAND_8` | Band 8.0 – 9.0 | Ngôn ngữ học thuật tinh tế, Idiomatic Precision & IELTS Mastery |

## 3. Các phân hệ chính

1. **Lộ trình & Bài học (`/courses`, `/lessons/[slug]`)**: 5 khóa học × 25 bài học chuẩn IELTS (4 phần: Từ vựng + nạp SRS, Ngữ pháp 4 tầng + Hội thoại/Bài đọc, Bài tập & Quiz cuối bài, Gốc từ & Cụm động từ + Thảo luận).
2. **Kho Từ vựng & Mini-Games (`/vocabulary`)**: Lọc theo Band/Bài/Loại từ, phiên âm IPA UK & US, nghe phát âm 2 giọng Anh–Mỹ, Family Words, Collocations, Flashcard 3D & 3 mini-game tương tác.
3. **Ngữ pháp IELTS 4 tầng & Bài tập (`/grammar`, `/grammar/practice`)**: Giải thích 4 tầng (*Bản chất IELTS · Công thức ghép · Ví dụ nâng Band · Bẫy hay mất điểm*) + kho bài tập trắc nghiệm & điền từ tự động chấm.
4. **Phonics & IPA Studio + Gốc từ & Phrasal Verbs (`/phonics`)**:
   - Bảng **44 âm IPA chuẩn** (Nguyên âm đơn, Nguyên âm đôi, Phụ âm hữu thanh/vô thanh) kèm khẩu hình, lỗi sai người Việt hay gặp và Minimal Pairs.
   - **30 Gốc từ Latin–Hy Lạp (Word Roots)** mở rộng vốn từ học thuật theo cụm.
   - **40 Cụm động từ & Academic Synonyms (Phrasal Verbs)** so sánh Speaking vs Academic Writing.
   - **Trắc nghiệm phát âm, trọng âm & cụm động từ**.
5. **Đọc hiểu Academic & Luyện Dịch/Paraphrase Việt → Anh (`/reading`)**: 15 bài đọc IELTS Academic có trích dẫn bằng chứng (`evidenceQuote`) & giải thích tiếng Việt; 15 bộ luyện dịch/paraphrase Việt–Anh chấm 2 tầng (Rule-based NLP + AI Band Examiner).
6. **Flashcard FSRS + Audio/Dictation + AI Listening Studio (`/flashcard`)**: Thuật toán FSRS-5 dự báo lịch ôn + PWA Offline Queue + Studio nghe chép chính tả + AI sinh bài nghe IELTS 100% tiếng Anh.
7. **Luyện thi IELTS & Đề thi Thích ứng Adaptive (`/ielts/[level]`, `/quiz/[testId]`, `/quiz/adaptive/[level]`)**: Dự báo tỷ lệ đạt Band mục tiêu (`Readiness`), đề thi thử theo Band và bài kiểm tra thích ứng 3 tầng độ khó.
8. **Coach Oliver — Gia sư IELTS AI 3D & Đối thoại Giọng nói 1–1**: Hỏi đáp RAG trực tiếp từ dữ liệu bài học, nhớ thông tin học viên dài hạn, **24 kịch bản Voice Roleplay** (IELTS Speaking Part 1/2/3, Đời sống, Đại học & Công sở), phân tích điểm yếu & tạo bài luyện vá lỗ hổng, chấm phát âm.
9. **Kế hoạch học 2 tiếng/ngày (120 phút) & Dashboard (`/dashboard`, `/progress`, `/settings`)**: Tự tổng kết hoạt động hôm qua, chia 6 chặng kỹ năng, biểu đồ 7 ngày Recharts & Huy hiệu Oxford.
10. **Gói ELlearn Pro, Pháp lý & Quản trị (`/pricing`, `/terms`, `/admin`)**: VietQR MB Bank + SePay webhook (mặc định mở miễn phí qua `ENABLE_PRO_BILLING=false`), trang quản trị CRUD cho Admin.

## 4. Hướng dẫn chạy Local

### Bước 1: Cơ sở dữ liệu PostgreSQL
Tạo database `ellearn_db` trên PostgreSQL cục bộ (hoặc chạy `docker compose up -d`), sau đó cập nhật `DATABASE_URL` trong `backend/.env`.

### Bước 2: Cài đặt, Migrate & Seed Backend
```bash
cd backend
npm install
npx prisma migrate deploy
npx prisma db seed
npm run start:dev
```
API chạy tại `http://localhost:3001/api`. *(Lưu ý: `npx prisma migrate deploy` đã tự động tạo luôn extension `pg_trgm` và các index tìm kiếm. Xem thêm [DEPLOY_CLOUD.md](DEPLOY_CLOUD.md) khi deploy lên Neon/Supabase + Render + Vercel.)*

### Bước 3: Cài đặt & Chạy Frontend
```bash
cd frontend
npm install
npm run dev
```
Mở trình duyệt tại `http://localhost:3000`.

### Tài khoản mẫu (sau khi seed)
- **Học viên**: `hocvien@ellearn.vn` / `Student123!`
- **Admin**: `admin@ellearn.vn` / `Admin123!`
