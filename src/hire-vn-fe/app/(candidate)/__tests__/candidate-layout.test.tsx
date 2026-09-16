import React from "react";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as authContext from "@/context/auth-context";
import * as navigation from "next/navigation";
import CandidateLayout from "../layout";
import { createMockSession } from "@/test/test-utils";

vi.mock("next/navigation", () => ({
  usePathname: vi.fn(),
  useRouter: vi.fn(),
}));

describe("app/(candidate)/layout", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(navigation, "usePathname").mockReturnValue("/candidate/resumes");
    vi.spyOn(navigation, "useRouter").mockReturnValue({
      push: vi.fn(),
      back: vi.fn(),
      forward: vi.fn(),
      refresh: vi.fn(),
      replace: vi.fn(),
      prefetch: vi.fn(),
    });
  });

  it("render header ngang và không render sidebar cho Candidate", () => {
    vi.spyOn(authContext, "useAuth").mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
      role: "CANDIDATE",
      token: "candidate-token",
      userId: 10,
      session: createMockSession({ role: "CANDIDATE", email: "candidate@example.com" }),
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });

    render(
      <CandidateLayout>
        <main>Nội dung Candidate</main>
      </CandidateLayout>,
    );

    expect(screen.getByText("Nội dung Candidate")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "CV của tôi" })).toBeInTheDocument();
    expect(document.querySelector("aside")).not.toBeInTheDocument();
  });

  it("không render header khi người dùng không phải Candidate", () => {
    vi.spyOn(authContext, "useAuth").mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
      role: "HR",
      token: "hr-token",
      userId: 1,
      session: createMockSession({ role: "HR" }),
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });

    render(
      <CandidateLayout>
        <main>Nội dung Candidate</main>
      </CandidateLayout>,
    );

    expect(screen.getByText("Không có quyền truy cập")).toBeInTheDocument();
    expect(screen.queryByText("Nội dung Candidate")).not.toBeInTheDocument();
    expect(document.querySelector("header")).not.toBeInTheDocument();
  });
});
