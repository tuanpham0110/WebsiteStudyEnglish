// Which holiday the interface is dressed for. Dates follow the visitor's own calendar day.

export type Season = 'tet' | 'christmas' | 'none';
export type SeasonChoice = 'auto' | Season;
export const SEASON_CHOICES: readonly SeasonChoice[] = ['auto', 'tet', 'christmas', 'none'];

const DAY = 86_400_000;

/**
 * First day of the lunar year in Vietnam (UTC+7) as [month, day]. It can differ from the
 * Chinese calendar (UTC+8), e.g. in 2030. Add years here before the table runs out;
 * without an entry the Tết theme simply does not switch on by itself.
 */
const TET: Record<number, [month: number, day: number]> = {
    2026: [2, 17],
    2027: [2, 6],
    2028: [1, 26],
    2029: [2, 13],
    2030: [2, 2],
    2031: [1, 23],
    2032: [2, 11],
    2033: [1, 31],
    2034: [2, 19],
    2035: [2, 8],
};

const CAN = ['Canh', 'Tân', 'Nhâm', 'Quý', 'Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ'];
const CHI = ['Thân', 'Dậu', 'Tuất', 'Hợi', 'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi'];
const ANIMAL = [
    { vi: 'Khỉ', en: 'Monkey' },
    { vi: 'Gà', en: 'Rooster' },
    { vi: 'Chó', en: 'Dog' },
    { vi: 'Lợn', en: 'Pig' },
    { vi: 'Chuột', en: 'Rat' },
    { vi: 'Trâu', en: 'Buffalo' },
    { vi: 'Hổ', en: 'Tiger' },
    { vi: 'Mèo', en: 'Cat' },
    { vi: 'Rồng', en: 'Dragon' },
    { vi: 'Rắn', en: 'Snake' },
    { vi: 'Ngựa', en: 'Horse' },
    { vi: 'Dê', en: 'Goat' },
];

export type LunarYear = { year: number; name: string; animal: { vi: string; en: string } };

/** 2027 → Đinh Mùi, year of the Goat (Vietnamese zodiac). */
export function lunarYear(year: number): LunarYear {
    return { year, name: `${CAN[year % 10]} ${CHI[year % 12]}`, animal: ANIMAL[year % 12] };
}

/** Whole calendar days from `from` to `to` (daylight-saving safe). */
const daysBetween = (from: Date, to: Date) =>
    Math.round((Date.UTC(to.getFullYear(), to.getMonth(), to.getDate()) - Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())) / DAY);

/** Tết stays on screen through the first full moon (rằm tháng Giêng). */
const TET_DAYS_AFTER = 14;

export type TetInfo = LunarYear & {
    date: Date;
    /** Days until the first day: 0 on that day, negative after it. */
    days: number;
};

/** The Tết being prepared for or celebrated; null when the table has no date for it. */
export function currentTet(now = new Date()): TetInfo | null {
    for (const year of [now.getFullYear(), now.getFullYear() + 1]) {
        const entry = TET[year];
        if (!entry) continue;
        const date = new Date(year, entry[0] - 1, entry[1]);
        const days = daysBetween(now, date);
        if (days >= -TET_DAYS_AFTER) return { ...lunarYear(year), date, days };
    }
    return null;
}

/** Christmas 1–25 December, then Tết until rằm tháng Giêng, otherwise no decoration. */
export function seasonOf(now = new Date()): Season {
    const month = now.getMonth();
    if (month === 11 && now.getDate() <= 25) return 'christmas';
    const tet = month === 11 || month <= 2 ? currentTet(now) : null;
    // From 26 December: up to 56 days ahead when Tết falls as late as 20 February.
    return tet && tet.days <= 60 ? 'tet' : 'none';
}

export type SeasonMessage = { eyebrow: string | null; title: string; text: string };

/** Greeting for the Tết banner. */
export function tetMessage(tet: TetInfo): SeasonMessage {
    const { days, name, year } = tet;
    if (days > 1) {
        return {
            eyebrow: 'Đếm ngược Tết Nguyên đán',
            title: `Còn ${days} ngày nữa là Tết ${name} ${year}`,
            text: days > 7 ? 'Đủ thời gian để kể chuyện Tết bằng tiếng Anh: mỗi ngày hái một lộc, học một câu.' : 'Dọn nhà, gói bánh chưng — và học vài câu chúc Tết bằng tiếng Anh nhé!',
        };
    }
    if (days === 1) return { eyebrow: null, title: 'Đêm nay là giao thừa', text: 'Chúc bạn và gia đình một đêm giao thừa ấm áp. Happy Lunar New Year’s Eve!' };
    if (days > -3) return { eyebrow: `Mùng ${1 - days} Tết`, title: `Chúc mừng năm mới ${name}!`, text: 'An khang thịnh vượng, học đâu nhớ đó. Hái lộc đầu xuân và gửi lời chúc bằng tiếng Anh nào.' };
    const lunarDay = 1 - days;
    return { eyebrow: `${lunarDay <= 10 ? 'Mùng' : 'Ngày'} ${lunarDay} tháng Giêng`, title: `Khai xuân ${name} — khai bút tiếng Anh`, text: 'Đầu xuôi đuôi lọt: một bài học ngắn hôm nay mở đầu cho cả năm đều đặn.' };
}

export const SEASON_COPY: Record<Season, { label: string; badge: string; headline: string; greeting: string }> = {
    tet: { label: 'Tết Nguyên đán', badge: 'Mừng xuân mới · Học tiếng Anh cùng AI', headline: 'Năm mới, nói tiếng Anh tự tin hơn', greeting: 'Xuân an khang' },
    christmas: { label: 'Giáng sinh', badge: 'Mùa Giáng sinh · Học tiếng Anh cùng AI', headline: 'Giáng sinh này, nói tiếng Anh tự tin hơn', greeting: 'Giáng sinh an lành' },
    none: { label: 'Không trang trí', badge: 'Học tiếng Anh cùng AI', headline: 'Nói tiếng Anh tự tin hơn, mỗi ngày một chút', greeting: 'Xin chào' },
};
