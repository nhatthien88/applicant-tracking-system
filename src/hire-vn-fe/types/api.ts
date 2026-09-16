export type PageResponse<T> = {
  data: T[];
  page: number; // response là 1-based
  pageSize: number;
  total: number;
};

export type BackendErrorDetail = {
  field: string;
  issue: string;
};

export type BackendErrorResponse = {
  status: number;
  error: {
    code: string;
    message: string;
    details?: BackendErrorDetail[];
  };
  path: string;
  timestamp: string; // ISO-8601 UTC
};

export type ApiErrorDetail = {
  field: string;
  issue: string;
};

export type ApiError = {
  code: string;
  message: string;
  details: ApiErrorDetail[];
  status: number;
};
