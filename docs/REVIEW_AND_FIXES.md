# Rà soát và khắc phục

## Full Codebase Audit — 02/12/2026

### Kiến trúc và phạm vi

Đã khảo sát cấu trúc repo, cấu hình, dependency/lockfile, frontend, API, migrations/RLS/Storage, worker proxy, script và test. Frontend React 19 + Vite + TypeScript + React Query, tải trang bằng lazy routes; Hono chạy trên Cloudflare Pages Functions. Supabase cung cấp Auth, PostgREST, PostgreSQL/RLS và Storage. Trình duyệt đọc/ghi dữ liệu theo JWT và RLS; API xác thực token rồi dùng repo có quyền người dùng, kết hợp service-role RPC cho quota và các thao tác đặc quyền. Gemini text đi qua API/proxy riêng; âm thanh realtime dùng token ngắn hạn để kết nối trực tiếp Gemini Live. Azure pronunciation là tích hợp tùy chọn. IndexedDB giữ ghi âm chủ động theo tài khoản; thư viện offline không cache API xác thực.

Các vùng tập trung rà soát: ranh giới Auth/AuthZ, RPC SECURITY DEFINER, quota và vòng đời token, upload/xóa Storage, stream/chat bất đồng bộ, chuyển tài khoản/cache, trạng thái lịch ôn, admin/billing/push, cùng việc thu dọn audio/listener. Không tìm thấy secret cấu hình thật trong file được Git theo dõi hoặc asset frontend đã build; không in giá trị secret ra báo cáo. Chưa có bằng chứng cho lỗi **Critical** trong phạm vi đã kiểm tra; đây không phải bảo đảm không còn lỗ hổng.

### Phát hiện và thay đổi

Đường dẫn dưới đây tính từ gốc repo. Các sửa SQL nằm trong migration mới `supabase/migrations/20261202000001_audit_hardening.sql`, giữ nguyên migration cũ và dữ liệu hiện có.

| Mức | Trụ cột / vấn đề | Vị trí | Xử lý |
|---|---|---|---|
| High | Security/Performance: đọc toàn bộ body trước khi kiểm tra kích thước, kiểm tra ký tự thay vì byte | `server/app.ts`, `server/lib/request-body.ts` | Đọc stream có trần byte, chặn sớm Content-Length quá lớn và hủy reader khi vượt trần; test cả body không khai báo chiều dài và Unicode |
| High | Security/Logic: xóa/kết thúc session có thể giải phóng quota/concurrency trong khi token voice vẫn dùng được | Migration audit; `server/ai/gemini/live.ts`, `server/data/repo.ts`, `server/app.ts` | Reservation bất biến trong usage log, lease độc lập session, deadline token lấy từ DB; finish không hoàn hoặc tính hai lần. Hành vi quota được công bố trong Settings và hướng dẫn triển khai |
| High | Security: xóa metadata rồi upload tiếp có thể vượt hạn mức object ghi âm | Migration audit: `guard_voice_clip_delete`, `authorize_voice_clip_upload` | Chặn xóa metadata khi file còn tồn tại; kiểm tra ownership và khóa hàng trong quyền INSERT Storage để phối hợp upload/xóa |
| High | Privacy: bản nháp viết dùng chung localStorage key giữa các tài khoản trên cùng trình duyệt | `src/features/writing/draft.ts`, `WritingPage.tsx`, `src/features/profile/ProfilePage.tsx` | Key theo user, validate schema, không tự nhận bản nháp cũ không rõ chủ; dọn khi xóa tài khoản |
| Medium | Auth/Logic: bootstrap phiên cũ ghi đè auth event mới; cache/state có thể còn từ tài khoản trước; lỗi getSession giữ loading | `src/providers/AuthProvider.tsx` | Đăng ký event trước bootstrap, bỏ kết quả cũ, clear cache/remount khi đổi user, xử lý rejection; signOut truyền lỗi cho UI |
| Medium | Logic/UX: SSE ngắt giữa chừng bị coi thành công; retry chat có thể làm mất lịch sử hiển thị khi DB xóa lỗi | `src/lib/api.ts`, `src/lib/sse.ts`, `server/lib/sse.ts`, `src/features/chat/ChatView.tsx` | Bắt buộc event done, giữ lỗi provider, cancel reader; khóa send/retry, chặn gửi khi history chưa tải, hiển thị lỗi thay vì bỏ qua lỗi xóa |
| Medium | Logic: lấy 500 tin đầu thay vì 500 tin mới nhất khi hội thoại dài | `src/features/chat/api.ts` | Lấy descending rồi đảo thứ tự cho giao diện; phân trang toàn bộ vẫn là việc tiếp theo |
| Medium | Logic/Storage: metadata còn sau upload gián đoạn làm retry báo thành công khi chưa có file; retry ở quota đầy bị chặn | `src/lib/audio/cloud-recordings.ts`, migration audit `limit_voice_clips` | Retry upload khi metadata trùng; chấp nhận lỗi object đã tồn tại có kiểm tra; giữ reservation khi kết quả upload chưa rõ; cho retry metadata hiện hữu ở trần quota |
| Medium | Race: max(seq)+insert transcript qua hai request không nguyên tử | `server/data/supabase-repo.ts`, migration audit `append_speaking_transcripts` | RPC khóa session, kiểm tra chủ sở hữu, giới hạn số dòng, seq nguyên tử và realtime retry idempotent; chỉ service_role được gọi |
| Medium | Abuse/Logic: tạo session fallback thiếu giới hạn bền vững; thời lượng finish có thể vượt max_seconds | `server/data/supabase-repo.ts`, `server/app.ts`, migration audit | RPC rate-limit dùng usage log không xóa được theo session; dùng cùng khóa quota theo user; chặn thời lượng ở grant |
| Medium | Logic: assist/STT có quota riêng trái thông tin dùng chung trên Settings | Migration audit `consume_ai_quota`, `server/test/fakes.ts` | Gộp ngân sách ngày, không tính reservation voice_seconds thành request mới |
| Medium | Logic: FSRS phục hồi JSON bằng ép kiểu, dữ liệu sai làm hỏng lượt ôn; cache promise lỗi không phục hồi | `src/lib/fsrs.ts` | Zod kiểm tra card; fallback tái dựng từ dữ liệu lịch ôn; chuẩn hóa NaN retention; loại promise lỗi khỏi cache |
| Medium | Race/UX: push đăng ký lại thiết bị ở trần 10 thất bại; kiểm tra quota thiếu khóa | Migration audit `limit_push_subscriptions` | Khóa theo user và cho phép endpoint hiện hữu được đăng ký lại |
| Medium | UX: tải hồ sơ lỗi vẫn hiện form mặc định; xóa bản ghi cloud không xác nhận | `src/features/profile/ProfilePage.tsx`, `src/features/pronunciation/CloudClips.tsx` | Trạng thái lỗi rõ ràng; dialog xác nhận xóa trên tài khoản |
| Medium | Build/Test: Node cấu hình thấp hơn engine dependency; e2e có thể dùng preview cũ hoặc treo dọn process tree trên Windows | `.node-version`, `package.json`, `package-lock.json`, `playwright.config.ts`, `e2e/global-setup.ts` | Node 24+, e2e build riêng mỗi lượt, quản lý Vite preview trong cùng process, đóng connection và dọn đúng thư mục tạm; 2 workers, giữ assertion/timeout |
| Low | Cleanup: listener TTS còn sau timeout; promise keepalive rejection không xử lý | `src/lib/speech/tts.ts`, `src/lib/progress.ts` | Gỡ listener ở cả hai nhánh; catch fetch bất đồng bộ |
| Low | Defense in depth: push fetch theo redirect ngoài endpoint đã duyệt | `server/push/webpush.ts` | `redirect: 'error'`, regression assertion |
| Low | Test hygiene: tài khoản smoke có thể không được dọn nếu sign-in lỗi | `scripts/rls-smoke.mjs` | Ghi nhận user ngay khi tạo, dọn trong finally và báo cleanup error |

Các giao diện, quyền và tính năng hiện có được giữ. Thay đổi có tác động hành vi đáng chú ý là quota voice được tính theo **thời lượng cấp** thay vì hoàn theo client end; thời gian học vẫn tính thực tế. Token expiry được đối chiếu với [tài liệu Gemini ephemeral tokens](https://aistudio.google.com/docs/live-api/ephemeral-tokens). Xử lý upload trùng đối chiếu [Storage error codes](https://supabase.com/docs/guides/storage/debugging/error-codes) và [standard uploads](https://supabase.com/docs/guides/storage/uploads/standard-uploads).

### Kiểm chứng thực tế

Baseline: 157 unit/integration test pass. Sau sửa: **188/188**, 21 file (DB/RLS, server/provider, frontend). Bổ sung regression riêng cho request body, Auth, bản nháp, SSE, cloud upload, listener và SQL hardening; cập nhật các test hiện có để kiểm chứng quy tắc quota mới.

| Lệnh / phạm vi | Kết quả |
|---|---|
| `npm run typecheck` | PASS |
| `npm test` | PASS: 188/188, 21 file |
| `npm run build` | PASS: TypeScript + production Vite; 2.844 modules, chunk lớn nhất khoảng 359 kB trước gzip, không có cảnh báo chunk quá lớn |
| `node node_modules/wrangler/bin/wrangler.js pages functions build functions --outdir .wrangler/audit-functions` | PASS, Worker compiled; lượt cuối ngoài sandbox để Wrangler ghi log được |
| `npm run test:e2e -- --output .wrangler/audit-e2e-final-verified` | PASS **82/82** desktop/mobile, **1,6 phút**, exit code 0 sau sửa cuối; chỉ đổi nơi lưu artifact để tránh ACL của thư mục kết quả cũ trên Windows |
| `npm run smoke:gemini` | PASS 4/4 trên dịch vụ thật: text, JSON, ephemeral token, Live có audio |
| `npm run test:rls:remote` | PASS 24/24 trên Supabase thật; đã dọn hai user tạm |
| `npm audit` | 0 lỗ hổng được registry ghi nhận tại thời điểm chạy |
| Lint | Chưa có script/config linter trong repo, không tính là PASS |

Remote RLS smoke xác minh schema đang triển khai; **migration mới chưa áp dụng trên remote**. PGlite chạy migration và quyền/RLS với schema Auth/Storage mô phỏng, chưa chứng minh hành vi tranh chấp nhiều kết nối PostgreSQL hoặc Storage service thật. E2E mock API/Supabase, có Chromium và đường audio thật qua micro/WebSocket giả; smoke Gemini bổ sung bằng request thật nhưng không thay load test. Azure, email/SMTP, Safari/iPhone thật và tính chính xác chấm AI chưa được kiểm chứng ở đợt này. Không deploy, không thay secret hoặc xóa dữ liệu production.

Trong các lượt trước, một test billing mobile timeout với bốn worker; lượt cuối dùng hai worker pass và không tăng timeout. Runner cũ có lần hoàn tất các ca nhưng treo ở shell teardown trên Windows; global setup mới đã loại cây process shell. Các lỗi EPERM do thư mục artifact/log được xử lý bằng thư mục build riêng, output mới và quyền ghi log Wrangler. Cảnh báo môi trường `NO_COLOR`/`FORCE_COLOR` không ảnh hưởng assertion.

### Phần còn lại / hướng dài hạn

| Mức | Vị trí | Công việc tiếp theo và lý do tách riêng |
|---|---|---|
| Medium | `src/features/vocabulary/api.ts` | Update card và insert review là hai thao tác: cần RPC giao dịch + optimistic concurrency cho nhiều tab, thiết kế retry tránh mất lịch sử |
| Medium | `supabase/migrations/20261201000001_social_billing_push_sync.sql` — send/respond friend request | Rate-limit dựa trên hàng friendship có thể xóa; khóa theo cặp chưa giữ giới hạn toàn user, accept thiếu trần hai bên. Cần ledger chống spam và khóa theo hai tài khoản; chưa có bằng chứng vượt quyền đọc dữ liệu riêng |
| Medium | `src/features/vocabulary/api.ts`, `src/features/lessons/api.ts`, `src/features/chat/api.ts` | Thay trần 200/500/1000 bằng cursor pagination hoặc aggregate DB; tránh bỏ sót từ đến hạn/lịch sử/bài hoàn thành ở tài khoản dùng lâu |
| Medium | Migration social, hàm leaderboard | `rank <= 50` có thể trả hơn 50 hàng khi hòa điểm, tính tổng toàn hệ thống tốn chi phí khi lớn; cần tie-breaker, giới hạn kết quả và snapshot/index theo query plan thực tế |
| Medium | `src/features/pronunciation/CloudClips.tsx` và luồng đồng bộ local | Metadata reservation sau upload lỗi có thể hiển thị như đã đồng bộ khi reload. Hàm retry đã an toàn; nên thêm trạng thái upload hoàn tất và nút retry riêng. Hiện có thể xóa hàng cloud lỗi rồi đồng bộ lại từ bản local |
| Low | `server/app.ts`, `src/lib/supabase.ts`, các feature API | Tách route theo miền, sinh Database types từ Supabase và validate payload ở ranh giới thay vì nhiều ép kiểu. Không tái cấu trúc lớn trong lượt sửa bảo mật |
| Low | `supabase/tests/`, `package.json`, cấu hình CI | Thêm kiểm thử PostgreSQL nhiều kết nối/Storage thật trên staging, ESLint hooks rules và CI typecheck/test/build/e2e; theo dõi dependency advisory định kỳ |

Ưu tiên rollout migration theo [hướng dẫn triển khai](DEPLOYMENT.md#bản-audit-02122026), rồi kiểm tra staging các cuộc đua upload/xóa và cấp/kết thúc/xóa phiên. Không tự dọn object orphan cũ; phải kiểm kê dữ liệu thật trước.

## Rà soát và khắc phục — 08/11/2026

Nhận xét phản ánh đúng nhiều giới hạn của một MVP chi phí thấp, nhưng lẫn giữa lỗi, giới hạn công nghệ và tính năng chưa nằm trong phạm vi sản phẩm. Không phải tất cả đều là lỗi nghiêm trọng cần thay ngay.

| Nhận xét | Đánh giá sau khi đọc mã | Thay đổi / giới hạn còn lại |
|---|---|---|
| So transcript không phải chấm phát âm | Đúng; giao diện cũ đã công bố điều này | Tích hợp Azure Speech tùy chọn để chấm âm học và âm vị. Điểm này tách khỏi độ khớp văn bản; chưa chấm stress/prosody |
| Bài nghe chỉ có TTS | Đúng với nội dung hiện có | Player và CMS hỗ trợ file audio theo từng câu; ưu tiên bản thu. Kho bài mẫu hiện vẫn dùng TTS cho đến khi giáo viên thêm audio có bản quyền phù hợp |
| Không nghe lại giọng qua nhiều tuần | Đúng | Nhật ký WAV cục bộ theo tài khoản, ghi chủ động, nghe/tải/xóa được, 100 bản hoặc 32 MB. Chưa đồng bộ audio giữa thiết bị |
| AI chấm viết có thể sai | Đúng về rủi ro; ứng dụng không hề cấp band IELTS chính thức | Rubric cố định, giữ nguyên câu đúng, từ chối trích dẫn/sửa đổi không tồn tại trong bài. Không thể bảo đảm AI hết ảo giác hoặc cho cùng nhận xét mọi lần |
| Supabase Free có thể pause | Đúng; đây là chính sách dịch vụ | Health check thực sự truy vấn DB, trả 503 khi lỗi. Cần chủ tài khoản khôi phục hoặc chọn gói phù hợp; mã nguồn không tự xóa giới hạn này |
| SMTP mặc định không đủ cho public signup | Đúng; README và hướng dẫn cũ đã ghi nhận | Bổ sung hướng dẫn cấu hình và kiểm chứng cụ thể. Chưa cấu hình tài khoản SMTP thay chủ dự án |
| Gemini dễ vượt quota | Có cơ sở; không có một RPM cố định áp dụng mọi model/project | Bổ sung tổng request/phút theo provider/model trong DB, tính cả chat + sửa lỗi và request thất bại. Hệ thống vốn đã có quota/người, trần/ngày, giới hạn phiên voice |
| Free tier có rủi ro quyền riêng tư | Có cơ sở nhưng tùy billing/khu vực/điều khoản | Cập nhật chính sách cho Gemini, Azure, ghi âm cục bộ, thư viện offline. Không tự chuyển sang trả phí và không tự tuyên bố tuân thủ GDPR/COPPA |
| Firefox không dùng được voice | Nhận xét quá rộng: realtime AudioWorklet và STT server không cần Web Speech; phát âm đã có STT server | Thêm STT server cho chế độ nói dự phòng, ghi từng lượt bằng nút Nói. Chế độ văn bản vẫn có khi thiếu khả năng thu âm |
| Safari/iOS có autoplay policy | Đúng; output AudioContext vốn đã tạo trong lần chạm bắt đầu | Input AudioContext cũng được tạo/resume trước khi chờ quyền micro. Kiểm tra lỗi mở output; dọn micro khi lỗi/rời trang. Cần kiểm thử iPhone thật |
| Tiếng loa có thể gây tự ngắt | Có cơ sở; micro vốn đã yêu cầu echoCancellation/noiseSuppression | Thêm tùy chọn loa ngoài dùng luân phiên: không gửi micro lúc AI nói, chờ thêm 350 ms. Tai nghe và chế độ mặc định vẫn cho phép ngắt lời |
| Nội dung hardcode, thiếu CMS | Thiếu CMS là đúng; nội dung thực tế được đọc từ DB, không cần deploy frontend khi sửa DB | CMS cho bài học/câu hỏi/catalog, draft/publish và RLS. Seed khởi tạo không còn ghi đè nội dung đã sửa hay xóa câu hỏi do giáo viên tạo |
| SRS chưa phải FSRS | Đúng về thuật toán hiện tại; không tự chứng minh SM-2 không dùng được | Sửa lỗi từ “đã thuộc” không bao giờ được ôn lại, đồng bộ thống kê DB. Chưa thay scheduler bằng FSRS; cần lưu/migrate state và đánh giá lịch sử ôn trước |
| Không có offline | Đúng | PWA + thư viện bài đọc/thẻ catalog tải chủ động, mở được khi mất mạng. Không cache auth/API/chat; kết quả tự luyện offline không đồng bộ SRS |
| Thiếu leaderboard, kết bạn, push | Đúng về tính năng xã hội; đã có streak và mục tiêu học | Chưa thêm: cần quyết định mục tiêu retention, quyền riêng tư và cơ chế chống gian lận. Không phải lỗi vận hành |
| Thiếu gói Pro/thanh toán | Đúng về phạm vi kinh doanh | Chưa thêm: cần chọn thị trường, giá, đơn vị nhận tiền, chính sách hoàn tiền và nhà cung cấp. Không tạo nút mua gói không có khả năng cấp quyền thực |

## Áp dụng với dự án đang chạy

1. Sao lưu DB trước khi nâng cấp. Chạy migration mới `supabase/migrations/20261108000001_content_and_rate_limits.sql` **sau** hai migration hiện có, rồi deploy bản build mới. Migration chỉ chạy một lần. Với CLI dùng `supabase db push`; nếu dùng SQL Editor, chỉ chạy file mới trên DB đã khởi tạo.
2. Tài khoản `profiles.role = 'admin'` mở Quản trị để sửa bài học, câu hỏi và từ dùng chung. Tài khoản thường không có quyền ghi những nội dung này. Bài mới mặc định là bản nháp; giáo viên bật xuất bản khi nội dung và câu hỏi hoàn tất.
3. `npm run gen:seed` giờ tạo seed chỉ thêm ID/slug còn thiếu. Sửa bài đã có qua CMS; seed không còn dùng để cập nhật hoặc xóa bài hiện hữu. Không chạy lại bản seed cũ đã được lưu ở nơi khác vì nó có câu lệnh upsert/delete cũ.
4. Đặt `LIMIT_GLOBAL_AI_PER_MINUTE` theo hạn mức model/project thực tế trong [AI Studio](https://aistudio.google.com/rate-limit), chừa khoảng dự phòng. Mặc định ứng dụng là 10 request/phút/model, không phải tuyên bố Gemini luôn cấp 10 RPM. Chat có bật sửa lỗi dùng 2 request. Giới hạn này không xử lý TPM hoặc lưu lượng từ ứng dụng khác dùng chung project.
5. `/api/health` trả HTTP 200 khi truy vấn DB thành công, HTTP 503 khi chưa cấu hình hoặc DB không truy cập được. Đây là kiểm tra DB, không chứng minh SMTP/Gemini hoạt động; kiểm tra riêng bằng email thử và smoke test AI.

## Bật chấm âm vị Azure

Tạo Azure Speech resource và dùng đúng custom endpoint của resource, dạng `https://<resource-name>.cognitiveservices.azure.com`.

- Đặt `AZURE_SPEECH_KEY` và `AZURE_SPEECH_ENDPOINT` phía server (Cloudflare Secrets hoặc `.dev.vars` khi chạy local).
- Đổi `AZURE_PRONUNCIATION_ENABLED = "true"` trong `wrangler.toml`, rồi deploy. Tắt mặc định để tránh phát sinh phí ngoài ý muốn.
- Không đặt khóa Azure trong biến `VITE_*` hay frontend. Trình duyệt chỉ gọi API đã xác thực, có quota.
- Tiếng Anh Mỹ (`en-US`), WAV PCM mono 16 kHz, tối đa 15 giây, đánh giá toàn câu/từ/âm vị. Không bật prosody vì có thể có phí riêng. Không giả lập điểm khi thiếu key.
- Nhật ký giọng nói hoạt động độc lập: bản ghi của nhật ký không dùng để chấm và không được upload. Bản ghi của thao tác chấm Azure có gửi tới Azure.

Nguồn giao thức: [Azure short audio REST + pronunciation assessment](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/rest-speech-to-text-short). Tích hợp được kiểm thử bằng response theo hợp đồng API; **chưa gọi Azure thật** khi chưa có resource/key.

## Email xác minh và đặt lại mật khẩu

SMTP được cấu hình **trong Supabase Auth**, không chỉ thêm một biến môi trường vào frontend. Ví dụ với Resend:

1. Tạo tài khoản Resend, xác minh domain gửi (DNS theo dashboard), tạo API key có quyền gửi.
2. Trong Supabase → Authentication → Email/SMTP, bật custom SMTP. Host `smtp.resend.com`, port `465`, username `resend`, password là API key. Sender phải thuộc domain đã xác minh. Ưu tiên integration Supabase–Resend nếu tài khoản hỗ trợ.
3. Kiểm tra Site URL, redirect `/auth/callback` và `/reset-password`, hạn mức gửi email và quota phía dịch vụ email.
4. Thử đăng ký và đặt lại mật khẩu với một địa chỉ **không nằm trong team Supabase**, kiểm tra inbox/spam và log Auth. Không đánh dấu hoàn tất chỉ vì cấu hình đã được lưu.

Nguồn: [Supabase SMTP](https://supabase.com/docs/guides/auth/auth-smtp), [Resend SMTP](https://resend.com/features/smtp-service), [Supabase–Resend integration](https://supabase.com/partners/catalog/resend). Domain/key và cấu hình dashboard chưa được cấp trong workspace nên phần vận hành này còn cần chủ dự án thực hiện.

## Dữ liệu và điều kiện dịch vụ

Kiểm tra [Gemini terms](https://ai.google.dev/gemini-api/terms) cho project và khu vực đang dùng, gồm điều khoản dữ liệu, đối tượng sử dụng và tuổi người dùng. Bật billing có ảnh hưởng điều khoản xử lý dữ liệu và chi phí, không tự biến ứng dụng thành sản phẩm đã được xác nhận tuân thủ pháp luật. Nếu hướng tới trẻ vị thành niên/doanh nghiệp, cần chọn dịch vụ và mô hình vận hành phù hợp trước khi bật AI cho nhóm đó.

Nguồn đối chiếu khác: [Supabase Free/project pausing](https://supabase.com/pricing), [Gemini project/model rate limits](https://ai.google.dev/gemini-api/docs/rate-limits), [Gemini 3 sampling guidance](https://ai.google.dev/gemini-api/docs/gemini-3).

## Kiểm chứng

- `npm test`: kiểm thử RLS trên PostgreSQL/PGlite, quyền CMS, draft visibility, seed không xóa sửa đổi, RPM chung giữa người dùng và request lỗi, kiểm tra phản hồi chấm viết, hợp đồng Azure/WAV, luồng voice.
- `npm run build`: TypeScript + production build.
- `npm run test:e2e`: desktop/mobile, gồm CMS, file audio thật qua player, ghi âm cục bộ tồn tại sau reload và không upload, thư viện có Service Worker khi ngắt mạng.
- Còn cần kiểm thử tài khoản Supabase/SMTP, Gemini, Azure thật và Safari/iOS thiết bị thật. Các test có mock dịch vụ không chứng minh chất lượng chấm âm học hay độ tin cậy vận hành production.

## Cập nhật 01/12/2026 — các mục “Chưa thêm” ở trên đã được làm

| Mục | Đã làm | Giới hạn còn lại |
|---|---|---|
| SRS chưa phải FSRS | FSRS-7 qua thư viện `ts-fsrs` (MIT), tỉ lệ nhớ mục tiêu 80–95%. Từ đang học được chuyển bằng cách phát lại `vocabulary_reviews` qua FSRS; giữ nguyên hạn ôn hiện tại. Từ thiếu lịch sử được ước lượng từ khoảng ôn/ease SM-2 | Dùng tham số mặc định; chưa tối ưu tham số theo lịch sử từng người (cần optimizer) |
| Không nghe lại giọng qua nhiều thiết bị | Đồng bộ chủ động từng bản lên Supabase Storage riêng tư (20 bản, Pro 60, ≤ 0,6 MB/bản); xóa khi xóa tài khoản | Hạn mức 1 GB của gói Free giới hạn tổng số người dùng đồng bộ |
| Thiếu leaderboard, kết bạn | Kết bạn bằng mã 8 ký tự (không tìm theo email/tên), bảng tuần bạn bè + toàn hệ thống (tự chọn tham gia) | XP dựa trên hoạt động có thời điểm do máy chủ ghi và trần mỗi ngày; câu trả lời đúng vẫn do trình duyệt báo nên không chống gian lận tuyệt đối |
| Thiếu push | Web Push chuẩn, nhắc vào giờ chọn nếu hôm đó chưa học, gửi thử từ Cài đặt | Cần cấu hình VAPID + pg_cron; iOS chỉ khi đã thêm vào Màn hình chính; ~144 người/khung giờ với gói Workers Free |
| Thiếu gói Pro/thanh toán | 49.000 đ/tháng, đơn chuyển khoản có mã + VietQR, admin xác nhận/hủy/tặng/thu hồi, giá lấy từ DB | Kích hoạt thủ công, không tự gia hạn; nghĩa vụ pháp lý/thuế/hoàn tiền do chủ dự án tự lo; chưa quét thử QR bằng app ngân hàng thật |
