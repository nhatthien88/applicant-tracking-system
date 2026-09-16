import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { SourceTracePanel } from "../source-trace-panel";
import { ResumeExtractionTraceResult } from "@/types/resume";

describe("components/resume/source-trace-panel", () => {
  const mockExtractionResult: ResumeExtractionTraceResult = {
    fullName: {
      value: "Nguyễn Văn A",
      confidence: 0.98,
      sourceText: "Họ và tên: NGUYỄN VĂN A",
    },
    email: {
      value: "nguyenvana@example.com",
      confidence: 0.99,
      sourceText: "Email: nguyenvana@example.com",
    },
    phoneNumber: {
      value: "0901234567",
      confidence: 0.65, // < 0.7 -> warning
      sourceText: "Tel: 0901234567",
    },
    summary: {
      value: "Senior Java Developer với 5 năm kinh nghiệm",
      confidence: 0.85,
      sourceText: "5+ years experienced Java developer",
    },
    skills: [
      {
        value: "Java 17",
        confidence: 0.95,
        sourceText: "Skills: Java 17, Spring Boot",
      },
      {
        value: "Kubernetes",
        confidence: 0.6, // Low confidence
        sourceText: "Familiar with K8s cluster",
      },
    ],
    experiences: [
      {
        company: { value: "Công ty ABC", confidence: 0.9 },
        position: { value: "Backend Engineer", confidence: 0.92 },
        startDate: { value: "01/2020" },
        endDate: { value: "12/2023" },
        description: { value: "Thiết kế REST APIs", confidence: 0.88, sourceText: "Designed APIs" },
      },
    ],
    educations: [
      {
        school: { value: "Đại học Bách Khoa Hà Nội", confidence: 0.96 },
        degree: { value: "Kỹ sư", confidence: 0.9 },
        major: { value: "Khoa học Máy tính", confidence: 0.95 },
      },
    ],
  };

  it("hiển thị thông báo khi không có extractionResult", () => {
    render(<SourceTracePanel extractionResult={null} />);
    expect(screen.getByText("Không có dữ liệu truy vết nguồn gốc cho hồ sơ này.")).toBeInTheDocument();
  });

  it("hiển thị đúng các trường truy vết, đoạn nguồn trích xuất và confidence badges", () => {
    render(<SourceTracePanel extractionResult={mockExtractionResult} />);

    expect(screen.getByText("Truy vết nguồn AI (Source Trace)")).toBeInTheDocument();
    expect(screen.queryByText(/Dữ liệu và đoạn văn bản gốc được AI trích xuất từ tệp PDF/i)).not.toBeInTheDocument();
    expect(screen.getByText("Họ và tên: NGUYỄN VĂN A")).toBeInTheDocument();
    expect(screen.getByText("Email: nguyenvana@example.com")).toBeInTheDocument();
    expect(screen.getByText("Senior Java Developer với 5 năm kinh nghiệm")).toBeInTheDocument();

    // High confidence
    expect(screen.getByText("98% tin cậy")).toBeInTheDocument();
    // Low confidence for phone number (0.65)
    expect(screen.getByText("Độ tin cậy thấp (65%)")).toBeInTheDocument();
    // Low confidence for Kubernetes skill (0.6)
    expect(screen.getByText("Độ tin cậy thấp (60%)")).toBeInTheDocument();

    // Experiences & Educations
    expect(screen.getByText("Backend Engineer")).toBeInTheDocument();
    expect(screen.getByText("Đại học Bách Khoa Hà Nội")).toBeInTheDocument();
  });
});
