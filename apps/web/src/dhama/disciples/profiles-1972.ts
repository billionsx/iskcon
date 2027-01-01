import { words, news, type Profile, type Source } from "./profiles";

const newsArticle = (slug: string, en: string, ru: string, hi: string, bn: string): Source => ({
  ...news(slug),
  title: words("ISKCON News · " + en, "ISKCON News · " + ru, "इस्कॉन न्यूज़ · " + hi, "ইসকন নিউজ · " + bn),
});
export function profiles1972(): Profile[] {
  const hari = newsArticle("hari-sauri-retires-bhaktivedanta-research-centre-continues", "Hariśauri: research centre", "Хари Шаури: исследовательский центр", "हरिशौरि: अनुसन्धान केन्द्र", "হরিশৌরি: গবেষণা কেন্দ্র");
  const ananta = newsArticle("ananta-shanti-das-prabhupadas-first-russian-disciple-passes-away", "Remembering Ananta Śānti", "Памяти Ананта Шанти", "अनन्त शान्ति की स्मृति", "অনন্ত শান্তির স্মরণে");
  return [
    ["Kṛṣṇakṣetra", "1972-07", [["book", newsArticle("book-review-krishnas-wonderful-form-a-guide-for-the-perplexed-by-krishna-kshetra-swami", "Kṛṣṇakṣetra: book review", "Кришнакшетра: рецензия на книгу", "कृष्णक्षेत्र: पुस्तक समीक्षा", "কৃষ্ণক্ষেত্র: গ্রন্থ পর্যালোচনা"), words("Krishna’s Wonderful Form: A Guide for the Perplexed", "Krishna’s Wonderful Form: A Guide for the Perplexed", "Krishna’s Wonderful Form: A Guide for the Perplexed", "Krishna’s Wonderful Form: A Guide for the Perplexed")]]],

    ["Hariśauri", "1972-04-09", [
      ["service", hari, words("He served as Śrīla Prabhupāda’s personal attendant and helped develop the Bhaktivedanta Research Centre from its establishment in 2009.", "Он служил личным помощником Шрилы Прабхупады и с момента основания Исследовательского центра Бхактиведанты в 2009 году участвовал в его развитии.", "उन्होंने श्रील प्रभुपाद के निजी सेवक के रूप में सेवा की और 2009 में भक्तिवेदान्त अनुसन्धान केन्द्र की स्थापना के समय से उसके विकास में सहयोग दिया।", "তিনি শ্রীল প্রভুপাদের ব্যক্তিগত সেবক হিসেবে সেবা করেন এবং ২০০৯ সালে ভক্তিবেদান্ত গবেষণা কেন্দ্র প্রতিষ্ঠার সময় থেকেই তার উন্নয়নে সাহায্য করেন।")],
      ["book", hari, words("Transcendental Diary", "Transcendental Diary", "Transcendental Diary", "Transcendental Diary")],
    ]],
    ["Ananta Śānti", "1972", [
      ["departure", ananta, words("June 3, 2013", "3 июня 2013 года", "3 जून 2013", "৩ জুন ২০১৩")],
      ["service", ananta, words("Śrīla Prabhupāda’s first Russian disciple, he met his spiritual master in Moscow in June 1971.", "Первый русский ученик Шрилы Прабхупады. Он встретил духовного учителя в Москве в июне 1971 года.", "श्रील प्रभुपाद के पहले रूसी शिष्य ने जून 1971 में मॉस्को में अपने आध्यात्मिक गुरु से भेंट की।", "শ্রীল প্রভুপাদের প্রথম রুশ শিষ্য ১৯৭১ সালের জুন মাসে মস্কোতে তাঁর আধ্যাত্মিক গুরুর সঙ্গে সাক্ষাৎ করেন।")],
    ]],
  ];
}
