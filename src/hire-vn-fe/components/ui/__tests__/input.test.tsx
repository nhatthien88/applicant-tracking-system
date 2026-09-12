import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Input } from "../input";

describe("components/ui/input.tsx", () => {
  it("hiển thị dấu * có aria-hidden='true' khi required là true theo mặc định", () => {
    render(<Input label="Email" required id="test-email" />);

    const asterisk = screen.getByText("*");
    expect(asterisk).toBeInTheDocument();
    expect(asterisk).toHaveAttribute("aria-hidden", "true");

    const input = screen.getByRole("textbox", { name: "Email" });
    expect(input).toBeRequired();
  });

  it("không hiển thị dấu * khi required là false hoặc không truyền", () => {
    render(<Input label="Số điện thoại" id="test-phone" />);

    expect(screen.queryByText("*")).not.toBeInTheDocument();

    const input = screen.getByRole("textbox", { name: "Số điện thoại" });
    expect(input).not.toBeRequired();
  });

  it("ẩn dấu * khi hideRequiredIndicator là true nhưng vẫn giữ required trên native input", () => {
    render(<Input label="Mật khẩu" required hideRequiredIndicator id="test-password" />);

    // Dấu * không còn xuất hiện trong DOM
    expect(screen.queryByText("*")).not.toBeInTheDocument();

    // Native input vẫn có thuộc tính required
    const input = screen.getByLabelText("Mật khẩu");
    expect(input).toBeRequired();
  });
});
