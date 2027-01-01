import { words, news, chapter, type Profile, type Source } from "./profiles";

export function profiles1969to1971(): Profile[] {
  const bala = news("balabhadra-das-a-lifetime-of-loving-and-protecting-cows");
  const gopal = news("hi/hh-gopal-krishna-goswami-has-departed-this-world");
  const giri = news("hi/ill-build-you-a-temple-the-juhu-story-giriraj-swamis-book-launched");
  const visakha = news("significant-milestone-reached-in-historic-prabhupada-film-restoration-project");
  const prahlad = news("bn/new-book-shares-srila-prabhupadas-instructions-on-health");
  const kavi: Source = { title: words("ISKCON GBC: Kavichandra Swami", "ИСККОН GBC: Кавичандра Свами", "इस्कॉन जीबीसी: कविचन्द्र स्वामी", "ইসকন জিবিসি: কবিচন্দ্র স্বামী"), url: "https://gbc.iskcon.org/kavichandra-swami/" };
  const trib = news("tribhuvanatha-das-remembrance-festival-celebrates-legendary-preacher");
  const badri = news("gbc-executive-committee-shares-statement-on-the-sudden-passing-of-hh-badrinarayan-swami");
  const indr: Source = { title: words("ISKCON GBC: Indradyumna Swami", "ИСККОН GBC: Индрадьюмна Свами", "इस्कॉन जीबीसी: इन्द्रद्युम्न स्वामी", "ইসকন জিবিসি: ইন্দ্রদ্যুম্ন স্বামী"), url: "https://gbc.iskcon.org/indradyumna-swami/" };
  return [
    ["Jananivāsa", "1971-10", [["service", news("hi/classes-underway-at-mayapurs-deity-worship-academy"), words("He served for many years as a priest of the Rādhā-Mādhava Deities in Māyāpur and trained others in Deity worship.", "Он много лет служил пуджари Божеств Радхи-Мадхавы в Маяпуре и обучал преданных поклонению Божествам.", "उन्होंने मायापुर में राधा-माधव के अर्चाविग्रहों के पुजारी के रूप में वर्षों तक सेवा की और भक्तों को अर्चन सिखाया।", "তিনি বহু বছর মায়াপুরে রাধা-মাধবের বিগ্রহের পূজারি হিসেবে সেবা করেন এবং ভক্তদের বিগ্রহসেবা শেখান।")]]],

    ["Indradyumna", "1971-12", [
      ["birth", indr, words("1949 · Palo Alto, California, USA", "1949 год · Пало-Альто, Калифорния, США", "1949 · पालो ऑल्टो, कैलिफ़ोर्निया, अमेरिका", "1949 · পালো অল্টো, ক্যালিফোর্নিয়া, যুক্তরাষ্ট্র")],
      ["service", indr, words("From 1990 he organised the Festival of India tours in Poland.", "С 1990 года он организовывал фестивальные туры «Festival of India» в Польше.", "1990 से उन्होंने पोलैंड में भारत महोत्सव यात्राओं का आयोजन किया।", "1990 সাল থেকে তিনি পোল্যান্ডে ভারত উৎসবের সফরগুলির আয়োজন করেন।")],
    ]],

    ["Yaduvara", "1971-10", [["service", visakha, words("Together with Viśākhā Dāsī he worked to preserve and restore Śrīla Prabhupāda’s photographic and filmed history.", "Вместе с Вишакхой даси он занимался сохранением и реставрацией исторических фото- и киносъёмок Шрилы Прабхупады.", "विशाखा दासी के साथ उन्होंने श्रील प्रभुपाद की ऐतिहासिक तस्वीरों और फ़िल्मों के संरक्षण और पुनर्स्थापन में सहयोग दिया।", "বিশাখা দাসীর সঙ্গে তিনি শ্রীল প্রভুপাদের ঐতিহাসিক ছবি ও চলচ্চিত্র সংরক্ষণ এবং পুনরুদ্ধারের কাজ করেন।")]]],

    ["Badrīnārāyaṇa", "1971-04", [
      ["birth", badri, words("1952", "1952 год", "1952", "1952")],
      ["departure", badri, words("Vṛndāvana, India", "Вриндаван, Индия", "वृन्दावन, भारत", "বৃন্দাবন, ভারত"), "2026-02-26"],
      ["service", badri, words("He served as president of the ISKCON temples in Ann Arbor and San Diego and helped establish ISKCON’s first Child Protection Office.", "Он служил президентом храмов ИСККОН в Анн-Арборе и Сан-Диего и участвовал в создании первого отдела защиты детей ИСККОН.", "उन्होंने ऐन आर्बर और सैन डिएगो के इस्कॉन मन्दिरों के अध्यक्ष के रूप में सेवा की और इस्कॉन के पहले बाल संरक्षण कार्यालय की स्थापना में सहयोग दिया।", "তিনি অ্যান আরবার ও সান দিয়েগোর ইসকন মন্দিরের অধ্যক্ষ হিসেবে সেবা করেন এবং ইসকনের প্রথম শিশু সুরক্ষা দপ্তর গঠনে সাহায্য করেন।")],
    ]],
    ["Bhānu", "1971-01", [["service", news("es/jiva-goswamis-gopala-champu-gets-new-translation"), words("He translated works of Śrīla Jīva Gosvāmī, including Gopāla-campū, from Sanskrit.", "Он переводил с санскрита труды Шрилы Дживы Госвами, в том числе «Гопала-чампу».", "उन्होंने श्रील जीव गोस्वामी की कृतियों का संस्कृत से अनुवाद किया, जिनमें गोपाल-चम्पू भी है।", "তিনি শ্রীল জীব গোস্বামীর গ্রন্থ সংস্কৃত থেকে অনুবাদ করেছেন, যার মধ্যে গোপাল-চম্পূ রয়েছে।")]]],
    ["Jagattāriṇī", "1971", [["service", news("pm-modi-honors-jagattarini-dasi-on-radio-broadcast"), words("She taught at the Bhaktivedanta Gurukula in Vṛndāvana and established a devotional art gallery near Perth.", "Она преподавала в гурукуле Бхактиведанты во Вриндаване и создала галерею духовного искусства близ Перта.", "उन्होंने वृन्दावन के भक्तिवेदान्त गुरुकुल में अध्यापन किया और पर्थ के पास भक्तिमय कला की दीर्घा स्थापित की।", "তিনি বৃন্দাবনের ভক্তিবেদান্ত গুরুকুলে শিক্ষকতা করেন এবং পার্থের কাছে ভক্তিমূলক শিল্পের একটি প্রদর্শশালা প্রতিষ্ঠা করেন।")]]],

    ["Tribhuvananātha", "1970-06", [
      ["birth", trib, words("Longford, Ireland", "Лонгфорд, Ирландия", "लॉन्गफ़र्ड, आयरलैंड", "লংফোর্ড, আয়ারল্যান্ড"), "1952-11-27"],
      ["departure", trib, words("October 16, 2001", "16 октября 2001 года", "16 अक्टूबर 2001", "16 অক্টোবর 2001")],
      ["service", trib, words("He established the Edinburgh temple and organised festivals throughout Britain.", "Он основал храм в Эдинбурге и организовывал фестивали по всей Великобритании.", "उन्होंने एडिनबरा में मन्दिर स्थापित किया और पूरे ब्रिटेन में उत्सवों का आयोजन किया।", "তিনি এডিনবরায় মন্দির প্রতিষ্ঠা করেন এবং সমগ্র ব্রিটেনে উৎসবের আয়োজন করেন।")],
    ]],
    ["Mondakini", "1970-01", [["service", news("bn/moscow-devotees-celebrate-40th-anniversary-of-prabhupadas-visit"), words("In the 1970s she travelled from France to Moscow to help Ananta Śānti share Kṛṣṇa consciousness.", "В 1970-е годы она приезжала из Франции в Москву, где помогала Ананта Шанти распространять сознание Кришны.", "1970 के दशक में वे अनन्त शान्ति के साथ कृष्णभावनामृत के प्रचार में सहयोग करने के लिए फ़्रांस से मॉस्को गईं।", "1970-এর দশকে তিনি অনন্ত শান্তিকে কৃষ্ণভাবনামৃত প্রচারে সাহায্য করার জন্য ফ্রান্স থেকে মস্কো যান।")]]],
    ["Amogha", "1970-05", [["service", news("iskcon-perth-celebrates-50th-anniversary-of-srila-prabhupadas-historic-visit"), words("He cooked for Śrīla Prabhupāda and later shared memories of this service with devotees in Perth.", "Он готовил для Шрилы Прабхупады и позднее делился воспоминаниями об этом служении с преданными в Перте.", "उन्होंने श्रील प्रभुपाद के लिए भोजन बनाया और बाद में पर्थ के भक्तों के साथ इस सेवा की स्मृतियाँ बाँटीं।", "তিনি শ্রীল প্রভুপাদের জন্য রান্না করতেন এবং পরে পার্থের ভক্তদের সঙ্গে সেই সেবার স্মৃতি ভাগ করে নেন।")]]],

    ["Nanda-kumāra", "1969-07", [["service", { ...chapter(40), url: "https://vedabase.io/en/library/spl/2/40/" }, words("He accompanied Śrīla Prabhupāda on his travels and cooked for him.", "Он сопровождал Шрилу Прабхупаду в поездках и готовил для него.", "वे श्रील प्रभुपाद के साथ यात्रा करते और उनके लिए भोजन बनाते थे।", "তিনি শ্রীল প্রভুপাদের সঙ্গে ভ্রমণ করতেন এবং তাঁর জন্য রান্না করতেন।")]]],
    ["Dhanañjaya", "1969-09", [["service", news("iskcon-uk-hit-hard-by-covid-19-uk-gbc-exhorts-devotees-to-comply-with-all-government-directives"), words("He was among the early devotees in Britain and founded the first ISKCON temple in Italy, in Rome.", "Он был среди первых преданных в Великобритании и основал первый храм ИСККОН в Италии, в Риме.", "वे ब्रिटेन में आरम्भिक भक्तों में से एक थे और उन्होंने इटली के रोम में देश का पहला इस्कॉन मन्दिर स्थापित किया।", "তিনি ব্রিটেনের প্রথম দিকের ভক্তদের অন্যতম ছিলেন এবং ইতালির রোমে সে দেশের প্রথম ইসকন মন্দির স্থাপন করেন।")]]],
    ["Yogeśvara", "1969", [["book", news("hi/new-prabhupada-biography-comes-for-iskcons-50th"), words("Swami in a Strange Land: How Krishna Came to the West", "Swami in a Strange Land: How Krishna Came to the West", "Swami in a Strange Land: How Krishna Came to the West", "Swami in a Strange Land: How Krishna Came to the West")]]],

    ["Kavicandra", "1971-06", [["service", kavi, words("From 1973 to 1977 he distributed Śrīla Prabhupāda’s books to libraries, universities and readers.", "С 1973 по 1977 год он распространял книги Шрилы Прабхупады в библиотеках, университетах и среди читателей.", "1973 से 1977 तक उन्होंने श्रील प्रभुपाद की पुस्तकों का पुस्तकालयों, विश्वविद्यालयों और पाठकों के बीच वितरण किया।", "1973 থেকে 1977 পর্যন্ত তিনি গ্রন্থাগার, বিশ্ববিদ্যালয় ও পাঠকদের মধ্যে শ্রীল প্রভুপাদের বই বিতরণ করেন।")]]],
    ["Svarūpa Dāmodara", "1971-06-30", [["service", news("hi/the-legacy-of-the-bhaktivedanta-institute-toward-fulfilling-srila-prabhupadas-vision"), words("At Śrīla Prabhupāda’s request he established the Bhaktivedanta Institute and served as its first director.", "По просьбе Шрилы Прабхупады он участвовал в создании Института Бхактиведанты и стал его первым директором.", "श्रील प्रभुपाद के अनुरोध पर उन्होंने भक्तिवेदान्त संस्थान की स्थापना में सहयोग दिया और उसके पहले निदेशक बने।", "শ্রীল প্রভুপাদের অনুরোধে তিনি ভক্তিবেদান্ত ইনস্টিটিউট প্রতিষ্ঠায় সাহায্য করেন এবং তার প্রথম পরিচালক হন।")]]],
    ["Tejīyas", "1970-05", [["service", {
      title: words("Śrīla Prabhupāda’s letter to Tejīyas", "Письмо Шрилы Прабхупады Теджиясу", "तेजीयस को श्रील प्रभुपाद का पत्र", "তেজীয়সকে শ্রীল প্রভুপাদের চিঠি"),
      url: "https://vedabase.io/en/library/letters/letter-to-tejiyas-4/",
    }, words("He organised preaching programmes and festivals in Delhi.", "Он организовывал проповеднические программы и фестивали в Дели.", "उन्होंने दिल्ली में प्रचार कार्यक्रमों और उत्सवों की व्यवस्था की।", "তিনি দিল্লিতে প্রচার কর্মসূচি ও উৎসবের আয়োজন করতেন।")]]],
    ["Jyotirmayī", "1970-01", [["service", {
      title: words("Śrīla Prabhupāda’s letter to Jyotirmayī", "Письмо Шрилы Прабхупады Джйотирмайи", "ज्योतिर्मयी को श्रील प्रभुपाद का पत्र", "জ্যোতির্ময়ীকে শ্রীল প্রভুপাদের চিঠি"),
      url: "https://vedabase.io/en/library/letters/letter-to-jyotirmayi-2/",
    }, words("She helped translate devotional publications into French.", "Она помогала переводить вайшнавские издания на французский язык.", "उन्होंने भक्तिमय साहित्य के फ़्रेंच अनुवाद में सहयोग दिया।", "তিনি ভক্তিমূলক গ্রন্থ ফরাসি ভাষায় অনুবাদ করতে সাহায্য করেন।")]]],

    ["Gopāla Kṛṣṇa", "1969-05", [
      ["birth", { title: words("ISKCON Roorkee: Gopāla Kṛṣṇa Gosvāmī", "ИСККОН Рурки: Гопал Кришна Госвами", "इस्कॉन रुड़की: गोपाल कृष्ण गोस्वामी", "ইসকন রুরকি: গোপাল কৃষ্ণ গোস্বামী"), url: "https://iskconroorkee.in/who-is-gopal-krishna-goswami/" }, words("New Delhi, India", "Нью-Дели, Индия", "नई दिल्ली, भारत", "নয়াদিল্লি, ভারত"), "1944-08-14"],
      ["departure", gopal, words("May 5, 2024", "5 мая 2024 года", "5 मई 2024", "5 মে 2024")],
      ["service", gopal, words("He served as Śrīla Prabhupāda’s personal secretary and helped develop the mission in India, with particular attention to book distribution and temples.", "Он служил личным секретарём Шрилы Прабхупады и помогал развивать миссию в Индии, особенно распространение книг и строительство храмов.", "उन्होंने श्रील प्रभुपाद के निजी सचिव के रूप में सेवा की और भारत में मिशन का विस्तार किया, विशेषकर पुस्तकों के वितरण और मन्दिरों के निर्माण में।", "তিনি শ্রীল প্রভুপাদের ব্যক্তিগত সচিব হিসেবে সেবা করেন এবং ভারতে তাঁর মিশনের বিস্তারে বিশেষত গ্রন্থ বিতরণ ও মন্দির নির্মাণে সাহায্য করেন।")],
    ]],
    ["Girirāja", "1969-07", [
      ["service", giri, words("He helped establish the Juhu temple in Mumbai, overcoming many obstacles.", "Он участвовал в создании храма в Джуху, Мумбаи, преодолевая многочисленные препятствия.", "अनेक बाधाओं का सामना करते हुए उन्होंने मुम्बई के जुहू मन्दिर की स्थापना में सहयोग दिया।", "অনেক বাধা অতিক্রম করে তিনি মুম্বাইয়ের জুহু মন্দির প্রতিষ্ঠায় সাহায্য করেন।")],
      ["book", giri, words("I’ll Build You a Temple: The Juhu Story", "I’ll Build You a Temple: The Juhu Story", "I’ll Build You a Temple: The Juhu Story", "I’ll Build You a Temple: The Juhu Story")],
    ]],
    ["Balabhadra", "1969-03-25", [
      ["birth", bala, words("Altadena, California, USA", "Алтадина, Калифорния, США", "अल्टाडेना, कैलिफ़ोर्निया, अमेरिका", "আলটাডেনা, ক্যালিফোর্নিয়া, যুক্তরাষ্ট্র"), "1946-04-22"],
      ["departure", bala, words("ISCOWP cow sanctuary", "Приют для коров ISCOWP", "ISCOWP का गो संरक्षण केन्द्र", "ISCOWP-এর গোশালা"), "2026-10-17"],
      ["service", bala, words("He cofounded and led the International Society for Cow Protection (ISCOWP).", "Он стал сооснователем и руководителем Международного общества защиты коров (ISCOWP).", "वे अन्तर्राष्ट्रीय गो संरक्षण संस्था (ISCOWP) के सह-संस्थापक और अध्यक्ष थे।", "তিনি আন্তর্জাতিক গো-সুরক্ষা সংস্থা (ISCOWP)-এর সহপ্রতিষ্ঠাতা ও সভাপতি ছিলেন।")],
    ]],
    ["Viśākhā", "1971-11", [["service", visakha, words("With Yadubara Dāsa she helped preserve and restore historical footage of Śrīla Prabhupāda.", "Вместе с Ядубарой дасом она участвовала в сохранении и реставрации исторических съёмок Шрилы Прабхупады.", "यदुबर दास के साथ उन्होंने श्रील प्रभुपाद की ऐतिहासिक फ़िल्मों के संरक्षण और पुनर्स्थापन में सहयोग दिया।", "যদুবর দাসের সঙ্গে তিনি শ্রীল প্রভুপাদের ঐতিহাসিক চলচ্চিত্র সংরক্ষণ ও পুনরুদ্ধারে সাহায্য করেন।")]]],
    ["Prahlādānanda", "1969-02", [
      ["service", prahlad, words("He published a health magazine for two decades in his service as ISKCON’s health minister.", "В рамках служения в сфере здравоохранения ИСККОН он два десятилетия издавал журнал о здоровье.", "इस्कॉन के स्वास्थ्य मन्त्री के रूप में अपनी सेवा के दौरान उन्होंने दो दशकों तक स्वास्थ्य पत्रिका प्रकाशित की।", "ইসকনের স্বাস্থ্য বিষয়ক মন্ত্রী হিসেবে সেবা করার সময় তিনি দুই দশক ধরে স্বাস্থ্যবিষয়ক পত্রিকা প্রকাশ করেন।")],
      ["book", prahlad, words("Hope This Meets You in Good Health", "Hope This Meets You in Good Health", "Hope This Meets You in Good Health", "Hope This Meets You in Good Health")],
    ]],
    ["Śrutakīrti", "1971-07-22", [["service", news("bn/prabhupada-seminars-loving-prabhupada-is-easy"), words("From August 1972 he served as Śrīla Prabhupāda’s personal attendant and travelled with him for two and a half years.", "С августа 1972 года он служил личным помощником Шрилы Прабхупады и путешествовал с ним два с половиной года.", "अगस्त 1972 से उन्होंने श्रील प्रभुपाद के निजी सेवक के रूप में सेवा की और ढाई वर्ष उनके साथ यात्रा की।", "1972 সালের আগস্ট থেকে তিনি শ্রীল প্রভুপাদের ব্যক্তিগত সেবক ছিলেন এবং আড়াই বছর তাঁর সঙ্গে ভ্রমণ করেন।")]]],
    ["Kūrma", "1971-05", [["book", news("hi/dishes-with-a-difference"), words("Great Vegetarian Dishes", "Great Vegetarian Dishes", "Great Vegetarian Dishes", "Great Vegetarian Dishes")]]],
  ];
}
