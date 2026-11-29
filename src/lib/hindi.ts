// Hindi number handling: turns Hindi numerals and number words into figures,
// so PaidUp's checks work the same for Hindi as for English.
//   "२००००" -> "20000", "बीस हज़ार" -> "20,000", "डेढ़ लाख" -> "1,50,000",
//   "पंद्रह सौ" -> "1,500", "साढ़े तीन हज़ार" -> "3,500", "तीन पोस्ट" -> "3 पोस्ट".

/** Remove the nukta and treat chandrabindu like anusvara, so spelling variants match. */
function norm(word: string): string {
  return word.normalize("NFC").replace(/़/g, "").replace(/ँ/g, "ं").toLowerCase();
}

const SMALL: Record<string, number> = {};
const add = (n: number, ...words: string[]) => words.forEach((w) => (SMALL[norm(w)] = n));
add(1, "एक", "ek"); add(2, "दो", "do"); add(3, "तीन", "teen", "tin"); add(4, "चार", "char", "chaar");
add(5, "पाँच", "पांच", "paanch", "panch"); add(6, "छह", "छः", "छै", "chhe", "chhah"); add(7, "सात", "saat");
add(8, "आठ", "aath"); add(9, "नौ", "nau"); add(10, "दस", "das"); add(11, "ग्यारह", "gyarah");
add(12, "बारह", "barah"); add(13, "तेरह", "terah"); add(14, "चौदह", "chaudah"); add(15, "पंद्रह", "पन्द्रह", "pandrah");
add(16, "सोलह", "solah"); add(17, "सत्रह", "satrah"); add(18, "अठारह", "atharah"); add(19, "उन्नीस", "unnees");
add(20, "बीस", "bees", "bis"); add(21, "इक्कीस"); add(22, "बाईस"); add(23, "तेईस"); add(24, "चौबीस");
add(25, "पच्चीस", "pachees", "pachchis"); add(26, "छब्बीस"); add(27, "सत्ताईस"); add(28, "अट्ठाईस"); add(29, "उनतीस");
add(30, "तीस", "tees"); add(31, "इकतीस"); add(32, "बत्तीस"); add(33, "तैंतीस"); add(34, "चौंतीस"); add(35, "पैंतीस");
add(36, "छत्तीस"); add(37, "सैंतीस"); add(38, "अड़तीस"); add(39, "उनतालीस"); add(40, "चालीस", "chalis", "chaalis");
add(41, "इकतालीस"); add(42, "बयालीस"); add(43, "तैंतालीस"); add(44, "चवालीस"); add(45, "पैंतालीस", "paintalis");
add(46, "छियालीस"); add(47, "सैंतालीस"); add(48, "अड़तालीस"); add(49, "उनचास"); add(50, "पचास", "pachas", "pachaas");
add(51, "इक्यावन"); add(52, "बावन"); add(53, "तिरेपन"); add(54, "चौवन"); add(55, "पचपन"); add(56, "छप्पन");
add(57, "सत्तावन"); add(58, "अट्ठावन"); add(59, "उनसठ"); add(60, "साठ", "saath"); add(61, "इकसठ"); add(62, "बासठ");
add(63, "तिरेसठ"); add(64, "चौंसठ"); add(65, "पैंसठ"); add(66, "छियासठ"); add(67, "सड़सठ"); add(68, "अड़सठ");
add(69, "उनहत्तर"); add(70, "सत्तर", "sattar"); add(71, "इकहत्तर"); add(72, "बहत्तर"); add(73, "तिहत्तर"); add(74, "चौहत्तर");
add(75, "पचहत्तर", "pachhattar"); add(76, "छिहत्तर"); add(77, "सतहत्तर"); add(78, "अठहत्तर"); add(79, "उन्यासी");
add(80, "अस्सी", "assi"); add(81, "इक्यासी"); add(82, "बयासी"); add(83, "तिरासी"); add(84, "चौरासी"); add(85, "पचासी");
add(86, "छियासी"); add(87, "सत्तासी"); add(88, "अट्ठासी"); add(89, "नवासी"); add(90, "नब्बे", "nabbe"); add(91, "इक्यानवे");
add(92, "बानवे"); add(93, "तिरानवे"); add(94, "चौरानवे"); add(95, "पचानवे"); add(96, "छियानवे"); add(97, "सत्तानवे");
add(98, "अट्ठानवे"); add(99, "निन्यानवे");

const SCALE: Record<string, number> = {};
const addScale = (n: number, ...words: string[]) => words.forEach((w) => (SCALE[norm(w)] = n));
addScale(100, "सौ", "sau"); addScale(1000, "हज़ार", "हजार", "hazaar", "hazar", "hajar", "hajaar");
addScale(100000, "लाख", "lakh", "lac"); addScale(10000000, "करोड़", "करोड", "crore", "karod", "karor");

const FRACTION: Record<string, number> = {}; // a number on its own: डेढ़ = 1.5, ढाई = 2.5
[["डेढ़", 1.5], ["डेढ", 1.5], ["dedh", 1.5], ["ढाई", 2.5], ["dhai", 2.5], ["dhaai", 2.5]].forEach(
  ([w, n]) => (FRACTION[norm(w as string)] = n as number)
);
const MODIFIER: Record<string, number> = {}; // changes the next number: साढ़े तीन = 3.5
[["साढ़े", 0.5], ["साढे", 0.5], ["sadhe", 0.5], ["saadhe", 0.5], ["सवा", 0.25], ["sava", 0.25], ["पौने", -0.25], ["paune", -0.25]].forEach(
  ([w, n]) => (MODIFIER[norm(w as string)] = n as number)
);

// A small number word is only a number when followed by one of these (so "quote दो" = "give", not 2).
const UNIT = new Set(
  [
    "post", "posts", "पोस्ट", "reel", "reels", "रील", "रील्स", "video", "videos", "वीडियो", "photo", "photos", "फोटो", "फ़ोटो",
    "page", "pages", "पेज", "पन्ने", "class", "classes", "क्लास", "दिन", "day", "days", "हफ्ते", "हफ़्ते", "हफ्ता", "हफ़्ता",
    "सप्ताह", "week", "weeks", "महीने", "महीना", "माह", "month", "months", "mahine", "mahina", "साल", "वर्ष", "year", "years",
    "रुपये", "रुपए", "रूपये", "rupees", "rupaye", "rs", "logo", "logos", "लोगो", "design", "designs", "item", "items", "बार",
  ].map(norm)
);

const isNumberWord = (w: string) => w in SMALL || w in SCALE || w in FRACTION || w in MODIFIER;
const format = (v: number) => (v >= 1000 ? v.toLocaleString("en-IN") : String(Math.round(v * 100) / 100));

export function hindiToNumbers(text: string): string {
  // Devanagari digits -> 0-9
  const digits = text.replace(/[०-९]/g, (d) => String("०१२३४५६७८९".indexOf(d)));
  const parts = digits.split(/(\s+)/); // keep the spaces
  const out: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    const raw = parts[i];
    const m = raw.match(/^([^]*?)([,.!?।]*)$/);
    const word = norm(m ? m[1] : raw);
    if (!isNumberWord(word)) {
      out.push(raw);
      continue;
    }
    // Collect a run of number words: "साढ़े तीन हज़ार", "दो हज़ार पाँच सौ"
    const run: string[] = [word];
    let j = i;
    let trailing = m ? m[2] : "";
    while (!trailing && j + 2 < parts.length) {
      const nxt = parts[j + 2].match(/^([^]*?)([,.!?।]*)$/);
      const w = norm(nxt ? nxt[1] : parts[j + 2]);
      if (!isNumberWord(w)) break;
      run.push(w);
      trailing = nxt ? nxt[2] : "";
      j += 2;
    }
    const hasScale = run.some((w) => w in SCALE || w in FRACTION || w in MODIFIER);
    if (!hasScale) {
      // A lone small number: only convert when a unit follows ("तीन पोस्ट").
      const after = parts[j + 2] ? norm(parts[j + 2].replace(/[,.!?।]+$/, "")) : "";
      if (trailing || !UNIT.has(after)) {
        out.push(...parts.slice(i, j + 1));
        i = j;
        continue;
      }
    }
    let total = 0;
    let current = 0;
    let mod = 0;
    // A figure right before a scale word joins it: "10 हज़ार" = 10,000, "2.5 लाख" = 2,50,000.
    if (run[0] in SCALE && out.length >= 2 && /^\s+$/.test(out[out.length - 1]) && /^\d+(\.\d+)?$/.test(out[out.length - 2].replace(/,/g, ""))) {
      out.pop();
      current = Number(out.pop()!.replace(/,/g, ""));
    }
    for (const w of run) {
      if (w in MODIFIER) mod += MODIFIER[w];
      else if (w in FRACTION) current += FRACTION[w];
      else if (w in SMALL) {
        current += SMALL[w] + mod;
        mod = 0;
      } else if (SCALE[w] === 100) current = (current || 1) * 100;
      else if (w in SCALE) {
        total += (current || 1) * SCALE[w];
        current = 0;
      }
    }
    out.push(format(total + current) + trailing);
    i = j;
  }
  return out.join("");
}

/**
 * GST words as Hindi speech-to-text writes them:
 * "जी एस टी" / "जी.एस.टी." -> "जीएसटी", and English words spelt in Hindi letters
 * "विद जीएसटी" -> "with GST", "प्लस जीएसटी" -> "plus GST", "इंक्लूडिंग जीएसटी" -> "including GST".
 */
export function normalizeGstWords(text: string): string {
  return text
    .replace(/जी\s*\.?\s*एस\s*\.?\s*टी\.?/g, "जीएसटी")
    .replace(/(?:विद|विथ|वीथ|वित)\s+जीएसटी/g, "with GST")
    .replace(/(?:इंक्लूडिंग|इन्क्लूडिंग|इनक्लूडिंग|इंकलूडिंग)\s+जीएसटी/g, "including GST")
    .replace(/(?:विदाउट|विदआउट)\s+जीएसटी/g, "without GST")
    .replace(/(?:प्लस|प्लॅस)\s+जीएसटी/g, "plus GST")
    .replace(/जीएसटी\s+(?:इंक्लूडेड|इन्क्लूडेड|इनक्लूडेड)/g, "GST included")
    .replace(/(?:नो)\s+जीएसटी/g, "no GST");
}
