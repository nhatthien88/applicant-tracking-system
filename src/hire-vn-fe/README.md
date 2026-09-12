# Frontend Hire VN

## Giới thiệu

Đây là frontend Next.js của Hire VN. Frontend đã tích hợp các luồng ATS MVP: đăng ký/đăng nhập,
khám phá và nộp đơn vào job, quản lý job cho HR, tải CV PDF, xem/duyệt dữ liệu CV, theo dõi đơn,
xem matching/xếp hạng, cập nhật profile và quản trị tài khoản nhân sự. Backend API hiện chạy mặc định tại
`http://localhost:8080`; chi tiết API và Swagger nằm trong
[README backend](../hire-vn-be/README.md).

## Yêu cầu môi trường

- Node.js 20 trở lên
- pnpm

## Cài đặt và chạy phát triển

Từ thư mục này:

```powershell
pnpm install
pnpm dev
```

Mở `http://localhost:3000` trên trình duyệt. Backend CORS cục bộ mặc định chỉ cho phép origin này.
Khởi động PostgreSQL và backend theo [README gốc](../../README.md) trước khi tích hợp API.

## Scripts

```powershell
pnpm dev
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm start
pnpm format:check
```

- `dev`: chạy Next.js ở chế độ phát triển.
- `lint`: chạy ESLint.
- `typecheck`: kiểm tra TypeScript không phát sinh tệp build.
- `test`: chạy Vitest cho component, route, service và tiện ích.
- `build`: tạo bản build production.
- `start`: chạy bản build đã tạo.
- `format:check`: kiểm tra định dạng Prettier.

## Cấu hình API

Lớp `services/` dùng `NEXT_PUBLIC_API_URL` (mặc định `http://localhost:8080`) để gọi API. Tạo
`.env.local` từ [`.env.example`](.env.example) khi cần thay đổi endpoint:

```env
NEXT_PUBLIC_API_URL=http://localhost:8080
```

Frontend chỉ lưu phiên đăng nhập cần thiết để gửi Bearer token và điều hướng giao diện; backend vẫn
là nơi xác thực, phân quyền và kiểm tra toàn bộ quy tắc nghiệp vụ. Không đặt secret hoặc business
rule nhạy cảm trong frontend.

## Kiểm thử và bàn giao

Trước khi bàn giao thay đổi frontend, chạy tối thiểu:

```powershell
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Mỗi màn hình cần có trạng thái tải, rỗng và lỗi; thông báo validation hiển thị cạnh đúng input bằng
tiếng Việt có dấu. Lượt chạy ngày **12/09/2026** đạt **402 test pass** và production build thành
công. Test case API và ma trận truy vết dùng dữ liệu demo giả nằm trong
[`docs/kiem-thu/`](../../docs/kiem-thu/README.md).
