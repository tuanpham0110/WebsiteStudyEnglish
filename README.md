# EnglishAI

Nền tảng học tiếng Anh với AI: chat có sửa lỗi, luyện nói bằng giọng nói realtime, nhập vai, từ vựng (spaced repetition), ngữ pháp, nghe, đọc, viết, phát âm và theo dõi tiến độ.

- **Frontend:** React 19 + Vite 8 + TypeScript + Tailwind CSS 4, build thành site tĩnh.
- **Backend:** Cloudflare Pages Functions (Hono) — cùng domain với frontend.
- **Database & Auth:** Supabase (PostgreSQL, Auth, Row Level Security).
- **AI:** Google Gemini API — `gemini-3.5-flash-lite` cho văn bản, `gemini-3.8-live` cho hội thoại giọng nói realtime (WebSocket trực tiếp từ trình duyệt bằng ephemeral token).

Chi phí khởi đầu có thể là **0 đ** với gói miễn phí của Cloudflare, Supabase và Gemini API — xem giới hạn thật trong [docs/SERVICES_AND_COSTS.md](docs/SERVICES_AND_COSTS.md).

## Trạng thái

| Phần | Trạng thái | Ghi chú |
|---|---|---|
| Giao diện 32 trang, responsive, sáng/tối | Hoạt động | Kiểm thử e2e trên desktop và mobile |
| Schema DB, RLS, quota, migrations, seed | Hoạt động | Kiểm thử trên PostgreSQL thật (PGlite); cần chạy trên Supabase của bạn |
| API (chat streaming, đánh giá, phiên nói, xóa tài khoản) | Hoạt động | Kiểm thử trong runtime Workers (`wrangler pages dev`) |
| Đường ống realtime voice trong trình duyệt | Hoạt động | Kiểm thử với micro giả + server giả lập giao thức Gemini Live |
| Gọi Gemini thật (text + Live) | Hoạt động | Key thuộc project không billing; kiểm tra lại bằng `npm run smoke:gemini` |
| Supabase thật (đăng ký, RLS hai tài khoản) | Hoạt động | Kiểm tra lại bằng `npm run test:rls:remote` |
| Email xác minh / đặt lại mật khẩu | **Chờ cấu hình** | SMTP mặc định của Supabase chỉ gửi 2 email/giờ và chỉ tới email thành viên team |
| URL công khai | Hoạt động | https://englishai-pdt.pages.dev — sau mỗi lần deploy chạy `npm run smoke:prod`; xem [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) |
| Ôn từ bằng FSRS (ts-fsrs, FSRS-7) | Hoạt động | Từ cũ chuyển sang bằng cách phát lại lịch sử ôn; chỉnh tỉ lệ nhớ mục tiêu trong Cài đặt |
| Bạn bè (mã 8 ký tự) + bảng xếp hạng tuần | Hoạt động | Bảng toàn hệ thống chỉ hiện người tự bật; XP giới hạn mỗi ngày |
| Gói Pro 49.000 đ/tháng (chuyển khoản VietQR, admin duyệt) | Hoạt động | **Chờ cấu hình** tài khoản nhận tiền trong Quản trị; quét QR thử trước khi mở bán |
| Nhắc học bằng Web Push | Hoạt động | **Chờ cấu hình** khóa VAPID + lịch pg_cron — [DEPLOYMENT §4.3](docs/DEPLOYMENT.md#43-nhắc-học-bằng-thông-báo-đẩy) |
| Đồng bộ nhật ký giọng nói giữa thiết bị | Hoạt động | Supabase Storage riêng tư, 20 bản (Pro 60) |
| Sổ lỗi sai (câu AI sửa + câu bài tập làm sai → thẻ ôn FSRS) | Hoạt động | Đã lên production (06/12/2026) — [DEPLOYMENT](docs/DEPLOYMENT.md#sổ-lỗi-sai-và-bài-học-hôm-nay-06122026) |
| Bài học hôm nay (~10 phút: từ đến hạn, lỗi cũ, ngữ pháp, chủ đề nói) | Hoạt động | Ghép theo quy tắc từ dữ liệu của người học, không gọi AI; tiến độ trong ngày lưu trên thiết bị |
| Giao diện theo mùa (Tết Nguyên đán, Giáng sinh) | Hoạt động | Tự đổi theo ngày, hoặc chọn tay/tắt ở nút trang trí và trong Cài đặt. Bảng ngày Tết có đến 2035 (`src/lib/season.ts`) |
| Góc Tết (hái lộc mỗi ngày, từ vựng, thiệp PNG, đố vui, nhập vai) | Hoạt động | Nội dung tĩnh, không gọi AI (trừ nhập vai); lộc đã hái lưu trên thiết bị |
| Lộ trình từ số 0 (24 bài cho người mới) | Hoạt động | Nội dung nằm trong app (`src/features/course/course.json`), không gọi AI; câu sai lặp lại đến khi đúng, từ của bài vào sổ từ để ôn |
| Kho nội dung: 929 từ, 43 bài ngữ pháp, 94 động từ bất quy tắc | Hoạt động | Do AI soạn, chưa có giáo viên thẩm định; cần nạp vào DB bằng `npm run content:load` hoặc migration |
| Tìm nhanh Ctrl/⌘+K, luyện gõ từ | Hoạt động | Tìm trang, bài học, tình huống, từ vựng; gõ từ đến hạn sẽ cập nhật lịch ôn FSRS |

**Chỉ dùng Gemini miễn phí:** tạo API key trong project Google Cloud **không liên kết billing** để vượt hạn mức chỉ bị từ chối (HTTP 429), không bị tính tiền — làm theo [DEPLOYMENT §4.2](docs/DEPLOYMENT.md#42-gemini-chỉ-dùng-gói-miễn-phí-không-phát-sinh-phí).

Trong code, các tính năng AI **tắt khi không đặt biến** (`AI_TEXT_ENABLED`, `AI_VOICE_ENABLED`) hoặc thiếu khóa; `wrangler.toml` của production bật cả hai. Khi tắt, giao diện báo rõ "chưa được bật" thay vì hiển thị kết quả giả.

## Chạy trên máy

Yêu cầu Node.js ≥ 24 (phù hợp với `ts-fsrs` 6).

```bash
npm install
cp .env.example .env.local          # điền VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY
cp .dev.vars.example .dev.vars      # điền khóa phía server (không commit)
npm run dev:api                     # build + chạy API ở http://127.0.0.1:8788
npm run dev                         # frontend ở http://localhost:5173 (proxy /api → 8788)
```

Không có Supabase vẫn mở được trang giới thiệu; các trang cần đăng nhập sẽ hiện hướng dẫn cấu hình.

## Lệnh

| Lệnh | Mô tả |
|---|---|
| `npm run check` | Lint + typecheck + build thử + toàn bộ test (giống CI) |
| `npm run build` | Typecheck toàn bộ + build `dist/` |
| `npm test` | Unit/integration: DB (RLS, quota), API, logic frontend |
| `npm run test:e2e` | Playwright trên Chromium (desktop + mobile) |
| `npm run smoke:gemini` | Kiểm tra Gemini thật (text, JSON, ephemeral token, phiên Live) |
| `npm run test:rls:remote` | Kiểm tra RLS với 2 tài khoản thật trên Supabase của bạn |
| `npm run gen:seed` | Sinh lại migration nội dung từ `content/*.mjs` |
| `npm run content:load` | Xem nội dung nào còn thiếu trên DB thật; thêm `-- --write` để nạp (chỉ thêm, không sửa/xóa) |
| `npm run db:types` | Sinh lại `shared/database.types.ts` từ migrations — chạy sau mỗi migration mới (test DB báo lỗi nếu file cũ) |
| `npm run gen:vapid` | Sinh khóa VAPID + `CRON_SECRET` cho nhắc học |
| `npm run deploy:proxy` | Deploy Worker proxy Gemini (trước khi deploy Pages) |
| `npm run deploy` | Build + `wrangler pages deploy` |
| `npm run smoke:prod` | Kiểm tra production sau deploy (tài khoản tạm, tự xóa) |

## Tài liệu

- [Đối chiếu nhận xét, các sửa đổi và cấu hình cần bổ sung](docs/REVIEW_AND_FIXES.md)
- [Kiến trúc & luồng dữ liệu](docs/ARCHITECTURE.md)
- [Dịch vụ, chi phí, giới hạn miễn phí đã xác minh](docs/SERVICES_AND_COSTS.md)
- [Hướng dẫn deploy từng bước](docs/DEPLOYMENT.md)
- [Kiểm thử & checklist kiểm thử thực tế](docs/TESTING.md)

## Cấu trúc thư mục

```
src/            Frontend (React)
  features/     Mỗi trang/tính năng một thư mục (chat, speaking, vocabulary…)
  components/   UI kit, layout, component dùng chung
  lib/          API client, audio/PCM, realtime client, speech, SRS, so khớp văn bản
server/         API (Hono) — routes, AI providers, evaluation service, data layer
functions/      Điểm vào Cloudflare Pages Functions (/api/*)
shared/         Hằng số, schema Zod, kịch bản nhập vai — dùng chung FE/BE
supabase/       migrations/ (schema + seed) và tests/ (RLS trên PGlite)
content/        Nội dung học gốc (từ vựng, ngữ pháp, bài đọc, bài nghe…)
e2e/            Playwright
scripts/        Sinh seed, smoke test tích hợp thật
```
#
