import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MatchingRankTable } from "../matching-rank-table";
import { MatchResultResponse } from "@/types/matching";

describe("components/matching/matching-rank-table.tsx", () => {
  const mockMatches: MatchResultResponse[] = [
    {
      rank: 1,
      applicationId: 501,
      candidateId: 10,
      candidateFullName: "Nguyễn Văn A",
      overallScore: 92,
      skillsScore: 95,
      experienceScore: 90,
      educationScore: 85,
      matchCategory: "STRONG_MATCH",
      matchedSkills: ["Java", "Spring Boot"],
      missingSkills: [],
      explanation: {},
      calculatedAt: "2026-09-07T08:00:00Z",
    },
    {
      rank: 2,
      applicationId: 502,
      candidateId: 11,
      candidateFullName: null,
      overallScore: 78,
      skillsScore: 80,
      experienceScore: 75,
      educationScore: 80,
      matchCategory: "POTENTIAL_MATCH",
      matchedSkills: ["Java"],
      missingSkills: ["Spring Boot"],
      explanation: {},
      calculatedAt: "2026-09-07T08:00:00Z",
    },
  ];

  const defaultProps = {
    jobId: 101,
    matches: mockMatches,
    onViewExplanation: vi.fn(),
  };

  it("render danh sách ứng viên xếp hạng theo thứ tự", () => {
    render(<MatchingRankTable {...defaultProps} />);

    expect(screen.getByText("Nguyễn Văn A")).toBeInTheDocument();
    expect(screen.getByText("Mã đơn: #501")).toBeInTheDocument();
    expect(screen.getByText("92%")).toBeInTheDocument();
    expect(screen.getByText("Khớp mạnh")).toBeInTheDocument();

    // Fallback name
    expect(screen.getByText("Ứng viên #11")).toBeInTheDocument();
    expect(screen.getByText("Mã đơn: #502")).toBeInTheDocument();
    expect(screen.getByText("78%")).toBeInTheDocument();
    expect(screen.getByText("Tiềm năng")).toBeInTheDocument();
  });

  it("gọi onViewExplanation khi bấm Chi tiết điểm", () => {
    render(<MatchingRankTable {...defaultProps} />);

    const buttons = screen.getAllByRole("button", { name: /Chi tiết điểm/i });
    fireEvent.click(buttons[0]);

    expect(defaultProps.onViewExplanation).toHaveBeenCalledWith(mockMatches[0]);
  });

  it("chứa link Xem đơn dẫn đến đúng application detail", () => {
    render(<MatchingRankTable {...defaultProps} />);

    const links = screen.getAllByRole("link", { name: /Xem đơn/i });
    expect(links[0]).toHaveAttribute("href", "/hr/jobs/101/applications/501");
    expect(links[1]).toHaveAttribute("href", "/hr/jobs/101/applications/502");
  });
});
