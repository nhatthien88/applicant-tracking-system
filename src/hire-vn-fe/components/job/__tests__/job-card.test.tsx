import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { JobCard } from "../job-card";
import { JobResponse } from "@/types/job";

describe("components/job/job-card.tsx", () => {
  const mockJob: JobResponse = {
    id: 101,
    hrId: 5,
    title: "Chuyên viên Phân tích Dữ liệu",
    description: "Phân tích số liệu và xây dựng báo cáo BI cho khách hàng doanh nghiệp",
    requirements: "Thành thạo SQL, Python và PowerBI",
    benefits: "Thưởng dự án, bảo hiểm sức khỏe đầy đủ",
    location: "TP. Hồ Chí Minh",
    deadline: "2026-11-30",
    jobStatus: "OPEN",
    version: 1,
    createdAt: "2026-09-01T08:00:00Z",
    updatedAt: "2026-09-01T08:00:00Z",
  };

  it("render đúng tiêu đề, địa điểm, hạn nộp và trạng thái", () => {
    render(<JobCard job={mockJob} />);

    expect(screen.getByText("Chuyên viên Phân tích Dữ liệu")).toBeInTheDocument();
    expect(screen.getByText("TP. Hồ Chí Minh")).toBeInTheDocument();
    expect(screen.getByText("30/11/2026")).toBeInTheDocument();
    expect(screen.getByText("Đang mở tuyển")).toBeInTheDocument();
  });

  it("chứa link dẫn tới trang chi tiết việc làm /jobs/101", () => {
    render(<JobCard job={mockJob} />);

    const detailLinks = screen.getAllByRole("link");
    expect(detailLinks.some((link) => link.getAttribute("href") === "/jobs/101")).toBe(true);
  });
});
