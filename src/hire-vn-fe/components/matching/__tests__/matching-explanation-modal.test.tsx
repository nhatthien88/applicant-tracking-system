import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MatchingExplanationModal } from "../matching-explanation-modal";
import { MatchResultResponse } from "@/types/matching";

describe("components/matching/matching-explanation-modal.tsx", () => {
  const mockMatch: MatchResultResponse = {
    rank: 1,
    applicationId: 501,
    candidateId: 10,
    candidateFullName: "Nguyễn Văn A",
    overallScore: 92.4,
    skillsScore: 95,
    experienceScore: 90,
    educationScore: 85,
    matchCategory: "STRONG_MATCH",
    matchedSkills: ["Java", "Spring Boot", "PostgreSQL"],
    missingSkills: ["Docker", "Kubernetes"],
    explanation: {
      semanticSimilarityScore: 0.94,
      scoringVersion: "v1.2",
      requiredExperienceYears: 3,
      candidateExperienceYears: 4,
      reviewedResumeRequired: true,
      customUnknownField: "Giá trị tùy biến",
    },
    calculatedAt: "2026-09-07T08:05:00Z",
  };

  const defaultProps = {
    isOpen: true,
    match: mockMatch,
    jobId: 101,
    onClose: vi.fn(),
  };

  it("không render khi isOpen = false hoặc match = null", () => {
    const { container: c1 } = render(<MatchingExplanationModal {...defaultProps} isOpen={false} />);
    expect(c1.firstChild).toBeNull();

    const { container: c2 } = render(<MatchingExplanationModal {...defaultProps} match={null} />);
    expect(c2.firstChild).toBeNull();
  });

  it("hiển thị đầy đủ thông tin ứng viên, điểm số, và phân tích", () => {
    render(<MatchingExplanationModal {...defaultProps} />);

    expect(screen.getByRole("heading", { name: "Giải thích điểm khớp hồ sơ" })).toBeInTheDocument();
    expect(screen.getByText(/Nguyễn Văn A · Đơn ứng tuyển #501/)).toBeInTheDocument();
    expect(screen.getByText("#1")).toBeInTheDocument();
    expect(screen.getByText("92%")).toBeInTheDocument();
    expect(screen.getByText("Khớp mạnh")).toBeInTheDocument();

    // Điểm thành phần
    expect(screen.getByText("95%")).toBeInTheDocument(); // Kỹ năng
    expect(screen.getByText("90%")).toBeInTheDocument(); // Kinh nghiệm
    expect(screen.getByText("85%")).toBeInTheDocument(); // Học vấn

    // Kỹ năng
    expect(screen.getByText("Java")).toBeInTheDocument();
    expect(screen.getByText("Spring Boot")).toBeInTheDocument();
    expect(screen.getByText("Docker")).toBeInTheDocument();
    expect(screen.getByText("Kubernetes")).toBeInTheDocument();

    // Explanation mapped keys
    expect(screen.getByText("Độ tương đồng ngữ nghĩa AI")).toBeInTheDocument();
    expect(screen.getByText("94.0%")).toBeInTheDocument();
    expect(screen.getByText("Số năm kinh nghiệm yêu cầu")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("Số năm kinh nghiệm ứng viên")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
    expect(screen.getByText("Yêu cầu CV đã được HR xác nhận")).toBeInTheDocument();

    // Fallback key lạ
    expect(screen.getByText("customUnknownField")).toBeInTheDocument();
    expect(screen.getByText("Giá trị tùy biến")).toBeInTheDocument();
  });

  it("hiển thị fallback tên khi candidateFullName là null", () => {
    const namelessMatch: MatchResultResponse = {
      ...mockMatch,
      candidateFullName: null,
    };

    render(<MatchingExplanationModal {...defaultProps} match={namelessMatch} />);
    expect(screen.getByText(/Ứng viên #10 · Đơn ứng tuyển #501/)).toBeInTheDocument();
  });

  it("chứa link dẫn tới chi tiết đơn ứng tuyển", () => {
    render(<MatchingExplanationModal {...defaultProps} />);

    const link = screen.getByRole("link", { name: /Xem hồ sơ ứng tuyển/i });
    expect(link).toHaveAttribute("href", "/hr/jobs/101/applications/501");
  });

  it("gọi onClose khi nhấn nút Đóng", () => {
    render(<MatchingExplanationModal {...defaultProps} />);

    const closeBtns = screen.getAllByRole("button", { name: /Đóng/i });
    fireEvent.click(closeBtns[0]);
    expect(defaultProps.onClose).toHaveBeenCalled();
  });
});
