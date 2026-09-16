import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { HrApplicationTable } from "../hr-application-table";
import { HrApplicationSummaryResponse } from "@/types/application";

describe("components/application/hr-application-table.tsx", () => {
  const mockApplications: HrApplicationSummaryResponse[] = [
    {
      id: 501,
      candidateId: 10,
      candidateFullName: "Nguyễn Văn A",
      candidateEmail: "candidate@example.com",
      resumeId: 201,
      resumeFileName: "CV_NguyenVanA.pdf",
      status: "PENDING",
      createdAt: "2026-09-07T08:00:00Z",
    },
    {
      id: 502,
      candidateId: 11,
      candidateFullName: "",
      candidateEmail: "anonymous@example.com",
      resumeId: 202,
      resumeFileName: "CV_Backend_Dev.pdf",
      status: "ACCEPTED",
      createdAt: "2026-09-07T09:30:00Z",
    },
    {
      id: 503,
      candidateId: 12,
      candidateFullName: "Trần Thị B",
      candidateEmail: "tranthib@example.com",
      resumeId: 203,
      resumeFileName: "CV_Frontend.pdf",
      status: "REJECTED",
      createdAt: "2026-09-07T10:00:00Z",
    },
  ];

  it("render danh sách đơn ứng tuyển chính xác các trường dữ liệu mà không cần phoneNumber hay location", () => {
    render(<HrApplicationTable jobId={101} applications={mockApplications} />);

    // Ứng viên có tên
    expect(screen.getByText("Nguyễn Văn A")).toBeInTheDocument();
    expect(screen.getByText("candidate@example.com")).toBeInTheDocument();
    expect(screen.getByText("CV_NguyenVanA.pdf")).toBeInTheDocument();
    expect(screen.getByText("Chờ xử lý")).toBeInTheDocument();

    // Fallback tên ứng viên khi trống
    expect(screen.getByText("Ứng viên #11")).toBeInTheDocument();
    expect(screen.getByText("anonymous@example.com")).toBeInTheDocument();
    expect(screen.getByText("CV_Backend_Dev.pdf")).toBeInTheDocument();
    expect(screen.getByText("Được chấp nhận")).toBeInTheDocument();

    // Ứng viên bị từ chối
    expect(screen.getByText("Trần Thị B")).toBeInTheDocument();
    expect(screen.getByText("Bị từ chối")).toBeInTheDocument();
  });

  it("chứa link Xem chi tiết dẫn tới route /hr/jobs/{jobId}/applications/{applicationId}", () => {
    render(<HrApplicationTable jobId={101} applications={mockApplications} />);

    const links = screen.getAllByRole("link", { name: /Xem chi tiết/i });
    expect(links).toHaveLength(3);
    expect(links[0]).toHaveAttribute("href", "/hr/jobs/101/applications/501");
    expect(links[1]).toHaveAttribute("href", "/hr/jobs/101/applications/502");
    expect(links[2]).toHaveAttribute("href", "/hr/jobs/101/applications/503");
  });
});
