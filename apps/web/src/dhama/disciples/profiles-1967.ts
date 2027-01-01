import { words, news, chapter, type Profile, type Source } from "./profiles";

export function profiles1967(): Profile[] {
  // Источники проверены по опубликованным материалам ИСККОН.
  const yamuna = { ...news("iskcon-pioneer-and-award-winning-author-yamuna-devi-passes-away"), title: words("ISKCON News · Yamunā: obituary", "ISKCON News · Ямуна: сообщение об уходе", "इस्कॉन न्यूज़ · यमुना के तिरोभाव का समाचार", "ইসকন নিউজ · যমুনার তিরোভাব সংবাদ") };
  const syamasundara = news("new-book-chasing-rhinos-with-the-swami-by-shyamasundar-das");
  // Для даты ухода Ямуны дополнительная сверка года: https://iskconnews.org/yamuna-devi-bio-reveals-life-of-unalloyed-devotion/
  const next1967: Profile[] = [
    ["Gurudāsa", "1967-02", [["service", yamuna, words(
      "In August 1968 he travelled to London with five other disciples of Śrīla Prabhupāda to establish a centre there.",
      "В августе 1968 года он отправился в Лондон с пятью другими учениками Шрилы Прабхупады, чтобы открыть там центр.",
      "अगस्त 1968 में वे श्रील प्रभुपाद के पाँच अन्य शिष्यों के साथ केन्द्र खोलने के लिए लन्दन गए।",
      "১৯৬৮ সালের আগস্টে শ্রীল প্রভুপাদের আরও পাঁচজন শিষ্যের সঙ্গে কেন্দ্র খুলতে তিনি লন্ডনে যান।")]]],
    ["Mālatī", "1967-02", [["service", yamuna, words(
      "She was one of the six disciples who went to London in 1968. She later served on ISKCON’s Governing Body Commission.",
      "В 1968 году она была в числе шести учеников, отправившихся в Лондон. Позже вошла в Руководящий совет ИСККОН.",
      "वे 1968 में लन्दन जाने वाले छह शिष्यों में से एक थीं। बाद में उन्होंने इस्कॉन की शासी परिषद में सेवा की।",
      "১৯৬৮ সালে যে ছয়জন শিষ্য লন্ডন যান, তিনি তাঁদের অন্যতম। পরে তিনি ইসকনের পরিচালনা পর্ষদে সেবা করেন।")]]],
    ["Śyāmasundara", "1967-02", [
      ["service", syamasundara, words("He served as Śrīla Prabhupāda’s personal secretary.", "Он служил личным секретарём Шрилы Прабхупады.", "उन्होंने श्रील प्रभुपाद के निजी सचिव के रूप में सेवा की।", "তিনি শ্রীল প্রভুপাদের ব্যক্তিগত সচিব হিসেবে সেবা করেন।")],
      ["book", syamasundara, words("Chasing Rhinos with the Swami", "Chasing Rhinos with the Swami", "Chasing Rhinos with the Swami", "Chasing Rhinos with the Swami")],
    ]],
    ["Yamunā", "1967-02", [
      ["departure", yamuna, words("Melbourne Beach, Florida", "Мелборн-Бич, Флорида", "मेलबर्न बीच, फ़्लोरिडा", "মেলবোর্ন বিচ, ফ্লোরিডা"), "2011-12-20"],
      ["service", yamuna, words("She helped open the San Francisco temple and led kīrtanas in India while travelling with Śrīla Prabhupāda.", "Она помогла открыть храм в Сан-Франциско и вела киртаны во время поездок по Индии со Шрилой Прабхупадой.", "उन्होंने सैन फ़्रांसिस्को में मन्दिर खोलने में सहयोग दिया और श्रील प्रभुपाद के साथ भारत यात्रा के दौरान कीर्तन का नेतृत्व किया।", "তিনি সান ফ্রান্সিসকোতে মন্দির খুলতে সাহায্য করেন এবং শ্রীল প্রভুপাদের সঙ্গে ভারত ভ্রমণের সময় কীর্তন পরিচালনা করেন।")],
      ["book", yamuna, words("Lord Krishna’s Cuisine: The Art of Indian Vegetarian Cooking", "Lord Krishna’s Cuisine: The Art of Indian Vegetarian Cooking", "Lord Krishna’s Cuisine: The Art of Indian Vegetarian Cooking", "Lord Krishna’s Cuisine: The Art of Indian Vegetarian Cooking")],
    ]],
  ];
  const laterChapter = (n: number): Source => ({ ...chapter(n), url: "https://vedabase.io/en/library/spl/2/" + n + "/" });
  const la = words("Together, Dayānanda and Nandarāṇī found premises for a temple in Los Angeles.", "Даянанда и Нандарани вместе нашли помещение для храма в Лос-Анджелесе.", "दयानन्द और नन्दराणी ने मिलकर लॉस एंजिलिस में मन्दिर के लिए जगह ढूँढ़ी।", "দয়ানন্দ ও নন্দরাণী মিলে লস অ্যাঞ্জেলেসে মন্দিরের জন্য জায়গা খুঁজে পান।");
  next1967.push(
    ["Gaurasundara", "1967-02", [["service", laterChapter(61), words(
      "He went to Hawaii at Śrīla Prabhupāda’s request to open a centre there.",
      "По просьбе Шрилы Прабхупады он отправился на Гавайи, чтобы открыть там центр.",
      "श्रील प्रभुपाद के कहने पर वे केन्द्र खोलने के लिए हवाई गए।",
      "শ্রীল প্রভুপাদের অনুরোধে তিনি কেন্দ্র খুলতে হাওয়াই যান।")]]],
    ["Govindā", "1967-02", [["service", laterChapter(61), words(
      "She served as Śrīla Prabhupāda’s secretary in Los Angeles.", "В Лос-Анджелесе она служила секретарём Шрилы Прабхупады.", "लॉस एंजिलिस में उन्होंने श्रील प्रभुपाद के सचिव के रूप में सेवा की।", "লস অ্যাঞ্জেলেসে তিনি শ্রীল প্রভুপাদের সচিব হিসেবে সেবা করেন।")]]],
    ["Subala", "1967-02", [["service", laterChapter(57), words(
      "He opened a temple in Santa Fe.", "Он открыл храм в Санта-Фе.", "उन्होंने सांता फ़े में मन्दिर खोला।", "তিনি সান্তা ফেতে মন্দির খোলেন।")]]],
    ["Upendra", "1967-02", [["service", laterChapter(61), words(
      "He cooked for Śrīla Prabhupāda in Los Angeles.", "В Лос-Анджелесе он готовил для Шрилы Прабхупады.", "लॉस एंजिलिस में वे श्रील प्रभुपाद के लिए भोजन बनाते थे।", "লস অ্যাঞ্জেলেসে তিনি শ্রীল প্রভুপাদের জন্য রান্না করতেন।")]]],
    ["Dayānanda", "1967-03", [["service", laterChapter(57), la]]],
    ["Nandarāṇī", "1967-03", [["service", laterChapter(57), la]]],
    ["Pradyumna", "1967-04", [["service", {
      title: words("Śrīla Prabhupāda’s letter to Pradyumna", "Письмо Шрилы Прабхупады Прадьюмне", "प्रद्युम्न को श्रील प्रभुपाद का पत्र", "প্রদ্যুম্নকে শ্রীল প্রভুপাদের চিঠি"),
      url: "https://vedabase.io/en/library/letters/letter-to-pradyumna-36/",
    }, words("He edited Sanskrit texts for Śrīla Prabhupāda’s books.", "Он редактировал санскритские тексты для книг Шрилы Прабхупады.", "उन्होंने श्रील प्रभुपाद की पुस्तकों के लिए संस्कृत पाठ का सम्पादन किया।", "তিনি শ্রীল প্রভুপাদের গ্রন্থের সংস্কৃত পাঠ সম্পাদনা করতেন।")]]],
  );
  const yamunaMemorial = { ...news("remembering-yamuna-devi-dasi"), title: words("ISKCON News · Remembering Yamunā", "ISKCON News · Памяти Ямуны", "इस्कॉन न्यूज़ · यमुना की स्मृति", "ইসকন নিউজ · যমুনার স্মরণে") };
  next1967.find(p => p[0] === "Yamunā")![2].unshift(["birth", yamunaMemorial, words("May 19, 1942", "19 мая 1942 года", "19 मई 1942", "১৯ মে ১৯৪২")]);
  next1967.push(
    ["Aniruddha", "1967-07", [["service", laterChapter(57), words(
      "He was among the first members of the Los Angeles temple and helped arrange Śrīla Prabhupāda’s stay there.",
      "Он был среди первых преданных лос-анджелесского храма и помогал устраивать пребывание Шрилы Прабхупады.",
      "वे लॉस एंजिलिस मन्दिर के शुरुआती भक्तों में थे और श्रील प्रभुपाद के वहाँ ठहरने की व्यवस्था में सहयोग दिया।",
      "তিনি লস অ্যাঞ্জেলেস মন্দিরের প্রথম দিকের ভক্তদের একজন ছিলেন এবং সেখানে শ্রীল প্রভুপাদের থাকার ব্যবস্থা করতে সাহায্য করেছিলেন।")]]],
    ["Uddhava", "1967-02", [["service", {
      title: words("Śrīla Prabhupāda’s letter to Uddhava", "Письмо Шрилы Прабхупады Уддхаве", "उद्धव को श्रील प्रभुपाद का पत्र", "উদ্ধবকে শ্রীল প্রভুপাদের চিঠি"),
      url: "https://vedabase.io/en/library/letters/letter-to-uddhava-4/",
    }, words("In 1968 he took up photographic work for the printing press, as acknowledged by Śrīla Prabhupāda.", "В 1968 году он взялся за фотографические работы для типографии, о чём писал Шрила Прабхупада.", "1968 में उन्होंने छापाखाने के लिए फ़ोटोग्राफ़ी का काम सँभाला, जैसा कि श्रील प्रभुपाद ने पत्र में लिखा।", "১৯৬৮ সালে তিনি ছাপাখানার ফটোগ্রাফির কাজ হাতে নেন, শ্রীল প্রভুপাদ চিঠিতে সেই কথা উল্লেখ করেন।")]]],
  );
  return next1967;
}
