export interface ApiSuccessResponse<T> {
  ok: true;
  data: T;
  meta: {
    requestId: string;
    timestamp: string;
  };
}

export interface ApiErrorResponse {
  ok: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
    requestId: string;
  };
}

export function buildSuccessResponse<T>(data: T, requestId: string): ApiSuccessResponse<T> {
  return {
    ok: true,
    data,
    meta: {
      requestId,
      timestamp: new Date().toISOString(),
    },
  };
}
