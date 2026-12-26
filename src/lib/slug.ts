// Latin spellings for Bangla letters, so a Bangla title gets a readable web
// address ("ঢাকার গল্প" -> "dhakar-golpo") instead of an empty one.
const CONSONANTS: Record<string, string> = {
  ক: "k",
  খ: "kh",
  গ: "g",
  ঘ: "gh",
  ঙ: "ng",
  চ: "ch",
  ছ: "ch",
  জ: "j",
  ঝ: "jh",
  ঞ: "n",
  ট: "t",
  ঠ: "th",
  ড: "d",
  ঢ: "dh",
  ণ: "n",
  ত: "t",
  থ: "th",
  দ: "d",
  ধ: "dh",
  ন: "n",
  প: "p",
  ফ: "f",
  ব: "b",
  ভ: "bh",
  ম: "m",
  য: "j",
  র: "r",
  ল: "l",
  শ: "sh",
  ষ: "sh",
  স: "s",
  হ: "h",
  // Letters written with a dot below (nukta), which NFC keeps as two characters.
  "\u09a1\u09bc": "r",
  "\u09a2\u09bc": "rh",
  "\u09af\u09bc": "y",
};

const VOWEL_SIGNS: Record<string, string> = {
  "\u09be": "a",
  "\u09bf": "i",
  "\u09c0": "i",
  "\u09c1": "u",
  "\u09c2": "u",
  "\u09c3": "ri",
  "\u09c7": "e",
  "\u09c8": "oi",
  "\u09cb": "o",
  "\u09cc": "ou",
};

const OTHER_LETTERS: Record<string, string> = {
  অ: "o",
  আ: "a",
  ই: "i",
  ঈ: "i",
  উ: "u",
  ঊ: "u",
  ঋ: "ri",
  এ: "e",
  ঐ: "oi",
  ও: "o",
  ঔ: "ou",
  ৎ: "t",
  "\u0982": "ng",
  "\u0983": "",
  "০": "0",
  "১": "1",
  "২": "2",
  "৩": "3",
  "৪": "4",
  "৫": "5",
  "৬": "6",
  "৭": "7",
  "৮": "8",
  "৯": "9",
};

const NUKTA = "\u09bc";
const HASANTA = "\u09cd";
const BANGLA = /[\u0980-\u09ff]/;

function romanizeBangla(text: string): string {
  if (!BANGLA.test(text)) return text;

  // Zero-width joiners and chandrabindu don't change the spelling.
  const chars = Array.from(text.normalize("NFC").replace(/[\u200c\u200d\u0981]/g, ""));
  let out = "";
  let joinedTo = "";

  for (let i = 0; i < chars.length; i += 1) {
    let letter = chars[i];
    if (chars[i + 1] === NUKTA) {
      letter += NUKTA;
      i += 1;
    }

    const sound = CONSONANTS[letter];
    if (!sound) {
      out += OTHER_LETTERS[letter] ?? letter;
      joinedTo = "";
      continue;
    }

    // Second half of a conjunct: ব্যবসা is "byobosa", বিশ্ব is "bishwo".
    if (joinedTo && letter === "য") out += "y";
    else if (letter === "ব" && joinedTo && "সশদতধজহন".includes(joinedTo)) out += "w";
    else out += sound;

    const next = chars[i + 1] ?? "";
    if (next === HASANTA) {
      joinedTo = letter;
      i += 1;
      continue;
    }

    if (next in VOWEL_SIGNS) {
      out += VOWEL_SIGNS[next];
      i += 1;
    } else if (BANGLA.test(next) || joinedTo) {
      // The unwritten "o": inside a word, and after a conjunct that ends one.
      out += "o";
    }
    joinedTo = "";
  }

  return out;
}

export function slugify(title: string, fallback = "article"): string {
  const base = romanizeBangla(title)
    .toLowerCase()
    .trim()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 80)
    .replace(/^-+|-+$/g, "");
  return base || fallback;
}

/** Appends -2, -3… until `isTaken` says the slug is free. */
export async function uniqueSlug(
  base: string,
  isTaken: (slug: string) => Promise<boolean>
): Promise<string> {
  let slug = base;
  for (let n = 2; await isTaken(slug); n += 1) {
    slug = `${base}-${n}`;
  }
  return slug;
}
