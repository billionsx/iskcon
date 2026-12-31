import type { AnyLang } from "../langs";

const copy: Record<AnyLang, [string, string, string, string, string]> = {
  ru: ["Олег Калашников и Евгений Иванов", "«Где здесь деньги?» и «Где здесь любовь?» С этими двумя вопросами авторы разбирают, как выбирать дело, переживать кризисы и находить время для близких.", "Читать на русском", "Скачать PDF", "Аудиокнига появится позже."],
  en: ["Oleg Kalashnikov and Evgeny Ivanov", "Where’s the money? Where’s the love? The authors ask both questions as they explore how to choose a career, weather a crisis and make time for loved ones.", "Read in Russian", "Download PDF", "An audiobook is planned."],
  hi: ["ओलेग कलाश्निकोव और येवगेनी इवानोव", "इसमें पैसा कहाँ है? इसमें प्रेम कहाँ है? इन दो सवालों के सहारे लेखक काम चुनने, संकट से उबरने और अपनों के लिए समय निकालने पर विचार करते हैं।", "रूसी में पढ़ें", "PDF डाउनलोड करें", "ऑडियोबुक बाद में उपलब्ध होगी।"],
  bn: ["ওলেগ কালাশনিকভ ও ইয়েভগেনি ইভানভ", "এখানে টাকা কোথায়? ভালোবাসা কোথায়? এই দুটি প্রশ্ন সামনে রেখে লেখকেরা আলোচনা করেছেন কীভাবে কাজ বেছে নেবেন, সংকট কাটাবেন আর প্রিয়জনদের সময় দেবেন।", "রুশ ভাষায় পড়ুন", "PDF ডাউনলোড করুন", "অডিওবই পরে আসবে।"],
  es: ["Oleg Kaláshnikov y Evgueni Ivanov", "¿Dónde está el dinero? ¿Y el amor? Con estas preguntas, los autores exploran cómo elegir una profesión, superar una crisis y dedicar tiempo a los seres queridos.", "Leer en ruso", "Descargar PDF", "Habrá un audiolibro más adelante."],
  "pt-br": ["Oleg Kalashnikov e Evguêni Ivanov", "Onde está o dinheiro? E o amor? Com essas perguntas, os autores discutem como escolher uma profissão, superar crises e reservar tempo para quem amamos.", "Ler em russo", "Baixar PDF", "O audiolivro será lançado mais adiante."],
  fr: ["Oleg Kalachnikov et Evgueni Ivanov", "Où est l’argent ? Et l’amour ? Les auteurs partent de ces questions pour aborder le choix d’un métier, les crises à traverser et le temps à consacrer à ses proches.", "Lire en russe", "Télécharger le PDF", "Un livre audio est prévu."],
  "zh-hans": ["奥列格·卡拉什尼科夫、叶夫根尼·伊万诺夫", "钱在哪里？爱在哪里？两位作者从这两个问题出发，探讨如何选择职业、渡过危机、抽出时间陪伴亲人。", "阅读俄文版", "下载 PDF", "有声书将于稍后推出。"],
  "zh-hant": ["奧列格·卡拉什尼科夫、葉夫根尼·伊凡諾夫", "錢在哪裡？愛在哪裡？兩位作者從這兩個問題出發，探討如何選擇職業、度過危機、抽出時間陪伴親人。", "閱讀俄文版", "下載 PDF", "有聲書將於稍後推出。"],
  ja: ["オレグ・カラシニコフ、エフゲニー・イワノフ", "お金はどこにあるのか。愛はどこにあるのか。二人の著者がこの問いを出発点に、仕事の選び方、危機の乗り越え方、大切な人との時間のつくり方を考えます。", "ロシア語で読む", "PDFをダウンロード", "オーディオブックも刊行予定です。"],
  vi: ["Oleg Kalashnikov và Evgeny Ivanov", "Tiền ở đâu? Tình yêu ở đâu? Từ hai câu hỏi ấy, các tác giả bàn về cách chọn nghề, vượt qua khủng hoảng và dành thời gian cho người thân.", "Đọc bản tiếng Nga", "Tải PDF", "Sách nói sẽ ra mắt sau."],
  ko: ["올레크 칼라시니코프, 예브게니 이바노프", "돈은 어디에 있을까? 사랑은 어디에 있을까? 두 저자는 이 질문에서 출발해 직업을 선택하고 위기를 넘기며 소중한 사람들과 함께할 시간을 내는 방법을 살펴봅니다.", "러시아어로 읽기", "PDF 다운로드", "오디오북도 발간할 예정입니다."],
  id: ["Oleg Kalashnikov dan Evgeny Ivanov", "Di mana uangnya? Di mana cintanya? Berangkat dari dua pertanyaan ini, kedua penulis membahas cara memilih pekerjaan, melewati krisis, dan meluangkan waktu untuk orang terkasih.", "Baca dalam bahasa Rusia", "Unduh PDF", "Buku audio akan menyusul."],
  ar: ["أوليغ كلاشنيكوف ويفغيني إيفانوف", "أين المال؟ وأين الحب؟ ينطلق المؤلفان من هذين السؤالين لمناقشة كيفية اختيار المهنة وتجاوز الأزمات وتخصيص وقت للأحبّة.", "قراءة بالروسية", "تنزيل PDF", "ستصدر النسخة الصوتية لاحقًا."]
};

export function sClassCard(l: AnyLang) {
  const [authors, intro, read, download, audio] = copy[l];
  const file = "/media/books/s-class-2016.pdf";
  return `<li id="book-2016">
    <img hidden src="/media/books/s-class-2016.jpg" width="712" height="1050" alt="">
    <div><time class="t-card">2016</time> · 18+
    <h3 lang="ru" class="t-title2">В рай на S-class’е</h3>
    <p>${authors}</p><p>${intro}</p>
    <div hidden data-edition><a class="out" href="${file}" hreflang="ru">${read} ›</a>
    <a class="out" href="${file}" download="S-class.pdf">${download} ↓</a></div>
    <p class="t-card">${audio}</p></div>
  </li>`;
}
