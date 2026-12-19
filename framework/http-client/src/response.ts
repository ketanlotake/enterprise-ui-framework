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
export async function readResponse<T>(response: Response, schema: Schema<T>): Promise<T> {
    if (!response.ok) {
        await response.body?.cancel().catch(() => undefined);
        throw new ApiError(response.status);
    }
    try {
        return schema.parse(await response.json());
    } catch {
        throw new ApiError(502, 'Invalid response');
    }
}
