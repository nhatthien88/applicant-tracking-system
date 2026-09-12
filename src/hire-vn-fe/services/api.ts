import { ApiError, ApiErrorDetail, BackendErrorResponse } from "@/types/api";
import { getStoredToken } from "@/lib/auth-storage";

export class ApiRequestError extends Error implements ApiError {
  code: string;
  details: ApiErrorDetail[];
  status: number;

  constructor(code: string, message: string, status: number, details: ApiErrorDetail[] = []) {
    super(message);
    this.name = "ApiRequestError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface ApiRequestOptions {
  method?: HttpMethod;
  headers?: Record<string, string>;
  body?: unknown;
  token?: string | null;
  signal?: AbortSignal;
  responseType?: "json" | "blob";
}

type UnauthorizedHandler = () => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

export function registerUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

function getBaseUrl(): string {
  const url = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
  return url.replace(/\/+$/, "");
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const baseUrl = getBaseUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const fullUrl = `${baseUrl}${normalizedPath}`;

  const { method = "GET", headers = {}, body, token, signal, responseType = "json" } = options;

  const requestHeaders: Record<string, string> = { ...headers };

  // Attach token: explicit token takes precedence, otherwise lookup stored token
  const activeToken = token !== undefined ? token : getStoredToken();
  const hasToken = Boolean(activeToken);
  if (activeToken) {
    requestHeaders["Authorization"] = `Bearer ${activeToken}`;
  }

  let requestBody: BodyInit | undefined;

  if (body !== undefined && body !== null) {
    if (typeof FormData !== "undefined" && body instanceof FormData) {
      // Let fetch / browser automatically set Content-Type with multipart boundary
      requestBody = body;
    } else if (typeof body === "string") {
      if (!requestHeaders["Content-Type"]) {
        requestHeaders["Content-Type"] = "application/json";
      }
      requestBody = body;
    } else {
      if (!requestHeaders["Content-Type"]) {
        requestHeaders["Content-Type"] = "application/json";
      }
      requestBody = JSON.stringify(body);
    }
  }

  let response: Response;
  try {
    response = await fetch(fullUrl, {
      method,
      headers: requestHeaders,
      body: requestBody,
      signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw error;
    }
    throw new ApiRequestError("NETWORK_ERROR", "Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối mạng.", 0);
  }

  // Handle 401 Unauthorized globally only when the request actually contained a token
  if (response.status === 401 && hasToken) {
    if (unauthorizedHandler) {
      unauthorizedHandler();
    }
  }

  // Handle 204 No Content
  if (response.status === 204) {
    return undefined as unknown as T;
  }

  if (!response.ok) {
    let errorCode = `HTTP_${response.status}`;
    let errorMessage = response.statusText || "Đã có lỗi xảy ra từ máy chủ";
    let errorDetails: ApiErrorDetail[] = [];

    try {
      const errorJson = (await response.json()) as BackendErrorResponse;
      if (errorJson && errorJson.error) {
        errorCode = errorJson.error.code || errorCode;
        errorMessage = errorJson.error.message || errorMessage;
        errorDetails = Array.isArray(errorJson.error.details) ? errorJson.error.details : [];
      }
    } catch {
      // Response body wasn't JSON or couldn't be parsed
    }

    throw new ApiRequestError(errorCode, errorMessage, response.status, errorDetails);
  }

  if (responseType === "blob") {
    try {
      const blob = await response.blob();
      return blob as unknown as T;
    } catch {
      return undefined as unknown as T;
    }
  }

  try {
    const data = (await response.json()) as T;
    return data;
  } catch {
    return undefined as unknown as T;
  }
}
