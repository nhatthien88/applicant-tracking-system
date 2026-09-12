import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ApplicationCard } from "../application-card";
import { CandidateApplicationSummaryResponse } from "@/types/application";

describe("components/application/application-card.tsx", () => {
  const mockApplication: CandidateApplicationSummaryResponse = {
    id: 501,
    job: {
      id: 101,
      title: "Senior Java Backend Engineer",
    },
    resumeId: 201,
    resumeFileName: "CV_NguyenVanA.pdf",
    status: "PENDING",
    createdAt: "2026-09-07T08:00:00Z",
    updatedAt: "2026-09-07T08:00:00Z",
  };

  it("render đúng tiêu đề công việc, mã đơn, tên tệp CV và ngày nộp", () => {
    render(<ApplicationCard application={mockApplication} />);

    expect(screen.getByText("Senior Java Backend Engineer")).toBeInTheDocument();
    expect(screen.getByText("#501")).toBeInTheDocument();
    expect(screen.getByText("CV_NguyenVanA.pdf")).toBeInTheDocument();
    expect(screen.getByText("07/09/2026")).toBeInTheDocument();
    expect(screen.getByText("Chờ xử lý")).toBeInTheDocument();
  });

  it("render đúng badge trạng thái tương ứng (ACCEPTED, REJECTED)", () => {
    const { rerender } = render(<ApplicationCard application={{ ...mockApplication, status: "ACCEPTED" }} />);
    expect(screen.getByText("Được chấp nhận")).toBeInTheDocument();

    rerender(<ApplicationCard application={{ ...mockApplication, status: "REJECTED" }} />);
    expect(screen.getByText("Bị từ chối")).toBeInTheDocument();
  });

  it("chứa link điều hướng tới trang chi tiết đơn ứng tuyển /candidate/applications/501", () => {
    render(<ApplicationCard application={mockApplication} />);

    const links = screen.getAllByRole("link");
    expect(links.some((l) => l.getAttribute("href") === "/candidate/applications/501")).toBe(true);
  });
});
