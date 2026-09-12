import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import HrApplicationDetailPage from "../page";
import * as authContext from "@/context/auth-context";
import * as applicationService from "@/services/application-service";
import * as resumeService from "@/services/resume-service";
import { ApplicationDetailResponse } from "@/types/application";
import { ResumeReviewResponse } from "@/types/resume";
import { ApiRequestError } from "@/services/api";
import { createMockSession } from "@/test/test-utils";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  usePathname: () => "/hr/jobs/101/applications/501",
}));

describe("app/hr/jobs/[jobId]/applications/[applicationId]/page.tsx", () => {
  const mockApplication: ApplicationDetailResponse = {
    id: 501,
    job: { id: 101, title: "Senior Java Backend Engineer" },
    candidate: {
      id: 10,
      fullName: "Nguyễn Văn A",
      email: "candidate@example.com",
      phoneNumber: "0901234567",
      location: "Hà Nội",
    },
    resume: {
      id: 201,
      fileName: "CV_NguyenVanA.pdf",
      parsingStatus: "SUCCESS",
    },
    status: "ACCEPTED",
    reviewedAt: "2026-09-07T09:30:00Z",
    createdAt: "2026-09-07T08:00:00Z",
    updatedAt: "2026-09-07T09:30:00Z",
  };

  const mockParsedResumeWithTrace: ResumeReviewResponse = {
    id: 301,
    version: 1,
    fullName: "Nguyễn Văn A",
    email: "candidate@example.com",
    phoneNumber: "0901234567",
    summary: "Senior Java Engineer với 5 năm kinh nghiệm Spring Boot.",
    skills: [
      { value: "Java", confidence: 0.95, sourceText: "Java 17, Spring Boot" },
      { value: "PostgreSQL", confidence: 0.88, sourceText: "PostgreSQL database" },
    ],
    experiences: [
      {
        company: { value: "Tech Corp", confidence: 0.9, sourceText: "Tech Corp" },
        position: { value: "Backend Developer", confidence: 0.92, sourceText: "Backend Developer" },
        startDate: { value: "2020-01", confidence: 0.8, sourceText: "01/2020" },
        endDate: { value: "2023-05", confidence: 0.8, sourceText: "05/2023" },
        description: { value: "Phát triển microservices", confidence: 0.85, sourceText: "Phát triển microservices" },
      },
    ],
    educations: [
      {
        school: { value: "Đại học Bách Khoa Hà Nội", confidence: 0.95, sourceText: "ĐH Bách Khoa" },
        major: { value: "Công nghệ thông tin", confidence: 0.9, sourceText: "Khoa CNTT" },
        startDate: { value: "2015-09", confidence: 0.8, sourceText: "09/2015" },
        endDate: { value: "2019-06", confidence: 0.8, sourceText: "06/2019" },
      },
    ],
    extractionResult: {
      fullName: { value: "Nguyễn Văn A", confidence: 0.95, sourceText: "Nguyễn Văn A" },
      email: { value: "candidate@example.com", confidence: 0.99, sourceText: "candidate@example.com" },
      phoneNumber: { value: "0901234567", confidence: 0.92, sourceText: "0901234567" },
      summary: {
        value: "Senior Java Engineer với 5 năm kinh nghiệm Spring Boot.",
        confidence: 0.85,
        sourceText: "Senior Java Engineer với 5 năm kinh nghiệm",
      },
      skills: [
        { value: "Java", confidence: 0.95, sourceText: "Java 17, Spring Boot" },
        { value: "PostgreSQL", confidence: 0.88, sourceText: "PostgreSQL database" },
      ],
      experiences: [
        {
          company: { value: "Tech Corp", confidence: 0.9, sourceText: "Tech Corp" },
          position: { value: "Backend Developer", confidence: 0.92, sourceText: "Backend Developer" },
          startDate: { value: "2020-01", confidence: 0.8, sourceText: "01/2020" },
          endDate: { value: "2023-05", confidence: 0.8, sourceText: "05/2023" },
          description: { value: "Phát triển microservices", confidence: 0.85, sourceText: "Phát triển microservices" },
        },
      ],
      educations: [
        {
          school: { value: "Đại học Bách Khoa Hà Nội", confidence: 0.95, sourceText: "ĐH Bách Khoa" },
          major: { value: "Công nghệ thông tin", confidence: 0.9, sourceText: "Khoa CNTT" },
          startDate: { value: "2015-09", confidence: 0.8, sourceText: "09/2015" },
          endDate: { value: "2019-06", confidence: 0.8, sourceText: "06/2019" },
        },
      ],
    },
    reviewStatus: "PENDING_REVIEW",
    reviewedAt: null,
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    mockPush.mockReset();

    vi.spyOn(authContext, "useAuth").mockReturnValue({
      session: createMockSession({ userId: 5, role: "HR", accessToken: "dummy" }),
      role: "HR",
      token: "dummy",
      userId: 5,
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });
  });

  it("hiển thị chi tiết đơn ứng tuyển, thông tin ứng viên, nhãn reviewedAt đúng và không chứa link dead matches", async () => {
    vi.spyOn(applicationService, "getHrApplicationById").mockResolvedValue(mockApplication);
    vi.spyOn(resumeService, "getParsedResume").mockResolvedValue(mockParsedResumeWithTrace);

    render(<HrApplicationDetailPage params={Promise.resolve({ jobId: "101", applicationId: "501" })} />);

    expect(await screen.findByText("Đơn ứng tuyển #501")).toBeInTheDocument();
    expect(screen.getByText("Senior Java Backend Engineer")).toBeInTheDocument();
    expect(screen.getAllByText("Nguyễn Văn A").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("candidate@example.com").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("0901234567").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Hà Nội")).toBeInTheDocument();
    expect(screen.getByText("CV_NguyenVanA.pdf")).toBeInTheDocument();
    expect(screen.getByText("Đã trích xuất")).toBeInTheDocument();
    expect(screen.getAllByText("Được chấp nhận").length).toBeGreaterThanOrEqual(1);

    // Kiểm tra nhãn đúng ngữ nghĩa reviewedAt
    expect(screen.getByText("Thời gian duyệt đơn:")).toBeInTheDocument();
    expect(screen.queryByText("Thời gian rà soát CV:")).not.toBeInTheDocument();

    // Không chứa link matches chưa triển khai
    expect(screen.queryByText("Kết quả khớp")).not.toBeInTheDocument();
  });

  it("tải và hiển thị cả form biên tập CV và khung đối chiếu source trace khi CV SUCCESS và chứa trace objects", async () => {
    vi.spyOn(applicationService, "getHrApplicationById").mockResolvedValue(mockApplication);
    const getParsedSpy = vi.spyOn(resumeService, "getParsedResume").mockResolvedValue(mockParsedResumeWithTrace);

    render(<HrApplicationDetailPage params={Promise.resolve({ jobId: "101", applicationId: "501" })} />);

    expect(await screen.findByText("Rà soát & Đối chiếu dữ liệu trích xuất CV")).toBeInTheDocument();
    expect(getParsedSpy).toHaveBeenCalledWith(101, 501, expect.any(AbortSignal));

    // Form review rendering
    expect(screen.getByDisplayValue("Nguyễn Văn A")).toBeInTheDocument();
    expect(screen.getByDisplayValue("candidate@example.com")).toBeInTheDocument();
    expect(screen.getByDisplayValue("0901234567")).toBeInTheDocument();
    expect(screen.getAllByText("Java").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("PostgreSQL").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByDisplayValue("Tech Corp")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Đại học Bách Khoa Hà Nội")).toBeInTheDocument();

    // Source trace panel rendering
    expect(screen.getByText("Truy vết nguồn AI (Source Trace)")).toBeInTheDocument();
    expect(screen.getByText(/Java 17, Spring Boot/i)).toBeInTheDocument();
  });

  it("sửa form rồi xác nhận source trace panel vẫn giữ nguyên dữ liệu gốc bất biến", async () => {
    vi.spyOn(applicationService, "getHrApplicationById").mockResolvedValue(mockApplication);
    vi.spyOn(resumeService, "getParsedResume").mockResolvedValue(mockParsedResumeWithTrace);

    render(<HrApplicationDetailPage params={Promise.resolve({ jobId: "101", applicationId: "501" })} />);

    expect(await screen.findByDisplayValue("Nguyễn Văn A")).toBeInTheDocument();

    // Sửa thông tin trên Form
    const nameInput = screen.getByLabelText(/Họ và tên/i);
    fireEvent.change(nameInput, { target: { value: "Trần Thị B (Tên mới)" } });

    const emailInput = screen.getByLabelText(/Địa chỉ Email/i);
    fireEvent.change(emailInput, { target: { value: "newemail@example.com" } });

    // Thêm kỹ năng mới
    const skillInput = screen.getByPlaceholderText(/Nhập tên kỹ năng mới/i);
    fireEvent.change(skillInput, { target: { value: "Golang" } });
    const addSkillBtn = screen.getByRole("button", { name: /^Thêm$/i });
    fireEvent.click(addSkillBtn);

    // Form có dữ liệu mới
    expect(screen.getByDisplayValue("Trần Thị B (Tên mới)")).toBeInTheDocument();
    expect(screen.getByDisplayValue("newemail@example.com")).toBeInTheDocument();
    expect(screen.getByText("Golang")).toBeInTheDocument();

    // Khung đối chiếu Source Trace vẫn giữ nguyên dữ liệu trích xuất gốc từ AI
    expect(screen.getByText("Truy vết nguồn AI (Source Trace)")).toBeInTheDocument();
    expect(screen.getAllByText("Nguyễn Văn A").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Java 17, Spring Boot/i)).toBeInTheDocument();
    expect(screen.queryByText("Trần Thị B (Tên mới)", { selector: "p, span, div" })).not.toBeInTheDocument();
  });

  it("hiển thị trạng thái Đã được HR xác nhận khi CV đã được REVIEWED", async () => {
    const reviewedData: ResumeReviewResponse = {
      ...mockParsedResumeWithTrace,
      reviewStatus: "REVIEWED",
      reviewedAt: "2026-09-07T10:00:00Z",
      skills: ["Java", "Docker"],
      experiences: [
        {
          company: "Tech Corp",
          position: "Senior Engineer",
          startDate: "2020-01",
          endDate: "2023-05",
          description: "Microservices",
        },
      ],
      educations: [
        {
          school: "ĐH Bách Khoa",
          major: "CNTT",
          startDate: "2015-09",
          endDate: "2019-06",
        },
      ],
    };

    vi.spyOn(applicationService, "getHrApplicationById").mockResolvedValue(mockApplication);
    vi.spyOn(resumeService, "getParsedResume").mockResolvedValue(reviewedData);

    render(<HrApplicationDetailPage params={Promise.resolve({ jobId: "101", applicationId: "501" })} />);

    expect(await screen.findByText("Đã được HR xác nhận")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Tech Corp")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Senior Engineer")).toBeInTheDocument();
    expect(screen.getByText("Docker")).toBeInTheDocument();
  });

  it("KHÔNG gọi getParsedResume khi CV có parsingStatus là PENDING hoặc PROCESSING và hiển thị thông báo đang trích xuất", async () => {
    const pendingApp: ApplicationDetailResponse = {
      ...mockApplication,
      resume: {
        id: 201,
        fileName: "CV_NguyenVanA.pdf",
        parsingStatus: "PROCESSING",
      },
    };

    vi.spyOn(applicationService, "getHrApplicationById").mockResolvedValue(pendingApp);
    const getParsedSpy = vi.spyOn(resumeService, "getParsedResume");

    render(<HrApplicationDetailPage params={Promise.resolve({ jobId: "101", applicationId: "501" })} />);

    expect(await screen.findByText("Tệp CV đang trong quá trình trích xuất tự động bởi AI")).toBeInTheDocument();
    expect(getParsedSpy).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: /Làm mới trạng thái/i })).toBeInTheDocument();
  });

  it("KHÔNG gọi getParsedResume khi CV có parsingStatus là FAILED và hiển thị thông báo thất bại", async () => {
    const failedApp: ApplicationDetailResponse = {
      ...mockApplication,
      resume: {
        id: 201,
        fileName: "CV_NguyenVanA.pdf",
        parsingStatus: "FAILED",
      },
    };

    vi.spyOn(applicationService, "getHrApplicationById").mockResolvedValue(failedApp);
    const getParsedSpy = vi.spyOn(resumeService, "getParsedResume");

    render(<HrApplicationDetailPage params={Promise.resolve({ jobId: "101", applicationId: "501" })} />);

    expect(await screen.findByText("Quá trình trích xuất AI cho tệp CV này thất bại")).toBeInTheDocument();
    expect(getParsedSpy).not.toHaveBeenCalled();
  });

  it("hiển thị card Chưa có dữ liệu trích xuất khi getParsedResume trả lỗi 404", async () => {
    vi.spyOn(applicationService, "getHrApplicationById").mockResolvedValue(mockApplication);
    vi.spyOn(resumeService, "getParsedResume").mockRejectedValue(
      new ApiRequestError("NOT_FOUND", "Parsed resume not found", 404),
    );

    render(<HrApplicationDetailPage params={Promise.resolve({ jobId: "101", applicationId: "501" })} />);

    expect(await screen.findByText("Chưa có dữ liệu trích xuất cho đơn ứng tuyển này")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Thử tải lại/i })).toBeInTheDocument();
  });

  it("hiển thị thông báo Không có quyền truy cập khi riêng endpoint parsed-resume trả lỗi 403", async () => {
    vi.spyOn(applicationService, "getHrApplicationById").mockResolvedValue(mockApplication);
    vi.spyOn(resumeService, "getParsedResume").mockRejectedValue(
      new ApiRequestError("FORBIDDEN", "Forbidden parsed resume", 403),
    );

    render(<HrApplicationDetailPage params={Promise.resolve({ jobId: "101", applicationId: "501" })} />);

    expect(await screen.findByText("Không có quyền truy cập dữ liệu trích xuất CV")).toBeInTheDocument();
    expect(
      screen.getByText("Bạn không có quyền xem hoặc chỉnh sửa dữ liệu trích xuất CV của đơn ứng tuyển này."),
    ).toBeInTheDocument();
  });

  it("hiển thị ErrorState khi getParsedResume trả lỗi 500", async () => {
    vi.spyOn(applicationService, "getHrApplicationById").mockResolvedValue(mockApplication);
    vi.spyOn(resumeService, "getParsedResume").mockRejectedValue(
      new ApiRequestError("SERVER_ERROR", "Lỗi máy chủ trích xuất", 500),
    );

    render(<HrApplicationDetailPage params={Promise.resolve({ jobId: "101", applicationId: "501" })} />);

    expect(await screen.findByText("Không thể tải dữ liệu trích xuất CV")).toBeInTheDocument();
    expect(screen.getByText("Lỗi máy chủ trích xuất")).toBeInTheDocument();
  });

  it("cho phép chỉnh sửa form và lưu thành công", async () => {
    vi.spyOn(applicationService, "getHrApplicationById").mockResolvedValue(mockApplication);
    vi.spyOn(resumeService, "getParsedResume").mockResolvedValue(mockParsedResumeWithTrace);
    const reviewSpy = vi.spyOn(resumeService, "reviewParsedResume").mockResolvedValue({
      ...mockParsedResumeWithTrace,
      fullName: "Nguyễn Văn A (Đã sửa)",
      reviewStatus: "REVIEWED",
      reviewedAt: "2026-09-07T10:15:00Z",
      version: 2,
    });

    render(<HrApplicationDetailPage params={Promise.resolve({ jobId: "101", applicationId: "501" })} />);

    expect(await screen.findByDisplayValue("Nguyễn Văn A")).toBeInTheDocument();

    const nameInput = screen.getByLabelText(/Họ và tên/i);
    fireEvent.change(nameInput, { target: { value: "Nguyễn Văn A (Đã sửa)" } });

    const submitBtn = screen.getByRole("button", { name: /Lưu và xác nhận hồ sơ/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(reviewSpy).toHaveBeenCalledWith(
        101,
        501,
        expect.objectContaining({
          fullName: "Nguyễn Văn A (Đã sửa)",
          version: 1,
        }),
      );
    });

    expect(await screen.findByText("Đã được HR xác nhận")).toBeInTheDocument();
  });

  it("hiển thị lỗi 409 Conflict và bấm 'Tải lại dữ liệu mới nhất' thực sự fetch lại dữ liệu mới và dùng version mới", async () => {
    vi.spyOn(applicationService, "getHrApplicationById").mockResolvedValue(mockApplication);
    const getParsedSpy = vi.spyOn(resumeService, "getParsedResume").mockResolvedValue(mockParsedResumeWithTrace);
    const reviewSpy = vi
      .spyOn(resumeService, "reviewParsedResume")
      .mockRejectedValueOnce(
        new ApiRequestError(
          "CONFLICT",
          "Dữ liệu đã bị người khác thay đổi trước đó. Vui lòng tải lại trang để lấy dữ liệu mới nhất.",
          409,
        ),
      );

    render(<HrApplicationDetailPage params={Promise.resolve({ jobId: "101", applicationId: "501" })} />);

    expect(await screen.findByDisplayValue("Nguyễn Văn A")).toBeInTheDocument();

    const submitBtn = screen.getByRole("button", { name: /Lưu và xác nhận hồ sơ/i });
    fireEvent.click(submitBtn);

    expect(await screen.findByText(/Xung đột dữ liệu \(Phiên bản đã thay đổi\)/i)).toBeInTheDocument();

    // Chuẩn bị dữ liệu cập nhật từ phiên bản mới sau khi fetch lại (version: 2)
    const updatedVersion2: ResumeReviewResponse = {
      ...mockParsedResumeWithTrace,
      version: 2,
      fullName: "Nguyễn Văn A (Được sửa từ người khác)",
    };
    getParsedSpy.mockResolvedValueOnce(updatedVersion2);

    const reloadBtn = screen.getByRole("button", { name: /Tải lại dữ liệu mới nhất/i });
    fireEvent.click(reloadBtn);

    // Form nhận dữ liệu version 2 mới
    expect(await screen.findByDisplayValue("Nguyễn Văn A (Được sửa từ người khác)")).toBeInTheDocument();

    // Submit lần 2 thành công và gửi version 2
    reviewSpy.mockResolvedValueOnce({
      ...updatedVersion2,
      version: 3,
      reviewStatus: "REVIEWED",
      reviewedAt: "2026-09-07T10:30:00Z",
    });

    const submitBtn2 = screen.getByRole("button", { name: /Lưu và xác nhận hồ sơ/i });
    fireEvent.click(submitBtn2);

    await waitFor(() => {
      expect(reviewSpy).toHaveBeenCalledWith(
        101,
        501,
        expect.objectContaining({
          fullName: "Nguyễn Văn A (Được sửa từ người khác)",
          version: 2,
        }),
      );
    });
  });

  it("hiển thị ErrorState khi API application detail thất bại (500) và khôi phục khi nhấn Thử lại", async () => {
    vi.spyOn(applicationService, "getHrApplicationById")
      .mockRejectedValueOnce(new ApiRequestError("SERVER_ERROR", "Lỗi máy chủ", 500))
      .mockResolvedValueOnce(mockApplication);
    vi.spyOn(resumeService, "getParsedResume").mockResolvedValue(mockParsedResumeWithTrace);

    render(<HrApplicationDetailPage params={Promise.resolve({ jobId: "101", applicationId: "501" })} />);

    expect(await screen.findByText("Không thể tải chi tiết đơn ứng tuyển")).toBeInTheDocument();

    const retryButton = screen.getByRole("button", { name: /Thử lại/i });
    fireEvent.click(retryButton);

    expect(await screen.findByText("Đơn ứng tuyển #501")).toBeInTheDocument();
  });

  it("hiển thị 404 Not Found khi đơn ứng tuyển không thuộc về đúng jobId", async () => {
    const mismatchedApp: ApplicationDetailResponse = {
      ...mockApplication,
      job: { id: 999, title: "Khác Job" }, // Khác jobId 101
    };
    vi.spyOn(applicationService, "getHrApplicationById").mockResolvedValue(mismatchedApp);

    render(<HrApplicationDetailPage params={Promise.resolve({ jobId: "101", applicationId: "501" })} />);

    expect(await screen.findByText("Không tìm thấy đơn ứng tuyển")).toBeInTheDocument();
    expect(
      screen.getByText("Hồ sơ ứng tuyển này không tồn tại hoặc không thuộc vị trí tuyển dụng được chỉ định."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Về danh sách hồ sơ ứng tuyển" })).toHaveAttribute(
      "href",
      "/hr/jobs/101/applications",
    );
  });

  it("hiển thị 404 Not Found khi API application detail trả lỗi 404", async () => {
    vi.spyOn(applicationService, "getHrApplicationById").mockRejectedValue(
      new ApiRequestError("NOT_FOUND", "Not found", 404),
    );

    render(<HrApplicationDetailPage params={Promise.resolve({ jobId: "101", applicationId: "999" })} />);

    expect(await screen.findByText("Không tìm thấy đơn ứng tuyển")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Về danh sách hồ sơ ứng tuyển" })).toHaveAttribute(
      "href",
      "/hr/jobs/101/applications",
    );
  });

  it("hiển thị 403 Forbidden UX khi không có quyền xem đơn ứng tuyển này", async () => {
    vi.spyOn(applicationService, "getHrApplicationById").mockRejectedValue(
      new ApiRequestError("FORBIDDEN", "Forbidden", 403),
    );

    render(<HrApplicationDetailPage params={Promise.resolve({ jobId: "101", applicationId: "501" })} />);

    expect(await screen.findByText("Không có quyền truy cập")).toBeInTheDocument();
    expect(screen.getByText("Bạn không có quyền xem thông tin chi tiết đơn ứng tuyển này.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Về danh sách hồ sơ ứng tuyển" })).toHaveAttribute(
      "href",
      "/hr/jobs/101/applications",
    );
  });

  it.each(["invalid", "0", "-5", "9007199254740992"])(
    "hiển thị 404 Not Found và link về /hr/jobs khi jobId không hợp lệ (%s)",
    async (invalidJobId) => {
      const spy = vi.spyOn(applicationService, "getHrApplicationById");

      render(<HrApplicationDetailPage params={Promise.resolve({ jobId: invalidJobId, applicationId: "501" })} />);

      expect(await screen.findByText("Không tìm thấy đơn ứng tuyển")).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Về danh sách tin tuyển dụng" })).toHaveAttribute("href", "/hr/jobs");
      expect(spy).not.toHaveBeenCalled();
    },
  );

  it.each(["invalid", "0", "-10", "9007199254740992"])(
    "hiển thị 404 Not Found và link về /hr/jobs/101/applications khi applicationId không hợp lệ (%s)",
    async (invalidAppId) => {
      const spy = vi.spyOn(applicationService, "getHrApplicationById");

      render(<HrApplicationDetailPage params={Promise.resolve({ jobId: "101", applicationId: invalidAppId })} />);

      expect(await screen.findByText("Không tìm thấy đơn ứng tuyển")).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Về danh sách hồ sơ ứng tuyển" })).toHaveAttribute(
        "href",
        "/hr/jobs/101/applications",
      );
      expect(spy).not.toHaveBeenCalled();
    },
  );

  it("chặn quyền và hiển thị từ chối truy cập nếu vai trò không phải HR", () => {
    vi.spyOn(authContext, "useAuth").mockReturnValue({
      session: createMockSession({ userId: 10, role: "CANDIDATE", accessToken: "dummy" }),
      role: "CANDIDATE",
      token: "dummy",
      userId: 10,
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });

    render(<HrApplicationDetailPage params={Promise.resolve({ jobId: "101", applicationId: "501" })} />);

    expect(screen.getByText("Không có quyền truy cập")).toBeInTheDocument();
    expect(screen.queryByText("Đơn ứng tuyển #501")).not.toBeInTheDocument();
  });

  it("hiển thị cảnh báo và disable nút quyết định khi CV chưa được xác nhận rà soát (PENDING_REVIEW)", async () => {
    const pendingApp: ApplicationDetailResponse = {
      ...mockApplication,
      status: "PENDING",
      reviewedAt: null,
    };

    vi.spyOn(applicationService, "getHrApplicationById").mockResolvedValue(pendingApp);
    vi.spyOn(resumeService, "getParsedResume").mockResolvedValue(mockParsedResumeWithTrace); // reviewStatus: "PENDING_REVIEW"

    render(<HrApplicationDetailPage params={Promise.resolve({ jobId: "101", applicationId: "501" })} />);

    expect(await screen.findByText("Đơn ứng tuyển #501")).toBeInTheDocument();
    expect(screen.getByText(/Hồ sơ CV chưa được HR xác nhận rà soát dữ liệu AI/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Chấp nhận hồ sơ/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Từ chối hồ sơ/i })).toBeDisabled();
  });

  it("cho phép HR đưa ra quyết định CHẤP NHẬN cho đơn PENDING (CV đã REVIEWED) và tự động làm mới chi tiết và lịch sử", async () => {
    const pendingApp: ApplicationDetailResponse = {
      ...mockApplication,
      status: "PENDING",
      reviewedAt: null,
    };

    const acceptedApp: ApplicationDetailResponse = {
      ...mockApplication,
      status: "ACCEPTED",
      reviewedAt: "2026-09-07T14:30:00Z",
    };

    const reviewedParsedResume: ResumeReviewResponse = {
      ...mockParsedResumeWithTrace,
      reviewStatus: "REVIEWED",
      reviewedAt: "2026-09-07T10:00:00Z",
    };

    vi.spyOn(applicationService, "getHrApplicationById")
      .mockResolvedValueOnce(pendingApp)
      .mockResolvedValueOnce(acceptedApp);
    vi.spyOn(resumeService, "getParsedResume").mockResolvedValue(reviewedParsedResume);
    vi.spyOn(applicationService, "updateHrApplicationStatus").mockResolvedValue("ACCEPTED");
    vi.spyOn(applicationService, "getHrApplicationStatusHistory").mockResolvedValue({
      data: [
        {
          id: 1,
          fromStatus: "PENDING",
          toStatus: "ACCEPTED",
          changedByUserId: 5,
          changedAt: "2026-09-07T14:30:00Z",
        },
      ],
      page: 1,
      pageSize: 5,
      total: 1,
    });

    render(<HrApplicationDetailPage params={Promise.resolve({ jobId: "101", applicationId: "501" })} />);

    expect(await screen.findByText("Đơn ứng tuyển #501")).toBeInTheDocument();
    const acceptBtn = screen.getByRole("button", { name: /Chấp nhận hồ sơ/i });
    expect(acceptBtn).not.toBeDisabled();

    // Bấm Chấp nhận -> Xác nhận
    fireEvent.click(acceptBtn);
    fireEvent.click(screen.getByRole("button", { name: /Xác nhận quyết định/i }));

    await waitFor(() => {
      expect(applicationService.updateHrApplicationStatus).toHaveBeenCalledWith(101, 501, "ACCEPTED");
      expect(screen.getByText("Đơn ứng tuyển đã được chấp nhận")).toBeInTheDocument();
      expect(screen.getByText("Người cập nhật #5")).toBeInTheDocument();
    });
  });
});
