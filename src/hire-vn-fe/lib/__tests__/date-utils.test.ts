import { describe, it, expect } from "vitest";
import { formatDateTime, formatDate, formatFileSize, getVietnamTodayString } from "../date-utils";

describe("lib/date-utils.ts", () => {
  describe("formatDate", () => {
    it("định dạng YYYY-MM-DD sang dd/MM/yyyy", () => {
      expect(formatDate("2026-09-07")).toBe("07/09/2026");
    });

    it("xử lý chính xác ngày nhuận 29/02", () => {
      expect(formatDate("2024-02-29")).toBe("29/02/2024");
    });

    it("xử lý chính xác ngày cuối tháng và cuối năm", () => {
      expect(formatDate("2026-03-31")).toBe("31/03/2026");
      expect(formatDate("2026-12-31")).toBe("31/12/2026");
      expect(formatDate("2026-01-01")).toBe("01/01/2026");
    });

    it("trả về '—' khi ngày rỗng hoặc không hợp lệ", () => {
      expect(formatDate(null)).toBe("—");
      expect(formatDate("")).toBe("—");
      expect(formatDate("invalid-date")).toBe("—");
    });
  });

  describe("getVietnamTodayString", () => {
    it("trả về ngày theo múi giờ Việt Nam (Asia/Ho_Chi_Minh)", () => {
      // 2026-09-06T18:00:00Z tương ứng với 2026-09-07T01:00:00 ở Việt Nam (+7)
      const dateNearMidnightUTC = new Date("2026-09-06T18:00:00Z");
      const vnDate = getVietnamTodayString(dateNearMidnightUTC);
      expect(vnDate).toBe("2026-09-07");
    });

    it("trả về chuỗi ngày hôm nay YYYY-MM-DD theo giờ hiện tại", () => {
      const today = getVietnamTodayString();
      expect(today).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
  });

  describe("formatDateTime", () => {
    it("định dạng chuỗi UTC sang dd/MM/yyyy HH:mm theo giờ VN (GMT+7)", () => {
      // 2026-09-07T05:00:00Z -> GMT+7 là 12:00 ngày 07/09/2026
      const result = formatDateTime("2026-09-07T05:00:00Z");
      expect(result).toBe("07/09/2026 12:00");
    });

    it("trả về '—' khi chuỗi ngày rỗng hoặc null hoặc undefined", () => {
      expect(formatDateTime(null)).toBe("—");
      expect(formatDateTime(undefined)).toBe("—");
      expect(formatDateTime("")).toBe("—");
    });

    it("trả về '—' khi chuỗi ngày không hợp lệ", () => {
      expect(formatDateTime("not-a-date")).toBe("—");
    });
  });

  describe("formatFileSize", () => {
    it("định dạng dung lượng byte thành B, KB, MB chuẩn xác", () => {
      expect(formatFileSize(500)).toBe("500 B");
      expect(formatFileSize(1024)).toBe("1.0 KB");
      expect(formatFileSize(1536)).toBe("1.5 KB");
      expect(formatFileSize(1024 * 1024)).toBe("1.0 MB");
      expect(formatFileSize(2.5 * 1024 * 1024)).toBe("2.5 MB");
    });

    it("trả về '0 KB' khi input null, undefined hoặc số âm", () => {
      expect(formatFileSize(null)).toBe("0 KB");
      expect(formatFileSize(undefined)).toBe("0 KB");
      expect(formatFileSize(-100)).toBe("0 KB");
      expect(formatFileSize(NaN)).toBe("0 KB");
    });
  });
});
