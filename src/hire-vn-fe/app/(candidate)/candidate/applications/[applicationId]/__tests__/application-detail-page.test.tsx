import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import ApplicationDetailPage from "../page";
import * as authContext from "@/context/auth-context";
import * as applicationService from "@/services/application-service";
import { ApplicationDetailResponse } from "@/types/application";
import { ApiRequestError } from "@/services/api";
import { createMockSession } from "@/test/test-utils";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  usePathname: () => "/candidate/applications/501",
}));

describe("app/candidate/applications/[applicationId]/page.tsx", () => {
  const mockDetail: ApplicationDetailResponse = {
    id: 501,
    job: {
      id: 101,
      title: "Trưởng nhóm Lập trình Frontend",
    },
    candidate: {
      id: 10,
      fullName: "Nguyễn Văn A",
      email: "candidate@example.com",
      phoneNumber: "0912345678",
      location: "TP. Hồ Chí Minh",
    },
    resume: {
      id: 201,
      fileName: "CV_Frontend_Leader.pdf",
      parsingStatus: "SUCCESS",
      parsedResume: {
        summary: "Kỹ sư Frontend với 6 năm kinh nghiệm React, Next.js và kiến trúc Web.",
        skills: ["React", "TypeScript", "Next.js", "Tailwind CSS"],
        experiences: [
          {
            company: "Tech Corp",
            position: "Senior Frontend Engineer",
            startDate: "2022-01-01",
            endDate: "2026-08-31",
            description: "Chịu trách nhiệm kiến trúc Frontend và tối ưu Core Web Vitals.",
          },
        ],
        educations: [
          {
            school: "Đại học Bách Khoa",
            degree: "Kỹ sư",
            fieldOfStudy: "Khoa học Máy tính",
            startDate: "2016-09-01",
            endDate: "2021-06-30",
          },
        ],
      },
    },
    status: "PENDING",
    reviewedAt: null,
    createdAt: "2026-09-01T08:30:00Z",
    updatedAt: "2026-09-01T08:30:00Z",
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    mockPush.mockReset();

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
  });

  it("hiển thị chi tiết đơn ứng tuyển khi fetch thành công", async () => {
    vi.spyOn(applicationService, "getCandidateApplicationById").mockResolvedValue(mockDetail);

    render(<ApplicationDetailPage params={Promise.resolve({ applicationId: "501" })} />);

    expect(await screen.findByText("Trưởng nhóm Lập trình Frontend")).toBeInTheDocument();
    expect(screen.getByText("#501")).toBeInTheDocument();
    expect(screen.getByText("Nguyễn Văn A")).toBeInTheDocument();
    expect(screen.getByText("candidate@example.com")).toBeInTheDocument();
    expect(screen.getByText("0912345678")).toBeInTheDocument();
    expect(screen.getByText("TP. Hồ Chí Minh")).toBeInTheDocument();
    expect(screen.getByText("CV_Frontend_Leader.pdf")).toBeInTheDocument();
    expect(
      screen.getByText("Kỹ sư Frontend với 6 năm kinh nghiệm React, Next.js và kiến trúc Web."),
    ).toBeInTheDocument();
    expect(screen.getByText(/Tech Corp/)).toBeInTheDocument();
    expect(screen.getByText(/Đại học Bách Khoa/)).toBeInTheDocument();
  });

  it("hiển thị 404 và không rò rỉ dữ liệu khi truy cập đơn ứng tuyển của người khác", async () => {
    vi.spyOn(applicationService, "getCandidateApplicationById").mockRejectedValue(
      new ApiRequestError("APPLICATION_NOT_FOUND", "Application not found", 404),
    );

    render(<ApplicationDetailPage params={Promise.resolve({ applicationId: "999" })} />);

    expect(await screen.findByText("Không tìm thấy đơn ứng tuyển")).toBeInTheDocument();
    expect(screen.getByText("Đơn ứng tuyển này không tồn tại hoặc bạn không có quyền truy cập.")).toBeInTheDocument();
    expect(screen.getByText("Về danh sách đơn ứng tuyển")).toBeInTheDocument();

    // Xác nhận không rò rỉ thông tin
    expect(screen.queryByText("Nguyễn Văn A")).not.toBeInTheDocument();
    expect(screen.queryByText("Trưởng nhóm Lập trình Frontend")).not.toBeInTheDocument();
  });

  it("hiển thị 403 Forbidden khi người dùng không có quyền truy cập", async () => {
    vi.spyOn(applicationService, "getCandidateApplicationById").mockRejectedValue(
      new ApiRequestError("FORBIDDEN", "Access denied", 403),
    );

    render(<ApplicationDetailPage params={Promise.resolve({ applicationId: "501" })} />);

    expect(await screen.findByText("Không có quyền truy cập")).toBeInTheDocument();
    expect(screen.getByText("Bạn không có quyền xem thông tin chi tiết của đơn ứng tuyển này.")).toBeInTheDocument();
  });

  it("hiển thị 404 và không gọi API khi applicationId là chuỗi không hợp lệ (ví dụ '501abc', 'abc')", async () => {
    const getAppSpy = vi.spyOn(applicationService, "getCandidateApplicationById");

    render(<ApplicationDetailPage params={Promise.resolve({ applicationId: "501abc" })} />);

    expect(await screen.findByText("Không tìm thấy đơn ứng tuyển")).toBeInTheDocument();
    expect(getAppSpy).not.toHaveBeenCalled();
  });

  it("hiển thị 404 và không gọi API khi applicationId là số không dương ('0' hoặc '-5')", async () => {
    const getAppSpy = vi.spyOn(applicationService, "getCandidateApplicationById");

    const { unmount } = render(<ApplicationDetailPage params={Promise.resolve({ applicationId: "0" })} />);
    expect(await screen.findByText("Không tìm thấy đơn ứng tuyển")).toBeInTheDocument();
    expect(getAppSpy).not.toHaveBeenCalled();

    unmount();

    render(<ApplicationDetailPage params={Promise.resolve({ applicationId: "-5" })} />);
    expect(await screen.findByText("Không tìm thấy đơn ứng tuyển")).toBeInTheDocument();
    expect(getAppSpy).not.toHaveBeenCalled();
  });

  it("hiển thị lỗi khi API thất bại (500) và cho phép thử lại", async () => {
    vi.spyOn(applicationService, "getCandidateApplicationById")
      .mockRejectedValueOnce(new ApiRequestError("SERVER_ERROR", "Lỗi kết nối máy chủ", 500))
      .mockResolvedValueOnce(mockDetail);

    render(<ApplicationDetailPage params={Promise.resolve({ applicationId: "501" })} />);

    expect(await screen.findByText("Không thể tải chi tiết đơn ứng tuyển")).toBeInTheDocument();

    const retryBtn = screen.getByRole("button", { name: /Thử lại/i });
    fireEvent.click(retryBtn);

    expect(await screen.findByText("Trưởng nhóm Lập trình Frontend")).toBeInTheDocument();
  });

  it("không nháy dữ liệu cũ và reset loading/application khi chuyển đổi giữa hai applicationId", async () => {
    const mockDetail501: ApplicationDetailResponse = {
      ...mockDetail,
      id: 501,
      job: { id: 101, title: "Việc làm số 501" },
    };

    let resolve502: (val: ApplicationDetailResponse) => void;
    const pending502Promise = new Promise<ApplicationDetailResponse>((resolve) => {
      resolve502 = resolve;
    });

    const getSpy = vi.spyOn(applicationService, "getCandidateApplicationById");
    getSpy.mockImplementation((id) => {
      if (id === 501) return Promise.resolve(mockDetail501);
      if (id === 502) return pending502Promise;
      return Promise.reject(new Error("Not found"));
    });

    const { rerender } = render(<ApplicationDetailPage params={Promise.resolve({ applicationId: "501" })} />);

    // Đợi 501 load xong
    expect(await screen.findByText("Việc làm số 501")).toBeInTheDocument();

    // Chuyển sang 502 (đang pending)
    await act(async () => {
      rerender(<ApplicationDetailPage params={Promise.resolve({ applicationId: "502" })} />);
    });

    // Kiểm tra ngay lập tức: 501 đã biến mất, loading state đang hiển thị
    expect(screen.queryByText("Việc làm số 501")).not.toBeInTheDocument();
    expect(screen.getByText("Đang tải thông tin chi tiết đơn ứng tuyển...")).toBeInTheDocument();

    // 502 resolve
    const mockDetail502: ApplicationDetailResponse = {
      ...mockDetail,
      id: 502,
      job: { id: 102, title: "Việc làm số 502" },
    };

    await act(async () => {
      resolve502!(mockDetail502);
    });

    // 502 hiển thị thành công
    expect(await screen.findByText("Việc làm số 502")).toBeInTheDocument();
    expect(screen.getByText("#502")).toBeInTheDocument();
  });

  it("render an toàn khi parsedResume có dạng AI object ({ value, confidence, sourceText }) và backend dùng major", async () => {
    const aiExtractedDetail: ApplicationDetailResponse = {
      ...mockDetail,
      resume: {
        id: 201,
        fileName: "CV_AI.pdf",
        parsingStatus: "SUCCESS",
        parsedResume: {
          summary: { value: "AI summary text", confidence: 0.9, sourceText: "src" },
          skills: [{ value: "React", confidence: 0.95, sourceText: "React skill" }],
          experiences: [
            {
              company: { value: "AI Company", confidence: 0.9, sourceText: "comp" },
              position: { value: "AI Engineer", confidence: 0.9, sourceText: "pos" },
            },
          ],
          educations: [
            {
              school: { value: "AI University", confidence: 0.9, sourceText: "uni" },
              major: { value: "Trí tuệ nhân tạo", confidence: 0.9, sourceText: "AI Major" },
            },
          ],
        },
      },
    };

    vi.spyOn(applicationService, "getCandidateApplicationById").mockResolvedValue(aiExtractedDetail);

    render(<ApplicationDetailPage params={Promise.resolve({ applicationId: "501" })} />);

    expect(await screen.findByText("AI summary text")).toBeInTheDocument();
    expect(screen.getByText("React")).toBeInTheDocument();
    expect(screen.getByText(/AI Company/)).toBeInTheDocument();
    expect(screen.getByText(/AI Engineer/)).toBeInTheDocument();
    expect(screen.getByText(/AI University/)).toBeInTheDocument();
    expect(screen.getByText("Chuyên ngành: Trí tuệ nhân tạo")).toBeInTheDocument();

    // Trace fields không được hiển thị
    expect(screen.queryByText("React skill")).not.toBeInTheDocument();
  });
});
