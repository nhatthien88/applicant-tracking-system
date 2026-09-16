import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ConfidenceBadge } from "../confidence-badge";

describe("components/resume/confidence-badge", () => {
  it("không render gì khi confidence là null hoặc undefined", () => {
    const { container } = render(<ConfidenceBadge confidence={null} />);
    expect(container.firstChild).toBeNull();
  });

  it.each([-0.1, -1, 1.2, 100, Infinity, -Infinity, NaN])(
    "không render gì khi confidence ngoài khoảng hợp lệ 0–1 hoặc không hợp lệ (%s)",
    (invalidVal) => {
      const { container } = render(<ConfidenceBadge confidence={invalidVal} />);
      expect(container.firstChild).toBeNull();
    },
  );

  it("hiển thị badge thành công khi confidence >= 0.7", () => {
    render(<ConfidenceBadge confidence={0.95} />);
    expect(screen.getByText("95% tin cậy")).toBeInTheDocument();
  });

  it("hiển thị badge cảnh báo khi confidence < 0.7", () => {
    render(<ConfidenceBadge confidence={0.55} />);
    expect(screen.getByText("Độ tin cậy thấp (55%)")).toBeInTheDocument();
  });
});
