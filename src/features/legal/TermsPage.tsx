import { LegalLayout } from './LegalLayout';

export default function TermsPage() {
    return (
        <LegalLayout title="Điều khoản sử dụng" updated="01/12/2026">
            <p>Khi sử dụng EnglishAI, bạn đồng ý với các điều khoản dưới đây.</p>

            <h2>1. Mục đích</h2>
            <p>EnglishAI là công cụ hỗ trợ tự học tiếng Anh. Nội dung do AI tạo ra có thể sai sót; hãy dùng như gợi ý, không phải nguồn tuyệt đối.</p>

            <h2>2. Kết quả đánh giá</h2>
            <p>
                Bài kiểm tra đầu vào, nhận xét bài viết và báo cáo luyện nói chỉ mang tính tham khảo và ước lượng. Chúng không phải chứng chỉ CEFR
                hay kết quả kỳ thi chính thức. Độ khớp bản ghi chỉ so sánh văn bản nhận dạng. Khi được bật, Azure Speech cung cấp điểm âm học và âm vị;
                các điểm này cũng có thể sai và phiên bản hiện tại không đánh giá trọng âm hay ngữ điệu.
            </p>

            <h2>3. Giới hạn sử dụng</h2>
            <p>
                Các tính năng AI có giới hạn lượt dùng mỗi ngày và giới hạn thời lượng mỗi phiên nói để duy trì dịch vụ miễn phí. Giới hạn có thể thay
                đổi. Khi nhà cung cấp AI hết hạn mức miễn phí, tính năng sẽ tạm ngừng đến khi hạn mức được đặt lại.
            </p>

            <h2>4. Gói Pro</h2>
            <ul>
                <li>Gói Pro nâng hạn mức AI mỗi ngày của bạn và số bản ghi giọng nói đồng bộ. Giá và nội dung gói hiển thị tại trang Gói Pro ở thời điểm tạo đơn.</li>
                <li>Thanh toán bằng chuyển khoản ngân hàng theo mã đơn. Gói được kích hoạt sau khi quản trị viên đối chiếu khoản tiền; việc này không diễn ra tức thì.</li>
                <li>Gói không tự gia hạn. Mua thêm khi đang dùng Pro sẽ cộng nối tiếp thời hạn.</li>
                <li>
                    Tính năng AI chạy trên hạn mức miễn phí của nhà cung cấp. Khi hệ thống đã dùng hết hạn mức chung trong ngày hoặc nhà cung cấp giới hạn yêu cầu, AI có thể tạm ngừng với
                    mọi gói, kể cả Pro.
                </li>
                <li>Yêu cầu hỗ trợ hoặc hoàn tiền gửi tới đầu mối liên hệ ghi trên trang Gói Pro.</li>
            </ul>

            <h2>5. Cộng đồng</h2>
            <p>Điểm bảng xếp hạng tính từ hoạt động học, có giới hạn mỗi ngày. Không dùng cách gian lận để tăng điểm; quản trị viên có thể ẩn hoặc xóa tài khoản vi phạm.</p>

            <h2>6. Hành vi không được phép</h2>
            <ul>
                <li>Cố gắng truy cập dữ liệu của người khác, vượt giới hạn hoặc làm gián đoạn dịch vụ.</li>
                <li>Dùng AI để tạo nội dung bất hợp pháp, quấy rối hoặc gây hại.</li>
                <li>Chia sẻ tài khoản hoặc tự động hóa việc gửi yêu cầu.</li>
            </ul>

            <h2>7. Tài khoản</h2>
            <p>Bạn chịu trách nhiệm bảo mật mật khẩu của mình. Bạn có thể xóa tài khoản bất cứ lúc nào trong mục Hồ sơ.</p>

            <h2>8. Thay đổi dịch vụ</h2>
            <p>Dịch vụ được cung cấp “nguyên trạng”. Tính năng có thể được thay đổi, tạm ngừng hoặc ngừng hẳn, đặc biệt khi nhà cung cấp bên thứ ba thay đổi chính sách.</p>
        </LegalLayout>
    );
}
