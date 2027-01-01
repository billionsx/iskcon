import { words, news, type Profile, type Source } from "./profiles";

export function profiles1977(): Profile[] {
  const may: Source = { title: words("ISKCON Māyāpur · Bhakti Cāru Swami", "ИСККОН Майяпур · Бхакти Чару Свами", "इस्कॉन मायापुर · भक्ति चारु स्वामी", "ইসকন মায়াপুর · ভক্তি চারু স্বামী"), url: "https://srimayapurdhama.com/iskconmayapur-vaishnavasamadhis/hhbhakticharuswami/" };
  const obituary: Source = {...news("beloved-iskcon-guru-and-gbc-member-bhakti-charu-swami-passes-away"), title: words("ISKCON News · Remembering Bhakti Cāru", "ISKCON News · Памяти Бхакти Чару", "इस्कॉन न्यूज़ · भक्ति चारु की स्मृति", "ইসকন নিউজ · ভক্তি চারুর স্মরণে")};
  return [
    ["Kṣīracora Gopīnātha", "1977-03", [
      ["birth", may, words("Bengal", "Бенгалия", "बंगाल", "বঙ্গ"), "1945-09-17"],
      ["departure", may, words("DeLand, Florida, USA", "Делэнд, Флорида, США", "डीलैंड, फ़्लोरिडा, अमेरिका", "ডিল্যান্ড, ফ্লোরিডা, যুক্তরাষ্ট্র"), "2020-07-04"],
      ["service", obituary, words("At Śrīla Prabhupāda’s request he translated his books into Bengali and completed over fifty volumes of major Vaiṣṇava works.", "По поручению Шрилы Прабхупады он переводил его книги на бенгальский язык, подготовив более пятидесяти томов основных вайшнавских трудов.", "श्रील प्रभुपाद के अनुरोध पर उन्होंने उनकी पुस्तकों का बंगाली में अनुवाद किया और प्रमुख वैष्णव ग्रन्थों के पचास से अधिक खण्ड तैयार किए।", "শ্রীল প্রভুপাদের অনুরোধে তিনি তাঁর গ্রন্থগুলি বাংলায় অনুবাদ করেন এবং প্রধান বৈষ্ণব গ্রন্থের পঞ্চাশটির বেশি খণ্ড সম্পন্ন করেন।")],
    ]],
  ];
}
