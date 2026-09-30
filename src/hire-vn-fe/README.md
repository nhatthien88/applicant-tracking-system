# Hire VN Frontend

Giao diện ATS dùng Next.js 16, React 19, TypeScript và Tailwind CSS 4. Frontend kết nối backend
để ứng viên tìm việc, quản lý CV và đơn ứng tuyển, HR quản lý tuyển dụng, duyệt CV và xem matching,
Admin quản lý tài khoản người dùng.

Chạy toàn bộ hệ thống bằng Docker: xem [README dự án](../../README.md). Hướng dẫn dưới đây dành
cho chạy frontend trực tiếp trên máy, sử dụng Git Bash hoặc Bash.

## Chạy cục bộ

Chuẩn bị Node.js **22.22.2** và **pnpm 10**, tương ứng với
[cấu hình CI](../../.github/workflows/frontend-ci.yml). Backend cần chạy tại `http://localhost:8080`
để các chức năng gọi API hoạt động, xem [README backend](../hire-vn-be/README.md).

Nếu chưa có pnpm, cài bằng `npm install -g pnpm@10` sau khi cài Node.js.

Từ thư mục gốc dự án:

```bash
cd src/hire-vn-fe
pnpm install --frozen-lockfile
cp -n .env.example .env.local
pnpm dev
```

Mở [http://localhost:3000](http://localhost:3000). Nếu frontend Docker đang chiếm cổng này,
dừng service `frontend` trước khi chạy local. Backend mặc định cho phép CORS từ origin
`http://localhost:3000`.

## Cấu hình API

[`.env.example`](.env.example) chứa cấu hình mẫu. Sửa `.env.local` khi cần đổi địa chỉ backend:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:8080
```

Đây là địa chỉ backend mà **trình duyệt** truy cập được, không thêm `/api/v1` ở cuối.
Các hàm trong [`services/`](services/) đã khai báo đường dẫn API. Khi không cấu hình biến này,
frontend dùng `http://localhost:8080`.

Sau khi đổi biến môi trường, khởi động lại `pnpm dev`, với bản production cần build lại.
Biến `NEXT_PUBLIC_*` được đưa vào mã phía trình duyệt, vì vậy chỉ cấu hình URL công khai tại đây,
các khóa Gemini, storage và JWT thuộc cấu hình backend.

Phiên đăng nhập được lưu trong `sessionStorage`. Lớp API tự gửi Bearer token và xử lý phiên hết hạn,
backend kiểm tra quyền truy cập dữ liệu cho từng request.

## Các màn hình chính

| Khu vực | Đường dẫn | Chức năng |
| --- | --- | --- |
| Công khai | `/`, `/login`, `/register`, `/jobs`, `/jobs/[jobId]` | Trang chủ, đăng nhập, đăng ký ứng viên và xem tin đang mở |
| Ứng viên | `/candidate/profile`, `/candidate/resumes` | Cập nhật hồ sơ, tải và quản lý CV PDF |
| Ứng viên | `/candidate/applications`, `/candidate/applications/[applicationId]` | Theo dõi đơn và lịch sử trạng thái |
| HR | `/hr/jobs`, `/hr/jobs/new`, `/hr/jobs/[jobId]` | Tạo, sửa và đổi trạng thái tin tuyển dụng |
| HR | `/hr/jobs/[jobId]/applications`, `/hr/jobs/[jobId]/applications/[applicationId]` | Xem đơn, duyệt dữ liệu CV và cập nhật trạng thái ứng tuyển |
| HR | `/hr/jobs/[jobId]/matches` | Cấu hình, chạy và xem kết quả matching kèm giải thích |
| Admin | `/admin/users` | Xem danh sách người dùng và tạo tài khoản nhân sự |

Các giá trị trong `[...]` được thay bằng ID thực tế. Ứng tuyển yêu cầu tài khoản `CANDIDATE`.
Hệ thống có vai trò `INTERVIEWER`, nhưng hiện chưa có màn hình nghiệp vụ phỏng vấn riêng.

## Cấu trúc mã nguồn

| Thư mục | Nội dung |
| --- | --- |
| `app/` | Routes, layouts và các trang Next.js App Router |
| `components/` | Thành phần giao diện theo nghiệp vụ và bộ UI dùng chung |
| `services/`, `types/` | Lớp gọi API và kiểu dữ liệu request/response |
| `context/`, `hooks/`, `lib/` | Phiên đăng nhập, hooks và hàm tiện ích |
| `test/`, các thư mục `__tests__/` | Thiết lập và test Vitest / Testing Library |

## Kiểm tra và build

Chạy trong thư mục `src/hire-vn-fe`, tương ứng các bước kiểm tra của CI:

```bash
pnpm typecheck
pnpm lint
pnpm format:check
pnpm test
pnpm build
```

`pnpm test` chạy Vitest với môi trường jsdom. Quy trình kiểm thử API và kiểm tra luồng sử dụng
được hướng dẫn tại [tài liệu kiểm thử](../../docs/kiem-thu/README.md).

Chạy bản production đã build:

```bash
pnpm start
```

`pnpm format` tự sửa định dạng bằng Prettier, xem lại diff sau khi chạy.
