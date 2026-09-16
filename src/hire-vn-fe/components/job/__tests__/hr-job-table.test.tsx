import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { HrJobTable } from "../hr-job-table";
import { JobResponse } from "@/types/job";

describe("components/job/hr-job-table.tsx", () => {
  const mockJobs: JobResponse[] = [
    {
      id: 101,
      hrId: 5,
      title: "Senior Java Backend Engineer",
      description: "Mô tả 1",
      requirements: "Yêu cầu 1",
      benefits: "Quyền lợi 1",
      location: "Hà Nội",
      deadline: "2026-12-31",
      jobStatus: "OPEN",
      version: 1,
      createdAt: "2026-09-01T08:00:00Z",
      updatedAt: "2026-09-01T08:00:00Z",
    },
    {
      id: 102,
      hrId: 5,
      title: "Frontend Lead",
      description: "Mô tả 2",
      requirements: "Yêu cầu 2",
      benefits: "Quyền lợi 2",
      location: "TP. Hồ Chí Minh",
      deadline: "2026-10-31",
      jobStatus: "DRAFT",
      version: 1,
      createdAt: "2026-09-02T09:00:00Z",
      updatedAt: "2026-09-02T09:00:00Z",
    },
    {
      id: 103,
      hrId: 5,
      title: "DevOps Specialist",
      description: "Mô tả 3",
      requirements: "Yêu cầu 3",
      benefits: "Quyền lợi 3",
      location: "Đà Nẵng",
      deadline: "2026-09-30",
      jobStatus: "PAUSED",
      version: 2,
      createdAt: "2026-08-01T08:00:00Z",
      updatedAt: "2026-08-15T08:00:00Z",
    },
    {
      id: 104,
      hrId: 5,
      title: "QA Engineer",
      description: "Mô tả 4",
      requirements: "Yêu cầu 4",
      benefits: "Quyền lợi 4",
      location: "Hà Nội",
      deadline: "2026-08-31",
      jobStatus: "CLOSED",
      version: 3,
      createdAt: "2026-07-01T08:00:00Z",
      updatedAt: "2026-08-31T08:00:00Z",
    },
  ];

  it("render đúng thông tin các tin tuyển dụng và badge trạng thái", () => {
    render(<HrJobTable jobs={mockJobs} />);

    expect(screen.getByText("Senior Java Backend Engineer")).toBeInTheDocument();
    expect(screen.getByText("#101")).toBeInTheDocument();
    expect(screen.getByText("Đang tuyển")).toBeInTheDocument();

    expect(screen.getByText("Frontend Lead")).toBeInTheDocument();
    expect(screen.getByText("#102")).toBeInTheDocument();
    expect(screen.getByText("Bản nháp")).toBeInTheDocument();

    expect(screen.getByText("DevOps Specialist")).toBeInTheDocument();
    expect(screen.getByText("Tạm dừng")).toBeInTheDocument();

    expect(screen.getByText("QA Engineer")).toBeInTheDocument();
    expect(screen.getByText("Đã đóng")).toBeInTheDocument();
  });

  it("chứa link Quản lý dẫn đến /hr/jobs/{id}", () => {
    render(<HrJobTable jobs={mockJobs} />);

    const links = screen.getAllByRole("link", { name: /Quản lý/i });
    expect(links).toHaveLength(4);
    expect(links[0].getAttribute("href")).toBe("/hr/jobs/101");
    expect(links[1].getAttribute("href")).toBe("/hr/jobs/102");
  });
});
