export type SpellingAlphabet = "nato" | "spanish";

export const SPELLING_ALPHABETS = {
  nato: {
    A: "Alfa", B: "Bravo", C: "Charlie", D: "Delta", E: "Echo", F: "Foxtrot",
    G: "Golf", H: "Hotel", I: "India", J: "Juliett", K: "Kilo", L: "Lima",
    M: "Mike", N: "November", O: "Oscar", P: "Papa", Q: "Quebec", R: "Romeo",
    S: "Sierra", T: "Tango", U: "Uniform", V: "Victor", W: "Whiskey",
    X: "X-ray", Y: "Yankee", Z: "Zulu",
  },
  spanish: {
    A: "Alicante", B: "Barcelona", C: "Cádiz", D: "Dinamarca", E: "España",
    F: "Francia", G: "Granada", H: "Huelva", I: "Italia", J: "Jaén", K: "Kilo",
    L: "Lugo", M: "Madrid", N: "Navarra", Ñ: "Ñoño", O: "Oviedo", P: "París",
    Q: "Queso", R: "Roma", S: "Sevilla", T: "Toledo", U: "Uruguay",
    V: "Valencia", W: "Washington", X: "Xilófono", Y: "Yegua", Z: "Zaragoza",
  },
} as const;

const digits = /^[0-9]$/;
const digitRun = /^[0-9]+$/;
const digitNames = {
  nato: ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"],
  spanish: ["cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve"],
};
const digitWords = {
  nato: new Map<string, string>([
    ...digitNames.nato.map((word, digit): [string, string] => [word, String(digit)]),
    ["tree", "3"], ["fife", "5"], ["niner", "9"],
  ]),
  spanish: new Map<string, string>(digitNames.spanish.map((word, digit): [string, string] => [word, String(digit)])),
};

function fold(value: string) {
  return value.normalize("NFC").toLowerCase().split("ñ")
    .map((part) => part.normalize("NFD").replace(/\p{M}/gu, "")).join("ñ");
}

const reverse = {
  nato: new Map([...Object.entries(SPELLING_ALPHABETS.nato).map(([letter, word]): [string, string] => [fold(word), letter]),
    ["alpha", "A"], ["juliet", "J"], ["xray", "X"], ["whisky", "W"]]),
  spanish: new Map(Object.entries(SPELLING_ALPHABETS.spanish).map(([letter, word]) => [fold(word), letter])),
};

export function spellText(text: string, alphabet: SpellingAlphabet) {
  const table: Readonly<Record<string, string>> = SPELLING_ALPHABETS[alphabet];
  const tokens: string[] = [];
  const unknown = new Set<string>();
  for (const character of text.normalize("NFC")) {
    if (/\s/u.test(character)) {
      if (tokens.length && tokens.at(-1) !== "/") tokens.push("/");
      continue;
    }

    const letter = fold(character).toUpperCase();
    const key = alphabet === "nato" && letter === "Ñ" ? "N" : letter;
    const word = digits.test(character) ? character : table[key];
    if (word) tokens.push(word);
    else unknown.add(character);
  }
  if (tokens.at(-1) === "/") tokens.pop();
  return { text: tokens.join(" "), unknown: [...unknown] };
}

export function readSpelling(text: string, alphabet: SpellingAlphabet) {
  const spelling = alphabet === "nato" ? text.replace(/(^|[\s,/])x\s+ray(?=$|[\s,/.;:!?])/giu, "$1X-ray") : text;
  const tokens = spelling.match(/\/|[^\s,\/]+/gu) ?? [];
  const letters: string[] = [];
  const unknown = new Set<string>();
  for (const raw of tokens) {
    if (raw === "/") {
      if (letters.length && letters.at(-1) !== " ") letters.push(" ");
      continue;
    }

    const token = raw.replace(/[.;:!?]+$/u, "");
    if (!token) continue;
    const word = fold(token);
    const letter = digitRun.test(token) ? token : digitWords[alphabet].get(word) ?? reverse[alphabet].get(word);
    if (letter) letters.push(letter);
    else unknown.add(token);
  }
  return { text: letters.join("").trimEnd(), unknown: [...unknown] };
}

export function spellingSpeechChunks(spelling: string, alphabet: SpellingAlphabet) {
  const chunks: string[] = [];
  let words: string[] = [];
  const tokens = spelling.split(" ").flatMap((token) => digitRun.test(token)
    ? Array.from(token, (digit) => digitNames[alphabet][Number(digit)]) : [token]);
  for (const token of tokens) {
    if (token === "/" || words.length === 16) {
      if (words.length) chunks.push(words.join(", ") + ".");
      words = [];
    }
    if (token && token !== "/") words.push(token);
  }
  if (words.length) chunks.push(words.join(", ") + ".");
  return chunks;
}

export function practiceAnswerMatches(answer: string, target: string) {
  return answer.trim().normalize("NFC").toUpperCase() === target;
}
