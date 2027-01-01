import { words, news, chapter, type Profile, type Source } from "./profiles";

export function profiles1968(): Profile[] {
  const jayapataka: Source = { title: words("Jayapatākā Swami’s official biography", "Официальная биография Джаяпатаки Свами", "जयपताका स्वामी की आधिकारिक जीवनी", "জয়পতাকা স্বামীর প্রামাণ্য জীবনী"), url: "https://www.jayapatakaswami.com/biography/" };
  const tamal: Source = { ...chapter(38), url: "https://vedabase.io/en/library/spl/2/38/" };
  const jayananda = { ...news("jayananda-thakura-iskcons-first-saint"), title: words("ISKCON News · Remembering Jayānanda", "ISKCON News · Памяти Джаянанды", "इस्कॉन न्यूज़ · जयानन्द की स्मृति", "ইসকন নিউজ · জয়ানন্দের স্মরণে") };
  const silavati = news("remembering-silavati-devi-dasi");
  const sivananda: Source = { ...chapter(62), url: "https://vedabase.io/en/library/spl/2/62/" };
  return [
    ["Baradraja", "1968-05", [["service", { ...chapter(42), url: "https://vedabase.io/en/library/spl/2/42/" }, words("He learned the art of making devotional figures.", "Он обучался искусству изготовления фигур для духовных композиций.", "उन्होंने भक्ति की मूर्तियाँ बनाने की कला सीखी।", "তিনি ভক্তিমূলক মূর্তি তৈরির শিল্প শিখেছিলেন।")]]],

    ["Śīlavatī", "1968", [
      ["birth", silavati, words("Oakland, California, USA", "Окленд, Калифорния, США", "ओकलैंड, कैलिफ़ोर्निया, अमेरिका", "ওকল্যান্ড, ক্যালিফোর্নিয়া, যুক্তরাষ্ট্র"), "1931-12-17"],
      ["departure", silavati, words("Wheeling, West Virginia, USA", "Уилинг, Западная Виргиния, США", "व्हीलिंग, वेस्ट वर्जीनिया, अमेरिका", "হুইলিং, ওয়েস্ট ভার্জিনিয়া, যুক্তরাষ্ট্র"), "2024-04-26"],
      ["service", silavati, words("Śrīla Prabhupāda personally trained her in Deity worship. She compiled an early guide used in temples around the world.", "Шрила Прабхупада лично обучал её поклонению Божествам. Она составила первое руководство по поклонению, которым пользовались храмы по всему миру.", "श्रील प्रभुपाद ने उन्हें व्यक्तिगत रूप से अर्चाविग्रह की पूजा सिखाई। उन्होंने पूजा की एक प्रारम्भिक पुस्तिका तैयार की, जिसका उपयोग दुनिया भर के मन्दिरों में होता था।", "শ্রীল প্রভুপাদ স্বয়ং তাঁকে বিগ্রহসেবা শেখান। পূজার প্রথম দিকের যে নির্দেশিকা তিনি তৈরি করেন, তা বিশ্বের নানা মন্দিরে ব্যবহৃত হত।")],
    ]],
    ["Śivānanda", "1968-06", [["service", sivananda, words("He opened an early ISKCON temple in Germany.", "Он открыл один из первых храмов ИСККОН в Германии.", "उन्होंने जर्मनी में इस्कॉन का एक प्रारम्भिक मन्दिर खोला।", "তিনি জার্মানিতে ইসকনের প্রথম দিকের একটি মন্দির খোলেন।")]]],

    ["Jayānanda", "1967", [
      ["departure", jayananda, words("May 1, 1977", "1 мая 1977 года", "1 मई 1977", "১ মে ১৯৭৭")],
      ["service", { ...news("bn/honoring-his-grace-jayananda-dass-life-of-service"), title: words("ISKCON News · Jayānanda’s service", "ISKCON News · Служение Джаянанды", "इस्कॉन न्यूज़ · जयानन्द की सेवा", "ইসকন নিউজ · জয়ানন্দের সেবা") }, words(
        "He helped establish Ratha-yātrā festivals in San Francisco, New York and Los Angeles.",
        "Он сыграл важную роль в организации Ратха-ятр в Сан-Франциско, Нью-Йорке и Лос-Анджелесе.",
        "सैन फ़्रांसिस्को, न्यूयॉर्क और लॉस एंजिलिस में रथयात्रा उत्सव आरम्भ करने में उनकी महत्वपूर्ण भूमिका थी।",
        "সান ফ্রান্সিসকো, নিউ ইয়র্ক এবং লস অ্যাঞ্জেলেসে রথযাত্রা উৎসব গড়ে তোলার কাজে তাঁর গুরুত্বপূর্ণ ভূমিকা ছিল।")],
    ]],
    ["Jayapatākā", "1968-07-24", [
      ["birth", jayapataka, words("Milwaukee, Wisconsin, USA", "Милуоки, Висконсин, США", "मिलवॉकी, विस्कॉन्सिन, अमेरिका", "মিলওয়াকি, উইসকনসিন, যুক্তরাষ্ট্র"), "1949-04-09"],
      ["service", jayapataka, words(
        "Śrīla Prabhupāda sent him to Māyāpur. He oversaw construction of the early ISKCON buildings there.",
        "Шрила Прабхупада направил его в Майяпур. Там он руководил строительством первых зданий ИСККОН.",
        "श्रील प्रभुपाद ने उन्हें मायापुर भेजा। वहाँ उन्होंने इस्कॉन के आरम्भिक भवनों के निर्माण की देखरेख की।",
        "শ্রীল প্রভুপাদ তাঁকে মায়াপুরে পাঠান। সেখানে তিনি ইসকনের প্রথম দিকের ভবনগুলির নির্মাণকাজের তত্ত্বাবধান করেন।")],
    ]],
    ["Jayādvaita", "1968-04-28", [
      ["service", { ...news("richard-l-thompson-lecture-series-inaugural-event-2"), title: words("ISKCON News · Richard Thompson lecture", "ISKCON News · Лекция о Ричарде Томпсоне", "इस्कॉन न्यूज़ · रिचर्ड थॉम्पसन व्याख्यान", "ইসকন নিউজ · রিচার্ড থম্পসন বক্তৃতা") }, words(
        "He edited nearly all the books published during Śrīla Prabhupāda’s lifetime.",
        "Он участвовал в редактуре почти всех книг, вышедших при жизни Шрилы Прабхупады.",
        "श्रील प्रभुपाद के जीवनकाल में प्रकाशित उनकी लगभग सभी पुस्तकों के सम्पादन में उन्होंने सहयोग दिया।",
        "শ্রীল প্রভুপাদের জীবদ্দশায় প্রকাশিত তাঁর প্রায় সব গ্রন্থ সম্পাদনার কাজে তিনি অংশ নিয়েছিলেন।")],
      ["book", { ...news("new-book-vanity-karma-explores-the-meaning-of-life"), title: words("ISKCON News · Vanity Karma", "ISKCON News · Книга Vanity Karma", "इस्कॉन न्यूज़ · Vanity Karma", "ইসকন নিউজ · Vanity Karma") }, words("Vanity Karma", "Vanity Karma", "Vanity Karma", "Vanity Karma")],
    ]],
    ["Tamāla Kṛṣṇa", "1968-04", [
      ["service", tamal, words("He served as GBC secretary for India.", "Он служил секретарём Руководящего совета ИСККОН по Индии.", "उन्होंने भारत के लिए इस्कॉन की शासी परिषद के सचिव के रूप में सेवा की।", "তিনি ভারতে ইসকনের পরিচালনা পর্ষদের সচিব হিসেবে সেবা করেন।")],
    ]],
    ["Bhūrijana", "1968-06", [["book", news("bn/the-art-of-teaching-is-available-as-e-book"), words("The Art of Teaching", "The Art of Teaching", "The Art of Teaching", "The Art of Teaching")]]],
    ["Viṣṇujana", "1968-03-24", [["service", news("hi/grand-vedic-style-temple-to-open-in-houston-texas"), words(
      "He was one of the pioneers of ISKCON in Houston in 1972.",
      "В 1972 году он был одним из основателей общины ИСККОН в Хьюстоне.",
      "1972 में वे ह्यूस्टन में इस्कॉन की स्थापना करने वाले आरम्भिक भक्तों में थे।",
      "১৯৭২ সালে হিউস্টনে ইসকন প্রতিষ্ঠার প্রথম দিকের ভক্তদের একজন ছিলেন তিনি।")]]],
  ];
}
