import { words, news, type Profile, type Source } from "./profiles";
const gbc = (slug: string, en: string, ru: string, hi: string, bn: string): Source => ({
  title: words("ISKCON GBC · " + en, "ИСККОН GBC · " + ru, "इस्कॉन जीबीसी · " + hi, "ইসকন জিবিসি · " + bn),
  url: "https://gbc.iskcon.org/" + slug + "/",
});
export function profiles1973to1975(): Profile[] {
  const rad = gbc("radhanath-swami","Rādhānātha Swami","Радханатх Свами","राधानाथ स्वामी","রাধানাথ স্বামী");
  const siv = gbc("sivarama-swami","Śivarāma Swami","Шиварама Свами","शिवराम स्वामी","শিবরাম স্বামী");
  const marga = gbc("bhakti-marga-swami","Bhaktimārga Swami","Бхактимарга Свами","भक्तिमार्ग स्वामी","ভক্তিমার্গ স্বামী");
  const gour: Source = { title: words("Gopal Jiu Publications · Gaura Govinda Swami", "Gopal Jiu Publications · Гоур Говинда Свами", "गोपाल जीउ प्रकाशन · गौर गोविन्द स्वामी", "গোপাল জিউ প্রকাশন · গৌর গোবিন্দ স্বামী"), url: "https://gopaljiu.org/gour-govinda-swami-maharaj/" };
  const nir = gbc("nirajnana-swami","Nirañjana Swami","Ниранджана Свами","निरञ्जन स्वामी","নিরঞ্জন স্বামী");
  const gopi: Source = { ...news("sanskrit-scholar-gopiparanadhana-dasa-passes-away"), title: words("ISKCON News · Remembering Gopīparāṇadhana", "ISKCON News · Памяти Гопипранадханы", "इस्कॉन न्यूज़ · गोपीप्राणधन की स्मृति", "ইসকন নিউজ · গোপীপ্রাণধনের স্মরণে") };
  return [
    ["Nirañjana", "1974-05", [["service", nir, words("He served as president of the Boston temple from 1979 to 1983 and helped develop ISKCON communities in Eastern Europe.", "В 1979–1983 годах он служил президентом бостонского храма и участвовал в развитии общин ИСККОН в Восточной Европе.", "1979 से 1983 तक उन्होंने बोस्टन मन्दिर के अध्यक्ष के रूप में सेवा की और पूर्वी यूरोप में इस्कॉन के केन्द्रों के विकास में सहयोग दिया।", "1979 থেকে 1983 সাল পর্যন্ত তিনি বোস্টন মন্দিরের অধ্যক্ষ হিসেবে সেবা করেন এবং পূর্ব ইউরোপে ইসকনের কেন্দ্রগুলির উন্নয়নে সাহায্য করেন।")]]],
    ["Gopīparāṇadhana", "1973-08", [
      ["birth", gopi, words("1950 · New York, USA", "1950 год · Нью-Йорк, США", "1950 · न्यूयॉर्क, अमेरिका", "1950 · নিউ ইয়র্ক, যুক্তরাষ্ট্র")],
      ["departure", gopi, words("Govardhana, India", "Говардхан, Индия", "गोवर्धन, भारत", "গোবর্ধন, ভারত"), "2011-09-15"],
      ["service", gopi, words("He helped complete the translation and editing of Śrīmad-Bhāgavatam and trained Sanskrit translators at the Śrīmad-Bhāgavata Vidyāpīṭham.", "Он участвовал в завершении перевода и редактирования «Шримад-Бхагаватам» и обучал переводчиков с санскрита в Шримад-Бхагавата Видьяпитхаме.", "उन्होंने श्रीमद्भागवतम् का अनुवाद और सम्पादन पूरा करने में सहयोग दिया और श्रीमद्भागवत विद्यापीठ में संस्कृत अनुवादकों को प्रशिक्षण दिया।", "তিনি শ্রীমদ্ভাগবতমের অনুবাদ ও সম্পাদনা সম্পূর্ণ করতে সাহায্য করেন এবং শ্রীমদ্ভাগবত বিদ্যাপীঠে সংস্কৃত অনুবাদকদের প্রশিক্ষণ দেন।")],
    ]],

    ["Gauragovinda", "1974-10", [
      ["birth", gour, words("Jagannathpur, Odisha, India", "Джаганнатхпур, Одиша, Индия", "जगन्नाथपुर, ओडिशा, भारत", "জগন্নাথপুর, ওড়িশা, ভারত"), "1929-09-02"],
      ["departure", gour, words("Māyāpur, India", "Майяпур, Индия", "मायापुर, भारत", "মায়াপুর, ভারত"), "1996-02-09"],
      ["service", gour, words("On Śrīla Prabhupāda’s instruction he opened a centre in Bhubaneswar and translated devotional literature.", "По указанию Шрилы Прабхупады он открыл центр в Бхубанешваре и переводил духовную литературу.", "श्रील प्रभुपाद के निर्देश पर उन्होंने भुवनेश्वर में केन्द्र खोला और भक्तिमय साहित्य का अनुवाद किया।", "শ্রীল প্রভুপাদের নির্দেশে তিনি ভুবনেশ্বরে কেন্দ্র খোলেন এবং ভক্তিমূলক গ্রন্থ অনুবাদ করেন।")],
    ]],

    ["Rādhānātha", "1973-02", [
      ["birth", {title:words("Rādhānātha Swami: biography", "Радханатх Свами: биография", "राधानाथ स्वामी: जीवनी", "রাধানাথ স্বামী: জীবনী"),url:"https://www.radhanathswami.com/about-radhanath-swami/"},words("1950 · Chicago, USA", "1950 год · Чикаго, США", "1950 · शिकागो, अमेरिका", "1950 · শিকাগো, যুক্তরাষ্ট্র")],
      ["service", rad, words("He helped develop the Chowpatty temple community in Mumbai and supported projects providing meals for schoolchildren.", "Он участвовал в развитии общины храма Чоупатти в Мумбаи и поддерживал проекты питания школьников.", "उन्होंने मुम्बई के चौपाटी मन्दिर की भक्त-समाज के विकास और स्कूली बच्चों के भोजन की योजनाओं में सहयोग दिया।", "তিনি মুম্বাইয়ের চৌপাট্টি মন্দিরের ভক্তসমাজ গড়ে তোলার কাজে এবং স্কুলের শিশুদের খাবার দেওয়ার প্রকল্পে সাহায্য করেন।")],
      ["book", rad, words("The Journey Home: Autobiography of an American Swami", "The Journey Home: Autobiography of an American Swami", "The Journey Home: Autobiography of an American Swami", "The Journey Home: Autobiography of an American Swami")],
    ]],
    ["Śivarāma", "1973-09", [
      ["birth", siv, words("1949 · Budapest, Hungary", "1949 год · Будапешт, Венгрия", "1949 · बुडापेस्ट, हंगरी", "1949 · বুদাপেস্ট, হাঙ্গেরি")],
      ["service", siv, words("He helped organise the translation of Śrīla Prabhupāda’s books into Hungarian and develop ISKCON in Hungary.", "Он организовывал перевод книг Шрилы Прабхупады на венгерский язык и развитие ИСККОН в Венгрии.", "उन्होंने श्रील प्रभुपाद की पुस्तकों का हंगेरियाई अनुवाद और हंगरी में इस्कॉन के विकास की व्यवस्था की।", "তিনি শ্রীল প্রভুপাদের গ্রন্থ হাঙ্গেরীয় ভাষায় অনুবাদ ও হাঙ্গেরিতে ইসকনের উন্নয়নের কাজে নেতৃত্ব দেন।")],
    ]],
    ["Bhaktimārga", "1973-09", [
      ["birth", marga, words("October 5, 1952", "5 октября 1952 года", "5 अक्टूबर 1952", "5 অক্টোবর 1952")],
      ["service", marga, words("He served as Toronto temple president, directed devotional theatre, and crossed Canada on foot four times.", "Он служил президентом храма в Торонто, ставил духовные спектакли и четырежды пересёк Канаду пешком.", "उन्होंने टोरंटो मन्दिर के अध्यक्ष के रूप में सेवा की, भक्तिमय नाटकों का निर्देशन किया और चार बार पैदल कनाडा पार किया।", "তিনি টরন্টো মন্দিরের অধ্যক্ষ হিসেবে সেবা করেন, ভক্তিমূলক নাটক পরিচালনা করেন এবং চারবার পায়ে হেঁটে কানাডা অতিক্রম করেন।")],
    ]],
  ];
}
