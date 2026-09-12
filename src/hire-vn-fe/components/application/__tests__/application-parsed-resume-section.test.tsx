import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { ApplicationParsedResumeSection } from "../application-parsed-resume-section";
import type { ResumeReviewResponse } from "@/types/resume";

vi.mock("@/components/resume/resume-review-form", () => ({
  ResumeReviewForm: () => <div>Resume review form</div>,
}));

vi.mock("@/components/resume/source-trace-panel", () => ({
  SourceTracePanel: () => <div>Source trace</div>,
}));

describe("ApplicationParsedResumeSection", () => {
  it("hiển thị tiến trình matching vừa được tạo sau khi HR xác nhận CV", () => {
    const parsedResume: ResumeReviewResponse = {
      id: 8,
      version: 1,
      fullName: "Ứng viên demo",
      email: null,
      phoneNumber: null,
      summary: null,
      skills: ["SQL", "Python"],
      experiences: [],
      educations: [],
      extractionResult: null,
      reviewStatus: "REVIEWED",
      reviewedAt: "2026-09-08T10:00:00Z",
      matchingRecalculationJob: {
        id: 42,
        jobId: 12,
        status: "QUEUED",
        eligibleApplicationCount: null,
        recalculatedCount: null,
        startedAt: null,
        completedAt: null,
        errorCode: null,
      },
    };

    render(
      <ApplicationParsedResumeSection
        jobId={12}
        applicationId={25}
        parsingStatus="SUCCESS"
        isLoadingParsedResume={false}
        parsedResume={parsedResume}
        parsedResumeError={null}
        isParsedResume404={false}
        isParsedResume403={false}
        onReviewSuccess={vi.fn()}
        onReload={vi.fn()}
      />,
    );

    expect(screen.getByText("CV đã được HR xác nhận. Hệ thống đang cập nhật điểm khớp.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Theo dõi kết quả khớp" })).toHaveAttribute(
      "href",
      "/hr/jobs/12/matches?recalculationJobId=42",
    );
    expect(
      screen.queryByText(
        /Xem xét các trường trích xuất từ AI đối chiếu với đoạn nguồn trích dẫn, chỉnh sửa và xác nhận dữ liệu trước/i,
      ),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Rà soát & Đối chiếu dữ liệu trích xuất CV")).toBeInTheDocument();
  });
});
