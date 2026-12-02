import { ApiError } from '../errors';

/** Bound actual bytes while reading, including chunked requests without Content-Length. */
export async function readLimitedText(request: Request, maxBytes: number): Promise<string> {
    const tooLarge = () => new ApiError('PAYLOAD_TOO_LARGE', 'Dữ liệu gửi lên quá lớn.');
    if (Number(request.headers.get('Content-Length')) > maxBytes) throw tooLarge();
    if (!request.body) return '';
    const reader = request.body.getReader();
    const decoder = new TextDecoder();
    let size = 0;
    let text = '';
    try {
        while (true) {
            const { value, done } = await reader.read();
            if (done) return text + decoder.decode();
            size += value.byteLength;
            if (size > maxBytes) {
                await reader.cancel().catch(() => {});
                throw tooLarge();
            }
            text += decoder.decode(value, { stream: true });
        }
    } finally {
        reader.releaseLock();
    }
}
