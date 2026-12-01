import { describe, expect, it } from 'vitest';
import { crc16, vietQrPayload } from './vietqr';

// Published sample payloads from open-source VietQR libraries (vietnam-qr-pay, sunary/vietqr).
const SAMPLE_DYNAMIC = '00020101021238530010A0000007270123000697041601092576788590208QRIBFTTA530370454069999995802VN62140810Cam on nhe6304E786';
const SAMPLE_STATIC = '00020101021138510010A00000072701210006970407010797968680208QRIBFTTA53037045802VN62240820gen by sunary/vietqr6304BE74';

describe('VietQR', () => {
    it('computes CRC-16/CCITT-FALSE', () => {
        expect(crc16('123456789')).toBe('29B1');
        expect(crc16(SAMPLE_DYNAMIC.slice(0, -4))).toBe('E786');
        expect(crc16(SAMPLE_STATIC.slice(0, -4))).toBe('BE74');
    });

    it('reproduces a known dynamic (amount) payload', () => {
        expect(vietQrPayload({ bin: '970416', accountNumber: '257678859', amount: 999999, message: 'Cam on nhe' })).toBe(SAMPLE_DYNAMIC);
    });

    it('builds a static payload without amount', () => {
        const payload = vietQrPayload({ bin: '970407', accountNumber: '9796868' });
        expect(payload).toMatch(/^00020101021138/);
        expect(payload).not.toContain('5406');
        expect(crc16(payload.slice(0, -4))).toBe(payload.slice(-4));
    });

    it('strips characters banks reject from the transfer content and validates input', () => {
        expect(vietQrPayload({ bin: '970436', accountNumber: '0123456789', amount: 49000, message: 'EAI7K2MQP – Pro!' })).toContain('62170813EAI7K2MQP Pro6304');
        expect(() => vietQrPayload({ bin: '97043', accountNumber: '0123', amount: 1 })).toThrow(/BIN/);
        expect(() => vietQrPayload({ bin: '970436', accountNumber: '0123', amount: 1.5 })).toThrow(/Số tiền/);
    });
});
