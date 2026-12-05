// Error types and helpers shared by the app shell and the API client. Kept free of
// the Supabase SDK so the start-up bundle (main.tsx, error pages) can use them.

export class ApiRequestError extends Error {
    readonly code: string;
    readonly status: number;
    readonly details?: unknown;
    constructor(code: string, message: string, status: number, details?: unknown) {
        super(message);
        this.name = 'ApiRequestError';
        this.code = code;
        this.status = status;
        this.details = details;
    }
}

export function errorMessage(error: unknown): string {
    if (error instanceof ApiRequestError) return error.message;
    if (error instanceof DOMException && error.name === 'TimeoutError') return 'Máy chủ phản hồi quá lâu. Vui lòng thử lại.';
    if (error instanceof DOMException && error.name === 'AbortError') return 'Đã hủy yêu cầu.';
    if (error instanceof TypeError) return 'Không kết nối được máy chủ. Kiểm tra mạng và thử lại.';
    if (error instanceof Error && error.message) return error.message;
    return 'Đã có lỗi xảy ra.';
}

/**
 * Retry a failed query once, except when repeating cannot help: an API answer in
 * the 4xx range (signed out, not found, invalid, quota/rate limit) or a timeout.
 */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
    if (failureCount >= 1) return false;
    if (error instanceof ApiRequestError && error.status >= 400 && error.status < 500) return false;
    if (error instanceof DOMException && error.name === 'TimeoutError') return false;
    return true;
}
