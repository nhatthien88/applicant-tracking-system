import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ApplicationDetailCard } from "../application-detail-card";
import { ApplicationDetailResponse } from "@/types/application";

describe("components/application/application-detail-card.tsx", () => {
  const baseDetail: ApplicationDetailResponse = {
    id: 501,
    job: {
      id: 101,
      title: "Senior Java Backend Engineer",
    },
    candidate: {
      id: 10,
      fullName: "Nguyễn Văn A",
      email: "candidate@example.com",
      phoneNumber: "0912345678",
      location: "Hà Nội",
    },
    resume: {
      id: 201,
      fileName: "CV_NguyenVanA.pdf",
      parsingStatus: "SUCCESS",
      parsedResume: null,
    },
    status: "PENDING",
    reviewedAt: null,
    createdAt: "2026-09-01T08:30:00Z",
    updatedAt: "2026-09-02T09:15:00Z",
  };

  it("render đúng thông tin cơ bản, mã đơn, và 2 mốc thời gian createdAt, updatedAt khi chưa xét duyệt", () => {
    render(<ApplicationDetailCard application={baseDetail} />);

    expect(screen.getByText("Senior Java Backend Engineer")).toBeInTheDocument();
    expect(screen.getByText("#501")).toBeInTheDocument();
    expect(screen.getByText("Nguyễn Văn A")).toBeInTheDocument();
    expect(screen.getByText("candidate@example.com")).toBeInTheDocument();
    expect(screen.getByText("0912345678")).toBeInTheDocument();
    expect(screen.getByText("Hà Nội")).toBeInTheDocument();
    expect(screen.getByText("CV_NguyenVanA.pdf")).toBeInTheDocument();

    // Kiểm tra hiển thị Ngày nộp và Ngày cập nhật
    expect(screen.getByText(/Ngày nộp:/)).toBeInTheDocument();
    expect(screen.getByText(/Ngày cập nhật:/)).toBeInTheDocument();
    expect(screen.queryByText(/Ngày xét duyệt:/)).not.toBeInTheDocument();
  });

  it("render cả 3 mốc thời gian (Ngày nộp, Ngày cập nhật, Ngày xét duyệt) khi đã reviewed", () => {
    const reviewedDetail: ApplicationDetailResponse = {
      ...baseDetail,
      status: "ACCEPTED",
      reviewedAt: "2026-09-05T14:20:00Z",
    };

    render(<ApplicationDetailCard application={reviewedDetail} />);

    expect(screen.getByText("Được chấp nhận")).toBeInTheDocument();
    expect(screen.getByText(/Ngày nộp:/)).toBeInTheDocument();
    expect(screen.getByText(/Ngày cập nhật:/)).toBeInTheDocument();
    expect(screen.getByText(/Ngày xét duyệt:/)).toBeInTheDocument();
  });

  it("render an toàn khi AI trích xuất trả về dạng object ({ value, confidence, sourceText }) và backend dùng field major", () => {
    const aiExtractedDetail: ApplicationDetailResponse = {
      ...baseDetail,
      resume: {
        id: 201,
        fileName: "CV_NguyenVanA.pdf",
        parsingStatus: "SUCCESS",
        parsedResume: {
          summary: {
            value: "Kỹ sư Backend với 5 năm kinh nghiệm Spring Boot và microservices.",
            confidence: 0.94,
            sourceText: "Raw resume summary paragraph",
          },
          skills: [
            { value: "Java", confidence: 0.98, sourceText: "Java 17" },
            { value: "Spring Boot", confidence: 0.95, sourceText: "Spring Boot 3" },
            { value: "PostgreSQL", confidence: 0.92, sourceText: "Postgres DB" },
          ],
          experiences: [
            {
              position: { value: "Backend Developer", confidence: 0.9, sourceText: "Dev" },
              company: { value: "FPT Software", confidence: 0.95, sourceText: "FPT Soft" },
              startDate: { value: "2021-01-01", confidence: 0.85, sourceText: "01/2021" },
              endDate: { value: "2024-06-30", confidence: 0.85, sourceText: "06/2024" },
              description: {
                value: "Phát triển hệ thống microservices phục vụ 1 triệu người dùng.",
                confidence: 0.88,
                sourceText: "High load backend",
              },
            },
          ],
          educations: [
            {
              school: { value: "Đại học Bách Khoa Hà Nội", confidence: 0.95, sourceText: "HUST" },
              degree: { value: "Kỹ sư", confidence: 0.9, sourceText: "Engineer" },
              major: { value: "Công nghệ thông tin", confidence: 0.93, sourceText: "IT" },
              startDate: { value: "2016-09-01", confidence: 0.8, sourceText: "2016" },
              endDate: { value: "2021-06-30", confidence: 0.8, sourceText: "2021" },
            },
          ],
        },
      },
    };

    render(<ApplicationDetailCard application={aiExtractedDetail} />);

    // Tóm tắt bản thân
    expect(screen.getByText("Kỹ sư Backend với 5 năm kinh nghiệm Spring Boot và microservices.")).toBeInTheDocument();

    // Skills
    expect(screen.getByText("Java")).toBeInTheDocument();
    expect(screen.getByText("Spring Boot")).toBeInTheDocument();
    expect(screen.getByText("PostgreSQL")).toBeInTheDocument();

    // Experiences
    expect(screen.getByText(/Backend Developer/)).toBeInTheDocument();
    expect(screen.getByText(/FPT Software/)).toBeInTheDocument();
    expect(screen.getByText("Phát triển hệ thống microservices phục vụ 1 triệu người dùng.")).toBeInTheDocument();

    // Educations với field major
    expect(screen.getByText(/Đại học Bách Khoa Hà Nội/)).toBeInTheDocument();
    expect(screen.getByText("— Kỹ sư")).toBeInTheDocument();
    expect(screen.getByText("Chuyên ngành: Công nghệ thông tin")).toBeInTheDocument();

    // Bảo đảm trace metadata (sourceText, confidence) không bị render ra UI candidate
    expect(screen.queryByText("Raw resume summary paragraph")).not.toBeInTheDocument();
    expect(screen.queryByText("High load backend")).not.toBeInTheDocument();
    expect(screen.queryByText("0.98")).not.toBeInTheDocument();
  });

  it("render an toàn không bị lỗi map khi skills, experiences, educations được bọc trong object { value: [...] } hoặc chuỗi", () => {
    const wrappedObjectDetail = {
      ...baseDetail,
      resume: {
        id: 201,
        fileName: "CV_Test.pdf",
        parsingStatus: "SUCCESS",
        parsedResume: {
          summary: { value: "Fullstack Developer" },
          skills: { value: ["TypeScript", "React", "Node.js"] },
          experiences: {
            value: [
              {
                position: { value: "Frontend Lead" },
                company: { value: "Tech Corp" },
              },
            ],
          },
          educations: {
            value: [
              {
                school: { value: "Đại học Khoa học Tự nhiên" },
                degree: { value: "Cử nhân" },
              },
            ],
          },
        },
      },
    } as unknown as ApplicationDetailResponse;

    render(<ApplicationDetailCard application={wrappedObjectDetail} />);

    expect(screen.getByText("Fullstack Developer")).toBeInTheDocument();
    expect(screen.getByText("TypeScript")).toBeInTheDocument();
    expect(screen.getByText("React")).toBeInTheDocument();
    expect(screen.getByText(/Frontend Lead/)).toBeInTheDocument();
    expect(screen.getByText(/Đại học Khoa học Tự nhiên/)).toBeInTheDocument();
  });
});
