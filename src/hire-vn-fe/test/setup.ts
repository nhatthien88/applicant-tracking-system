import "@testing-library/jest-dom/vitest";
import { afterEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";

if (typeof window !== "undefined") {
  window.scrollTo = vi.fn();
}

afterEach(() => {
  cleanup();
});
