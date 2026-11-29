import { unstable_rethrow } from 'next/navigation';
import { ZodError } from 'zod';

/** Lỗi nghiệp vụ: trả về `{ error: { code, message } }` với message tiếng Việt. */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export const errors = {
  unauthorized: () => new ApiError(401, 'UNAUTHORIZED', 'Bạn cần đăng nhập để tiếp tục.'),
  notFound: (what = 'dữ liệu') => new ApiError(404, 'NOT_FOUND', `Không tìm thấy ${what}.`),
  badRequest: (message: string, code = 'BAD_REQUEST') => new ApiError(400, code, message),
  rateLimited: () =>
    new ApiError(429, 'RATE_LIMITED', 'Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.'),
};

export function json<T>(data: T, status = 200) {
  return Response.json(data, { status });
}

export function errorResponse(err: unknown) {
  if (err instanceof ApiError) {
    return json({ error: { code: err.code, message: err.message } }, err.status);
  }
  if (err instanceof ZodError) {
    const first = err.issues[0];
    const field = first?.path.join('.') || 'dữ liệu';
    return json(
      {
        error: {
          code: 'VALIDATION_ERROR',
          message: `Dữ liệu không hợp lệ ở "${field}": ${first?.message ?? 'sai định dạng'}`,
        },
      },
      400,
    );
  }
  console.error('[api] lỗi không mong đợi', err);
  return json(
    { error: { code: 'INTERNAL_ERROR', message: 'Có lỗi xảy ra phía máy chủ. Vui lòng thử lại.' } },
    500,
  );
}

/** Bọc handler: mọi lỗi ném ra đều thành JSON lỗi thống nhất. */
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A) => {
    try {
      return await fn(...args);
    } catch (err) {
      unstable_rethrow(err); // tín hiệu nội bộ của Next (prerender, redirect...) phải để Next xử lý
      return errorResponse(err);
    }
  };
}

/** Đọc body JSON; body rỗng/không phải JSON → {}. */
export async function readJson(req: Request): Promise<unknown> {
  try {
    const text = await req.text();
    return text ? JSON.parse(text) : {};
  } catch {
    throw errors.badRequest('Body không phải JSON hợp lệ.', 'INVALID_JSON');
  }
}
