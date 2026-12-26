// Core vocabulary for beginners upwards, written for EnglishAI.
// "@LEVEL topic" starts a group; each line is
//   word | part of speech | IPA (General American) | Vietnamese | example | example in Vietnamese [| English definition]
const POS = { n: 'noun', v: 'verb', adj: 'adjective', adv: 'adverb', pv: 'phrasal verb', prep: 'preposition', pron: 'pronoun', det: 'determiner', conj: 'conjunction', num: 'number', phr: 'phrase', int: 'interjection' };

const TEXT = `
@A1 basics
hello|int|/həˈloʊ/|xin chào|Hello, I am Lan.|Xin chào, tôi là Lan.
goodbye|int|/ˌɡʊdˈbaɪ/|tạm biệt|Goodbye! See you tomorrow.|Tạm biệt! Hẹn gặp bạn ngày mai.
good morning|phr|/ɡʊd ˈmɔːrnɪŋ/|chào buổi sáng|Good morning, teacher!|Em chào buổi sáng thầy cô ạ!
good night|phr|/ɡʊd ˈnaɪt/|chúc ngủ ngon|Good night, Mom.|Chúc mẹ ngủ ngon.
thank you|phr|/ˈθæŋk juː/|cảm ơn|Thank you for your help.|Cảm ơn bạn đã giúp đỡ.
please|adv|/pliːz/|làm ơn, vui lòng|A glass of water, please.|Làm ơn cho tôi một ly nước.
sorry|adj|/ˈsɑːri/|xin lỗi|Sorry, I am late.|Xin lỗi, tôi đến muộn.
excuse me|phr|/ɪkˈskjuːz mi/|xin lỗi (để hỏi hoặc xin đi qua)|Excuse me, where is the bus stop?|Xin lỗi, trạm xe buýt ở đâu ạ?
yes|adv|/jes/|vâng, có|Yes, I am a student.|Vâng, tôi là học sinh.
no|adv|/noʊ/|không|No, it is not my bag.|Không, đó không phải túi của tôi.
name|n|/neɪm/|tên|My name is Nam.|Tên tôi là Nam.
nice to meet you|phr|/naɪs tə ˈmiːt juː/|rất vui được gặp bạn|Hi, I am Mai. Nice to meet you.|Chào, tôi là Mai. Rất vui được gặp bạn.
this|det|/ðɪs/|này, đây (gần)|This is my book.|Đây là sách của tôi.
that|det|/ðæt/|kia, đó (xa)|That is my house.|Kia là nhà của tôi.
here|adv|/hɪr/|ở đây|Come here, please.|Làm ơn lại đây.
there|adv|/ðer/|ở đó|My school is over there.|Trường tôi ở đằng kia.
and|conj|/ænd/|và|I like tea and coffee.|Tôi thích trà và cà phê.
or|conj|/ɔːr/|hoặc, hay|Tea or coffee?|Trà hay cà phê?
but|conj|/bʌt/|nhưng|The house is small but beautiful.|Ngôi nhà nhỏ nhưng đẹp.
because|conj|/bɪˈkɔːz/|bởi vì|I am happy because it is Friday.|Tôi vui vì hôm nay là thứ Sáu.
with|prep|/wɪð/|với, cùng với|I live with my parents.|Tôi sống với bố mẹ.
very|adv|/ˈveri/|rất|The soup is very hot.|Món canh rất nóng.
also|adv|/ˈɔːlsoʊ/|cũng|She also speaks French.|Cô ấy cũng nói tiếng Pháp.
question|n|/ˈkwestʃən/|câu hỏi|I have a question.|Tôi có một câu hỏi.
answer|n|/ˈænsər/|câu trả lời|That is the right answer.|Đó là câu trả lời đúng.
@A1 numbers_time
one|num|/wʌn/|một|I have one brother.|Tôi có một anh trai.
two|num|/tuː/|hai|Two coffees, please.|Cho hai cà phê.
three|num|/θriː/|ba|The cat has three kittens.|Con mèo có ba mèo con.
four|num|/fɔːr/|bốn|There are four people in my family.|Nhà tôi có bốn người.
five|num|/faɪv/|năm (số 5)|The class starts at five.|Lớp học bắt đầu lúc năm giờ.
six|num|/sɪks/|sáu|I get up at six.|Tôi dậy lúc sáu giờ.
seven|num|/ˈsevən/|bảy|There are seven days in a week.|Một tuần có bảy ngày.
eight|num|/eɪt/|tám|My son is eight years old.|Con trai tôi tám tuổi.
nine|num|/naɪn/|chín|The shop opens at nine.|Cửa hàng mở lúc chín giờ.
ten|num|/ten/|mười|It costs ten dollars.|Nó giá mười đô la.
eleven|num|/ɪˈlevən/|mười một|He goes to bed at eleven.|Anh ấy đi ngủ lúc mười một giờ.
twelve|num|/twelv/|mười hai|A year has twelve months.|Một năm có mười hai tháng.
twenty|num|/ˈtwenti/|hai mươi|She is twenty years old.|Cô ấy hai mươi tuổi.
fifty|num|/ˈfɪfti/|năm mươi|My father is fifty.|Bố tôi năm mươi tuổi.
hundred|num|/ˈhʌndrəd/|một trăm|The book has a hundred pages.|Quyển sách có một trăm trang.
first|adj|/fɜːrst/|đầu tiên, thứ nhất|This is my first lesson.|Đây là bài học đầu tiên của tôi.
second|adj|/ˈsekənd/|thứ hai (thứ tự)|Our room is on the second floor.|Phòng chúng tôi ở tầng hai.
time|n|/taɪm/|thời gian, giờ|What time is it?|Mấy giờ rồi?
o'clock|adv|/əˈklɑːk/|giờ đúng|It is three o'clock.|Bây giờ là ba giờ đúng.
minute|n|/ˈmɪnɪt/|phút|Wait a minute, please.|Vui lòng đợi một phút.
hour|n|/ˈaʊər/|tiếng, giờ đồng hồ|The trip takes one hour.|Chuyến đi mất một tiếng.
day|n|/deɪ/|ngày|Have a nice day!|Chúc bạn một ngày tốt lành!
week|n|/wiːk/|tuần|I work five days a week.|Tôi làm việc năm ngày một tuần.
month|n|/mʌnθ/|tháng|My birthday is next month.|Sinh nhật tôi vào tháng sau.
year|n|/jɪr/|năm (12 tháng)|Happy New Year!|Chúc mừng năm mới!
today|adv|/təˈdeɪ/|hôm nay|Today is Monday.|Hôm nay là thứ Hai.
tomorrow|adv|/təˈmɑːroʊ/|ngày mai|See you tomorrow.|Hẹn gặp bạn ngày mai.
yesterday|adv|/ˈjestərdeɪ/|hôm qua|I was at home yesterday.|Hôm qua tôi ở nhà.
now|adv|/naʊ/|bây giờ|I am busy now.|Bây giờ tôi bận.
morning|n|/ˈmɔːrnɪŋ/|buổi sáng|I drink coffee in the morning.|Tôi uống cà phê vào buổi sáng.
afternoon|n|/ˌæftərˈnuːn/|buổi chiều|We have English in the afternoon.|Chúng tôi học tiếng Anh vào buổi chiều.
evening|n|/ˈiːvnɪŋ/|buổi tối|They watch TV in the evening.|Họ xem TV vào buổi tối.
night|n|/naɪt/|ban đêm|It is cold at night.|Ban đêm trời lạnh.
Monday|n|/ˈmʌndeɪ/|thứ Hai|I start work on Monday.|Tôi bắt đầu làm việc vào thứ Hai.
Tuesday|n|/ˈtuːzdeɪ/|thứ Ba|The meeting is on Tuesday.|Cuộc họp vào thứ Ba.
Wednesday|n|/ˈwenzdeɪ/|thứ Tư|We play tennis on Wednesday.|Chúng tôi chơi tennis vào thứ Tư.
Thursday|n|/ˈθɜːrzdeɪ/|thứ Năm|My English class is on Thursday.|Lớp tiếng Anh của tôi vào thứ Năm.
Friday|n|/ˈfraɪdeɪ/|thứ Sáu|See you on Friday.|Hẹn gặp bạn thứ Sáu.
Saturday|n|/ˈsætərdeɪ/|thứ Bảy|I clean the house on Saturday.|Tôi dọn nhà vào thứ Bảy.
Sunday|n|/ˈsʌndeɪ/|Chủ nhật|We visit Grandma on Sunday.|Chúng tôi thăm bà vào Chủ nhật.
always|adv|/ˈɔːlweɪz/|luôn luôn|He is always late.|Anh ấy luôn đến muộn.
often|adv|/ˈɔːfən/|thường, hay|I often read at night.|Tôi thường đọc sách buổi tối.
sometimes|adv|/ˈsʌmtaɪmz/|thỉnh thoảng|Sometimes we eat out.|Thỉnh thoảng chúng tôi ăn ngoài.
never|adv|/ˈnevər/|không bao giờ|She never eats meat.|Cô ấy không bao giờ ăn thịt.
@A1 people
person|n|/ˈpɜːrsən/|một người|He is a kind person.|Anh ấy là người tốt bụng.
people|n|/ˈpiːpəl/|mọi người, người ta|There are many people here.|Ở đây có nhiều người.
man|n|/mæn/|người đàn ông|That man is my uncle.|Người đàn ông kia là chú tôi.
woman|n|/ˈwʊmən/|người phụ nữ|The woman is a doctor.|Người phụ nữ đó là bác sĩ.
boy|n|/bɔɪ/|con trai, cậu bé|The boy is ten years old.|Cậu bé mười tuổi.
girl|n|/ɡɜːrl/|con gái, cô bé|The girl has long hair.|Cô bé có mái tóc dài.
child|n|/tʃaɪld/|đứa trẻ (số nhiều: children)|The child is asleep.|Đứa trẻ đang ngủ.
baby|n|/ˈbeɪbi/|em bé|The baby is crying.|Em bé đang khóc.
friend|n|/frend/|bạn bè|Mai is my best friend.|Mai là bạn thân nhất của tôi.
family|n|/ˈfæməli/|gia đình|I love my family.|Tôi yêu gia đình tôi.
mother|n|/ˈmʌðər/|mẹ|My mother is a nurse.|Mẹ tôi là y tá.
father|n|/ˈfɑːðər/|bố, cha|His father is tall.|Bố anh ấy cao.
parents|n|/ˈperənts/|bố mẹ|My parents live in Hue.|Bố mẹ tôi sống ở Huế.
brother|n|/ˈbrʌðər/|anh trai, em trai|My brother is a driver.|Anh trai tôi là tài xế.
sister|n|/ˈsɪstər/|chị gái, em gái|Her sister is at school.|Em gái cô ấy ở trường.
son|n|/sʌn/|con trai (của ai)|They have one son.|Họ có một con trai.
daughter|n|/ˈdɔːtər/|con gái (của ai)|Our daughter is five.|Con gái chúng tôi năm tuổi.
husband|n|/ˈhʌzbənd/|chồng|Her husband is a cook.|Chồng cô ấy là đầu bếp.
wife|n|/waɪf/|vợ|His wife speaks English.|Vợ anh ấy nói tiếng Anh.
grandmother|n|/ˈɡrænmʌðər/|bà|My grandmother tells good stories.|Bà tôi kể chuyện hay.
grandfather|n|/ˈɡrænfɑːðər/|ông|My grandfather is eighty.|Ông tôi tám mươi tuổi.
student|n|/ˈstuːdənt/|học sinh, sinh viên|I am a student.|Tôi là học sinh.
teacher|n|/ˈtiːtʃər/|giáo viên|She is an English teacher.|Cô ấy là giáo viên tiếng Anh.
doctor|n|/ˈdɑːktər/|bác sĩ|You should see a doctor.|Bạn nên đi khám bác sĩ.
nurse|n|/nɜːrs/|y tá|The nurse is very kind.|Cô y tá rất tốt bụng.
farmer|n|/ˈfɑːrmər/|nông dân|My uncle is a farmer.|Chú tôi là nông dân.
driver|n|/ˈdraɪvər/|tài xế|The driver is waiting.|Tài xế đang đợi.
worker|n|/ˈwɜːrkər/|công nhân, người lao động|He is a factory worker.|Anh ấy là công nhân nhà máy.
police officer|n|/pəˈliːs ˌɔːfɪsər/|cảnh sát|Ask the police officer.|Hãy hỏi chú cảnh sát.
old|adj|/oʊld/|già; cũ; … tuổi|How old are you?|Bạn bao nhiêu tuổi?
young|adj|/jʌŋ/|trẻ|Our teacher is young.|Giáo viên của chúng tôi trẻ.
@A1 home
house|n|/haʊs/|ngôi nhà|Our house is near the river.|Nhà chúng tôi gần sông.
home|n|/hoʊm/|nhà (tổ ấm)|I go home at six.|Tôi về nhà lúc sáu giờ.
room|n|/ruːm/|căn phòng|There are three rooms.|Có ba căn phòng.
kitchen|n|/ˈkɪtʃɪn/|nhà bếp|Mom is in the kitchen.|Mẹ đang ở trong bếp.
bedroom|n|/ˈbedruːm/|phòng ngủ|My bedroom is small.|Phòng ngủ của tôi nhỏ.
bathroom|n|/ˈbæθruːm/|phòng tắm, nhà vệ sinh|Where is the bathroom?|Nhà vệ sinh ở đâu?
living room|n|/ˈlɪvɪŋ ruːm/|phòng khách|We watch TV in the living room.|Chúng tôi xem TV trong phòng khách.
door|n|/dɔːr/|cửa ra vào|Open the door, please.|Làm ơn mở cửa.
window|n|/ˈwɪndoʊ/|cửa sổ|Close the window.|Đóng cửa sổ lại.
table|n|/ˈteɪbəl/|cái bàn|The keys are on the table.|Chìa khóa ở trên bàn.
chair|n|/tʃer/|cái ghế|Sit on this chair.|Hãy ngồi ghế này.
bed|n|/bed/|cái giường|The cat is on the bed.|Con mèo ở trên giường.
lamp|n|/læmp/|đèn bàn|There is a lamp next to the bed.|Có một cái đèn cạnh giường.
key|n|/kiː/|chìa khóa|I can't find my key.|Tôi không tìm thấy chìa khóa.
bag|n|/bæɡ/|cái túi, cặp|Her bag is red.|Túi của cô ấy màu đỏ.
book|n|/bʊk/|quyển sách|This book is interesting.|Quyển sách này thú vị.
pen|n|/pen/|bút mực, bút bi|Can I use your pen?|Tôi dùng bút của bạn được không?
notebook|n|/ˈnoʊtbʊk/|quyển vở, sổ tay|Write it in your notebook.|Hãy viết vào vở của bạn.
phone|n|/foʊn/|điện thoại|My phone is new.|Điện thoại của tôi mới.
umbrella|n|/ʌmˈbrelə/|cái ô, cái dù|Take an umbrella with you.|Hãy mang theo ô.
clock|n|/klɑːk/|đồng hồ treo tường|The clock is on the wall.|Đồng hồ ở trên tường.
television|n|/ˈtelɪvɪʒən/|ti vi|The television is broken.|Ti vi bị hỏng.
fridge|n|/frɪdʒ/|tủ lạnh|There is milk in the fridge.|Có sữa trong tủ lạnh.
cup|n|/kʌp/|cái tách, cốc|I want a cup of tea.|Tôi muốn một tách trà.
bottle|n|/ˈbɑːtəl/|cái chai|This is a bottle of water.|Đây là một chai nước.
garden|n|/ˈɡɑːrdən/|khu vườn|There are flowers in the garden.|Có hoa trong vườn.
in|prep|/ɪn/|trong, ở trong|The pen is in the bag.|Cây bút ở trong túi.
on|prep|/ɑːn/|trên (chạm bề mặt)|The book is on the table.|Quyển sách ở trên bàn.
under|prep|/ˈʌndər/|dưới, ở dưới|The dog is under the chair.|Con chó ở dưới ghế.
next to|prep|/ˈnekst tə/|bên cạnh|The bank is next to the school.|Ngân hàng ở cạnh trường học.
behind|prep|/bɪˈhaɪnd/|đằng sau|The garden is behind the house.|Khu vườn ở sau nhà.
between|prep|/bɪˈtwiːn/|ở giữa (hai vật)|I sit between Lan and Mai.|Tôi ngồi giữa Lan và Mai.
in front of|prep|/ɪn ˈfrʌnt əv/|đằng trước|A car is in front of the house.|Có xe ô tô ở trước nhà.
near|prep|/nɪr/|gần|I live near the market.|Tôi sống gần chợ.
@A1 food
rice|n|/raɪs/|cơm, gạo|We eat rice every day.|Chúng tôi ăn cơm mỗi ngày.
bread|n|/bred/|bánh mì|I have bread for breakfast.|Tôi ăn bánh mì buổi sáng.
noodles|n|/ˈnuːdəlz/|mì, bún, phở|These noodles are good.|Món mì này ngon.
meat|n|/miːt/|thịt|I don't eat meat.|Tôi không ăn thịt.
chicken|n|/ˈtʃɪkɪn/|gà, thịt gà|I'd like chicken and rice.|Cho tôi cơm gà.
fish|n|/fɪʃ/|cá|Fish is good for you.|Cá tốt cho sức khỏe.
egg|n|/eɡ/|quả trứng|I want two eggs.|Tôi muốn hai quả trứng.
fruit|n|/fruːt/|trái cây|Eat more fruit.|Hãy ăn nhiều trái cây hơn.
apple|n|/ˈæpəl/|quả táo|She eats an apple every day.|Cô ấy ăn một quả táo mỗi ngày.
banana|n|/bəˈnænə/|quả chuối|Bananas are cheap here.|Chuối ở đây rẻ.
orange|n|/ˈɔːrɪndʒ/|quả cam; màu cam|This orange is sweet.|Quả cam này ngọt.
water|n|/ˈwɔːtər/|nước|Drink a lot of water.|Hãy uống nhiều nước.
milk|n|/mɪlk/|sữa|The baby drinks milk.|Em bé uống sữa.
tea|n|/tiː/|trà|Do you want some tea?|Bạn muốn uống trà không?
coffee|n|/ˈkɔːfi/|cà phê|I like iced coffee.|Tôi thích cà phê đá.
juice|n|/dʒuːs/|nước ép|I'd like orange juice.|Cho tôi nước cam ép.
sugar|n|/ˈʃʊɡər/|đường|No sugar, please.|Đừng cho đường nhé.
salt|n|/sɔːlt/|muối|The soup needs salt.|Món canh cần thêm muối.
soup|n|/suːp/|canh, súp|This soup is hot.|Món canh này nóng.
cake|n|/keɪk/|bánh ngọt|We have a birthday cake.|Chúng tôi có bánh sinh nhật.
lunch|n|/lʌntʃ/|bữa trưa|I have lunch at twelve.|Tôi ăn trưa lúc mười hai giờ.
dinner|n|/ˈdɪnər/|bữa tối|Dinner is ready.|Bữa tối sẵn sàng rồi.
restaurant|n|/ˈrestərɑːnt/|nhà hàng|This restaurant is popular.|Nhà hàng này đông khách.
thirsty|adj|/ˈθɜːrsti/|khát|I am very thirsty.|Tôi rất khát.
sweet|adj|/swiːt/|ngọt|This tea is too sweet.|Trà này ngọt quá.
@A1 actions
be|v|/biː/|thì, là, ở|I want to be a teacher.|Tôi muốn làm giáo viên.
have|v|/hæv/|có|I have two sisters.|Tôi có hai chị gái.
do|v|/duː/|làm|I do my homework at night.|Tôi làm bài tập buổi tối.
go|v|/ɡoʊ/|đi|I go to school by bus.|Tôi đi học bằng xe buýt.
come|v|/kʌm/|đến|Come to my house on Sunday.|Chủ nhật đến nhà tôi nhé.
get up|pv|/ɡet ˈʌp/|ngủ dậy, ra khỏi giường|I get up at six o'clock.|Tôi dậy lúc sáu giờ.
eat|v|/iːt/|ăn|We eat dinner at seven.|Chúng tôi ăn tối lúc bảy giờ.
drink|v|/drɪŋk/|uống|He drinks tea every morning.|Anh ấy uống trà mỗi sáng.
sleep|v|/sliːp/|ngủ|Children sleep nine hours.|Trẻ em ngủ chín tiếng.
work|v|/wɜːrk/|làm việc|She works in a hospital.|Cô ấy làm việc ở bệnh viện.
study|v|/ˈstʌdi/|học|I study English every day.|Tôi học tiếng Anh mỗi ngày.
learn|v|/lɜːrn/|học (để biết)|I want to learn English.|Tôi muốn học tiếng Anh.
read|v|/riːd/|đọc|He reads books at night.|Anh ấy đọc sách buổi tối.
write|v|/raɪt/|viết|Write your name here.|Viết tên bạn vào đây.
speak|v|/spiːk/|nói (một ngôn ngữ)|Do you speak English?|Bạn nói tiếng Anh không?
listen|v|/ˈlɪsən/|lắng nghe|Listen to the teacher.|Hãy nghe giáo viên.
say|v|/seɪ/|nói (điều gì)|How do you say this in English?|Cái này nói tiếng Anh thế nào?
look|v|/lʊk/|nhìn|Look at the picture.|Hãy nhìn bức tranh.
see|v|/siː/|thấy; gặp|I can see the sea.|Tôi thấy biển.
watch|v|/wɑːtʃ/|xem (phim, TV)|We watch a movie on Friday.|Chúng tôi xem phim vào thứ Sáu.
play|v|/pleɪ/|chơi|They play football after school.|Họ đá bóng sau giờ học.
live|v|/lɪv/|sống|I live in Da Nang.|Tôi sống ở Đà Nẵng.
like|v|/laɪk/|thích|I like music.|Tôi thích âm nhạc.
love|v|/lʌv/|yêu, rất thích|She loves dogs.|Cô ấy rất thích chó.
want|v|/wɑːnt/|muốn|I want a new phone.|Tôi muốn điện thoại mới.
need|v|/niːd/|cần|We need some help.|Chúng tôi cần giúp đỡ.
know|v|/noʊ/|biết|I don't know his name.|Tôi không biết tên anh ấy.
think|v|/θɪŋk/|nghĩ|I think it is true.|Tôi nghĩ điều đó đúng.
understand|v|/ˌʌndərˈstænd/|hiểu|I don't understand this word.|Tôi không hiểu từ này.
help|v|/help/|giúp đỡ|Can you help me?|Bạn giúp tôi được không?
open|v|/ˈoʊpən/|mở|Open your book.|Hãy mở sách ra.
close|v|/kloʊz/|đóng|Close your eyes.|Hãy nhắm mắt lại.
give|v|/ɡɪv/|đưa, cho|Give me the key, please.|Làm ơn đưa tôi chìa khóa.
take|v|/teɪk/|lấy, cầm, mang đi|Take your umbrella.|Mang ô theo nhé.
make|v|/meɪk/|làm ra, tạo ra|She makes good coffee.|Cô ấy pha cà phê ngon.
buy|v|/baɪ/|mua|I want to buy a hat.|Tôi muốn mua một cái mũ.
cook|v|/kʊk/|nấu ăn|My father cooks well.|Bố tôi nấu ăn ngon.
clean|v|/kliːn/|dọn dẹp, lau chùi|I clean my room on Sunday.|Tôi dọn phòng vào Chủ nhật.
wash|v|/wɑːʃ/|rửa, giặt|Wash your hands.|Hãy rửa tay.
walk|v|/wɔːk/|đi bộ|I walk to work.|Tôi đi bộ đi làm.
run|v|/rʌn/|chạy|He runs in the park.|Anh ấy chạy trong công viên.
swim|v|/swɪm/|bơi|I can't swim.|Tôi không biết bơi.
sing|v|/sɪŋ/|hát|She sings beautifully.|Cô ấy hát hay.
dance|v|/dæns/|nhảy múa|We can dance.|Chúng tôi biết nhảy.
drive|v|/draɪv/|lái xe ô tô|Can you drive a car?|Bạn biết lái ô tô không?
sit|v|/sɪt/|ngồi|Please sit down.|Mời ngồi xuống.
stand|v|/stænd/|đứng|Stand up, please.|Mời đứng lên.
wait|v|/weɪt/|đợi|Wait for me!|Đợi tôi với!
start|v|/stɑːrt/|bắt đầu|The film starts at eight.|Phim bắt đầu lúc tám giờ.
stop|v|/stɑːp/|dừng lại|Stop the car!|Dừng xe lại!
wear|v|/wer/|mặc, đội, đeo|He is wearing a blue shirt.|Anh ấy đang mặc áo sơ mi xanh.
pay|v|/peɪ/|trả tiền|Can I pay by card?|Tôi trả bằng thẻ được không?
@A1 describing
big|adj|/bɪɡ/|to, lớn|They have a big house.|Họ có ngôi nhà to.
small|adj|/smɔːl/|nhỏ|This room is small.|Căn phòng này nhỏ.
good|adj|/ɡʊd/|tốt, giỏi|You are a good student.|Bạn là học sinh giỏi.
bad|adj|/bæd/|tệ, xấu|The weather is bad today.|Hôm nay thời tiết xấu.
new|adj|/nuː/|mới|I have a new bike.|Tôi có xe đạp mới.
hot|adj|/hɑːt/|nóng|It is hot in summer.|Mùa hè trời nóng.
cold|adj|/koʊld/|lạnh|The water is cold.|Nước lạnh.
long|adj|/lɔːŋ/|dài|She has long hair.|Cô ấy có tóc dài.
short|adj|/ʃɔːrt/|ngắn; thấp|My brother is short.|Em trai tôi thấp.
tall|adj|/tɔːl/|cao|He is very tall.|Anh ấy rất cao.
beautiful|adj|/ˈbjuːtɪfəl/|đẹp|Ha Long Bay is beautiful.|Vịnh Hạ Long đẹp.
easy|adj|/ˈiːzi/|dễ|This lesson is easy.|Bài học này dễ.
difficult|adj|/ˈdɪfɪkəlt/|khó|The test is difficult.|Bài kiểm tra khó.
cheap|adj|/tʃiːp/|rẻ|The shirt is cheap.|Cái áo rẻ.
expensive|adj|/ɪkˈspensɪv/|đắt|That car is expensive.|Chiếc xe đó đắt.
fast|adj|/fæst/|nhanh|This train is fast.|Chuyến tàu này nhanh.
slow|adj|/sloʊ/|chậm|My computer is slow.|Máy tính của tôi chậm.
sad|adj|/sæd/|buồn|Why are you sad?|Sao bạn buồn?
nice|adj|/naɪs/|dễ thương, tốt|Your shoes are nice.|Giày của bạn đẹp đấy.
kind|adj|/kaɪnd/|tốt bụng|My teacher is kind.|Giáo viên của tôi tốt bụng.
red|adj|/red/|màu đỏ|I like the red shirt.|Tôi thích cái áo đỏ.
blue|adj|/bluː/|xanh dương|The sky is blue.|Bầu trời màu xanh.
green|adj|/ɡriːn/|xanh lá|The trees are green.|Cây cối màu xanh.
yellow|adj|/ˈjeloʊ/|màu vàng|The bus is yellow.|Xe buýt màu vàng.
black|adj|/blæk/|màu đen|He has a black cat.|Anh ấy có con mèo đen.
white|adj|/waɪt/|màu trắng|The wall is white.|Bức tường màu trắng.
brown|adj|/braʊn/|màu nâu|She has brown eyes.|Cô ấy có mắt nâu.
pink|adj|/pɪŋk/|màu hồng|The flowers are pink.|Những bông hoa màu hồng.
@A1 body
head|n|/hed/|cái đầu|My head hurts.|Tôi đau đầu.
face|n|/feɪs/|khuôn mặt|Wash your face.|Hãy rửa mặt.
eye|n|/aɪ/|con mắt|Close your eyes.|Nhắm mắt lại.
ear|n|/ɪr/|cái tai|Rabbits have long ears.|Thỏ có tai dài.
nose|n|/noʊz/|cái mũi|His nose is red.|Mũi anh ấy đỏ.
mouth|n|/maʊθ/|cái miệng|Open your mouth.|Há miệng ra.
hair|n|/her/|tóc|Her hair is black.|Tóc cô ấy đen.
hand|n|/hænd/|bàn tay|Raise your hand.|Giơ tay lên.
arm|n|/ɑːrm/|cánh tay|My arm hurts.|Tôi đau cánh tay.
leg|n|/leɡ/|cái chân|He has long legs.|Anh ấy có đôi chân dài.
foot|n|/fʊt/|bàn chân (số nhiều: feet)|My foot hurts.|Tôi đau bàn chân.
back|n|/bæk/|cái lưng|My back hurts.|Tôi đau lưng.
stomach|n|/ˈstʌmək/|bụng, dạ dày|My stomach hurts.|Tôi đau bụng.
sick|adj|/sɪk/|ốm, bệnh|I feel sick today.|Hôm nay tôi thấy không khỏe.
hurt|v|/hɜːrt/|đau, làm đau|Does it hurt?|Có đau không?
hospital|n|/ˈhɑːspɪtəl/|bệnh viện|She is in the hospital.|Cô ấy đang nằm viện.
@A1 clothes
clothes|n|/kloʊz/|quần áo|I need new clothes.|Tôi cần quần áo mới.
shirt|n|/ʃɜːrt/|áo sơ mi|His shirt is white.|Áo sơ mi của anh ấy màu trắng.
T-shirt|n|/ˈtiː ʃɜːrt/|áo thun|This T-shirt is too big.|Áo thun này to quá.
pants|n|/pænts/|quần dài|These pants are long.|Cái quần này dài.
dress|n|/dres/|váy liền|She is wearing a red dress.|Cô ấy đang mặc váy đỏ.
skirt|n|/skɜːrt/|chân váy|The skirt is short.|Chân váy ngắn.
shoes|n|/ʃuːz/|đôi giày|Take off your shoes.|Hãy cởi giày ra.
hat|n|/hæt/|cái mũ, nón|He is wearing a hat.|Anh ấy đang đội mũ.
jacket|n|/ˈdʒækɪt/|áo khoác|It's cold. Take a jacket.|Trời lạnh. Mang áo khoác đi.
glasses|n|/ˈɡlæsɪz/|mắt kính|I wear glasses.|Tôi đeo kính.
@A1 places
school|n|/skuːl/|trường học|The school is big.|Trường học lớn.
market|n|/ˈmɑːrkɪt/|chợ|I buy fruit at the market.|Tôi mua trái cây ở chợ.
shop|n|/ʃɑːp/|cửa hàng|The shop is closed.|Cửa hàng đóng cửa rồi.
supermarket|n|/ˈsuːpərmɑːrkɪt/|siêu thị|Is there a supermarket near here?|Gần đây có siêu thị không?
bank|n|/bæŋk/|ngân hàng|The bank opens at eight.|Ngân hàng mở cửa lúc tám giờ.
post office|n|/ˈpoʊst ˌɔːfɪs/|bưu điện|The post office is on the left.|Bưu điện ở bên trái.
park|n|/pɑːrk/|công viên|We walk in the park.|Chúng tôi đi dạo trong công viên.
hotel|n|/hoʊˈtel/|khách sạn|Our hotel is near the beach.|Khách sạn của chúng tôi gần bãi biển.
airport|n|/ˈerpɔːrt/|sân bay|How do I get to the airport?|Đi ra sân bay thế nào?
station|n|/ˈsteɪʃən/|nhà ga, bến|The station is far.|Nhà ga ở xa.
bus stop|n|/ˈbʌs stɑːp/|trạm xe buýt|Wait at the bus stop.|Đợi ở trạm xe buýt.
street|n|/striːt/|con đường, phố|I live on this street.|Tôi sống trên phố này.
city|n|/ˈsɪti/|thành phố|Hanoi is a big city.|Hà Nội là thành phố lớn.
village|n|/ˈvɪlɪdʒ/|làng quê|My village is quiet.|Làng tôi yên tĩnh.
country|n|/ˈkʌntri/|đất nước|Vietnam is a beautiful country.|Việt Nam là đất nước đẹp.
left|n|/left/|bên trái|Turn left here.|Rẽ trái ở đây.
right|n|/raɪt/|bên phải|The shop is on the right.|Cửa hàng ở bên phải.
straight|adv|/streɪt/|thẳng|Go straight ahead.|Đi thẳng về phía trước.
turn|v|/tɜːrn/|rẽ, quay|Turn right at the bank.|Rẽ phải ở ngân hàng.
far|adj|/fɑːr/|xa|Is it far from here?|Chỗ đó có xa đây không?
car|n|/kɑːr/|xe ô tô|His car is black.|Xe của anh ấy màu đen.
bus|n|/bʌs/|xe buýt|The bus is late.|Xe buýt đến muộn.
bicycle|n|/ˈbaɪsɪkəl/|xe đạp|I ride a bicycle to school.|Tôi đạp xe đi học.
motorbike|n|/ˈmoʊtərbaɪk/|xe máy|He goes to work by motorbike.|Anh ấy đi làm bằng xe máy.
train|n|/treɪn/|tàu hỏa|The train leaves at nine.|Tàu khởi hành lúc chín giờ.
plane|n|/pleɪn/|máy bay|We go by plane.|Chúng tôi đi bằng máy bay.
@A1 nature
dog|n|/dɔːɡ/|con chó|I have a dog.|Tôi có một con chó.
cat|n|/kæt/|con mèo|The cat is sleeping.|Con mèo đang ngủ.
bird|n|/bɜːrd/|con chim|Birds can fly.|Chim biết bay.
cow|n|/kaʊ/|con bò|The farmer has ten cows.|Bác nông dân có mười con bò.
pig|n|/pɪɡ/|con lợn, con heo|The pig is pink.|Con lợn màu hồng.
animal|n|/ˈænɪməl/|động vật|What is your favorite animal?|Bạn thích con vật nào nhất?
tree|n|/triː/|cái cây|Sit under the tree.|Hãy ngồi dưới gốc cây.
flower|n|/ˈflaʊər/|bông hoa|This flower is for you.|Bông hoa này dành cho bạn.
sun|n|/sʌn/|mặt trời|The sun is hot.|Mặt trời nóng.
rain|n|/reɪn/|cơn mưa|I don't like the rain.|Tôi không thích mưa.
sunny|adj|/ˈsʌni/|có nắng|It was sunny yesterday.|Hôm qua trời nắng.
rainy|adj|/ˈreɪni/|có mưa|It is a rainy day.|Hôm nay là ngày mưa.
windy|adj|/ˈwɪndi/|có gió|It is windy at the beach.|Ở bãi biển có gió.
sea|n|/siː/|biển|The sea is blue.|Biển màu xanh.
beach|n|/biːtʃ/|bãi biển|We went to the beach.|Chúng tôi đã đi biển.
mountain|n|/ˈmaʊntən/|núi|The mountain is high.|Ngọn núi cao.
river|n|/ˈrɪvər/|con sông|The river is long.|Con sông dài.
@A1 leisure
music|n|/ˈmjuːzɪk/|âm nhạc|I listen to music.|Tôi nghe nhạc.
song|n|/sɔːŋ/|bài hát|This is my favorite song.|Đây là bài hát yêu thích của tôi.
movie|n|/ˈmuːvi/|bộ phim|Let's watch a movie.|Mình xem phim đi.
game|n|/ɡeɪm/|trò chơi|The game is fun.|Trò chơi này vui.
football|n|/ˈfʊtbɔːl/|bóng đá|He likes football.|Anh ấy thích bóng đá.
party|n|/ˈpɑːrti/|bữa tiệc|The party is at seven.|Bữa tiệc lúc bảy giờ.
birthday|n|/ˈbɜːrθdeɪ/|sinh nhật|Happy birthday!|Chúc mừng sinh nhật!
holiday|n|/ˈhɑːlədeɪ/|ngày lễ, kỳ nghỉ|Tet is a big holiday.|Tết là ngày lễ lớn.
photo|n|/ˈfoʊtoʊ/|bức ảnh|Take a photo of us.|Chụp cho chúng tôi một tấm ảnh.
picture|n|/ˈpɪktʃər/|bức tranh, hình|I like this picture.|Tôi thích bức tranh này.
fun|adj|/fʌn/|vui|The trip was fun.|Chuyến đi vui.
money|n|/ˈmʌni/|tiền|I don't have much money.|Tôi không có nhiều tiền.
dollar|n|/ˈdɑːlər/|đô la|It is five dollars.|Giá năm đô la.
how much|phr|/haʊ ˈmʌtʃ/|bao nhiêu (tiền; không đếm được)|How much is this shirt?|Cái áo này bao nhiêu tiền?
how many|phr|/haʊ ˈmeni/|bao nhiêu (đếm được)|How many brothers do you have?|Bạn có mấy anh em trai?
size|n|/saɪz/|kích cỡ|What size do you wear?|Bạn mặc cỡ nào?
@A1 communication
what|pron|/wʌt/|cái gì|What is your job?|Bạn làm nghề gì?
who|pron|/huː/|ai|Who is that man?|Người đàn ông kia là ai?
where|adv|/wer/|ở đâu|Where do you live?|Bạn sống ở đâu?
when|adv|/wen/|khi nào|When is your birthday?|Sinh nhật bạn khi nào?
why|adv|/waɪ/|tại sao|Why are you here?|Sao bạn ở đây?
how|adv|/haʊ/|như thế nào|How are you?|Bạn khỏe không?
which|det|/wɪtʃ/|cái nào|Which one do you like?|Bạn thích cái nào?
English|n|/ˈɪŋɡlɪʃ/|tiếng Anh|English is fun.|Tiếng Anh rất vui.
word|n|/wɜːrd/|từ|I learn ten words a day.|Tôi học mười từ mỗi ngày.
letter|n|/ˈletər/|chữ cái; lá thư|The word "cat" has three letters.|Từ "cat" có ba chữ cái.
again|adv|/əˈɡen/|lại, lần nữa|Can you say that again?|Bạn nói lại được không?
@A2 people
aunt|n|/ænt/|cô, dì, bác gái|My aunt lives in Can Tho.|Dì tôi sống ở Cần Thơ.
uncle|n|/ˈʌŋkəl/|chú, bác, cậu|My uncle fixes motorbikes.|Chú tôi sửa xe máy.
cousin|n|/ˈkʌzən/|anh chị em họ|I have eight cousins.|Tôi có tám anh chị em họ.
nephew|n|/ˈnefjuː/|cháu trai (con anh chị em)|My nephew is two years old.|Cháu trai tôi hai tuổi.
niece|n|/niːs/|cháu gái (con anh chị em)|Her niece studies music.|Cháu gái cô ấy học nhạc.
married|adj|/ˈmærid/|đã kết hôn|Are you married?|Bạn đã kết hôn chưa?
single|adj|/ˈsɪŋɡəl/|độc thân|My brother is still single.|Anh trai tôi vẫn độc thân.
engineer|n|/ˌendʒɪˈnɪr/|kỹ sư|She wants to be an engineer.|Cô ấy muốn làm kỹ sư.
accountant|n|/əˈkaʊntənt/|kế toán|My sister is an accountant.|Chị tôi là kế toán.
lawyer|n|/ˈlɔːjər/|luật sư|He talked to a lawyer.|Anh ấy đã nói chuyện với luật sư.
waiter|n|/ˈweɪtər/|bồi bàn nam|The waiter brought the menu.|Người phục vụ mang thực đơn ra.
hairdresser|n|/ˈherdresər/|thợ làm tóc|The hairdresser cut my hair.|Thợ làm tóc đã cắt tóc cho tôi.
friendly|adj|/ˈfrendli/|thân thiện|People here are friendly.|Người ở đây thân thiện.
shy|adj|/ʃaɪ/|nhút nhát|I was shy as a child.|Hồi nhỏ tôi nhút nhát.
lazy|adj|/ˈleɪzi/|lười biếng|My cat is lazy.|Con mèo của tôi lười.
hard-working|adj|/ˌhɑːrd ˈwɜːrkɪŋ/|chăm chỉ|She is hard-working.|Cô ấy chăm chỉ.
polite|adj|/pəˈlaɪt/|lịch sự|Be polite to customers.|Hãy lịch sự với khách.
honest|adj|/ˈɑːnɪst/|trung thực|He is an honest man.|Anh ấy là người trung thực.
funny|adj|/ˈfʌni/|hài hước, buồn cười|That story is funny.|Câu chuyện đó buồn cười.
smart|adj|/smɑːrt/|thông minh|Dogs are smart animals.|Chó là loài thông minh.
handsome|adj|/ˈhænsəm/|đẹp trai|Your brother is handsome.|Anh trai bạn đẹp trai.
@A2 actions
ask|v|/æsk/|hỏi|Ask me any question.|Hãy hỏi tôi bất cứ câu nào.
tell|v|/tel/|kể, nói cho biết|Tell me about your family.|Kể tôi nghe về gia đình bạn.
talk|v|/tɔːk/|nói chuyện|We talked for an hour.|Chúng tôi nói chuyện một tiếng.
call|v|/kɔːl/|gọi điện, gọi|Call me tonight.|Tối nay gọi cho tôi nhé.
send|v|/send/|gửi|I sent you an email.|Tôi đã gửi email cho bạn.
bring|v|/brɪŋ/|mang đến|Bring your friends!|Dẫn bạn bè đến nhé!
carry|v|/ˈkæri/|mang, vác|Can you carry this box?|Bạn bê cái hộp này được không?
find|v|/faɪnd/|tìm thấy|I found my keys.|Tôi đã tìm thấy chìa khóa.
lose|v|/luːz/|mất; thua|Don't lose your ticket.|Đừng làm mất vé.
forget|v|/fərˈɡet/|quên|I forgot his name.|Tôi quên tên anh ấy rồi.
remember|v|/rɪˈmembər/|nhớ|Remember to lock the door.|Nhớ khóa cửa nhé.
choose|v|/tʃuːz/|chọn|Choose the correct answer.|Chọn câu trả lời đúng.
try|v|/traɪ/|thử, cố gắng|Try this cake.|Thử cái bánh này đi.
use|v|/juːz/|sử dụng|You can use my computer.|Bạn dùng máy tính của tôi được.
show|v|/ʃoʊ/|cho xem, chỉ|Show me your photos.|Cho tôi xem ảnh của bạn.
teach|v|/tiːtʃ/|dạy|She teaches math.|Cô ấy dạy toán.
build|v|/bɪld/|xây dựng|They are building a bridge.|Họ đang xây cầu.
break|v|/breɪk/|làm vỡ, hỏng|Who broke the window?|Ai làm vỡ cửa sổ?
fix|v|/fɪks/|sửa chữa|He can fix the fan.|Anh ấy sửa được cái quạt.
cut|v|/kʌt/|cắt|Cut the apple in half.|Cắt đôi quả táo.
fall|v|/fɔːl/|ngã, rơi|Be careful, don't fall.|Cẩn thận kẻo ngã.
grow|v|/ɡroʊ/|lớn lên; trồng|We grow vegetables.|Chúng tôi trồng rau.
visit|v|/ˈvɪzɪt/|thăm|I visited my aunt last week.|Tuần trước tôi thăm dì.
invite|v|/ɪnˈvaɪt/|mời|They invited us to dinner.|Họ mời chúng tôi ăn tối.
meet|v|/miːt/|gặp gỡ|Let's meet at the café.|Gặp nhau ở quán cà phê nhé.
leave|v|/liːv/|rời đi, để lại|We leave at seven.|Chúng tôi đi lúc bảy giờ.
arrive|v|/əˈraɪv/|đến nơi|The train arrives at noon.|Tàu đến vào buổi trưa.
stay|v|/steɪ/|ở lại|We stayed at a small hotel.|Chúng tôi ở một khách sạn nhỏ.
move|v|/muːv/|di chuyển; chuyển nhà|They moved to Hanoi.|Họ đã chuyển ra Hà Nội.
wake|v|/weɪk/|thức dậy, đánh thức|The noise woke me.|Tiếng ồn đánh thức tôi.
hope|v|/hoʊp/|hy vọng|I hope you feel better.|Mong bạn khỏe hơn.
feel|v|/fiːl/|cảm thấy|How do you feel today?|Hôm nay bạn thấy thế nào?
smile|v|/smaɪl/|mỉm cười|She smiled at me.|Cô ấy mỉm cười với tôi.
laugh|v|/læf/|cười to|Everyone laughed.|Mọi người đều cười.
cry|v|/kraɪ/|khóc|Don't cry.|Đừng khóc.
turn on|pv|/tɜːrn ˈɑːn/|bật (thiết bị)|Turn on the light, please.|Làm ơn bật đèn.
turn off|pv|/tɜːrn ˈɔːf/|tắt (thiết bị)|Turn off the TV.|Tắt TV đi.
put on|pv|/pʊt ˈɑːn/|mặc vào, đeo vào|Put on your coat.|Mặc áo khoác vào.
take off|pv|/teɪk ˈɔːf/|cởi ra; cất cánh|Take off your hat.|Bỏ mũ ra.
look for|pv|/ˈlʊk fər/|tìm kiếm|I'm looking for my phone.|Tôi đang tìm điện thoại.
look after|pv|/lʊk ˈæftər/|chăm sóc|She looks after her grandmother.|Cô ấy chăm sóc bà.
pick up|pv|/pɪk ˈʌp/|nhặt lên; đón|I'll pick you up at six.|Tôi sẽ đón bạn lúc sáu giờ.
give up|pv|/ɡɪv ˈʌp/|từ bỏ|Never give up!|Đừng bao giờ bỏ cuộc!
grow up|pv|/ɡroʊ ˈʌp/|lớn lên|I grew up in a village.|Tôi lớn lên ở làng quê.
find out|pv|/faɪnd ˈaʊt/|tìm ra, biết được|I found out the truth.|Tôi đã biết sự thật.
@A2 describing
important|adj|/ɪmˈpɔːrtənt/|quan trọng|Sleep is important.|Giấc ngủ rất quan trọng.
interesting|adj|/ˈɪntrəstɪŋ/|thú vị|The museum is interesting.|Bảo tàng thú vị.
boring|adj|/ˈbɔːrɪŋ/|nhàm chán|The film was boring.|Bộ phim chán.
dangerous|adj|/ˈdeɪndʒərəs/|nguy hiểm|This road is dangerous.|Con đường này nguy hiểm.
safe|adj|/seɪf/|an toàn|Is it safe to swim here?|Bơi ở đây an toàn không?
quiet|adj|/ˈkwaɪət/|yên tĩnh|The library is quiet.|Thư viện yên tĩnh.
noisy|adj|/ˈnɔɪzi/|ồn ào|My street is noisy.|Phố tôi ồn ào.
dirty|adj|/ˈdɜːrti/|bẩn|My shoes are dirty.|Giày của tôi bẩn.
heavy|adj|/ˈhevi/|nặng|This box is heavy.|Cái hộp này nặng.
light|adj|/laɪt/|nhẹ; sáng|My laptop is light.|Máy tính của tôi nhẹ.
strong|adj|/strɔːŋ/|khỏe, mạnh|He is very strong.|Anh ấy rất khỏe.
weak|adj|/wiːk/|yếu|I felt weak after the flu.|Tôi thấy yếu sau trận cúm.
early|adv|/ˈɜːrli/|sớm|I arrived early.|Tôi đến sớm.
late|adv|/leɪt/|muộn|He came home late.|Anh ấy về muộn.
empty|adj|/ˈempti/|trống rỗng|The bottle is empty.|Cái chai rỗng.
full|adj|/fʊl/|đầy; no|The bus is full.|Xe buýt đầy khách.
wrong|adj|/rɔːŋ/|sai|This answer is wrong.|Câu trả lời này sai.
same|adj|/seɪm/|giống nhau, cùng|We go to the same school.|Chúng tôi học cùng trường.
different|adj|/ˈdɪfrənt/|khác nhau|The two bags are different.|Hai cái túi khác nhau.
favorite|adj|/ˈfeɪvərɪt/|yêu thích nhất|Blue is my favorite color.|Xanh là màu tôi thích nhất.
famous|adj|/ˈfeɪməs/|nổi tiếng|Hoi An is a famous town.|Hội An là phố nổi tiếng.
popular|adj|/ˈpɑːpjələr/|phổ biến, được ưa chuộng|Coffee is popular in Vietnam.|Cà phê được ưa chuộng ở Việt Nam.
lucky|adj|/ˈlʌki/|may mắn|You are lucky!|Bạn may mắn thật!
bored|adj|/bɔːrd/|thấy chán|I'm bored at home.|Tôi ở nhà thấy chán.
angry|adj|/ˈæŋɡri/|tức giận|Is she angry with me?|Cô ấy giận tôi à?
afraid|adj|/əˈfreɪd/|sợ hãi|I'm afraid of snakes.|Tôi sợ rắn.
surprised|adj|/sərˈpraɪzd/|ngạc nhiên|I was surprised to see him.|Tôi ngạc nhiên khi thấy anh ấy.
possible|adj|/ˈpɑːsəbəl/|có thể|Is it possible to pay later?|Trả tiền sau được không?
quickly|adv|/ˈkwɪkli/|một cách nhanh chóng|She learns quickly.|Cô ấy học nhanh.
carefully|adv|/ˈkerfəli/|một cách cẩn thận|Drive carefully.|Lái xe cẩn thận nhé.
@A2 places
museum|n|/mjuˈziːəm/|bảo tàng|The museum is free on Sundays.|Bảo tàng miễn phí vào Chủ nhật.
cinema|n|/ˈsɪnəmə/|rạp chiếu phim|We met at the cinema.|Chúng tôi gặp nhau ở rạp phim.
bridge|n|/brɪdʒ/|cây cầu|The bridge is very old.|Cây cầu rất cổ.
corner|n|/ˈkɔːrnər/|góc|The shop is on the corner.|Cửa hàng ở góc phố.
traffic|n|/ˈtræfɪk/|giao thông|The traffic is terrible today.|Hôm nay giao thông tệ quá.
traffic light|n|/ˈtræfɪk laɪt/|đèn giao thông|Stop at the traffic light.|Dừng ở đèn giao thông.
map|n|/mæp/|bản đồ|Look at the map.|Xem bản đồ đi.
building|n|/ˈbɪldɪŋ/|tòa nhà|My office is in that building.|Văn phòng tôi ở tòa nhà kia.
floor|n|/flɔːr/|sàn nhà; tầng|We live on the third floor.|Chúng tôi ở tầng ba.
office|n|/ˈɔːfɪs/|văn phòng|He is in the office.|Anh ấy ở văn phòng.
factory|n|/ˈfæktəri/|nhà máy|The factory makes shoes.|Nhà máy sản xuất giày.
countryside|n|/ˈkʌntrisaɪd/|vùng nông thôn|I love the countryside.|Tôi yêu miền quê.
island|n|/ˈaɪlənd/|hòn đảo|Phu Quoc is an island.|Phú Quốc là một hòn đảo.
forest|n|/ˈfɔːrɪst/|khu rừng|Bears live in the forest.|Gấu sống trong rừng.
lake|n|/leɪk/|hồ nước|We walked around the lake.|Chúng tôi đi dạo quanh hồ.
world|n|/wɜːrld/|thế giới|I want to see the world.|Tôi muốn đi xem thế giới.
@A2 home
furniture|n|/ˈfɜːrnɪtʃər/|đồ nội thất|We bought new furniture.|Chúng tôi mua đồ nội thất mới.
sofa|n|/ˈsoʊfə/|ghế sofa|Dad is asleep on the sofa.|Bố ngủ trên ghế sofa.
mirror|n|/ˈmɪrər/|cái gương|Look in the mirror.|Hãy soi gương.
towel|n|/ˈtaʊəl/|khăn tắm|I need a clean towel.|Tôi cần khăn sạch.
soap|n|/soʊp/|xà phòng|Wash with soap.|Rửa bằng xà phòng.
blanket|n|/ˈblæŋkɪt/|cái chăn, mền|This blanket is warm.|Cái chăn này ấm.
fan|n|/fæn/|cái quạt; người hâm mộ|Turn on the fan.|Bật quạt lên.
air conditioner|n|/ˈer kənˌdɪʃənər/|máy lạnh|The air conditioner is broken.|Máy lạnh bị hỏng.
stairs|n|/sterz/|cầu thang|Take the stairs.|Hãy đi cầu thang bộ.
wall|n|/wɔːl/|bức tường|There is a map on the wall.|Có tấm bản đồ trên tường.
knife|n|/naɪf/|con dao|Be careful with the knife.|Cẩn thận con dao.
spoon|n|/spuːn/|cái thìa, muỗng|Eat soup with a spoon.|Ăn canh bằng thìa.
fork|n|/fɔːrk/|cái nĩa|I need a fork.|Tôi cần một cái nĩa.
bowl|n|/boʊl/|cái bát, tô|A bowl of pho, please.|Cho tôi một tô phở.
plate|n|/pleɪt/|cái đĩa|Put it on a plate.|Để lên đĩa đi.
trash|n|/træʃ/|rác|Take out the trash.|Đổ rác đi nhé.
@A2 nature
spring|n|/sprɪŋ/|mùa xuân|Flowers bloom in spring.|Hoa nở vào mùa xuân.
summer|n|/ˈsʌmər/|mùa hè|We swim in summer.|Mùa hè chúng tôi đi bơi.
autumn|n|/ˈɔːtəm/|mùa thu|Hanoi is lovely in autumn.|Hà Nội mùa thu rất đẹp.
winter|n|/ˈwɪntər/|mùa đông|Winter is cold in Sapa.|Mùa đông Sa Pa lạnh.
season|n|/ˈsiːzən/|mùa|There are two seasons in the south.|Miền Nam có hai mùa.
cloud|n|/klaʊd/|đám mây|There are no clouds today.|Hôm nay không có mây.
cloudy|adj|/ˈklaʊdi/|nhiều mây|It's cloudy this morning.|Sáng nay nhiều mây.
storm|n|/stɔːrm/|cơn bão|The storm is coming.|Cơn bão đang đến.
snow|n|/snoʊ/|tuyết|I have never seen snow.|Tôi chưa từng thấy tuyết.
wind|n|/wɪnd/|gió|The wind is strong.|Gió mạnh.
temperature|n|/ˈtemprətʃər/|nhiệt độ|The temperature is thirty degrees.|Nhiệt độ là ba mươi độ.
moon|n|/muːn/|mặt trăng|The moon is full tonight.|Đêm nay trăng tròn.
star|n|/stɑːr/|ngôi sao|You can see many stars here.|Ở đây thấy nhiều sao.
grass|n|/ɡræs/|cỏ|The children sat on the grass.|Bọn trẻ ngồi trên cỏ.
insect|n|/ˈɪnsekt/|côn trùng|A bee is an insect.|Ong là một loài côn trùng.
snake|n|/sneɪk/|con rắn|Some snakes are dangerous.|Một số loài rắn nguy hiểm.
@A2 food
beef|n|/biːf/|thịt bò|I'd like beef noodle soup.|Cho tôi phở bò.
pork|n|/pɔːrk/|thịt lợn, thịt heo|This dish has pork in it.|Món này có thịt heo.
shrimp|n|/ʃrɪmp/|con tôm|The shrimp is fresh.|Tôm tươi.
butter|n|/ˈbʌtər/|bơ (sữa)|Put butter on the bread.|Phết bơ lên bánh mì.
cheese|n|/tʃiːz/|phô mai|I like cheese.|Tôi thích phô mai.
potato|n|/pəˈteɪtoʊ/|khoai tây|Fry the potatoes.|Chiên khoai tây lên.
tomato|n|/təˈmeɪtoʊ/|cà chua|Cut the tomatoes.|Cắt cà chua.
onion|n|/ˈʌnjən/|củ hành|Onions make me cry.|Hành làm tôi cay mắt.
garlic|n|/ˈɡɑːrlɪk/|tỏi|Add some garlic.|Thêm ít tỏi.
dessert|n|/dɪˈzɜːrt/|món tráng miệng|What's for dessert?|Tráng miệng có gì?
snack|n|/snæk/|đồ ăn vặt|I need a quick snack.|Tôi cần ăn vặt chút gì đó.
meal|n|/miːl/|bữa ăn|We eat three meals a day.|Chúng tôi ăn ba bữa một ngày.
fresh|adj|/freʃ/|tươi|The fish is very fresh.|Cá rất tươi.
sour|adj|/ˈsaʊər/|chua|This mango is sour.|Quả xoài này chua.
bitter|adj|/ˈbɪtər/|đắng|Black coffee is bitter.|Cà phê đen đắng.
order|v|/ˈɔːrdər/|gọi món, đặt hàng|Are you ready to order?|Quý khách gọi món chưa ạ?
bill|n|/bɪl/|hóa đơn|Can we have the bill, please?|Cho chúng tôi tính tiền ạ.
tip|n|/tɪp/|tiền boa; mẹo|We left a tip.|Chúng tôi để lại tiền boa.
@A2 health
fever|n|/ˈfiːvər/|sốt|The child has a fever.|Đứa bé bị sốt.
cough|n|/kɔːf/|ho|I have a bad cough.|Tôi bị ho nặng.
a cold|n|/koʊld/|cảm lạnh|I caught a cold last week.|Tuần trước tôi bị cảm.
sore throat|n|/ˌsɔːr ˈθroʊt/|đau họng|I have a sore throat.|Tôi bị đau họng.
stomachache|n|/ˈstʌməkeɪk/|đau bụng|He has a stomachache.|Anh ấy bị đau bụng.
toothache|n|/ˈtuːθeɪk/|đau răng|She has a toothache.|Cô ấy bị đau răng.
dentist|n|/ˈdentɪst/|nha sĩ|I'm afraid of the dentist.|Tôi sợ nha sĩ.
rest|v|/rest/|nghỉ ngơi|You should rest today.|Hôm nay bạn nên nghỉ ngơi.
accident|n|/ˈæksɪdənt/|tai nạn|There was an accident here.|Ở đây đã có tai nạn.
blood|n|/blʌd/|máu|There is blood on your hand.|Có máu trên tay bạn.
@A2 leisure
sport|n|/spɔːrt/|môn thể thao|What sports do you like?|Bạn thích môn thể thao nào?
swimming|n|/ˈswɪmɪŋ/|môn bơi lội|Swimming is good exercise.|Bơi là bài tập tốt.
badminton|n|/ˈbædmɪntən/|cầu lông|We play badminton after work.|Chúng tôi chơi cầu lông sau giờ làm.
team|n|/tiːm/|đội, nhóm|Our team won!|Đội chúng tôi thắng rồi!
win|v|/wɪn/|chiến thắng|Who won the game?|Ai thắng trận đấu?
guitar|n|/ɡɪˈtɑːr/|đàn ghi-ta|He plays the guitar.|Anh ấy chơi ghi-ta.
concert|n|/ˈkɑːnsərt/|buổi hòa nhạc|The concert starts at eight.|Buổi hòa nhạc bắt đầu lúc tám giờ.
magazine|n|/ˌmæɡəˈziːn/|tạp chí|She reads fashion magazines.|Cô ấy đọc tạp chí thời trang.
newspaper|n|/ˈnuːzpeɪpər/|tờ báo|Grandpa reads the newspaper.|Ông đọc báo.
story|n|/ˈstɔːri/|câu chuyện|Tell me a story.|Kể tôi nghe một câu chuyện.
gift|n|/ɡɪft/|món quà|This gift is for you.|Món quà này cho bạn.
wedding|n|/ˈwedɪŋ/|đám cưới|Their wedding is in May.|Đám cưới của họ vào tháng Năm.
picnic|n|/ˈpɪknɪk/|chuyến dã ngoại|We had a picnic by the lake.|Chúng tôi đi dã ngoại bên hồ.
camera|n|/ˈkæmrə/|máy ảnh|My camera is old.|Máy ảnh của tôi cũ rồi.
vacation|n|/veɪˈkeɪʃən/|kỳ nghỉ|We are on vacation.|Chúng tôi đang đi nghỉ.
@A2 general
something|pron|/ˈsʌmθɪŋ/|cái gì đó|I want something to eat.|Tôi muốn ăn gì đó.
anything|pron|/ˈeniθɪŋ/|bất cứ thứ gì|I don't need anything.|Tôi không cần gì cả.
nothing|pron|/ˈnʌθɪŋ/|không có gì|There is nothing in the box.|Trong hộp không có gì.
everyone|pron|/ˈevriwʌn/|mọi người|Everyone is here.|Mọi người đều ở đây.
someone|pron|/ˈsʌmwʌn/|ai đó|Someone is at the door.|Có ai đó ở cửa.
together|adv|/təˈɡeðər/|cùng nhau|Let's study together.|Chúng ta học cùng nhau nhé.
alone|adv|/əˈloʊn/|một mình|I live alone.|Tôi sống một mình.
almost|adv|/ˈɔːlmoʊst/|gần như, suýt|It's almost ten.|Gần mười giờ rồi.
maybe|adv|/ˈmeɪbi/|có lẽ|Maybe he is busy.|Có lẽ anh ấy bận.
really|adv|/ˈriːəli/|thật sự|I really like it.|Tôi thật sự thích nó.
already|adv|/ɔːlˈredi/|đã … rồi|I have already eaten.|Tôi ăn rồi.
still|adv|/stɪl/|vẫn còn|She is still asleep.|Cô ấy vẫn đang ngủ.
soon|adv|/suːn/|sớm, chẳng bao lâu|See you soon.|Hẹn sớm gặp lại.
during|prep|/ˈdʊrɪŋ/|trong suốt|Don't talk during the test.|Không nói chuyện trong giờ kiểm tra.
without|prep|/wɪˈðaʊt/|không có, mà không|Coffee without sugar, please.|Cho cà phê không đường.
until|prep|/ənˈtɪl/|cho đến khi|I work until six.|Tôi làm đến sáu giờ.
problem|n|/ˈprɑːbləm/|vấn đề|No problem!|Không sao đâu!
idea|n|/aɪˈdiːə/|ý tưởng|That's a good idea.|Ý hay đấy.
example|n|/ɪɡˈzæmpəl/|ví dụ|Give me an example.|Cho tôi một ví dụ.
mistake|n|/mɪˈsteɪk/|lỗi sai|Everyone makes mistakes.|Ai cũng mắc lỗi.
language|n|/ˈlæŋɡwɪdʒ/|ngôn ngữ|She speaks three languages.|Cô ấy nói ba thứ tiếng.
future|n|/ˈfjuːtʃər/|tương lai|Think about your future.|Hãy nghĩ về tương lai của bạn.
@B1 general
achieve|v|/əˈtʃiːv/|đạt được|She achieved her goal.|Cô ấy đã đạt mục tiêu.|to succeed in doing something after effort
advantage|n|/ədˈvæntɪdʒ/|lợi thế, ưu điểm|Speaking English is an advantage.|Nói được tiếng Anh là một lợi thế.|something that helps you or puts you in a better position
disadvantage|n|/ˌdɪsədˈvæntɪdʒ/|bất lợi, nhược điểm|One disadvantage is the price.|Một nhược điểm là giá cả.|something that makes a situation less good
advice|n|/ədˈvaɪs/|lời khuyên (không đếm được)|Can you give me some advice?|Bạn cho tôi lời khuyên được không?|an opinion about what someone should do
agree|v|/əˈɡriː/|đồng ý|I agree with you.|Tôi đồng ý với bạn.|to have the same opinion as someone
allow|v|/əˈlaʊ/|cho phép|Smoking is not allowed here.|Ở đây không được hút thuốc.|to let someone do something
amount|n|/əˈmaʊnt/|lượng, số lượng|Use a small amount of oil.|Dùng một lượng dầu nhỏ.|how much of something there is
avoid|v|/əˈvɔɪd/|tránh|Avoid eating too much sugar.|Tránh ăn quá nhiều đường.|to stay away from something or not do it
behavior|n|/bɪˈheɪvjər/|hành vi, cách cư xử|His behavior was strange.|Hành vi của anh ấy thật lạ.|the way someone acts
belief|n|/bɪˈliːf/|niềm tin|It is a common belief.|Đó là niềm tin phổ biến.|something you think is true
career|n|/kəˈrɪr/|sự nghiệp|He started his career as a cook.|Anh ấy khởi nghiệp là đầu bếp.|the jobs you do during your working life
cause|n|/kɔːz/|nguyên nhân|What was the cause of the fire?|Nguyên nhân vụ cháy là gì?|the reason something happens
challenge|n|/ˈtʃælɪndʒ/|thử thách|Learning to drive was a challenge.|Học lái xe là một thử thách.|something difficult that tests your ability
compare|v|/kəmˈper/|so sánh|Compare the two prices.|Hãy so sánh hai mức giá.|to look at how things are similar or different
condition|n|/kənˈdɪʃən/|điều kiện, tình trạng|The car is in good condition.|Chiếc xe trong tình trạng tốt.|the state that something is in
consider|v|/kənˈsɪdər/|cân nhắc|We are considering moving.|Chúng tôi đang cân nhắc chuyển nhà.|to think carefully about something
decision|n|/dɪˈsɪʒən/|quyết định|It was a difficult decision.|Đó là quyết định khó khăn.|a choice you make after thinking
depend on|pv|/dɪˈpend ɑːn/|phụ thuộc vào|It depends on the weather.|Còn tùy vào thời tiết.|to be decided or changed by something
develop|v|/dɪˈveləp/|phát triển|We need to develop new skills.|Chúng ta cần phát triển kỹ năng mới.|to grow or become more advanced
disappear|v|/ˌdɪsəˈpɪr/|biến mất|The sun disappeared behind the clouds.|Mặt trời biến mất sau đám mây.|to stop being seen
discover|v|/dɪˈskʌvər/|khám phá, phát hiện|They discovered a new cave.|Họ phát hiện ra hang động mới.|to find something for the first time
encourage|v|/ɪnˈkɜːrɪdʒ/|khuyến khích, động viên|My teacher encouraged me to speak.|Giáo viên khuyến khích tôi nói.|to give someone the confidence to do something
environment|n|/ɪnˈvaɪrənmənt/|môi trường|We must protect the environment.|Chúng ta phải bảo vệ môi trường.|the natural world around us
especially|adv|/ɪˈspeʃəli/|đặc biệt là|I love fruit, especially mangoes.|Tôi thích trái cây, nhất là xoài.|more than usual or more than others
expect|v|/ɪkˈspekt/|mong đợi, dự kiến|We expect fifty guests.|Chúng tôi dự kiến có năm mươi khách.|to think that something will happen
fail|v|/feɪl/|thất bại, trượt|He failed the driving test.|Anh ấy trượt bài thi lái xe.|to not succeed
goal|n|/ɡoʊl/|mục tiêu; bàn thắng|Set a small goal every day.|Hãy đặt một mục tiêu nhỏ mỗi ngày.|something you want to achieve
habit|n|/ˈhæbɪt/|thói quen|Reading is a good habit.|Đọc sách là thói quen tốt.|something you do often without thinking
imagine|v|/ɪˈmædʒɪn/|tưởng tượng|Imagine you are on a beach.|Hãy tưởng tượng bạn đang ở bãi biển.|to make a picture of something in your mind
increase|v|/ɪnˈkriːs/|tăng lên|Prices increased by ten percent.|Giá đã tăng mười phần trăm.|to become larger in amount
decrease|v|/dɪˈkriːs/|giảm xuống|The number of students decreased.|Số học sinh giảm xuống.|to become smaller in amount
information|n|/ˌɪnfərˈmeɪʃən/|thông tin (không đếm được)|I need more information.|Tôi cần thêm thông tin.|facts about something
instead|adv|/ɪnˈsted/|thay vào đó|There was no tea, so I had water instead.|Không có trà nên tôi uống nước thay thế.|in place of something else
manage|v|/ˈmænɪdʒ/|quản lý; xoay xở được|She manages a small team.|Cô ấy quản lý một nhóm nhỏ.|to be in charge of, or to succeed in doing
memory|n|/ˈmeməri/|trí nhớ, kỷ niệm|I have good memories of that trip.|Tôi có kỷ niệm đẹp về chuyến đi đó.|something you remember
necessary|adj|/ˈnesəseri/|cần thiết|Is it necessary to book?|Có cần đặt trước không?|needed
opinion|n|/əˈpɪnjən/|ý kiến|In my opinion, it's too expensive.|Theo tôi thì nó quá đắt.|what you think about something
prefer|v|/prɪˈfɜːr/|thích hơn|I prefer tea to coffee.|Tôi thích trà hơn cà phê.|to like one thing more than another
prepare|v|/prɪˈper/|chuẩn bị|Prepare for the interview.|Hãy chuẩn bị cho buổi phỏng vấn.|to get ready
prevent|v|/prɪˈvent/|ngăn chặn|Washing your hands prevents disease.|Rửa tay giúp ngừa bệnh.|to stop something from happening
probably|adv|/ˈprɑːbəbli/|có lẽ, rất có thể|It will probably rain.|Trời có lẽ sẽ mưa.|almost certainly
promise|v|/ˈprɑːmɪs/|hứa|I promise to call you.|Tôi hứa sẽ gọi bạn.|to say that you will certainly do something
protect|v|/prəˈtekt/|bảo vệ|A helmet protects your head.|Mũ bảo hiểm bảo vệ đầu bạn.|to keep someone or something safe
reason|n|/ˈriːzən/|lý do|Tell me the reason.|Hãy cho tôi biết lý do.|why something happens
receive|v|/rɪˈsiːv/|nhận được|I received your message.|Tôi đã nhận được tin nhắn của bạn.|to get something that is sent or given
reduce|v|/rɪˈduːs/|làm giảm|We should reduce waste.|Chúng ta nên giảm rác thải.|to make something smaller or less
refuse|v|/rɪˈfjuːz/|từ chối|He refused to answer.|Anh ấy từ chối trả lời.|to say you will not do something
respect|v|/rɪˈspekt/|tôn trọng|We respect our teachers.|Chúng tôi kính trọng thầy cô.|to admire and treat someone well
result|n|/rɪˈzʌlt/|kết quả|When will we get the results?|Khi nào có kết quả?|what happens because of something
serious|adj|/ˈsɪriəs/|nghiêm trọng, nghiêm túc|It's a serious problem.|Đó là vấn đề nghiêm trọng.|bad or important; not joking
situation|n|/ˌsɪtʃuˈeɪʃən/|tình huống|It was a difficult situation.|Đó là tình huống khó khăn.|the things happening at a certain time and place
skill|n|/skɪl/|kỹ năng|Listening is an important skill.|Nghe là kỹ năng quan trọng.|the ability to do something well
solve|v|/sɑːlv/|giải quyết|We solved the problem together.|Chúng tôi cùng nhau giải quyết vấn đề.|to find the answer to a problem
success|n|/səkˈses/|sự thành công|The event was a success.|Sự kiện đã thành công.|the achieving of what you wanted
successful|adj|/səkˈsesfəl/|thành công|She runs a successful shop.|Cô ấy điều hành cửa hàng thành công.|having achieved what was wanted
support|v|/səˈpɔːrt/|ủng hộ, hỗ trợ|My family supports me.|Gia đình ủng hộ tôi.|to help or encourage someone
unless|conj|/ənˈles/|trừ khi|You won't pass unless you study.|Bạn sẽ không đậu trừ khi bạn học.|except if
various|adj|/ˈveriəs/|đa dạng, nhiều loại|We tried various dishes.|Chúng tôi thử nhiều món khác nhau.|several different
whole|adj|/hoʊl/|toàn bộ|I read the whole book.|Tôi đọc hết cả quyển sách.|all of something
worth|adj|/wɜːrθ/|đáng, đáng giá|The museum is worth a visit.|Bảo tàng đáng để ghé thăm.|good or useful enough for
@B1 communication
argue|v|/ˈɑːrɡjuː/|tranh cãi|They argue about money.|Họ tranh cãi về tiền bạc.|to disagree in an angry way
describe|v|/dɪˈskraɪb/|miêu tả|Describe your hometown.|Hãy miêu tả quê bạn.|to say what something is like
discuss|v|/dɪˈskʌs/|thảo luận|We discussed the plan.|Chúng tôi đã thảo luận kế hoạch.|to talk about something with someone
explain|v|/ɪkˈspleɪn/|giải thích|Can you explain this rule?|Bạn giải thích quy tắc này được không?|to make something easy to understand
mention|v|/ˈmenʃən/|đề cập|He didn't mention the price.|Anh ấy không nhắc đến giá.|to speak about something quickly
repeat|v|/rɪˈpiːt/|lặp lại|Could you repeat that, please?|Bạn nhắc lại được không ạ?|to say or do again
translate|v|/trænzˈleɪt/|dịch|Translate this sentence.|Hãy dịch câu này.|to change words into another language
conversation|n|/ˌkɑːnvərˈseɪʃən/|cuộc trò chuyện|We had a long conversation.|Chúng tôi đã trò chuyện lâu.|a talk between two or more people
gesture|n|/ˈdʒestʃər/|cử chỉ|A smile is a friendly gesture.|Nụ cười là cử chỉ thân thiện.|a movement that shows a feeling or idea
message|n|/ˈmesɪdʒ/|tin nhắn, thông điệp|Leave a message, please.|Vui lòng để lại lời nhắn.|a piece of information sent to someone
@B1 work
interview|n|/ˈɪntərvjuː/|buổi phỏng vấn|I have a job interview tomorrow.|Mai tôi có buổi phỏng vấn xin việc.|a formal meeting to see if someone is right for a job
apply for|pv|/əˈplaɪ fər/|nộp đơn xin|She applied for the job.|Cô ấy đã nộp đơn xin việc đó.|to ask officially for a job or a place
résumé|n|/ˈrezəmeɪ/|sơ yếu lý lịch, CV|Send us your résumé.|Hãy gửi CV cho chúng tôi.|a document about your education and work
manager|n|/ˈmænɪdʒər/|quản lý|I spoke to the manager.|Tôi đã nói chuyện với quản lý.|a person in charge of a team or business
part-time|adj|/ˌpɑːrt ˈtaɪm/|bán thời gian|He has a part-time job.|Anh ấy có việc làm bán thời gian.|working only some of the usual hours
full-time|adj|/ˌfʊl ˈtaɪm/|toàn thời gian|She works full-time.|Cô ấy làm toàn thời gian.|working all the usual hours
overtime|n|/ˈoʊvərtaɪm/|giờ làm thêm|I did ten hours of overtime.|Tôi đã làm thêm mười tiếng.|extra hours of work
contract|n|/ˈkɑːntrækt/|hợp đồng|Read the contract first.|Hãy đọc hợp đồng trước.|a legal written agreement
quit|v|/kwɪt/|bỏ, nghỉ việc|He quit his job last month.|Anh ấy nghỉ việc tháng trước.|to leave a job or stop doing something
schedule|n|/ˈskedʒuːl/|lịch trình|My schedule is full this week.|Lịch của tôi kín tuần này.|a plan of times and activities
teamwork|n|/ˈtiːmwɜːrk/|làm việc nhóm|Good teamwork saves time.|Làm việc nhóm tốt giúp tiết kiệm thời gian.|working well together
retire|v|/rɪˈtaɪər/|nghỉ hưu|My father retired at sixty.|Bố tôi nghỉ hưu lúc sáu mươi tuổi.|to stop working because of age
@B1 culture
custom|n|/ˈkʌstəm/|phong tục|It is a local custom.|Đó là phong tục địa phương.|something people in a place usually do
festival|n|/ˈfestɪvəl/|lễ hội|The festival lasts three days.|Lễ hội kéo dài ba ngày.|a special day or time when people celebrate
celebrate|v|/ˈselɪbreɪt/|ăn mừng, kỷ niệm|We celebrate Tet in spring.|Chúng tôi đón Tết vào mùa xuân.|to do something special for an important day
traditional|adj|/trəˈdɪʃənəl/|truyền thống|Ao dai is a traditional dress.|Áo dài là trang phục truyền thống.|following old customs
artist|n|/ˈɑːrtɪst/|nghệ sĩ|The artist painted this in 1950.|Họa sĩ vẽ bức này năm 1950.|a person who makes art
audience|n|/ˈɔːdiəns/|khán giả|The audience clapped.|Khán giả vỗ tay.|the people watching or listening to a show
performance|n|/pərˈfɔːrməns/|buổi biểu diễn; hiệu suất|Her performance was amazing.|Màn trình diễn của cô ấy tuyệt vời.|the act of doing something for an audience
novel|n|/ˈnɑːvəl/|tiểu thuyết|He is writing a novel.|Anh ấy đang viết tiểu thuyết.|a long written story
history|n|/ˈhɪstəri/|lịch sử|I'm interested in history.|Tôi quan tâm đến lịch sử.|the study of the past
religion|n|/rɪˈlɪdʒən/|tôn giáo|People of every religion live here.|Người thuộc mọi tôn giáo sống ở đây.|belief in a god or gods
@B2 general
accomplish|v|/əˈkɑːmplɪʃ/|hoàn thành, đạt được|We accomplished a lot today.|Hôm nay chúng tôi làm được nhiều việc.|to succeed in finishing something
acknowledge|v|/əkˈnɑːlɪdʒ/|thừa nhận; ghi nhận|She acknowledged her mistake.|Cô ấy thừa nhận lỗi của mình.|to accept that something is true
adapt|v|/əˈdæpt/|thích nghi|Children adapt quickly.|Trẻ em thích nghi nhanh.|to change to suit a new situation
adequate|adj|/ˈædɪkwət/|đủ, thỏa đáng|We don't have adequate time.|Chúng ta không có đủ thời gian.|enough for a purpose
anticipate|v|/ænˈtɪsɪpeɪt/|lường trước|We didn't anticipate this problem.|Chúng tôi không lường trước vấn đề này.|to expect and prepare for something
assume|v|/əˈsuːm/|giả định, cho rằng|Don't assume he knows.|Đừng cho rằng anh ấy biết.|to think something is true without proof
beneficial|adj|/ˌbenɪˈfɪʃəl/|có lợi|Walking is beneficial to health.|Đi bộ có lợi cho sức khỏe.|having a good effect
bias|n|/ˈbaɪəs/|thiên kiến|The report shows a clear bias.|Bản báo cáo thể hiện rõ thiên kiến.|an unfair opinion for or against something
consequence|n|/ˈkɑːnsəkwens/|hậu quả|Every choice has consequences.|Lựa chọn nào cũng có hậu quả.|a result of an action
considerable|adj|/kənˈsɪdərəbəl/|đáng kể|It took considerable effort.|Việc đó tốn khá nhiều công sức.|large in amount or importance
consistent|adj|/kənˈsɪstənt/|nhất quán, đều đặn|Consistent practice brings results.|Luyện tập đều đặn sẽ có kết quả.|always happening or behaving in the same way
crucial|adj|/ˈkruːʃəl/|cốt yếu|Timing is crucial.|Thời điểm là yếu tố cốt yếu.|extremely important
demonstrate|v|/ˈdemənstreɪt/|chứng minh, minh họa|The study demonstrates the effect.|Nghiên cứu chứng minh tác động đó.|to show clearly
distinguish|v|/dɪˈstɪŋɡwɪʃ/|phân biệt|Can you distinguish the two sounds?|Bạn phân biệt được hai âm này không?|to see the difference between things
enhance|v|/ɪnˈhæns/|nâng cao|Music enhances the mood.|Âm nhạc làm không khí hay hơn.|to improve the quality of something
establish|v|/ɪˈstæblɪʃ/|thành lập, thiết lập|The school was established in 1990.|Trường được thành lập năm 1990.|to start something that will last
inevitable|adj|/ɪnˈevɪtəbəl/|không thể tránh khỏi|Change is inevitable.|Thay đổi là điều không tránh khỏi.|certain to happen
influence|v|/ˈɪnfluəns/|ảnh hưởng|Friends influence our choices.|Bạn bè ảnh hưởng đến lựa chọn của ta.|to have an effect on someone or something
motivate|v|/ˈmoʊtɪveɪt/|tạo động lực|Small wins motivate me.|Những thành công nhỏ tạo động lực cho tôi.|to make someone want to do something
perspective|n|/pərˈspektɪv/|góc nhìn|Try to see it from her perspective.|Hãy thử nhìn từ góc độ của cô ấy.|a way of thinking about something
priority|n|/praɪˈɔːrəti/|ưu tiên|Safety is our first priority.|An toàn là ưu tiên hàng đầu.|something more important than others
reluctant|adj|/rɪˈlʌktənt/|miễn cưỡng|He was reluctant to speak.|Anh ấy ngại lên tiếng.|not wanting to do something
significant|adj|/sɪɡˈnɪfɪkənt/|đáng kể, quan trọng|There is a significant difference.|Có sự khác biệt đáng kể.|large or important enough to notice
thorough|adj|/ˈθɜːroʊ/|kỹ lưỡng|The doctor did a thorough check.|Bác sĩ đã kiểm tra kỹ lưỡng.|careful and complete
transform|v|/trænsˈfɔːrm/|biến đổi|The internet transformed shopping.|Internet đã làm thay đổi việc mua sắm.|to change completely
widespread|adj|/ˈwaɪdspred/|lan rộng, phổ biến|The storm caused widespread damage.|Cơn bão gây thiệt hại trên diện rộng.|existing in many places
in spite of|prep|/ɪn ˈspaɪt əv/|mặc dù|We went out in spite of the rain.|Chúng tôi vẫn ra ngoài mặc dù trời mưa.|without being stopped by
as long as|conj|/əz ˈlɔːŋ əz/|miễn là|You can stay as long as you're quiet.|Bạn có thể ở lại miễn là giữ yên lặng.|only if
come up with|pv|/kʌm ˈʌp wɪð/|nghĩ ra|She came up with a great idea.|Cô ấy nghĩ ra một ý tưởng tuyệt vời.|to think of an idea or answer
deal with|pv|/ˈdiːl wɪð/|xử lý, đối phó|How do you deal with stress?|Bạn đối phó với căng thẳng thế nào?|to take action to solve something
put off|pv|/pʊt ˈɔːf/|trì hoãn|Don't put off your homework.|Đừng trì hoãn làm bài tập.|to delay doing something
run out of|pv|/rʌn ˈaʊt əv/|hết, cạn|We ran out of milk.|Chúng tôi hết sữa rồi.|to use all of something so none is left
@C1 general
comprehensive|adj|/ˌkɑːmprɪˈhensɪv/|toàn diện|The guide is comprehensive.|Cuốn hướng dẫn rất toàn diện.|including everything that is needed
compelling|adj|/kəmˈpelɪŋ/|thuyết phục, lôi cuốn|She made a compelling argument.|Cô ấy đưa ra lập luận thuyết phục.|very interesting or persuasive
detrimental|adj|/ˌdetrɪˈmentəl/|có hại|Stress is detrimental to sleep.|Căng thẳng có hại cho giấc ngủ.|causing harm
discrepancy|n|/dɪˈskrepənsi/|sự khác biệt, chênh lệch|There is a discrepancy in the figures.|Có sự chênh lệch trong số liệu.|a difference between things that should match
elaborate|v|/ɪˈlæbəreɪt/|nói rõ thêm|Could you elaborate on that?|Bạn nói rõ thêm được không?|to give more details
exacerbate|v|/ɪɡˈzæsərbeɪt/|làm trầm trọng thêm|Heavy traffic exacerbates pollution.|Giao thông đông đúc làm ô nhiễm nặng hơn.|to make something bad worse
inherent|adj|/ɪnˈhɪrənt/|vốn có, cố hữu|There are inherent risks.|Có những rủi ro vốn có.|existing as a natural part of something
meticulous|adj|/məˈtɪkjələs/|tỉ mỉ|He is meticulous about details.|Anh ấy tỉ mỉ từng chi tiết.|very careful about small details
notwithstanding|prep|/ˌnɑːtwɪθˈstændɪŋ/|bất chấp, mặc dù|Notwithstanding the cost, we agreed.|Bất chấp chi phí, chúng tôi đã đồng ý.|in spite of
plausible|adj|/ˈplɔːzəbəl/|hợp lý, có vẻ đúng|That is a plausible explanation.|Đó là lời giải thích hợp lý.|seeming likely to be true
pragmatic|adj|/præɡˈmætɪk/|thực tế, thực dụng|We need a pragmatic solution.|Chúng ta cần giải pháp thực tế.|based on what works, not on theory
resilient|adj|/rɪˈzɪliənt/|kiên cường, mau phục hồi|Coastal communities are resilient.|Các cộng đồng ven biển rất kiên cường.|able to recover quickly after difficulty
scrutiny|n|/ˈskruːtəni/|sự xem xét kỹ|The plan is under scrutiny.|Kế hoạch đang bị xem xét kỹ.|careful examination
subtle|adj|/ˈsʌtəl/|tinh tế, khó nhận ra|There is a subtle difference.|Có một khác biệt tinh tế.|not obvious
undermine|v|/ˌʌndərˈmaɪn/|làm suy yếu, phá hoại ngầm|Lies undermine trust.|Lời nói dối làm xói mòn lòng tin.|to make something weaker over time
`;

export const coreVocabulary = [];
let level = '';
let topic = '';
for (const line of TEXT.trim().split('\n')) {
    if (line.startsWith('@')) {
        [level, topic] = line.slice(1).split(' ');
        continue;
    }
    const cells = line.split('|');
    if (cells.length < 6 || cells.length > 7 || !POS[cells[1]]) throw new Error(`Bad vocabulary line: ${line}`);
    const [word, pos, ipa, vi, en, exVi, def] = cells;
    coreVocabulary.push([word, POS[pos], ipa, vi, def ?? null, en, exVi, level, topic]);
}
