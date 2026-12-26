// Content of the Tết corner. Static (no AI call, no database): it works for everyone at no cost.
import type { ExerciseRow } from '@/lib/answers';

export type Luck = { id: string; en: string; vi: string; note: string; example: string };

/** One saying per envelope. `vi` is the closest Vietnamese equivalent or meaning. */
export const LUCKS: Luck[] = [
    { id: 'well-begun', en: 'Well begun is half done.', vi: 'Đầu xuôi đuôi lọt.', note: 'Khởi đầu tốt thì việc coi như xong một nửa.', example: 'She planned the project carefully. Well begun is half done.' },
    { id: 'practice', en: 'Practice makes perfect.', vi: 'Có công mài sắt, có ngày nên kim.', note: 'Luyện tập đều đặn sẽ thành thạo.', example: 'Speak English every day. Practice makes perfect.' },
    { id: 'many-hands', en: 'Many hands make light work.', vi: 'Nhiều người góp sức, việc nặng hóa nhẹ.', note: 'Dùng khi cả nhà cùng làm một việc.', example: 'Let’s wrap the rice cakes together. Many hands make light work.' },
    { id: 'early-bird', en: 'The early bird catches the worm.', vi: 'Người nhanh chân thì được phần hơn.', note: 'Gần với “trâu chậm uống nước đục”.', example: 'Go to the flower market at six. The early bird catches the worm.' },
    { id: 'will-way', en: 'Where there’s a will, there’s a way.', vi: 'Có chí thì nên.', note: 'Quyết tâm sẽ tìm được cách.', example: 'It is a hard exam, but where there’s a will, there’s a way.' },
    { id: 'slow-steady', en: 'Slow and steady wins the race.', vi: 'Chậm mà chắc.', note: 'Đều đặn quan trọng hơn vội vàng.', example: 'Ten new words a week is fine. Slow and steady wins the race.' },
    { id: 'better-late', en: 'Better late than never.', vi: 'Muộn còn hơn không.', note: 'Thường nói khi ai đó làm muộn một việc nên làm.', example: 'Sorry for the late wishes! — Better late than never.' },
    { id: 'friend-need', en: 'A friend in need is a friend indeed.', vi: 'Hoạn nạn mới biết chân tình.', note: '“In need” là lúc gặp khó khăn.', example: 'He drove all night to help me. A friend in need is a friend indeed.' },
    { id: 'no-pain', en: 'No pain, no gain.', vi: 'Có khó mới có miếng ăn.', note: 'Không nỗ lực thì không có kết quả.', example: 'My legs hurt after training, but no pain, no gain.' },
    { id: 'rome', en: 'Rome wasn’t built in a day.', vi: 'Dục tốc bất đạt.', note: 'Việc lớn cần thời gian.', example: 'Don’t worry about your accent. Rome wasn’t built in a day.' },
    { id: 'silver-lining', en: 'Every cloud has a silver lining.', vi: 'Trong cái rủi có cái may.', note: '“Silver lining” là điểm sáng trong chuyện buồn.', example: 'I missed my flight but met an old friend. Every cloud has a silver lining.' },
    { id: 'home-heart', en: 'Home is where the heart is.', vi: 'Nhà là nơi có những người ta thương.', note: 'Hợp để nói về chuyến về quê ăn Tết.', example: 'I travel a lot, but home is where the heart is.' },
    { id: 'new-leaf', en: 'Turn over a new leaf', vi: 'Làm lại từ đầu, thay đổi tốt hơn', note: 'Thành ngữ hay dùng cho mục tiêu năm mới.', example: 'This year I’m going to turn over a new leaf and exercise more.' },
    { id: 'clean-slate', en: 'Start with a clean slate', vi: 'Bỏ qua chuyện cũ, khởi đầu mới', note: '“Slate” là bảng đá; “clean slate” là bảng đã lau sạch.', example: 'They made up and started the new year with a clean slate.' },
    { id: 'break-ice', en: 'Break the ice', vi: 'Phá tan không khí ngại ngùng', note: 'Dùng khi mới gặp nhau.', example: 'He told a joke to break the ice with his in-laws.' },
    { id: 'blue-moon', en: 'Once in a blue moon', vi: 'Năm thì mười họa', note: 'Rất hiếm khi.', example: 'We only see our cousins once in a blue moon.' },
    { id: 'more-merrier', en: 'The more, the merrier!', vi: 'Càng đông càng vui!', note: 'Câu đáp thân thiện khi ai hỏi có thể đi cùng không.', example: 'Can I bring my sister? — Sure, the more, the merrier!' },
    { id: 'health-wealth', en: 'Health is better than wealth.', vi: 'Sức khỏe quý hơn vàng.', note: 'Có thể dùng trong lời chúc người lớn tuổi.', example: 'Take a break, Dad. Health is better than wealth.' },
    { id: 'blood-water', en: 'Blood is thicker than water.', vi: 'Một giọt máu đào hơn ao nước lã.', note: 'Tình thân là quan trọng nhất.', example: 'They argue sometimes, but blood is thicker than water.' },
    { id: 'money-trees', en: 'Money doesn’t grow on trees.', vi: 'Tiền không tự nhiên mà có.', note: 'Nhắc ai đó tiêu tiền cẩn thận — kể cả tiền lì xì.', example: 'Save some of your lucky money. Money doesn’t grow on trees.' },
    { id: 'actions', en: 'Actions speak louder than words.', vi: 'Hành động quan trọng hơn lời nói.', note: 'Đừng chỉ hứa, hãy làm.', example: 'Don’t just promise to study. Actions speak louder than words.' },
    { id: 'so-far', en: 'So far, so good.', vi: 'Tới giờ mọi việc vẫn ổn.', note: 'Trả lời khi được hỏi tiến độ.', example: 'How is your new job? — So far, so good.' },
    { id: 'fingers-crossed', en: 'Keep your fingers crossed', vi: 'Cầu mong mọi việc may mắn', note: 'Người Anh, Mỹ bắt chéo hai ngón tay để cầu may.', example: 'I have an interview tomorrow. Keep your fingers crossed for me!' },
    { id: 'third-time', en: 'Third time’s the charm.', vi: 'Lần thứ ba sẽ thành công.', note: 'Nói khi thử lại sau hai lần chưa được.', example: 'I failed the driving test twice. Third time’s the charm!' },
    { id: 'door', en: 'When one door closes, another opens.', vi: 'Mất cơ hội này sẽ có cơ hội khác.', note: 'Lời động viên khi ai đó thất vọng.', example: 'You didn’t get that job, but when one door closes, another opens.' },
    { id: 'hit-books', en: 'Hit the books', vi: 'Tập trung học hành', note: 'Cách nói thân mật của “study hard”.', example: 'The holiday is over. It’s time to hit the books.' },
    { id: 'by-heart', en: 'Learn something by heart', vi: 'Học thuộc lòng', note: 'Không dùng “study by heart”.', example: 'My grandfather knows the whole poem by heart.' },
    { id: 'never-late', en: 'It’s never too late to learn.', vi: 'Học không bao giờ là muộn.', note: 'Gần với “học, học nữa, học mãi”.', example: 'My mother started English at sixty. It’s never too late to learn.' },
];

export type TetWord = { word: string; pos: string; ipa: string; vi: string; en: string; example: string };

export const TET_WORDS: TetWord[] = [
    { word: 'Lunar New Year', pos: 'noun', ipa: '/ˌluːnər nuː ˈjɪr/', vi: 'Tết Nguyên đán', en: 'the first day of the year in the lunar calendar', example: 'Lunar New Year is the most important holiday in Vietnam.' },
    { word: 'New Year’s Eve', pos: 'noun', ipa: '/ˌnuː jɪrz ˈiːv/', vi: 'đêm giao thừa', en: 'the last evening of the year', example: 'We stay up until midnight on New Year’s Eve.' },
    { word: 'lucky money', pos: 'noun', ipa: '/ˌlʌki ˈmʌni/', vi: 'tiền lì xì', en: 'money given in a red envelope for good luck', example: 'Children receive lucky money from their grandparents.' },
    { word: 'sticky rice cake', pos: 'noun', ipa: '/ˌstɪki ˈraɪs keɪk/', vi: 'bánh chưng, bánh tét', en: 'a cake of sticky rice, mung beans and pork wrapped in leaves', example: 'My family boils sticky rice cakes for twelve hours.' },
    { word: 'peach blossom', pos: 'noun', ipa: '/ˈpiːtʃ ˌblɑːsəm/', vi: 'hoa đào', en: 'the pink flower of the peach tree', example: 'Peach blossoms are everywhere in Hanoi before Tết.' },
    { word: 'apricot blossom', pos: 'noun', ipa: '/ˈeɪprɪkɑːt ˌblɑːsəm/', vi: 'hoa mai', en: 'a yellow flower that southern families display at Tết', example: 'Yellow apricot blossoms stand for good fortune in the South.' },
    { word: 'kumquat tree', pos: 'noun', ipa: '/ˈkʌmkwɑːt triː/', vi: 'cây quất (tắc)', en: 'a small tree with little orange fruits', example: 'A kumquat tree full of fruit means a prosperous year.' },
    { word: 'five-fruit tray', pos: 'noun', ipa: '/ˌfaɪv ˈfruːt treɪ/', vi: 'mâm ngũ quả', en: 'five kinds of fruit offered to the ancestors', example: 'She arranged a five-fruit tray on the altar.' },
    { word: 'ancestor', pos: 'noun', ipa: '/ˈænsestər/', vi: 'tổ tiên', en: 'a person in your family who lived long ago', example: 'We invite our ancestors to celebrate with us.' },
    { word: 'altar', pos: 'noun', ipa: '/ˈɔːltər/', vi: 'bàn thờ', en: 'a table used for offerings and prayers', example: 'Fresh flowers are placed on the family altar.' },
    { word: 'incense', pos: 'noun', ipa: '/ˈɪnsens/', vi: 'hương, nhang', en: 'a substance that gives a pleasant smell when burned', example: 'He lit three sticks of incense.' },
    { word: 'reunion', pos: 'noun', ipa: '/ˌriːˈjuːniən/', vi: 'sự sum họp', en: 'a meeting of people who have been apart', example: 'Tết is a time for family reunions.' },
    { word: 'first visitor', pos: 'noun', ipa: '/ˌfɜːrst ˈvɪzɪtər/', vi: 'người xông đất', en: 'the first person to enter a home in the new year', example: 'My uncle is often our first visitor because he is cheerful.' },
    { word: 'fireworks', pos: 'noun', ipa: '/ˈfaɪərwɜːrks/', vi: 'pháo hoa', en: 'bright explosions in the sky at celebrations', example: 'We watched the fireworks over the river.' },
    { word: 'pickled onions', pos: 'noun', ipa: '/ˌpɪkəld ˈʌnjənz/', vi: 'dưa hành', en: 'small onions kept in vinegar and salt', example: 'Pickled onions go well with sticky rice cake.' },
    { word: 'couplet', pos: 'noun', ipa: '/ˈkʌplət/', vi: 'câu đối', en: 'two lines of verse that match each other', example: 'A red couplet hangs on each side of the door.' },
    { word: 'zodiac', pos: 'noun', ipa: '/ˈzoʊdiæk/', vi: 'cung hoàng đạo; 12 con giáp', en: 'a system of signs linked to the year of birth', example: 'In the Vietnamese zodiac, 2027 is the Year of the Goat.' },
    { word: 'prosperity', pos: 'noun', ipa: '/prɑːˈsperəti/', vi: 'sự thịnh vượng', en: 'the state of being successful and having money', example: 'We wish you health, happiness and prosperity.' },
    { word: 'pagoda', pos: 'noun', ipa: '/pəˈɡoʊdə/', vi: 'chùa', en: 'a Buddhist temple', example: 'Many people visit a pagoda on the first day of the year.' },
    { word: 'spring cleaning', pos: 'noun', ipa: '/ˌsprɪŋ ˈkliːnɪŋ/', vi: 'tổng vệ sinh nhà cửa', en: 'cleaning a whole house very carefully', example: 'We do our spring cleaning a week before Tết.' },
];

export const AUDIENCES = { family: 'Gia đình', elders: 'Ông bà, thầy cô', friends: 'Bạn bè', work: 'Đồng nghiệp' } as const;
export type Audience = keyof typeof AUDIENCES;

export const WISHES: { audience: Audience; en: string; vi: string }[] = [
    { audience: 'family', en: 'Wishing our family a peaceful year full of laughter.', vi: 'Chúc gia đình mình một năm bình an, đầy ắp tiếng cười.' },
    { audience: 'family', en: 'May the new year bring us health, happiness and many meals together.', vi: 'Mong năm mới mang đến sức khỏe, hạnh phúc và thật nhiều bữa cơm sum họp.' },
    { audience: 'family', en: 'No matter how far I go, Tết always brings me home to you.', vi: 'Dù đi xa đến đâu, Tết vẫn luôn đưa con về với cả nhà.' },
    { audience: 'elders', en: 'I wish you good health, a long life and lasting happiness.', vi: 'Con kính chúc sức khỏe, sống lâu và luôn hạnh phúc.' },
    { audience: 'elders', en: 'Thank you for everything you have taught me. May your new year be warm and peaceful.', vi: 'Cảm ơn vì tất cả những gì đã dạy dỗ con. Kính chúc năm mới ấm áp, an yên.' },
    { audience: 'elders', en: 'May every day of the new year bring you joy and good health.', vi: 'Kính chúc mỗi ngày trong năm mới đều vui vẻ, mạnh khỏe.' },
    { audience: 'friends', en: 'Happy Lunar New Year! May your luck be as full as your red envelopes.', vi: 'Chúc mừng năm mới! Chúc may mắn đầy ắp như bao lì xì.' },
    { audience: 'friends', en: 'New year, new adventures. I can’t wait to share them with you!', vi: 'Năm mới, hành trình mới. Mong được cùng bạn trải qua!' },
    { audience: 'friends', en: 'Eat well, sleep well and may all your dreams come true this year.', vi: 'Ăn ngon, ngủ kỹ và chúc mọi ước mơ năm nay thành thật.' },
    { audience: 'work', en: 'Wishing you a successful and prosperous new year.', vi: 'Chúc bạn một năm mới thành công và thịnh vượng.' },
    { audience: 'work', en: 'Thank you for a great year of teamwork. Here’s to new achievements together!', vi: 'Cảm ơn một năm đồng hành. Chúc chúng ta cùng đạt thêm nhiều thành tựu!' },
    { audience: 'work', en: 'May the new year bring you exciting opportunities and well-deserved success.', vi: 'Chúc năm mới mang đến nhiều cơ hội và thành công xứng đáng.' },
];

const exercise = (id: number, row: Pick<ExerciseRow, 'type' | 'prompt' | 'data' | 'answer'> & { why: string }): ExerciseRow => ({
    id: `tet-${id}`,
    lesson_id: null,
    level: null,
    type: row.type,
    prompt: row.prompt,
    data: row.data,
    answer: row.answer,
    explanation_vi: row.why,
    explanation_en: null,
    sort_order: id,
});

export const TET_QUIZ: ExerciseRow[] = [
    exercise(1, { type: 'multiple_choice', prompt: 'The first ___ to enter the house is believed to bring luck for the whole year.', data: { options: ['visitor', 'envelope', 'altar', 'firework'] }, answer: { index: 0 }, why: '“First visitor” là người xông đất.' }),
    exercise(2, { type: 'fill_blank', prompt: 'Children receive lucky money in red ___.', data: {}, answer: { accepted: ['envelopes', 'envelope'] }, why: '“Red envelopes” là bao lì xì.' }),
    exercise(3, { type: 'multiple_choice', prompt: 'People ___ Tết for hundreds of years.', data: { options: ['celebrate', 'are celebrating', 'have celebrated', 'celebrating'] }, answer: { index: 2 }, why: '“For hundreds of years” (kéo dài tới nay) đi với hiện tại hoàn thành.' }),
    exercise(4, { type: 'reorder', prompt: 'Chúng tôi dọn nhà trước Tết.', data: { tokens: ['house', 'before', 'We', 'the', 'Tết', 'clean'] }, answer: { sentence: 'We clean the house before Tết' }, why: 'Chủ ngữ + động từ + tân ngữ + thời gian.' }),
    exercise(5, { type: 'multiple_choice', prompt: 'Families usually have a big dinner ___ New Year’s Eve.', data: { options: ['in', 'on', 'at', 'to'] }, answer: { index: 1 }, why: 'Dùng “on” với một ngày cụ thể, kể cả “New Year’s Eve”.' }),
    exercise(6, { type: 'error_correction', prompt: 'I wish you will have a happy new year.', data: {}, answer: { accepted: ['I wish you a happy new year', 'I hope you will have a happy new year', 'I hope you have a happy new year'] }, why: 'Lời chúc: “wish + someone + something”, hoặc “hope + mệnh đề”.' }),
    exercise(7, { type: 'multiple_choice', prompt: 'Many people avoid ___ the floor on the first day, because they might sweep luck away.', data: { options: ['sweep', 'to sweep', 'sweeping', 'swept'] }, answer: { index: 2 }, why: 'Sau “avoid” là động từ thêm -ing.' }),
    exercise(8, { type: 'multiple_choice', prompt: 'Peach blossoms are popular in the North, ___ apricot blossoms are popular in the South.', data: { options: ['because', 'while', 'so', 'unless'] }, answer: { index: 1 }, why: '“While” nối hai vế đối lập: trong khi.' }),
];
