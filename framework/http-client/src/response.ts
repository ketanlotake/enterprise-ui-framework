export interface Schema<T> {
    parse(value: unknown): T;
}
export class ApiError extends Error {
    constructor(
        public status: number,
        message = 'Request failed',
    ) {
        super(message);
    }
}

/** Only validated JSON reaches callers; never expose upstream bodies or Axios errors. */
export function readResponse<T>(response: { status: number; data: string }, schema: Schema<T>): T {
    if (response.status < 200 || response.status >= 300) throw new ApiError(response.status);
    try {
        return schema.parse(JSON.parse(response.data));
    } catch {
        throw new ApiError(502, 'Invalid response');
    }
}
