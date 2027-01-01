import { words, news, type Profile, type Source } from "./profiles";
export function profiles1976(): Profile[] {
  const bi: Source = {...news("remembering-sripada-bhakti-madhava-puri-goswami"),title: words("ISKCON News · Bhaktivedanta Institute", "ISKCON News · Институт Бхактиведанты", "इस्कॉन न्यूज़ · भक्तिवेदान्त संस्थान", "ইসকন নিউজ · ভক্তিবেদান্ত ইনস্টিটিউট")};
  return [
    ["Brahmatīrtha", "1976-07", [["service", bi, words("He served as director of the Bhaktivedanta Institute for Higher Studies.", "Он служил директором Института Бхактиведанты высших исследований.", "उन्होंने भक्तिवेदान्त उच्च अध्ययन संस्थान के निदेशक के रूप में सेवा की।", "তিনি ভক্তিবেদান্ত উচ্চতর গবেষণা প্রতিষ্ঠানের পরিচালক হিসেবে সেবা করেন।")]]],
  ];
}
