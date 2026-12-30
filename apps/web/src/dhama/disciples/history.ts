/** Только проверенные публичные этапы истории, по постоянным ID исходного списка.
 * Дату письма никогда не выдаём за дату обряда. Черновые кандидаты в клиент не попадают.
 */
import { createHash } from "node:crypto";
import type { Lang } from "../langs";
import { near } from "../langs";
import { native } from "../translit";
import { typeset } from "../type";
import pilot from "../../../../../docs/dhama/disciples-history/pilot.json";
import anchors from "../../../../../docs/dhama/disciples-history/anchors.json";
type Texts = [string, string, string, string];
const col: Record<Lang, number> = {en:0,ru:1,hi:2,bn:3};
const say = (l: Lang, words: Texts) => words[col[l]];
const labels: Record<string, Texts> = {
 chronology:["Documented chronology","Хронология по источникам","स्रोत-आधारित जीवनक्रम","নথিভুক্ত জীবনক্রম"],
 birth:["Birth","Рождение","जन्म","আবির্ভাব"],
 death:["Departure","Уход","तिरोभाव","তিরোভাব"],
 meeting:["Meeting the teacher","Встреча с учителем","गुरु से भेंट","গুরুর সঙ্গে সাক্ষাৎ"],
 "initiation-first":["First initiation","Первое посвящение","प्रथम दीक्षा","প্রথম দীক্ষা"],
 "initiation-second":["Second initiation","Второе посвящение","द्वितीय दीक्षा","দ্বিতীয় দীক্ষা"],
 "initiation-third":["Third initiation","Третье посвящение","तृतीय दीक्षा","তৃতীয় দীক্ষা"],
 "initiation-unspecified":["Initiation","Посвящение","दीक्षा","দীক্ষা"],
 "sannyasa-received":["Sannyāsa","Санньяса","संन्यास","সন্ন্যাস"],
 "sannyasa-left":["Leaving sannyāsa","Оставление санньясы","संन्यास का त्याग","সন্ন্যাস ত্যাগ"],
 service:["Service","Служение","सेवा","সেবা"],other:["Event","Событие","घटना","ঘটনা"],
 letter:["Letter date, not ceremony date","Дата письма, не обряда","पत्र की तिथि, संस्कार की नहीं","চিঠির তারিখ, অনুষ্ঠানের নয়"],
 disputed:["Sources differ","Источники расходятся","स्रोतों में मतभेद","সূত্রে মতভেদ"],
 partial:["Partially established","Установлено частично","आंशिक पुष्टि","আংশিকভাবে প্রতিষ্ঠিত"],
 sourceDate:["Document date; exact event date not established","Дата документа; точный день события не установлен","दस्तावेज़ की तिथि; घटना का सही दिन अज्ञात","নথির তারিখ; ঘটনার সঠিক দিন অজানা"],
 approximate:["Reported period","Указанный период","उल्लिखित अवधि","উল্লিখিত সময়কাল"],
 noDate:["Date not established","Дата не установлена","तिथि अज्ञात","তারিখ অজানা"],
 guru:["Initiating teacher","Посвящающий учитель","दीक्षा गुरु","দীক্ষাগুরু"],
 officiant:["Officiant of the rite","Проводивший обряд","संस्कार के पुरोहित","অনুষ্ঠান পরিচালনাকারী"],
 authorized:["Authorized to assist; performance unconfirmed","Уполномочен; проведение не подтверждено","अनुमति प्राप्त; सम्पन्न होने की पुष्टि नहीं","অনুমতিপ্রাপ্ত; অনুষ্ঠান সম্পন্ন হওয়া নিশ্চিত নয়"],
 personal:["In person","Лично","व्यक्तिगत रूप से","সশরীরে"],
 correspondence:["By correspondence","По переписке","पत्राचार द्वारा","চিঠিপত্রের মাধ্যমে"],
 representative:["Local assistance authorized","Поручена помощь на месте","स्थानीय सहायता की अनुमति","স্থানীয় সহায়তার অনুমতি"],
 method:["Method","Способ","विधि","পদ্ধতি"],
 unknown:["Not established","Не установлено","अज्ञात","অজানা"],
 ceremony:["Ceremony location","Место обряда","संस्कार का स्थान","অনুষ্ঠানের স্থান"],
 letter_sender:["Letter written in","Место отправления письма","पत्र लिखा गया","চিঠি লেখার স্থান"],
 recipient_context:["Recipient context","Место адресата или группы","प्राप्तकर्ता या समूह का स्थान","প্রাপক বা দলের স্থান"],
 reported_location:["Reported location","Указанное место","उल्लिखित स्थान","উল্লিখিত স্থান"],
 receivedName:["Name received","Полученное имя","प्राप्त नाम","প্রাপ্ত নাম"],
 source:["Source","Источник","स्रोत","সূত্র"],
 readProfile:["Read the biography","Читать биографию","जीवनी पढ़ें","জীবনী পড়ুন"],
 nameAtInitiation:["Name in the roster","Имя в прежнем списке","पूर्व सूची में नाम","পূর্ববর্তী তালিকায় নাম"],
 birthplace:["Place of birth","Место рождения","जन्मस्थान","জন্মস্থান"],
 deathplace:["Place of departure","Место ухода","तिरोभाव का स्थान","তিরোভাবের স্থান"],
 legacy:["Earlier roster","Прежний список","पूर्व सूची","পূর্ববর্তী তালিকা"],
 noHistory:["Detailed sources are still being checked.","Подробные источники ещё проверяются.","विस्तृत स्रोतों की जाँच जारी है।","বিস্তারিত সূত্র যাচাই করা হচ্ছে।"]
};
const places: Record<string,[string,string]> = {
 "Allahabad":["इलाहाबाद","এলাহাবাদ"],"Argentina":["अर्जेंटीना","আর্জেন্টিনা"],"Atlanta":["अटलांटा","আটলান্টা"],"Bombay":["बम्बई","বোম্বাই"],"Brazil":["ब्राज़ील","ব্রাজিল"],"Buffalo":["बफ़ेलो","বাফেলো"],"Buffalo Temple":["बफ़ेलो मंदिर","বাফেলো মন্দির"],"Calcutta":["कलकत्ता","কলকাতা"],"Florida, United States":["फ़्लोरिडा, संयुक्त राज्य अमेरिका","ফ্লোরিডা, যুক্তরাষ্ট্র"],"Gainesville":["गेन्सविल","গেইনসভিল"],"Hamburg (legacy roster context)":["हैम्बर्ग (पूर्व सूची के अनुसार)","হামবুর্গ (পূর্ববর্তী তালিকা অনুযায়ী)"],"Hāpāniyā, Burdwan, Bengal":["हापानिया, बर्दवान, बंगाल","হাপানিয়া, বর্ধমান, বাংলা"],"Keśavajī Gauḍīya Maṭha, Mathurā":["केशवजी गौड़ीय मठ, मथुरा","কেশবজী গৌড়ীয় মঠ, মথুরা"],"Kolkata":["कोलकाता","কলকাতা"],"Kuti, Brahmanbaria, Bengal (now Bangladesh)":["कुटी, ब्राह्मणबाड़िया, बंगाल (अब बांग्लादेश)","কুটি, ব্রাহ্মণবাড়িয়া, বাংলা (বর্তমানে বাংলাদেশ)"],"Kāñcana-pāṛā, East Bengal":["कांचनपाड़ा, पूर्व बंगाल","কাঞ্চনপাড়া, পূর্ববঙ্গ"],"Los Angeles":["लॉस एंजिलिस","লস অ্যাঞ্জেলেস"],"Mexico City":["मेक्सिको सिटी","মেক্সিকো সিটি"],"Māyāpur":["मायापुर","মায়াপুর"],"Regina":["रेजाइना","রেজাইনা"],"Toronto":["टोरंटो","টরন্টো"],"Ultadanga Maṭha, Kolkata":["उल्टाडांगा मठ, कोलकाता","উল্টাডাঙা মঠ, কলকাতা"],"Vancouver":["वैंकूवर","ভ্যাঙ্কুভার"],"Vṛndāvana":["वृन्दावन","বৃন্দাবন"],"Ṭoṭā Gopīnātha, Purī":["टोटा गोपीनाथ, पुरी","টোটা গোপীনাথ, পুরী"]
};
const gurus: Record<string, Texts> = {
 "srila-prabhupada":["Śrīla Prabhupāda","Шрила Прабхупада","श्रील प्रभुपाद","শ্রীল প্রভুপাদ"],
 "bhaktisiddhanta":["Śrīla Bhaktisiddhānta Sarasvatī Ṭhākura Prabhupāda","Шрила Бхактисиддханта Сарасвати Тхакур Прабхупада","श्रील भक्तिसिद्धान्त सरस्वती ठाकुर प्रभुपाद","শ্রীল ভক্তিসিদ্ধান্ত সরস্বতী ঠাকুর প্রভুপাদ"],
 "bhakti-prajnana-kesava":["Śrīla Bhakti Prajñāna Keśava Gosvāmī Mahārāja","Шрила Бхакти Прагьяна Кешава Госвами Махарадж","श्रील भक्ति प्रज्ञान केशव गोस्वामी महाराज","শ্রীল ভক্তিপ্রজ্ঞান কেশব গোস্বামী মহারাজ"],
 "bhakti-rakshaka-sridhara":["Śrīla Bhakti Rakṣaka Śrīdhara Deva Gosvāmī Mahārāja","Шрила Бхакти Ракшак Шридхар Дев Госвами Махарадж","श्रील भक्ति रक्षक श्रीधर देव गोस्वामी महाराज","শ্রীল ভক্তিরক্ষক শ্রীধর দেব গোস্বামী মহারাজ"],
 "bhakti-gaurava-vaikhanasa":["Bhakti Gaurava Vaikhānasa Mahārāja","Бхакти Гаурава Вайкханаса Махарадж","भक्ति गौरव वैखानस महाराज","ভক্তিগৌরব বৈখানস মহারাজ"]
};
const actors: Record<string, Texts> = {
 "Dayānanda dāsa":["Dayānanda dāsa","Даянанда дас","दयानन्द दास","দয়ানন্দ দাস"],
 "Acyuta dāsa":["Acyuta dāsa","Ачьюта дас","अच्युत दास","অচ্যুত দাস"],
 "Bhagavān dāsa":["Bhagavān dāsa","Бхагаван дас","भगवान दास","ভগবান দাস"],
 "Pañcadraviḍa Svāmī":["Pañcadraviḍa Svāmī","Панчадравида Свами","पञ्चद्रविड स्वामी","পঞ্চদ্রাবিড় স্বামী"],
 "Ravindra Svarūpa dāsa":["Ravindra Svarūpa dāsa","Равиндра Сварупа дас","रवीन्द्र स्वरूप दास","রবীন্দ্র স্বরূপ দাস"],
 "Uttamaśloka dāsa":["Uttamaśloka dāsa","Уттамашлока дас","उत्तमश्लोक दास","উত্তমশ্লোক দাস"],
 "Madhudviṣa Svāmī":["Madhudviṣa Svāmī","Мадхудвиша Свами","मधुद्विष स्वामी","মধুদ্বিষ স্বামী"],
 "Nṛsiṁha Caitanya dāsa":["Nṛsiṁha Caitanya dāsa","Нрисимха Чайтанья дас","नृसिंह चैतन्य दास","নৃসিংহ চৈতন্য দাস"],
 "Rocana dāsa":["Rocana dāsa","Рочана дас","रोचन दास","রোচন দাস"],
 "Kīrtanānanda Svāmī or Tamāla Kṛṣṇa Gosvāmī":["Kīrtanānanda Svāmī or Tamāla Kṛṣṇa Gosvāmī","Киртанананда Свами или Тамала Кришна Госвами","कीर्तनानन्द स्वामी या तमाल कृष्ण गोस्वामी","কীর্তনানন্দ স্বামী অথবা তমাল কৃষ্ণ গোস্বামী"],
 "Bhaktivedānta Nārāyaṇa Gosvāmī Mahārāja":["Bhaktivedānta Nārāyaṇa Gosvāmī Mahārāja","Бхактиведанта Нараяна Госвами Махарадж","भक्तिवेदान्त नारायण गोस्वामी महाराज","ভক্তিবেদান্ত নারায়ণ গোস্বামী মহারাজ"],
 "Citsukhānanda dāsa":["Citsukhānanda dāsa","Читсукхананда дас","चित्सुखानन्द दास","চিৎসুখানন্দ দাস"],
 "Karandhara dāsa":["Karandhara dāsa","Карандхара дас","करन्धर दास","করন্ধর দাস"],
 "Kuruśreṣṭha dāsa":["Kuruśreṣṭha dāsa","Курушрештха дас","कुरुश्रेष्ठ दास","কুরুশ্রেষ্ঠ দাস"],
 "Kīrtanānanda Svāmī":["Kīrtanānanda Svāmī","Киртанананда Свами","कीर्तनानन्द स्वामी","কীর্তনানন্দ স্বামী"],
 "Ācārya Dāsa Deva Śarmā":["Ācārya Dāsa Deva Śarmā","Ачарья Дас Дева Шарма","आचार्य दास देव शर्मा","আচার্য দাস দেবশর্মা"],
 "Hṛdayānanda Svāmī":["Hṛdayānanda Svāmī","Хридаянанда Свами","हृदयानन्द स्वामी","হৃদয়ানন্দ স্বামী"],
 "Satsvarūpa Dāsa Svāmī":["Satsvarūpa Dāsa Svāmī","Сатсварупа Дас Свами","सत्स्वरूप दास स्वामी","সৎস্বরূপ দাস স্বামী"],
 "Rūpānuga":["Rūpānuga","Рупануга","रूपानुग","রূপানুগ"],
 "Jagadīśa":["Jagadīśa","Джагадиша","जगदीश","জগদীশ"]
};
type Event = {
 id:string; type:string; date:{value:string|null;precision:string;role:string;end?:string}; sources:string[]; status:string;
 summary:Record<Lang,string>; guru?:string; method?:string; officiant?:string; authorizedRepresentative?:string; receivedName?:string;
 initiationStage?:string; places?:{role:string;en:string;ru:string;hi?:string;bn?:string}[]; dateClaims?:{value:string}[];
};
type Person = {id:string;name:{en:string;ru:string};roster:{kind:string;existingId?:string;sannyasaName?:string};profile:{status:string;route?:string};events:Event[]};
const registry: Person[] = pilot.people;
type RosterRow = [string,string,string,string,number,{l?:string}];
const people = new Map(registry.map(p=>[p.id,p]));
const bstId = new Map(registry.filter(p=>p.roster.kind==="bst").map(p=>[p.roster.existingId,p.id]));
const anchorMap = anchors.sp as Record<string,string>;
export const historyLabels = (l: Lang) => ({chronology:say(l,labels.chronology),legacy:say(l,labels.legacy),unknown:say(l,labels.noHistory),source:say(l,labels.source),readProfile:say(l,labels.readProfile),nameAtInitiation:say(l,labels.nameAtInitiation)});
export function spHistoryId(row: RosterRow): string | undefined {
 const key=createHash("sha256").update(JSON.stringify([row[0],row[3],row[4],row[5].l??null])).digest("hex").slice(0,24);
 return anchorMap[key];
}
function date(l:Lang,v?:string|null) {
 if(!v) return say(l,labels.noDate);
 const precision=v.length, date=new Date(v+(precision===4?"-01-01":precision===7?"-01":"")+"T12:00:00Z");
 return Number.isFinite(+date)?new Intl.DateTimeFormat(l,{numberingSystem:"latn",year:"numeric",...(precision>=7?{month:"long"}:{}),...(precision===10?{day:"numeric"}:{}),timeZone:"UTC"}).format(date):v;
}
function display(p:Person|undefined,l:Lang) {
 if(!p)return undefined;
 const rows=p.events.filter(e=>e.status!=="unverified").map(e=>{
  const summary=e.summary[l];
  if(!summary)throw Error("История без перевода: "+e.id+" "+l);
  const label=e.type==="letter-acceptance"?"initiation-"+(e.initiationStage??"unspecified"):e.type;
  const dt=e.date;
  const details:[string,string][]=[];
  if(e.guru){const g=gurus[e.guru];if(!g)throw Error("История: нет имени гуру "+e.guru);details.push([say(l,labels.guru),say(l,g)]);}
  if(e.method)details.push([say(l,labels.method),say(l,labels[e.method]??labels.unknown)]);
  if(e.receivedName){const n=e.receivedName, ru=n===p.name.en?p.name.ru:({"Praṇavānanda Brahmacārī":"Пранавананда Брахмачари","Bhakti Prajñāna Keśava":"Бхакти Прагьяна Кешава","Bhakti Pramoda Purī":"Бхакти Прамод Пури","Bhakti Rakṣaka Śrīdhara":"Бхакти Ракшака Шридхара","Hayagrīva Dāsa Brahmacārī":"Хаягрива Дас Брахмачари","Bhakti Dayita Mādhava Gosvāmī Mahārāja":"Бхакти Дайита Мадхава Госвами Махарадж"} as Record<string,string>)[n];details.push([say(l,labels.receivedName),l==="en"?n:l==="ru"?ru??n:native(n,l)]);}
  if(e.officiant){const a=actors[e.officiant];if(!a)throw Error("История: нет имени проводившего обряд "+e.officiant);details.push([say(l,labels.officiant),say(l,a)]);}
  if(e.authorizedRepresentative){const a=actors[e.authorizedRepresentative];if(!a)throw Error("История: нет имени уполномоченного "+e.authorizedRepresentative);details.push([say(l,labels.authorized),say(l,a)]);}
  for(const place of e.places??[]){
   const value=l==="en"||l==="ru"?place[l]:(place[l]??places[place.en]?.[l==="hi"?0:1]);
   if(!value)throw Error("История: нет перевода места "+place.en+" "+l);
   details.push([say(l,labels[place.role==="birth"?"birthplace":place.role==="death"?"deathplace":place.role]??labels.reported_location),value]);
  }
  const badges=[dt.role==="letter_written"?say(l,labels.letter):dt.role==="reported_period"?say(l,labels.approximate):dt.role==="source_date"?say(l,labels.sourceDate):"",e.status==="conflicting"?say(l,labels.disputed):e.status==="partial"?say(l,labels.partial):""].filter(Boolean);
  const when=dt.precision==="conflict"?(e.dateClaims??[]).map(c=>date(l,c.value)).join(" / "):date(l,dt.value)+(dt.end?" – "+date(l,dt.end):"");
  const sources=e.sources.map(id=>{const s=(pilot.sources as Record<string,{title:string,url:string}>)[id]; if(!s||!s.url.startsWith("https://"))throw Error("История: источник "+id);return {title:s.title,url:s.url};});
  return {title:say(l,labels[label]??labels.other),date:when,badges,summary:typeset(summary.replace(/[০-৯]/g,c=>String("০১২৩৪৫৬৭৮৯".indexOf(c))),l),details:details.map(([k,v])=>[typeset(k,l),typeset(v,l)]),sources,order:dt.value??e.dateClaims?.[0]?.value??"9999"};
 }).sort((a,b)=>a.order.localeCompare(b.order));
 const route=["existing","ready","published"].includes(p.profile.status) && p.profile.route?near(l,p.profile.route):undefined;
 const name=p.roster.sannyasaName && p.name.en===p.roster.sannyasaName ? typeset(l==="en"?p.name.en:l==="ru"?p.name.ru:native(p.name.en,l),l):undefined;
 return {rows,route,name};
}
export function spHistory(row:RosterRow,l:Lang){const id=spHistoryId(row);return display(id?people.get(id):undefined,l);}
export function bstHistory(id:string,l:Lang){const x=bstId.get(id);return display(x?people.get(x):undefined,l);}

export function profileHistory(id:string,l:Lang){const person=people.get(id);if(!person||!["ready","published"].includes(person.profile.status))throw Error("История: профиль не готов "+id);const birth=person.events.find(e=>e.type==="birth")?.date.value,death=person.events.find(e=>e.type==="death")?.date.value;const history=display(person,l);if(!history||!birth||!death)throw Error("История: нет дат жизни "+id);return { ...history,route:undefined,years:birth.slice(0,4)+"–"+death.slice(0,4)};}
