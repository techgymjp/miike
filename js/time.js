// 運転にかかった秒数の文言（20言語）。[秒の単位, 遊び方の説明]
export const TIME_KEYS = ['sec', 'hTime'];
export const TIME = {
ja: ['秒', '段差の横の秒数は、動き出してから止まるまでの時間です。位置直しや、やり直しの時間も入ります。速くて、ぴたりを目指してください。'],
en: ['s', 'The seconds beside the step run from the first movement to the final stop, corrections and retries included. Aim for fast and exact.'],
es: ['s', 'Los segundos junto al escalón cuentan desde que se mueve la jaula hasta la parada final, con correcciones y repeticiones. Busca rapidez y precisión.'],
pt: ['s', 'Os segundos ao lado do degrau contam do primeiro movimento até a parada final, com correções e novas tentativas. Busque rapidez e precisão.'],
de: ['s', 'Die Sekunden neben der Stufe zählen vom Anfahren bis zum letzten Halt, mit Korrekturen und Wiederholungen. Ziel: schnell und genau.'],
fr: ['s', 'Les secondes à côté de la marche vont du départ à l’arrêt final, corrections et nouveaux essais compris. Visez la vitesse et la précision.'],
it: ['s', 'I secondi accanto al gradino vanno dalla partenza alla fermata finale, correzioni e nuovi tentativi compresi. Punta a essere veloce e preciso.'],
ko: ['초', '단차 옆의 초는 움직이기 시작해 마지막으로 멈출 때까지의 시간입니다. 조정하거나 다시 한 시간도 들어갑니다. 빠르고 정확하게 세워 보세요.'],
'zh-Hant': ['秒', '高低差旁的秒數，是從開始移動到最後停下的時間，也包含修正和重來的時間。請以又快又準為目標。'],
id: ['dtk', 'Detik di samping selisih dihitung dari mulai bergerak sampai berhenti terakhir, termasuk perbaikan dan pengulangan. Usahakan cepat dan tepat.'],
ru: ['с', 'Секунды рядом со ступенькой — время от начала движения до последней остановки, вместе с поправками и повторами. Старайтесь быстро и точно.'],
vi: ['giây', 'Số giây bên cạnh độ lệch tính từ lúc bắt đầu chuyển động đến lần dừng cuối, gồm cả lúc chỉnh và làm lại. Hãy cố gắng vừa nhanh vừa chuẩn.'],
tr: ['sn', 'Farkın yanındaki saniye, ilk hareketten son duruşa kadar geçen süredir; düzeltmeler ve tekrarlar da sayılır. Hem hızlı hem tam isabetli ol.'],
th: ['วิ', 'วินาทีข้างต่างระดับนับตั้งแต่เริ่มเคลื่อนจนหยุดครั้งสุดท้าย รวมเวลาแก้และเริ่มใหม่ ลองให้ทั้งเร็วและพอดี'],
ar: ['ث', 'الثواني بجانب الفرق تُحسب من بدء الحركة حتى التوقف الأخير، مع التصحيح وإعادة المحاولة. حاول أن تكون سريعًا ودقيقًا.'],
hi: ['से', 'फ़र्क के पास लिखे सेकंड चलने से आख़िरी बार रुकने तक का समय हैं; सुधार और दोबारा कोशिश भी शामिल है। तेज़ और सटीक, दोनों बनें।'],
bn: ['সে', 'ফারাকের পাশের সেকেন্ড হলো চলা শুরু থেকে শেষবার থামা পর্যন্ত সময়; ঠিক করা ও আবার চেষ্টার সময়ও ধরা হয়। দ্রুত ও নিখুঁত হওয়ার চেষ্টা করুন।'],
ur: ['سیکنڈ', 'فرق کے ساتھ لکھے سیکنڈ چلنے سے آخری بار رکنے تک کا وقت ہیں؛ درستی اور دوبارہ کوشش بھی شامل ہے۔ تیز بھی ہوں اور درست بھی۔'],
sw: ['sek', 'Sekunde zilizo kando ya tofauti huhesabiwa tangu kuanza kusogea hadi kusimama kwa mwisho, pamoja na marekebisho na kurudia. Lenga kasi na usahihi.'],
ta: ['வி', 'வேறுபாட்டின் அருகிலுள்ள வினாடிகள், நகரத் தொடங்கியது முதல் கடைசியாக நிற்கும் வரையிலான நேரம்; சரிசெய்தலும் மறுமுயற்சியும் சேரும். வேகமாகவும் துல்லியமாகவும் நிறுத்துங்கள்.'],
};
