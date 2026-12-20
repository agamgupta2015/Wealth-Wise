import { FearDiagnosis, FearType } from "@/types";

/**
 * In-house fear classifier.
 *
 * A multinomial Naive Bayes model over words and character trigrams, trained when the
 * module loads on the labelled sentences below (English, Hinglish and Hindi). It runs
 * locally with no model API. Character trigrams let it cope with the many spellings of
 * Hinglish words ("doob", "dub", "doobega").
 *
 * The training set is small and hand-written; treat the output as a first read of what
 * worries the user, which the user can correct, not as a validated psychometric model.
 */
export const FEAR_LABELS: Record<FearType, string> = {
  loss: "Losing the money I put in",
  fraud: "Being cheated or the company disappearing",
  liquidity: "Money getting stuck when I need it",
  complexity: "Not understanding it or choosing wrong",
  hearsay: "Bad stories from family and friends",
};

const TRAINING: Record<FearType, string[]> = {
  loss: [
    "what if my money sinks in the share market",
    "I am scared I will lose everything in a crash",
    "the market can fall and my savings will be gone",
    "mutual funds are risky I can lose my capital",
    "FD is safe but stocks can go to zero",
    "I cannot afford to see my money go down",
    "paisa doob jayega to kya hoga",
    "mera paisa doob gaya to",
    "market gir gaya to nuksan ho jayega",
    "share market me paisa dub jata hai",
    "mujhe dar lagta hai ki loss ho jayega",
    "ghata ho gaya to kaun bharega",
    "पैसा डूब जाएगा तो क्या होगा",
    "मुझे डर है कि बाजार गिर गया तो नुकसान होगा",
    "शेयर मार्केट में पैसा डूब जाता है",
  ],
  fraud: [
    "these apps are a scam they will run away with my money",
    "what if the company shuts down and disappears",
    "I do not trust online investment apps it could be fraud",
    "how do I know this fund is not fake",
    "someone will cheat me and take my money",
    "is my money actually safe with this company or will they vanish",
    "company bhaag gayi to mera paisa kahan jayega",
    "ye sab fraud hai dhokha ho jayega",
    "app band ho gaya to paisa kaise milega",
    "online me thagi bahut hoti hai bharosa nahi hai",
    "koi scam to nahi hai ye",
    "kya ye company asli hai ya farzi",
    "कंपनी भाग गई तो मेरा पैसा कहां जाएगा",
    "यह सब धोखा है मुझे भरोसा नहीं",
    "ऐप बंद हो गया तो पैसा कैसे मिलेगा",
  ],
  liquidity: [
    "my money will get locked and I cannot withdraw in an emergency",
    "what if I need cash urgently and it is stuck",
    "can I take my money out any time",
    "I do not want a lock in period",
    "how many days does withdrawal take",
    "in FD I can break it any time but funds will block my money",
    "paisa lock ho jayega zarurat me nahi milega",
    "emergency me paisa nikal nahi paunga",
    "kab paisa wapas milega kitne din lagte hain",
    "paisa fas jayega to",
    "jab chahiye tab nikal sakta hu kya",
    "shaadi ya bimari me turant paisa chahiye hoga",
    "पैसा फंस जाएगा जरूरत पर नहीं मिलेगा",
    "क्या मैं कभी भी पैसा निकाल सकता हूं",
    "इमरजेंसी में पैसा तुरंत चाहिए होगा",
  ],
  complexity: [
    "I do not understand how mutual funds work",
    "there are thousands of funds how do I choose",
    "it is too complicated for me I only know FD",
    "I do not know what NAV or SIP means",
    "I am afraid of picking the wrong fund",
    "I have no time to track the market every day",
    "mujhe samajh nahi aata ye sab kaise kaam karta hai",
    "kaun sa fund lu itne saare hain",
    "bahut complicated hai mujhe sirf FD aati hai",
    "galat fund chun liya to",
    "mujhe share market ka gyan nahi hai",
    "roz market dekhne ka time nahi hai",
    "मुझे समझ नहीं आता यह कैसे काम करता है",
    "कौन सा फंड लूं इतने सारे हैं",
    "मुझे शेयर बाजार की जानकारी नहीं है",
  ],
  hearsay: [
    "my uncle lost all his money in shares",
    "my father says the stock market is gambling",
    "everyone in my family only buys gold and FD",
    "my friend lost money in 2020 so I stay away",
    "my parents will not allow me to invest in the market",
    "people say share market is satta",
    "mere chacha ka paisa share me doob gaya tha",
    "papa bolte hain share market jua hai",
    "ghar wale mana karte hain sirf sona aur FD lo",
    "mere dost ko bahut loss hua tha isliye",
    "log bolte hain ye satta hai",
    "rishtedar ne kaha tha mat karna",
    "पापा कहते हैं शेयर बाजार जुआ है",
    "मेरे चाचा का पैसा शेयर में डूब गया था",
    "घर वाले मना करते हैं सिर्फ सोना और एफडी लो",
  ],
};

const FEARS = Object.keys(TRAINING) as FearType[];
const MODEL_NAME = "In-house Naive Bayes (words + character trigrams, EN/Hinglish/Hindi)";

function featurize(text: string): string[] {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\u0900-\u097f\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1);

  const features: string[] = [];
  for (const word of words) {
    features.push(`w:${word}`);
    if (word.length >= 4) {
      const padded = `^${word}$`;
      for (let i = 0; i + 3 <= padded.length; i++) {
        features.push(`g:${padded.slice(i, i + 3)}`);
      }
    }
  }
  return features;
}

interface TrainedModel {
  vocab: Set<string>;
  counts: Record<FearType, Map<string, number>>;
  totals: Record<FearType, number>;
  /** Features that appear in only one class are the ones that carry signal. */
  classesPerFeature: Map<string, number>;
}

function train(): TrainedModel {
  const vocab = new Set<string>();
  const counts = {} as Record<FearType, Map<string, number>>;
  const totals = {} as Record<FearType, number>;
  const classesPerFeature = new Map<string, number>();

  for (const fear of FEARS) {
    const map = new Map<string, number>();
    let total = 0;
    for (const sentence of TRAINING[fear]) {
      for (const f of featurize(sentence)) {
        map.set(f, (map.get(f) || 0) + 1);
        vocab.add(f);
        total++;
      }
    }
    counts[fear] = map;
    totals[fear] = total;
    for (const f of map.keys()) {
      classesPerFeature.set(f, (classesPerFeature.get(f) || 0) + 1);
    }
  }
  return { vocab, counts, totals, classesPerFeature };
}

const MODEL = train();

export function classifyFear(text: string): FearDiagnosis {
  const features = featurize(text || "").filter((f) => MODEL.vocab.has(f));
  // Signal = known features that do not occur in every class.
  const distinctive = features.filter((f) => (MODEL.classesPerFeature.get(f) || 0) < FEARS.length);
  const lowSignal = distinctive.length < 2;

  const vocabSize = MODEL.vocab.size;
  const logScores = FEARS.map((fear) => {
    let score = Math.log(1 / FEARS.length);
    for (const f of features) {
      const count = MODEL.counts[fear].get(f) || 0;
      score += Math.log((count + 1) / (MODEL.totals[fear] + vocabSize));
    }
    return score;
  });

  // Temper Naive Bayes over-confidence so long inputs do not collapse to 100%.
  const temperature = Math.max(1, features.length / 4);
  const maxScore = Math.max(...logScores);
  const exps = logScores.map((s) => Math.exp((s - maxScore) / temperature));
  const sum = exps.reduce((a, b) => a + b, 0);

  const ranked = FEARS.map((fear, i) => ({
    fear,
    label: FEAR_LABELS[fear],
    probability: lowSignal ? (fear === "loss" ? 0.4 : 0.15) : Number((exps[i] / sum).toFixed(3)),
  })).sort((a, b) => b.probability - a.probability);

  return {
    ranked,
    primary: lowSignal ? "loss" : ranked[0].fear,
    lowSignal,
    model: MODEL_NAME,
  };
}
