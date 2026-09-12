/**
 * Chuyển đổi chuỗi ngày YYYY-MM-DD hoặc ISO sang định dạng dd/MM/yyyy
 */
export function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return "—";

  try {
    // Xử lý chuỗi định dạng YYYY-MM-DD trực tiếp để tránh lệch múi giờ
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
      const [year, month, day] = dateString.split("-");
      return `${day}/${month}/${year}`;
    }

    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "—";

    const formatter = new Intl.DateTimeFormat("vi-VN", {
      timeZone: "Asia/Ho_Chi_Minh",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });

    const parts = formatter.formatToParts(date);
    const day = parts.find((p) => p.type === "day")?.value || "";
    const month = parts.find((p) => p.type === "month")?.value || "";
    const year = parts.find((p) => p.type === "year")?.value || "";

    return `${day}/${month}/${year}`;
  } catch {
    return "—";
  }
}

/**
 * Chuyển đổi chuỗi ISO-8601 UTC sang định dạng dd/MM/yyyy HH:mm theo múi giờ Việt Nam
 */
export function formatDateTime(isoString: string | null | undefined): string {
  if (!isoString) return "—";

  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return "—";

    // Format theo múi giờ Asia/Ho_Chi_Minh (GMT+7)
    const formatter = new Intl.DateTimeFormat("vi-VN", {
      timeZone: "Asia/Ho_Chi_Minh",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });

    const parts = formatter.formatToParts(date);
    const day = parts.find((p) => p.type === "day")?.value || "";
    const month = parts.find((p) => p.type === "month")?.value || "";
    const year = parts.find((p) => p.type === "year")?.value || "";
    const hour = parts.find((p) => p.type === "hour")?.value || "";
    const minute = parts.find((p) => p.type === "minute")?.value || "";

    return `${day}/${month}/${year} ${hour}:${minute}`;
  } catch {
    return "—";
  }
}

/**
 * Chuyển đổi dung lượng byte sang KB hoặc MB dễ đọc
 */
export function formatFileSize(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined || isNaN(bytes) || bytes < 0) {
    return "0 KB";
  }

  if (bytes < 1024) {
    return `${bytes} B`;
  }

  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${kb.toFixed(1)} KB`;
  }

  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB`;
}

/**
 * Lấy chuỗi ngày hôm nay theo múi giờ Việt Nam (Asia/Ho_Chi_Minh, GMT+7) định dạng YYYY-MM-DD
 */
export function getVietnamTodayString(referenceDate: Date = new Date()): string {
  try {
    const formatter = new Intl.DateTimeFormat("vi-VN", {
      timeZone: "Asia/Ho_Chi_Minh",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });

    const parts = formatter.formatToParts(referenceDate);
    const day = parts.find((p) => p.type === "day")?.value.padStart(2, "0") || "01";
    const month = parts.find((p) => p.type === "month")?.value.padStart(2, "0") || "01";
    const year = parts.find((p) => p.type === "year")?.value || "2026";

    return `${year}-${month}-${day}`;
  } catch {
    return referenceDate.toISOString().split("T")[0];
  }
}
