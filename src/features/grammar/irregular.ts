import type { ExerciseRow } from '@/lib/answers';

/** base, past simple, past participle, Vietnamese. "/" separates accepted variants. */
const TEXT = `be|was/were|been|thì, là, ở
become|became|become|trở thành
begin|began|begun|bắt đầu
bite|bit|bitten|cắn
blow|blew|blown|thổi
break|broke|broken|làm vỡ
bring|brought|brought|mang đến
build|built|built|xây dựng
burn|burned/burnt|burned/burnt|đốt cháy
buy|bought|bought|mua
catch|caught|caught|bắt, đón
choose|chose|chosen|chọn
come|came|come|đến
cost|cost|cost|có giá
cut|cut|cut|cắt
dig|dug|dug|đào
do|did|done|làm
draw|drew|drawn|vẽ
dream|dreamed/dreamt|dreamed/dreamt|mơ
drink|drank|drunk|uống
drive|drove|driven|lái xe
eat|ate|eaten|ăn
fall|fell|fallen|ngã, rơi
feed|fed|fed|cho ăn
feel|felt|felt|cảm thấy
fight|fought|fought|đánh nhau
find|found|found|tìm thấy
fly|flew|flown|bay
forget|forgot|forgotten|quên
forgive|forgave|forgiven|tha thứ
freeze|froze|frozen|đóng băng
get|got|gotten/got|có được
give|gave|given|cho, đưa
go|went|gone|đi
grow|grew|grown|lớn lên, trồng
hang|hung|hung|treo
have|had|had|có
hear|heard|heard|nghe thấy
hide|hid|hidden|trốn, giấu
hit|hit|hit|đánh, đụng
hold|held|held|cầm, tổ chức
hurt|hurt|hurt|làm đau
keep|kept|kept|giữ
know|knew|known|biết
lay|laid|laid|đặt, để
lead|led|led|dẫn dắt
learn|learned/learnt|learned/learnt|học
leave|left|left|rời đi
lend|lent|lent|cho mượn
let|let|let|để cho
lie|lay|lain|nằm
lose|lost|lost|mất, thua
make|made|made|làm ra
mean|meant|meant|có nghĩa là
meet|met|met|gặp
pay|paid|paid|trả tiền
put|put|put|đặt, để
quit|quit|quit|bỏ, nghỉ
read|read|read|đọc
ride|rode|ridden|cưỡi, đi xe
ring|rang|rung|reo
rise|rose|risen|mọc, tăng lên
run|ran|run|chạy
say|said|said|nói
see|saw|seen|thấy
sell|sold|sold|bán
send|sent|sent|gửi
set|set|set|đặt, thiết lập
shake|shook|shaken|lắc
shine|shone|shone|tỏa sáng
shoot|shot|shot|bắn
show|showed|shown/showed|cho xem
shut|shut|shut|đóng
sing|sang|sung|hát
sink|sank|sunk|chìm
sit|sat|sat|ngồi
sleep|slept|slept|ngủ
speak|spoke|spoken|nói
spend|spent|spent|tiêu, dành
stand|stood|stood|đứng
steal|stole|stolen|ăn trộm
stick|stuck|stuck|dán, mắc kẹt
swim|swam|swum|bơi
take|took|taken|lấy, mang đi
teach|taught|taught|dạy
tear|tore|torn|xé
tell|told|told|kể, bảo
think|thought|thought|nghĩ
throw|threw|thrown|ném
understand|understood|understood|hiểu
wake|woke|woken|thức dậy
wear|wore|worn|mặc
win|won|won|chiến thắng
write|wrote|written|viết`;

export type IrregularVerb = { base: string; past: string; participle: string; vi: string };
export const IRREGULAR_VERBS: IrregularVerb[] = TEXT.split('\n').map((line) => {
    const [base, past, participle, vi] = line.split('|');
    return { base, past, participle, vi };
});

/** Verbs that change the same way are easier to learn together. */
export const PATTERNS = [
    { id: 'all', label: 'Tất cả', test: () => true },
    { id: 'aaa', label: 'Không đổi (cut – cut – cut)', test: (v: IrregularVerb) => v.base === v.past && v.past === v.participle },
    { id: 'abb', label: 'V2 giống V3 (buy – bought – bought)', test: (v: IrregularVerb) => v.base !== v.past && v.past === v.participle },
    { id: 'aba', label: 'V3 giống V1 (come – came – come)', test: (v: IrregularVerb) => v.base !== v.past && v.base === v.participle },
    { id: 'abc', label: 'Ba dạng khác nhau (go – went – gone)', test: (v: IrregularVerb) => v.base !== v.past && v.past !== v.participle && v.base !== v.participle },
] as const;

/** Ten questions from the verbs on screen, half past simple and half past participle. */
export function verbQuiz(verbs: IrregularVerb[], random: () => number = Math.random): ExerciseRow[] {
    return verbs
        .map((v) => [random(), v] as const)
        .sort((a, b) => a[0] - b[0])
        .slice(0, 10)
        .map(([, v], i) => ({
            id: `irregular-${v.base}`,
            lesson_id: null,
            type: 'fill_blank' as const,
            level: 'A2',
            prompt: i % 2 ? `${v.base} (${v.vi}) → V3 (quá khứ phân từ)?` : `${v.base} (${v.vi}) → V2 (quá khứ đơn)?`,
            data: {},
            answer: { accepted: (i % 2 ? v.participle : v.past).split('/') },
            explanation_vi: `${v.base} – ${v.past} – ${v.participle}`,
            explanation_en: null,
            sort_order: i,
        }));
}
