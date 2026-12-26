# Hướng dẫn deploy

Kết quả: website công khai qua HTTPS tại `https://<tên-project>.pages.dev`, API cùng domain ở `/api/*`, dữ liệu trên Supabase, AI qua Gemini. Không cần mua domain.

Thời gian: khoảng 30–45 phút cho lần đầu.

## 0. Chuẩn bị

- Node.js ≥ 24, Git (theo yêu cầu của `ts-fsrs` 6).
- Tài khoản miễn phí: [Cloudflare](https://dash.cloudflare.com/sign-up), [Supabase](https://supabase.com/dashboard), [Google AI Studio](https://aistudio.google.com/).
- `npm install` trong thư mục dự án.

## 1. Supabase — database & đăng nhập

1. **Tạo project** (Dashboard → New project). Chọn region gần người dùng (ví dụ Singapore cho Việt Nam). Lưu mật khẩu database.
2. **Lấy khóa** (Project Settings → API Keys):
   - `Project URL` → `https://<ref>.supabase.co`
   - **Publishable key** (`sb_publishable_…`) → dùng ở frontend và server.
   - **Secret key** (`sb_secret_…`) → **chỉ** dùng ở server. Không dán vào frontend, không commit.
3. **Chạy migrations** — chọn một cách:
   - _SQL Editor_: với DB mới, chạy từng file `.sql` trong `supabase/migrations/` theo thứ tự tên (schema → seed → CMS/rate limit). Với DB đã có dữ liệu, chỉ chạy migration chưa áp dụng. Seed hiện tại chỉ thêm nội dung còn thiếu để giữ chỉnh sửa từ CMS.
   - _Supabase CLI_: `npx supabase@latest login`, `npx supabase@latest init` (nếu chưa có `supabase/config.toml`), `npx supabase@latest link --project-ref <ref>`, rồi `npx supabase@latest db push`.
4. **Kiểm tra RLS**: Table Editor → mỗi bảng trong `public` phải hiện "RLS enabled".
5. **Cấu hình Authentication**:
   - Sign In / Providers → Email: bật.
   - URL Configuration:
     - **Site URL**: `https://<tên-project>.pages.dev` (điền sau khi có URL ở bước 3; tạm thời có thể để `http://localhost:5173`).
     - **Redirect URLs**: thêm `https://<tên-project>.pages.dev/auth/callback`, `https://<tên-project>.pages.dev/reset-password`, và cho dev `http://localhost:5173/**`.
   - **Email**: SMTP mặc định chỉ gửi 2 email/giờ tới thành viên team. Trước khi mở công khai, cấu hình SMTP riêng (Authentication → SMTP Settings). Khi chỉ thử nghiệm, có thể tắt "Confirm email" để đăng ký xong là đăng nhập được (đặt lại mật khẩu vẫn cần SMTP).
6. **Cấp quyền quản trị cho bạn** (sau khi đã đăng ký tài khoản trên web), chạy trong SQL Editor:
   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'email-cua-ban@example.com');
   ```
   Người dùng không thể tự làm việc này (đã kiểm thử).

## 2. Gemini API key

1. Vào [AI Studio → API keys](https://aistudio.google.com/app/apikey) → Create API key. Chọn project và chế độ billing sau khi xem điều khoản xử lý dữ liệu/đối tượng người dùng. Gói miễn phí có thể dùng nội dung để cải thiện sản phẩm; không tự động bật billing trong ứng dụng.
2. Mở [AI Studio → Rate limits](https://aistudio.google.com/rate-limit), ghi lại hạn mức model rồi chỉnh `LIMIT_GLOBAL_AI_PER_MINUTE`, `LIMIT_GLOBAL_AI_PER_DAY`, `LIMIT_VOICE_CONCURRENT_GLOBAL` trong `wrangler.toml` thấp hơn hạn mức thật.
3. Kiểm tra key hoạt động thật (dùng vài lượt quota):
   ```bash
   GEMINI_API_KEY=... npm run smoke:gemini
   ```
   Bốn kiểm tra phải PASS: text, JSON, ephemeral token, phiên Live trả về audio + transcript. Nếu bước Live báo 404/400, đổi `GEMINI_LIVE_MODEL` theo trang [Models](https://ai.google.dev/gemini-api/docs/models); nếu ephemeral token lỗi do phiên bản API, thử `GEMINI_LIVE_API_VERSION=v1alpha`.

## 3. Cloudflare Pages — website + API

`wrangler.toml` chứa `pages_build_output_dir` nên nó là **nguồn cấu hình** cho biến (`[vars]`): sửa biến trong file rồi deploy lại; dashboard chỉ hiển thị, không sửa được. Secret thì đặt riêng bằng lệnh `wrangler pages secret`.

### Cách A — Direct Upload bằng Wrangler (nhanh nhất)

Lưu ý: project tạo kiểu Direct Upload **không chuyển sang Git integration được**. Nếu muốn deploy tự động từ GitHub, dùng Cách B.

```bash
npx wrangler login
npx wrangler pages project create englishai --production-branch main

# Secret phía server (mỗi lệnh sẽ hỏi giá trị; không lưu vào file)
npx wrangler pages secret put SUPABASE_URL --project-name englishai
npx wrangler pages secret put SUPABASE_PUBLISHABLE_KEY --project-name englishai
npx wrangler pages secret put SUPABASE_SECRET_KEY --project-name englishai
npx wrangler pages secret put GEMINI_API_KEY --project-name englishai
npx wrangler pages secret list --project-name englishai
```

Bật tính năng AI khi đã có key: trong `wrangler.toml` sửa

```toml
AI_TEXT_ENABLED = "true"
AI_VOICE_ENABLED = "true"
```

Build với giá trị **công khai** cho frontend rồi deploy (thư mục `functions/` được tải lên tự động khi chạy từ thư mục gốc dự án):

```bash
# PowerShell:  $env:VITE_SUPABASE_URL="https://<ref>.supabase.co"; $env:VITE_SUPABASE_PUBLISHABLE_KEY="sb_publishable_..."
# Bash:
export VITE_SUPABASE_URL=https://<ref>.supabase.co
export VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
npm run build
npx wrangler pages deploy dist --project-name englishai --branch main
```

Wrangler in ra URL deploy. URL production là `https://englishai.pages.dev` (nếu tên `englishai` đã có người dùng, Cloudflare sẽ cấp tên khác — dùng đúng URL được in ra).

### Cách B — Git integration (deploy tự động khi push)

1. Đẩy mã lên GitHub/GitLab (không commit `.env.local`, `.dev.vars`).
2. Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git → chọn repo.
3. Build settings: Framework preset **React (Vite)**, build command `npm run build`, output `dist`. Node lấy từ file `.node-version` (22).
4. Biến build-time `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`: đặt trong Settings → Variables and Secrets. Nếu dashboard không cho sửa vì `wrangler.toml` là nguồn cấu hình, tạo file `.env.production` chứa **đúng hai giá trị công khai** này (URL và publishable key — không phải secret), bỏ dòng `.env.*` tương ứng trong `.gitignore` để commit file này.
5. Đặt 4 secret như Cách A (`wrangler pages secret put … --project-name <tên>`), rồi Retry deployment.

### Sau khi có URL

1. Quay lại Supabase → Authentication → URL Configuration, đặt **Site URL** và **Redirect URLs** đúng URL thật (bước 1.5).
2. Mở `https://<url>/api/health` → phải thấy `{"ok":true,"database":true,"features":{"aiText":true,"aiVoice":true}}`.
3. CORS: API cùng domain với site nên không cần cấu hình thêm. Chỉ khi gọi API từ domain khác (ví dụ API deploy riêng thành Worker) mới cần thêm domain đó vào `ALLOWED_ORIGINS` và vào `connect-src` của CSP trong `public/_headers`.
4. Domain riêng (tùy chọn): Pages → Custom domains. Nhớ thêm domain vào Supabase Redirect URLs.

## 4. Tính năng mở rộng (đều miễn phí)

### 4.1 Migration 01/12/2026

Chạy `supabase/migrations/20261201000001_social_billing_push_sync.sql` **sau** ba migration trước (hoặc `db push`). Migration này thêm:

- FSRS (`user_vocabulary.fsrs_card`, `user_settings.desired_retention`). Từ cũ tự chuyển sang FSRS ở lần ôn kế tiếp bằng cách phát lại lịch sử ôn đã lưu; không cần chạy script.
- Bạn bè, bảng xếp hạng tuần, gói Pro (đơn chuyển khoản), Web Push, đồng bộ nhật ký giọng nói.
- Bucket Storage riêng tư `voice-journal` (600 KB/file, chỉ `audio/wav`) và chính sách truy cập theo thư mục người dùng. Kiểm tra: Storage → Buckets → `voice-journal` hiện **Private**.

### 4.2 Gemini chỉ dùng gói miễn phí (không phát sinh phí)

Google xác nhận: project **không liên kết billing** thì khi vượt hạn mức, API trả lỗi 429 thay vì tính tiền. Ứng dụng không thể tự biết project của key có billing hay không, nên hãy làm đúng các bước:

1. Tạo key trong [AI Studio](https://aistudio.google.com/app/apikey) với một project **mới, riêng cho EnglishAI**.
2. Mở [Google Cloud Console → Billing → My projects](https://console.cloud.google.com/billing/projects): project đó phải ở trạng thái **Billing disabled**. Không bấm “Set up billing”/“Upgrade” trong AI Studio.
3. Trong AI Studio, trang API keys phải ghi tier **Free**.
4. Đặt `LIMIT_GLOBAL_AI_PER_DAY`, `LIMIT_GLOBAL_AI_PER_MINUTE` thấp hơn hạn mức trong [AI Studio → Rate limits](https://aistudio.google.com/rate-limit) để người dùng nhận thông báo rõ ràng trước khi Google trả 429.
5. Nếu sau này ai đó liên kết billing cho project này, các trần trong ứng dụng vẫn giới hạn số yêu cầu, **nhưng không còn bảo đảm 0 đồng**. Kiểm tra lại bước 2 định kỳ.

Gói Pro **không** nâng các trần toàn hệ thống, nên bán Pro không làm vượt hạn mức miễn phí; người dùng Pro chỉ có phần chia lớn hơn trong cùng hạn mức đó (đã ghi rõ trên trang Gói Pro và Điều khoản).

### 4.3 Nhắc học bằng thông báo đẩy

1. `npm run gen:vapid` → đặt 4 secret: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (`mailto:email-quản-trị`), `CRON_SECRET`:
   ```bash
   npx wrangler pages secret put VAPID_PUBLIC_KEY --project-name englishai
   # … tương tự cho 3 biến còn lại, rồi deploy lại
   ```
2. Supabase → Database → Extensions: bật **pg_cron** và **pg_net** (có trong gói Free).
3. SQL Editor (thay `<url>` và `<CRON_SECRET>`):
   ```sql
   select vault.create_secret('https://<url>', 'englishai_site_url');
   select vault.create_secret('<CRON_SECRET>', 'englishai_cron_secret');
   select cron.schedule(
     'englishai-study-reminders',
     '*/5 * * * *',
     $$
     select net.http_post(
       url := (select decrypted_secret from vault.decrypted_secrets where name = 'englishai_site_url') || '/api/push/dispatch',
       headers := jsonb_build_object(
         'Content-Type', 'application/json',
         'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'englishai_cron_secret')
       ),
       body := '{}'::jsonb,
       timeout_milliseconds := 10000
     );
     $$
   );
   ```
4. Kiểm tra: Cài đặt → Nhắc học → bật thông báo → **Gửi thử**. Lịch chạy xem ở `select * from cron.job_run_details order by start_time desc limit 5;`.

Giới hạn cần biết:
- Mỗi lần chạy xử lý tối đa `PUSH_BATCH_USERS` người (mặc định 12, tối đa 3 thiết bị/người) để không vượt **50 subrequest/lần gọi** của Workers gói Free. Chạy 5 phút/lần → khoảng 144 người cho mỗi khung giờ nhắc. Nếu đông hơn, một số người đến lượt sau khi qua giờ sẽ không được nhắc hôm đó.
- Theo [tài liệu Supabase](https://supabase.com/docs/guides/functions/schedule-functions), pg_net lưu tạm header (gồm `CRON_SECRET`) trong hàng đợi request cho đến khi gửi xong. Lộ secret này chỉ cho phép kích hoạt sớm lượt gửi nhắc (mỗi người tối đa 1 lần/ngày), không truy cập được dữ liệu.
- iPhone/iPad: chỉ nhận thông báo khi người dùng đã thêm web vào Màn hình chính (iOS 16.4+).

### 4.4 Gói Pro (chuyển khoản + admin duyệt)

1. Quản trị → **Gói Pro & thanh toán**: chọn ngân hàng, nhập số tài khoản, tên chủ tài khoản (viết hoa không dấu), liên hệ hỗ trợ, giá (mặc định 49.000 đ/tháng).
2. Bấm **Tạo QR thử 1.000 đ**, quét bằng app ngân hàng: tên người nhận và số tiền phải đúng (không cần chuyển). Sau đó mới bật **Mở bán gói Pro**.
3. Khi có đơn: đối chiếu sao kê theo **nội dung chuyển khoản** (mã `EAI…`) và số tiền → **Xác nhận đã nhận tiền**. Pro được cộng nối tiếp thời hạn. Đơn chờ giữ 3 ngày; đơn hết hạn vẫn xác nhận được nếu tiền về muộn.
4. Tặng Pro cho học viên: nhập mã bạn bè của họ (xem ở trang Cộng đồng).

Không có phí cổng thanh toán. Phí chuyển khoản (nếu có) do ngân hàng quy định. Trước khi bán cho công chúng, bạn cần tự hoàn thiện nghĩa vụ pháp lý (đăng ký kinh doanh, thuế, hóa đơn, chính sách hoàn tiền) — ứng dụng không xử lý các việc này.

## 5. Kiểm thử trên production

Làm theo [TESTING.md → Checklist kiểm thử thực tế](TESTING.md#checklist-kiểm-thử-thực-tế). Tối thiểu:

```bash
# RLS với 2 tài khoản thật (tự tạo và tự xóa tài khoản tạm)
SUPABASE_URL=... SUPABASE_PUBLISHABLE_KEY=... SUPABASE_SECRET_KEY=... npm run test:rls:remote
```

Rồi trên điện thoại và máy tính: đăng ký → onboarding → chat → luyện nói realtime (cho phép micro) → kết thúc → phân tích buổi nói → kiểm tra Dashboard cập nhật.

## Cập nhật sau này

### Nội dung cho người mới và chia lượt AI công bằng (26/12/2026)

Ba migration mới, chạy theo thứ tự nào cũng được:

1. `supabase/migrations/20261226000001_beginner_content.sql`: thêm 683 từ, 30 bài ngữ pháp, 144 bài tập. Chỉ thêm dòng còn thiếu, giữ nguyên nội dung đã sửa trong CMS. Có thể thay bằng `npm run content:load` (xem trước) rồi `npm run content:load -- --write`. Nên nạp **trước** khi deploy, vì trang chủ có nêu số bài ngữ pháp.
2. `supabase/migrations/20261226000002_fair_ai_share.sql`: khi hệ thống đã dùng từ 70% lượt AI trong ngày, người đã dùng nhiều hơn 12 lượt (Pro: 40) phải chờ đến hôm sau, để phần còn lại cho người khác. Phải chạy trong SQL Editor. API cũ và mới đều chạy được trước hoặc sau migration này.

3. `supabase/migrations/20261226000003_service_role_vocabulary.sql`: một dòng `grant` để `npm run content:load` thêm được từ vựng. Phải chạy trong SQL Editor trước khi nạp từ bằng script.

Lộ trình từ số 0 không cần migration: bài học nằm trong frontend. Nếu chưa nạp nội dung, bài vẫn học được nhưng từ không được thêm vào sổ từ.

### Ôn từ vựng nguyên tử (06/12/2026)

**Bắt buộc:** chạy `supabase/migrations/20261206000001_atomic_vocabulary_review.sql` trong SQL Editor **trước khi** deploy frontend mới. Frontend mới lưu mỗi lượt ôn bằng RPC `review_vocabulary`; nếu deploy trước khi có RPC này thì nút chấm điểm ở tab Ôn tập và Quiz sẽ báo lỗi. Migration chỉ thêm một hàm (`security invoker`, RLS và quyền theo cột giữ nguyên), không đổi bảng hay dữ liệu, nên frontend cũ vẫn chạy bình thường sau khi áp dụng.

Kiểm tra sau khi chạy: `select proname from pg_proc where proname = 'review_vocabulary';` trả về 1 dòng.

### Giới hạn lời mời kết bạn và bảng xếp hạng khi hòa điểm (06/12/2026)

Chạy `supabase/migrations/20261206000002_friend_request_limits_leaderboard_ties.sql` trong SQL Editor, nên chạy **trước** frontend mới. Migration:
- thêm bảng `friend_request_log`: người dùng không đọc hay xóa được bảng này; nó tự dọn các dòng cũ hơn 1 ngày;
- thay ba hàm `send_friend_request`, `respond_friend_request`, `get_leaderboard`, giữ nguyên chữ ký hàm;
- không đổi dữ liệu có sẵn.

Sau khi áp dụng:
- Hủy rồi gửi lại lời mời không còn reset giới hạn 20 lời mời/giờ.
- Mỗi người chỉ nhận tối đa 3 lời mời/ngày từ cùng một người.
- Giới hạn 200 bạn được kiểm tra cho cả hai bên khi chấp nhận.
- Bảng xếp hạng chung trả tối đa 50 dòng, kể cả khi nhiều người hòa điểm.

Frontend cũ vẫn chạy, nhưng với hai lý do mới (`recently_sent`, `their_friends_full`) chỉ hiện thông báo chung. Frontend mới hiện thông báo cụ thể.

Kiểm tra sau khi chạy: `select count(*) from public.friend_request_log;` chạy được, trả về số lời mời đang chờ trong 24 giờ qua.

### Sổ lỗi sai và Bài học hôm nay (06/12/2026)

**Bắt buộc:** chạy `supabase/migrations/20261206000003_mistake_cards.sql` trong SQL Editor **trước khi** deploy frontend mới. Nếu chưa có bảng `mistake_cards`, trang Sổ lỗi sai và bước "Sửa lỗi cũ" sẽ báo lỗi tải.

Migration này:
- Thêm bảng `mistake_cards` có RLS. Người dùng chỉ đọc, sửa lịch ôn hoặc xóa thẻ của chính mình, và không tự thêm thẻ được.
- Thêm hai trigger tạo thẻ tự động:
  - Khi AI Chat sửa một câu có lỗi.
  - Khi làm sai bài tập đứng riêng. Bài đọc hiểu, nghe chép và kiểm tra đầu vào không tạo thẻ.
- Giới hạn mỗi người 2000 thẻ.
- Tạo sẵn thẻ từ dữ liệu 60 ngày gần nhất, tối đa 200 thẻ mỗi nguồn cho mỗi người. Trên bảng lớn, bước này có thể mất vài giây.

Bài học hôm nay không cần migration riêng. Tiến độ trong ngày được lưu trên thiết bị (localStorage), còn thời gian học và kết quả vẫn ghi vào `learning_progress` như trước.

Kiểm tra sau khi chạy: `select count(*) from public.mistake_cards;` chạy được. Sau đó gửi một câu sai trong AI Chat: thẻ mới sẽ xuất hiện ở `/app/mistakes`.

### Trạng thái đồng bộ ghi âm (giai đoạn 1)

Áp dụng `supabase/migrations/20261202000004_voice_clip_sync_status.sql` trước khi deploy frontend mới. RPC `list_my_voice_clips()` chỉ trả bản ghi của người gọi và suy ra `ready` khi object tương ứng tồn tại trong bucket `voice-journal`; reservation không có object là `pending`. Không cần backfill cờ trạng thái, không xóa dữ liệu cũ và không thay cách tính quota. Frontend cũ vẫn hoạt động với schema hiện tại, nhưng phải cập nhật frontend để sửa nhãn đồng bộ sai.

Trên staging, kiểm tra upload thất bại → reload vẫn pending → retry thành công → reload ready; kiểm tra tài khoản khác không thấy bản ghi, retry khi hết slot, xóa file/metadata và xóa tài khoản. Test PGlite mô phỏng bảng Storage không thay thế kiểm tra Storage service thật. Lượt sửa này không tự áp dụng migration hoặc deploy production.

### Bản audit 02/12/2026

Mã API mới cần các RPC trong `supabase/migrations/20261202000001_audit_hardening.sql`. Bản rà soát chỉ sửa và kiểm chứng trong repo, chưa áp dụng migration hay deploy lên dịch vụ thật.

1. Sao lưu DB; thử migration trên staging sau toàn bộ migration trước đó, đặc biệt `20261201000001_social_billing_push_sync.sql`.
2. Khi nâng cấp production, tạm ngừng cấp phiên nói mới và chờ token cũ hết hạn theo thời lượng tối đa đã cấu hình (cộng 20 giây của phiên bản cũ). Bước này cũng xử lý token có session đã bị xóa trước khi migration có thể backfill.
3. Áp dụng migration một lần, deploy backend/frontend bằng Node 24+, rồi bật lại cấp phiên nói. Không để API mới chạy trước khi có các RPC mới.
4. Kiểm tra tạo/kết thúc/xóa phiên nói, quota, upload/xóa ghi âm và xóa tài khoản trên staging, rồi chạy smoke test sau triển khai.

Quota realtime giờ giữ **toàn bộ thời lượng được cấp** ngay khi tạo phiên, kể cả kết thúc sớm hoặc lỗi cấp/kết nối token; token phía provider không được thu hồi bằng thao tác kết thúc phiên của ứng dụng. Thời lượng học vẫn là thời gian thực tế, bị chặn ở thời lượng tối đa. Giao diện Cài đặt công bố quy tắc này. Hết phiên trên UI có thể vẫn cần chờ lease hết hạn mới cấp phiên khác.

Storage phải xóa file qua Storage API trước khi xóa metadata. Migration ngăn tạo orphan mới qua thao tác xóa metadata, không tự xóa các object orphan từ trước; kiểm kê và xác nhận riêng trước khi dọn dữ liệu thật. Upload lỗi giữ reservation để có thể thử lại an toàn.

- Mã nguồn: `npm run deploy` (Cách A) hoặc push lên nhánh chính (Cách B).
- Nội dung học: sửa `content/*.mjs` → `npm run gen:seed` → chạy lại file seed trong SQL Editor.
- Thay đổi schema: thêm file migration mới trong `supabase/migrations/` (không sửa file đã chạy trên production) và chạy nó.

## Xử lý sự cố

| Hiện tượng                          | Nguyên nhân thường gặp                                                                  |
| ----------------------------------- | --------------------------------------------------------------------------------------- |
| Trang "Ứng dụng chưa được cấu hình" | Build thiếu `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY`                       |
| `/api/health` báo `database: false` | Thiếu secret `SUPABASE_*` hoặc đặt sai project                                          |
| AI báo "chưa được bật"              | `AI_TEXT_ENABLED`/`AI_VOICE_ENABLED` chưa là `"true"` hoặc thiếu `GEMINI_API_KEY`       |
| Lỗi 429 "hết hạn mức miễn phí"      | Đã chạm hạn mức Gemini free tier trong ngày (đặt lại lúc 0:00 giờ Thái Bình Dương)      |
| Đăng ký không nhận được email       | SMTP mặc định giới hạn 2 email/giờ và chỉ gửi tới thành viên team → cấu hình SMTP riêng |
| Không bật được micro                | Phải mở qua HTTPS; kiểm tra quyền micro của trang trong trình duyệt                     |
| Project Supabase "Paused"           | Gói Free tạm dừng sau 1 tuần không hoạt động → Restore trong dashboard                  |
| Cài đặt báo "chưa cấu hình thông báo đẩy" | Thiếu/sai `VAPID_*` (khóa công khai 87 ký tự, bí mật 43 ký tự) → chạy lại `npm run gen:vapid` |
| Không nhận được nhắc học            | `cron.job_run_details` báo lỗi, `CRON_SECRET` trong Vault khác secret Cloudflare, hoặc hôm đó bạn đã học |
| Đồng bộ ghi âm báo "Kho lưu trữ chưa được tạo" | Chưa chạy migration 01/12/2026 trên project này                               |
| Trang Gói Pro báo "chưa mở đăng ký" | Admin chưa nhập tài khoản nhận tiền và bật "Mở bán gói Pro"                            |
| `npm run build` lỗi `EPERM … dist`  | Thư mục `dist/` do tài khoản Windows khác tạo → xóa bằng PowerShell chạy quyền Administrator |

## Gemini bị chặn theo vị trí (“User location is not supported”)

Cloudflare chạy Pages Functions tại trung tâm dữ liệu gần người truy cập nhất. Người dùng ở Việt Nam thường đi qua **Hong Kong (HKG)**, nơi Gemini API không hỗ trợ, nên mọi lệnh gọi Gemini từ server bị trả `400 FAILED_PRECONDITION: User location is not supported for the API use` (giao diện báo “Không kết nối được tới nhà cung cấp AI”). Chạy trên máy cá nhân ở Việt Nam thì không gặp.

Cách xử lý (miễn phí):

- `workers/gemini-proxy/` là một Worker riêng, gói Free, được ghim chạy gần vùng `gcp:us-central1` bằng `[placement] region`, **không có URL công khai** (`workers_dev = false`). Nó chỉ chuyển tiếp lệnh gọi REST tới `generativelanguage.googleapis.com`.
- Pages gọi Worker này qua service binding `GEMINI_PROXY` (khai báo trong `wrangler.toml`). Phần còn lại của web vẫn chạy gần người dùng.
- Luyện nói realtime: server lấy token qua proxy; âm thanh đi thẳng từ trình duyệt (Việt Nam) tới Gemini Live như cũ.

Deploy Worker **trước** Pages khi tạo mới hoặc khi sửa proxy:

```bash
npm run deploy:proxy     # wrangler deploy -c workers/gemini-proxy/wrangler.toml
npm run deploy           # Pages (build + deploy)
```

Đặt `[placement] region` trực tiếp cho Pages Functions không được Cloudflare ghi nhận chính thức; khi thử, khoảng 3–50% request trả HTTP 500 từ hạ tầng Cloudflare. Vì vậy dự án dùng Worker riêng.

Kiểm tra: tail log `npx wrangler pages deployment tail <deployment-url> --project-name englishai-pdt`, gửi một tin chat; nếu thấy `User location is not supported` thì Worker proxy chưa được deploy hoặc binding sai tên.
