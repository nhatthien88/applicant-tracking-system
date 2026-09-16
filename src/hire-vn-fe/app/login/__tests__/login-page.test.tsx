import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import LoginPage from "../page";
import * as authContext from "@/context/auth-context";
import { ApiRequestError } from "@/services/api";

const mockPush = vi.fn();
const mockReplace = vi.fn();
let mockRedirectParam: string | null = null;

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
  }),
  useSearchParams: () => ({
    get: (key: string) => {
      if (key === "redirect") return mockRedirectParam;
      return null;
    },
  }),
}));

describe("app/login/page.tsx", () => {
  const mockLogin = vi.fn();

  beforeEach(() => {
    vi.restoreAllMocks();
    mockPush.mockReset();
    mockReplace.mockReset();
    mockLogin.mockReset();
    mockRedirectParam = null;

    vi.spyOn(authContext, "useAuth").mockReturnValue({
      session: null,
      role: null,
      token: null,
      userId: null,
      isAuthenticated: false,
      isLoading: false,
      login: mockLogin,
      register: vi.fn(),
      logout: vi.fn(),
    });
  });

  it("hiển thị lỗi validation khi submit form để trống", async () => {
    render(<LoginPage />);

    const submitButton = screen.getByRole("button", { name: /Đăng nhập/i });
    fireEvent.click(submitButton);

    expect(await screen.findByText("Vui lòng nhập địa chỉ email")).toBeInTheDocument();
    expect(screen.getByText("Vui lòng nhập mật khẩu")).toBeInTheDocument();
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it("không hiển thị dấu * trên các nhãn nhưng vẫn giữ thuộc tính required trên các input", () => {
    render(<LoginPage />);

    expect(screen.queryByText("*")).not.toBeInTheDocument();
    expect(screen.getByLabelText(/^Email/i)).toBeRequired();
    expect(screen.getByLabelText(/Mật khẩu/i)).toBeRequired();
  });

  it("gọi login và chuyển hướng đến /jobs cho vai trò CANDIDATE khi không có param redirect", async () => {
    mockLogin.mockResolvedValue({
      accessToken: "candidate-token",
      tokenType: "Bearer",
      expiresIn: 3600,
      userId: 10,
      role: "CANDIDATE",
    });

    render(<LoginPage />);

    fireEvent.change(screen.getByLabelText(/^Email/i), {
      target: { value: "candidate@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/Mật khẩu/i), {
      target: { value: "Password123" },
    });

    const submitButton = screen.getByRole("button", { name: /Đăng nhập/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith({
        email: "candidate@example.com",
        password: "Password123",
      });
      expect(mockReplace).toHaveBeenCalledWith("/jobs");
    });
  });

  it("chuyển hướng Candidate về đúng trang /jobs/12 khi có param redirect=/jobs/12", async () => {
    mockRedirectParam = "/jobs/12";
    mockLogin.mockResolvedValue({
      accessToken: "candidate-token",
      tokenType: "Bearer",
      expiresIn: 3600,
      userId: 10,
      role: "CANDIDATE",
    });

    render(<LoginPage />);

    fireEvent.change(screen.getByLabelText(/^Email/i), {
      target: { value: "candidate@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/Mật khẩu/i), {
      target: { value: "Password123" },
    });

    fireEvent.click(screen.getByRole("button", { name: /Đăng nhập/i }));

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/jobs/12");
    });
  });

  it("chuyển hướng Candidate về trang /candidate/resumes khi có param redirect", async () => {
    mockRedirectParam = "/candidate/resumes";
    mockLogin.mockResolvedValue({
      accessToken: "candidate-token",
      tokenType: "Bearer",
      expiresIn: 3600,
      userId: 10,
      role: "CANDIDATE",
    });

    render(<LoginPage />);

    fireEvent.change(screen.getByLabelText(/^Email/i), {
      target: { value: "candidate@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/Mật khẩu/i), {
      target: { value: "Password123" },
    });

    fireEvent.click(screen.getByRole("button", { name: /Đăng nhập/i }));

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/candidate/resumes");
    });
  });

  it("chuyển hướng HR về đúng route /hr/jobs/10 khi đăng nhập thành công", async () => {
    mockRedirectParam = "/hr/jobs/10";
    mockLogin.mockResolvedValue({
      accessToken: "hr-token",
      tokenType: "Bearer",
      expiresIn: 3600,
      userId: 2,
      role: "HR",
    });

    render(<LoginPage />);

    fireEvent.change(screen.getByLabelText(/^Email/i), {
      target: { value: "hr@company.com" },
    });
    fireEvent.change(screen.getByLabelText(/Mật khẩu/i), {
      target: { value: "Password123" },
    });

    fireEvent.click(screen.getByRole("button", { name: /Đăng nhập/i }));

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/hr/jobs/10");
    });
  });

  it("chặn redirect Open Redirect ngoài website (https://evil.com) và fallback về route mặc định", async () => {
    mockRedirectParam = "https://evil.com";
    mockLogin.mockResolvedValue({
      accessToken: "candidate-token",
      tokenType: "Bearer",
      expiresIn: 3600,
      userId: 10,
      role: "CANDIDATE",
    });

    render(<LoginPage />);

    fireEvent.change(screen.getByLabelText(/^Email/i), {
      target: { value: "candidate@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/Mật khẩu/i), {
      target: { value: "Password123" },
    });

    fireEvent.click(screen.getByRole("button", { name: /Đăng nhập/i }));

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/jobs");
    });
  });

  it("chặn redirect sai vai trò (Candidate truy cập /hr/jobs) và fallback về /jobs", async () => {
    mockRedirectParam = "/hr/jobs";
    mockLogin.mockResolvedValue({
      accessToken: "candidate-token",
      tokenType: "Bearer",
      expiresIn: 3600,
      userId: 10,
      role: "CANDIDATE",
    });

    render(<LoginPage />);

    fireEvent.change(screen.getByLabelText(/^Email/i), {
      target: { value: "candidate@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/Mật khẩu/i), {
      target: { value: "Password123" },
    });

    fireEvent.click(screen.getByRole("button", { name: /Đăng nhập/i }));

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/jobs");
    });
  });

  it("chuyển hướng ADMIN về /admin/users khi không có redirect", async () => {
    mockRedirectParam = null;
    mockLogin.mockResolvedValue({
      accessToken: "admin-token",
      tokenType: "Bearer",
      expiresIn: 3600,
      userId: 1,
      role: "ADMIN",
    });

    render(<LoginPage />);

    fireEvent.change(screen.getByLabelText(/^Email/i), {
      target: { value: "admin@system.com" },
    });
    fireEvent.change(screen.getByLabelText(/Mật khẩu/i), {
      target: { value: "Password123" },
    });

    fireEvent.click(screen.getByRole("button", { name: /Đăng nhập/i }));

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/admin/users");
    });
  });

  it("hiển thị thông báo khi sai mật khẩu hoặc tài khoản (401)", async () => {
    mockLogin.mockRejectedValue(new ApiRequestError("UNAUTHORIZED", "Bad credentials", 401));

    render(<LoginPage />);

    fireEvent.change(screen.getByLabelText(/^Email/i), {
      target: { value: "candidate@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/Mật khẩu/i), {
      target: { value: "WrongPassword" },
    });

    fireEvent.click(screen.getByRole("button", { name: /Đăng nhập/i }));

    expect(await screen.findByText("Email hoặc mật khẩu không chính xác.")).toBeInTheDocument();
  });

  it("không còn render left branding panel, header cũ và subtitle", () => {
    render(<LoginPage />);

    expect(screen.queryByText("Trích xuất CV tự động bằng AI")).not.toBeInTheDocument();
    expect(screen.queryByText("Khớp hồ sơ với mô tả công việc")).not.toBeInTheDocument();
    expect(screen.queryByText("Hệ thống Quản trị")).not.toBeInTheDocument();
    expect(screen.queryByText("Truy cập vào cổng thông tin tuyển dụng và hồ sơ ứng viên")).not.toBeInTheDocument();
    expect(screen.queryByText("Về trang chủ")).not.toBeInTheDocument();
    expect(screen.getByText("Quay lại trang chủ")).toBeInTheDocument();
  });
});
