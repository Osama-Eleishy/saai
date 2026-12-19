# Story sources: working notes (2026-12-19)

Rules (owner decision): Quran + sahih/hasan hadith only (Bukhari and Muslim first); weak hadith never.
Meaning of each ayah is taken from classical tafsir (Ibn Kathir id 14, Al-Sa'di id 91 on api.quran.com), not from memory.
Hadith meaning: from a sharh (Nawawi on Muslim, Ibn Hajar on Bukhari) - NOT DONE YET.
Caution: tafsir books quote narrations of mixed grading (e.g. Ibn Kathir on 47:19). Take the meaning only, never the weak narration.
The fetch tool summarises pages through a small model: a human must check these notes against the printed tafsir before the pilot.

## Done (Al-Sa'di unless noted)
- 5:6   wudu is a condition for the validity of prayer; required for every prayer (fard, nafl, funeral); order among the four limbs is obligatory.
- 2:183 fasting prescribed as for earlier nations; purpose = taqwa: obeying Allah, training oneself to know He watches, narrowing Shaytan's paths, many good deeds, feeling for the poor.
- 2:43  establish prayer outwardly and inwardly; give zakat to those entitled; "with those who bow" = congregational prayer.
- 112:1 "ahad": Allah is unique in perfection, no equal; "qul" = a firm statement the speaker believes and understands.
- 47:19 (Ibn Kathir) "know that there is no god but Allah" is a statement of tawhid, joined with seeking forgiveness for oneself and the believers.

## Done, round 2
- 3:97 (Ibn Kathir): ability = zad + rahila (provision and transport) per the hadith he calls the soundest; Hajj once in a lifetime by text and consensus. The fetch summary mixed up a hadith attribution: re-check the exact hadith and its grade in the printed book before using any hadith from here.
- 2:285 (Sa'di): believers affirm all messengers and books without distinction; "sami'na wa ata'na" = hear with acceptance and submission. NOTE: the tool summary claimed the ayah does not mention angels; the ayah text does ("wa mala'ikatihi"). Never trust a summary over the ayah itself.
- 54:49 (Sa'di): everything created by qadar: Allah alone creates it; His knowledge preceded and His pen recorded it.
- 9:119 (Sa'di): taqwa = do what He ordered, avoid what He forbade; "with the truthful" = truthful in words, deeds and states.
- 4:58 (Sa'di): trusts cover everything one is entrusted with (offices, money, secrets); give them in full to their owner; judge with justice.
- 17:23 (Sa'di): tawhid first, then parents' right: kindness in word and deed; "uff" is the lowest form of harm, so all harm is forbidden; speak gently.
- 21:107 (Sa'di): the Messenger is Allah's gifted mercy; believers accepted and thanked it.
- 2:153 (Sa'di): sabr = holding the self back from what it dislikes: patience in obeying, in avoiding sin, and in painful decrees. Prayer is the pillar of religion and a help in everything.
- 14:7 (Sa'di): shukr = the heart's acknowledgement of Allah's blessings, praising Him for them and using them in what pleases Him.
- Hadith Bukhari 8 (Ibn Hajar, Fath al-Bari): Muslim's version puts fasting before Hajj (Ibn Umar corrected a man who reversed it); the app order salah, zakat, sawm, hajj follows Muslim.
- Muslim 8 (Hadith Jibril): Islam 5 pillars, Iman 6 principles; Islam = outward acts, Iman = inward; three degrees: Islam, Iman, Ihsan; the order starts with the most important (hadeethenc, citing Ibn Uthaymeen, Al-Abbad).
- Bukhari 5984 / Muslim 2556: "la yadkhulu al-jannata qati'u rahim". Cutting kinship is a major sin; silah is by custom (visits, charity, kindness). Wording to use in the app: never frighten (hard rule 3): present as encouragement to keep ties, with the hadith in the reference only.
- Muslim 2999 (Suhayb): believer's affair is all good: thanks in ease, patience in hardship.

## Done, round 3
- 4:136 (Sa'di): belief in Allah, angels, books, messengers, last day; disbelieving in part is like disbelieving in all; faith needs sincerity, learning, outward and inward deeds, steadfastness until death.
- 16:128 (Sa'di): Allah is with the muttaqin and muhsinin; ihsan in worship = worship as if you see Him; ihsan to people = giving benefit in every way.
- Bukhari 135 / Muslim 225: purity is a condition for the prayer. IMPORTANT: Bukhari 6954 also carries the "la yaqbalu" wording. In story texts say "wudu is a condition for the prayer to be valid" - never tell the player a prayer is accepted or rejected (hard rule 3).
- Bukhari 631: the prayer is taught by the Prophet's own practice (tawqifiyya); the scholars agree what is in the hadith of the man who prayed badly is obligatory.
- Bukhari 1395 / Muadh: da'wa is gradual: shahada first, then five prayers, then zakat, taken from the rich and returned to the poor, and avoid taking the best of their wealth.
- Bukhari 1894 / Muslim 1151: fasting is a shield: no obscene or foolish talk; if insulted say "I am fasting". Most scholars: sin in fasting reduces the reward but does not cancel the fast.
- Bukhari 1521 / Muslim 1350: Hajj without rafath and fusuq; Ibn Hajar: returns without sin.
- Bukhari 6094 / Muslim 2607: truthfulness leads to birr and birr to paradise.
- Bukhari 5971 / Muslim 2548: mother three times, then father, then the nearest.
- Rahma: use Bukhari 5997 (Abu Huraira, the story of al-Aqra' and al-Hasan) + Muslim 2318. Bukhari 6013 is Jarir's wording ("man la yarham al-nas...") - NOT used, to avoid mixing wordings.
- Muslim 2999 (Suhayb): graded sahih; also Ahmad, Ibn Hibban.

## Still to do
- Fiqh points a new Muslim needs, with scholarly sources (shahada wording, prayer basics, zakat nisab, Hajj conditions) before any task text mentions them.

## Rule (owner, 2026-12-19): references are always COMPLETE
Show the whole ayah and the whole hadith (matn, with narrator), never a clause. Source data for map 2 onward (fetch with curl from Bash once the hosts are allowed):
- Quran: `https://api.alquran.cloud/v1/ayah/{s}:{a}/quran-uthmani` cross-checked against `quran-simple` (compare consonant skeletons). Strip the basmala that the API prepends to 112:1 style first ayat.
- Hadith: `https://raw.githubusercontent.com/fawazahmed0/hadith-api/1/editions/ara-bukhari.json` (Bukhari number = `hadithnumber`), `ara-muslim.json` (Muslim number = `arabicnumber`, e.g. 1151.04 is 1151d), cross-checked against `ara-bukhari1.json` / `ara-muslim1.json`. sunnah.com and api.quran.com are blocked here.
- WebFetch cannot quote more than ~125 characters, so never use it to copy a full text.
