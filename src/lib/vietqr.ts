// VietQR (NAPAS, EMVCo merchant-presented QR) payload for a bank transfer to an
// account. Generated locally: no third-party QR service sees the order.

/** CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF), as required by EMVCo field 63. */
export function crc16(input: string): string {
    let crc = 0xffff;
    for (const byte of new TextEncoder().encode(input)) {
        crc ^= byte << 8;
        for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
    return crc.toString(16).toUpperCase().padStart(4, '0');
}

function field(id: string, value: string): string {
    const length = new TextEncoder().encode(value).length;
    if (length > 99) throw new Error(`VietQR field ${id} is too long`);
    return `${id}${String(length).padStart(2, '0')}${value}`;
}

export type VietQrInput = {
    /** 6-digit bank BIN (NAPAS acquirer id), e.g. 970436 for Vietcombank. */
    bin: string;
    accountNumber: string;
    /** VND, whole number. Omit for a static QR where the payer types the amount. */
    amount?: number;
    /** Transfer content (purpose). ASCII letters, digits and spaces are safest. */
    message?: string;
};

export function vietQrPayload({ bin, accountNumber, amount, message }: VietQrInput): string {
    if (!/^\d{6}$/.test(bin)) throw new Error('BIN ngân hàng phải gồm 6 chữ số.');
    if (!/^[0-9A-Za-z]{4,19}$/.test(accountNumber)) throw new Error('Số tài khoản không hợp lệ.');
    const beneficiary = field('00', bin) + field('01', accountNumber);
    const account = field('00', 'A000000727') + field('01', beneficiary) + field('02', 'QRIBFTTA');
    let payload = field('00', '01') + field('01', amount ? '12' : '11') + field('38', account) + field('53', '704');
    if (amount) {
        if (!Number.isInteger(amount) || amount <= 0 || amount > 9_999_999_999) throw new Error('Số tiền không hợp lệ.');
        payload += field('54', String(amount));
    }
    payload += field('58', 'VN');
    const purpose = message?.replace(/[^0-9A-Za-z ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 25);
    if (purpose) payload += field('62', field('08', purpose));
    payload += '6304';
    return payload + crc16(payload);
}

/** Banks whose BIN was checked against the VietQR bank list (api.vietqr.io/v2/banks). */
export const VIETQR_BANKS: { bin: string; name: string }[] = [
    { bin: '970436', name: 'Vietcombank' },
    { bin: '970415', name: 'VietinBank' },
    { bin: '970418', name: 'BIDV' },
    { bin: '970405', name: 'Agribank' },
    { bin: '970407', name: 'Techcombank' },
    { bin: '970422', name: 'MBBank' },
    { bin: '970416', name: 'ACB' },
    { bin: '970432', name: 'VPBank' },
    { bin: '970423', name: 'TPBank' },
    { bin: '970403', name: 'Sacombank' },
    { bin: '970441', name: 'VIB' },
    { bin: '970443', name: 'SHB' },
    { bin: '970437', name: 'HDBank' },
    { bin: '970448', name: 'OCB' },
    { bin: '970426', name: 'MSB' },
    { bin: '970440', name: 'SeABank' },
    { bin: '970449', name: 'LPBank' },
    { bin: '970431', name: 'Eximbank' },
    { bin: '970428', name: 'Nam A Bank' },
    { bin: '970452', name: 'KienLongBank' },
    { bin: '546034', name: 'CAKE by VPBank' },
    { bin: '963388', name: 'Timo' },
];
