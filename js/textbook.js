// Coursebook mode: turn any notes into things for Milo to get wrong. No AI.
//
// 1. Clean the text and split it into sections using headings it can detect.
// 2. Score key phrases with RAKE (Rapid Automatic Keyword Extraction).
// 3. Topics = sections (if the notes have headings) or the strongest key phrases.
// 4. For each chosen topic, pick a good fact sentence and make Milo "misremember" it:
//    - flip a polarity word (increases → decreases, inside → outside), or
//    - swap one key term for another key term from the same notes.
// 5. Build the same kind of concept object the physics pack uses, so the rest of
//    the app (matcher, conversation, Gap Report) works unchanged.

(function (root) {
  const STOP = new Set(("a about above after again against all also am an and any are aren't as at be because been before being below between both but by " +
    "can can't cannot could couldn't did didn't do does doesn't doing don't down during each either etc few for from further had hadn't has hasn't have haven't having he " +
    "her here hers herself him himself his how however i if in into is isn't it it's its itself just let's may me might more most much must mustn't my myself no nor not now " +
    "of off often on once only or other ought our ours ourselves out over own per same shall she should shouldn't so some such than that that's the their theirs them " +
    "themselves then there there's these they this those through thus to too under until up upon us use used uses using very via was wasn't we were weren't what when " +
    "where which while who whom whose why will with within without won't would wouldn't yet you your yours yourself yourselves called known example examples e.g i.e " +
    "one two three four five first second third many several various different important also therefore another however although whereas since like make makes made " +
    "get gets got called way ways thing things part parts kind type types lot lots well even still around").split(/\s+/));

  // Pairs of words that reverse a fact. Both directions are used.
  const FLIPS = [
    ["increases", "decreases"], ["increase", "decrease"], ["increased", "decreased"], ["increasing", "decreasing"],
    ["higher", "lower"], ["high", "low"], ["larger", "smaller"], ["greater", "smaller"], ["bigger", "smaller"],
    ["more", "less"], ["most", "least"], ["maximum", "minimum"], ["before", "after"], ["inside", "outside"],
    ["absorbs", "releases"], ["absorb", "release"], ["absorbed", "released"], ["gains", "loses"], ["gain", "lose"],
    ["positive", "negative"], ["always", "never"], ["faster", "slower"], ["fast", "slow"], ["hot", "cold"],
    ["warmer", "cooler"], ["stronger", "weaker"], ["strong", "weak"], ["rises", "falls"], ["rise", "fall"],
    ["above", "below"], ["heavier", "lighter"], ["longer", "shorter"], ["many", "few"], ["adds", "removes"],
    ["attract", "repel"], ["attracts", "repels"], ["expands", "contracts"], ["aerobic", "anaerobic"],
    ["endothermic", "exothermic"], ["prokaryotic", "eukaryotic"], ["producers", "consumers"], ["input", "output"],
    ["inputs", "outputs"], ["reactants", "products"], ["same", "different"], ["can", "cannot"], ["early", "late"],
    ["earlier", "later"], ["north", "south"], ["east", "west"], ["import", "export"], ["imports", "exports"],
    ["supply", "demand"], ["rich", "poor"], ["oxidation", "reduction"], ["donates", "accepts"], ["acidic", "basic"],
    ["dominant", "recessive"], ["direct", "indirect"], ["voluntary", "involuntary"], ["renewable", "nonrenewable"]
  ];
  const FLIP = new Map();
  for (const [a, b] of FLIPS) { if (!FLIP.has(a)) FLIP.set(a, b); if (!FLIP.has(b)) FLIP.set(b, a); }

  // Words too general to swap or blank out ("light energy" -> "light molecules" makes no sense).
  const GENERIC = new Set(("energy molecule cell cycle rate process stored system form level amount area time place number factor stage step result " +
    "structure side end start top bottom group set range value effect change idea case point line kind type piece unit lesson chapter section " +
    "people person thing material substance object body").split(/\s+/));
  const isGeneric = (t) => t.key.split(" ").every((w) => GENERIC.has(w));
  // Only terms that recur are safe to swap or blank (one-off RAKE phrases are often verb phrases).
  const swappable = (t) => !isGeneric(t) && (t.freq >= 2 || (t.n === 1 && t.wordFreq >= 2));

  const PRONOUN_START = /^(it|this|these|they|that|those|he|she|such|there|here|so|then|also|and|but|or|however|for example|e\.g\.)\b/i;

  function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  function stem(w) {
    w = w.toLowerCase();
    if (w.length > 5 && w.endsWith("ies")) return w.slice(0, -3) + "y";
    if (w.length > 4 && /(sses|shes|ches|xes)$/.test(w)) return w.slice(0, -2);
    if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss") && !w.endsWith("us") && !w.endsWith("is")) return w.slice(0, -1);
    return w;
  }
  const phraseKey = (p) => p.toLowerCase().split(/\s+/).map(stem).join(" ");
  const words = (s) => s.match(/[A-Za-z][A-Za-z'-]*/g) || [];
  const shuffle = (a, rnd) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  function seeded(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  function hash(str) { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

  // ---------- 1. Clean + sections ----------
  function isHeading(line, next) {
    const t = line.trim();
    if (!t) return null;
    let m = t.match(/^#{1,6}\s+(.+)$/);
    if (m) return m[1].trim();
    m = t.match(/^(?:chapter|unit|section|lesson|topic|part)\s+[\dIVX]+[\s:.\-–]+(.{3,70})$/i);
    if (m) return m[1].trim();
    m = t.match(/^\d+(?:\.\d+){0,3}\.?\s+([A-Za-z].{2,70})$/);
    if (m && !/[.,;:!?]$/.test(t) && words(m[1]).length <= 9) return m[1].trim();
    const w = words(t);
    if (w.length < 1 || w.length > 8 || /[.,;!?]$/.test(t) || t.length > 70) return null;
    if (!next || !next.trim()) {
      // a short line followed by a blank line still counts if it is clearly title-like
    }
    const content = w.filter((x) => !STOP.has(x.toLowerCase()));
    if (!content.length) return null;
    const caps = content.filter((x) => /^[A-Z]/.test(x)).length / content.length;
    if (t === t.toUpperCase() && /[A-Z]/.test(t) && w.length <= 8) return titleCase(t);
    if (caps >= 0.75 || t.endsWith(":")) return t.replace(/:$/, "");
    return null;
  }
  function titleCase(s) { return s.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase()); }

  function cleanLines(raw) {
    return String(raw || "")
      .replace(/\r\n?/g, "\n")
      .replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"')
      .replace(/(\w)-\n(\w)/g, "$1$2")           // re-join words hyphenated across lines
      .replace(/[ \t]+/g, " ")
      .split("\n");
  }

  function splitSentences(text) {
    const t = text.replace(/\s+/g, " ").trim();
    if (!t) return [];
    const protectedText = t.replace(/\b(e\.g|i\.e|etc|vs|approx|Fig|fig|Dr|Mr|Mrs|Ms|No|St)\./g, "$1\u0001");
    return protectedText
      .split(/(?<=[.!?])\s+(?=["'(]?[A-Z0-9])/)
      .map((s) => s.replace(/\u0001/g, ".").trim())
      .filter(Boolean);
  }

  function sectionize(raw) {
    const lines = cleanLines(raw);
    const sections = [];
    let cur = { title: null, text: [] };
    for (let i = 0; i < lines.length; i++) {
      const h = isHeading(lines[i], lines[i + 1]);
      if (h) {
        if (cur.text.join(" ").trim()) sections.push(cur);
        cur = { title: h, text: [] };
      } else if (lines[i].trim()) {
        cur.text.push(lines[i].trim());
      } else {
        cur.text.push("\n");
      }
    }
    if (cur.text.join(" ").trim()) sections.push(cur);
    return sections.map((s) => {
      const body = s.text.join(" ").replace(/ ?\n ?/g, " ");
      return { title: s.title, sentences: splitSentences(body) };
    });
  }

  // ---------- 2. RAKE ----------
  function rake(sentences) {
    const phrases = [];
    for (const s of sentences) {
      const toks = s.toLowerCase().split(/[^a-z'-]+/);
      let cur = [];
      const flush = () => { if (cur.length && cur.length <= 3) phrases.push(cur.join(" ")); cur = []; };
      for (const tok of toks) {
        const w = tok.replace(/^['-]+|['-]+$/g, "");
        if (!w || STOP.has(w) || w.length < 3 || FLIP.has(w)) flush();
        else cur.push(w);
      }
      flush();
    }
    const freq = new Map(), degree = new Map(), phraseFreq = new Map(), surface = new Map();
    for (const p of phrases) {
      const ws = p.split(" ");
      for (const w of ws) {
        const k = stem(w);
        freq.set(k, (freq.get(k) || 0) + 1);
        degree.set(k, (degree.get(k) || 0) + ws.length);
      }
      const key = phraseKey(p);
      phraseFreq.set(key, (phraseFreq.get(key) || 0) + 1);
      if (!surface.has(key)) surface.set(key, p);
    }
    const out = [];
    for (const [key, f] of phraseFreq) {
      const ws = key.split(" ");
      const score = ws.reduce((a, w) => a + degree.get(w) / freq.get(w), 0);
      // RAKE score, weighted by how often the phrase appears
      out.push({ key, phrase: surface.get(key), n: ws.length, freq: f, wordFreq: Math.min(...ws.map((w) => freq.get(w))), score: score * Math.log2(1 + f) });
    }
    return out.sort((a, b) => b.score - a.score);
  }

  // ---------- 3. Analyse ----------
  function analyse(raw) {
    const sections = sectionize(raw);
    const all = sections.flatMap((s) => s.sentences);
    const ranked = rake(all);
    const minFreq = all.length > 25 ? 2 : 1;
    // Key terms: phrases that recur, or single words that recur a lot.
    const terms = ranked.filter((r) => (r.freq >= minFreq || r.wordFreq >= 3) && r.phrase.length >= 4).slice(0, 60);

    const titled = sections.filter((s) => s.title && s.sentences.filter(goodSentence).length >= 2);
    let topics;
    if (titled.length >= 2) {
      topics = titled.map((s, i) => ({
        id: "t" + i,
        name: s.title,
        sentences: s.sentences,
        terms: topTermsFor(s.sentences, terms).slice(0, 5).map((t) => t.phrase),
        from: "heading"
      }));
    } else {
      const picked = [];
      for (const r of ranked) {
        if (picked.length >= 10) break;
        if (r.freq < Math.max(2, minFreq) && r.wordFreq < 3) continue;
        if (r.phrase.length < 4) continue;
        if (picked.some((p) => p.key.split(" ").some((w) => r.key.split(" ").includes(w)))) continue;
        const sents = all.filter((s) => containsPhrase(s, r.phrase));
        if (sents.filter(goodSentence).length < 1) continue;
        picked.push({ ...r, sents });
      }
      topics = picked.map((r, i) => ({ id: "t" + i, name: titleCase(r.phrase), sentences: r.sents, terms: [r.phrase], from: "keyphrase" }));
    }
    return { sections, sentenceCount: all.length, wordCount: words(String(raw)).length, terms, topics };
  }

  function topTermsFor(sentences, terms) {
    const text = sentences.join(" ");
    return terms.filter((t) => containsPhrase(text, t.phrase));
  }

  function phraseRegex(phrase) {
    const ws = phrase.toLowerCase().split(/\s+/).map((w) => escapeRe(stem(w)));
    const last = ws.pop();
    return new RegExp("\\b" + (ws.length ? ws.join("\\s+") + "\\s+" : "") + last + "(s|es|'s)?\\b", "i");
  }
  function containsPhrase(sentence, phrase) { return phraseRegex(phrase).test(sentence); }

  function goodSentence(s) {
    const n = words(s).length;
    return n >= 7 && n <= 40 && /[.!]$/.test(s) && !/\?/.test(s) && !PRONOUN_START.test(s) && !/^[\d(]/.test(s);
  }

  // ---------- 4. Make Milo misremember ----------
  function corrupt(sentence, terms, topic, rnd) {
    // a) flip a polarity word
    const toks = sentence.split(/(\b[A-Za-z]+\b)/);
    const flipIdx = [];
    toks.forEach((t, i) => { if (FLIP.has(t.toLowerCase())) flipIdx.push(i); });
    if (flipIdx.length) {
      const i = flipIdx[0];
      const orig = toks[i];
      let rep = FLIP.get(orig.toLowerCase());
      if (/^[A-Z]/.test(orig)) rep = rep[0].toUpperCase() + rep.slice(1);
      const out = toks.slice(); out[i] = rep;
      return { kind: "flip", right: orig.toLowerCase(), wrong: rep.toLowerCase(), wrongSentence: out.join("") };
    }
    // b) swap a key term for another key term from the notes
    const inSent = terms.filter((t) => containsPhrase(sentence, t.phrase) && swappable(t) && !hyphenAttached(sentence, t.phrase));
    const topicKeys = new Set((topic.terms || []).map(phraseKey));
    const candidates = inSent
      .filter((t) => !topicKeys.has(t.key) || inSent.length === 1)
      .sort((a, b) => b.score - a.score);
    for (const a of candidates) {
      const pool = terms.filter((t) => t.key !== a.key && swappable(t) && !containsPhrase(sentence, t.phrase) &&
        !t.key.split(" ").some((w) => a.key.split(" ").includes(w)) && Math.abs(t.n - a.n) <= 1);
      if (!pool.length) continue;
      const sameLen = pool.filter((t) => t.n === a.n);
      const choices = (sameLen.length ? sameLen : pool).slice(0, 8);
      const b = choices[Math.floor(rnd() * choices.length)];
      const re = new RegExp(phraseRegex(a.phrase).source, "gi");
      const wrongSentence = sentence.replace(re, (m) => matchCase(m, b.phrase));
      if (wrongSentence === sentence) continue;
      return { kind: "swap", right: a.phrase, wrong: b.phrase, wrongSentence };
    }
    return null;
  }
  function hyphenAttached(sentence, phrase) {
    const m = sentence.match(phraseRegex(phrase));
    if (!m) return false;
    const before = sentence[m.index - 1], after = sentence[m.index + m[0].length];
    return before === "-" || after === "-";
  }
  function matchCase(src, rep) {
    if (src === src.toUpperCase() && src.length > 1) return rep.toUpperCase();
    if (/^[A-Z]/.test(src)) return rep[0].toUpperCase() + rep.slice(1);
    return rep;
  }

  function sentenceScore(s, topic) {
    let sc = 0;
    if (/\b(is|are|was|were)\b/.test(s)) sc += 1;
    if (/\b(called|known as|refers to|means|defined as|is the|are the)\b/i.test(s)) sc += 2;
    if (/\b(because|so that|which means|causes?|leads? to|results? in|therefore)\b/i.test(s)) sc += 1.5;
    if ([...s.toLowerCase().matchAll(/\b[a-z]+\b/g)].some((m) => FLIP.has(m[0]))) sc += 3;
    if ((topic.terms || []).some((t) => containsPhrase(s, t))) sc += 1;
    const n = words(s).length;
    if (n > 30) sc -= 1;
    return sc;
  }

  function cloze(sentence, terms, avoidKeys, rnd) {
    const inSent = terms.filter((t) => containsPhrase(sentence, t.phrase) && !avoidKeys.has(t.key) && swappable(t) && !hyphenAttached(sentence, t.phrase));
    if (!inSent.length) return null;
    const a = inSent.sort((x, y) => y.score - x.score)[0];
    const re = new RegExp(phraseRegex(a.phrase).source, "i");
    const blanked = sentence.replace(re, "_____");
    if (blanked === sentence) return null;
    const pool = terms.filter((t) => t.key !== a.key && swappable(t) && !containsPhrase(sentence, t.phrase) && Math.abs(t.n - a.n) <= 1 &&
      !t.key.split(" ").some((w) => a.key.split(" ").includes(w)));
    const distract = shuffle(pool.slice(0, 15), rnd).slice(0, 2);
    if (distract.length < 2) return null;
    return { blanked, answer: a.phrase, distract: distract.map((d) => d.phrase) };
  }

  const CONFIDENT = [
    "I'm like 100% sure. I even underlined it 😤",
    "Pretty sure this is going to be on the test 📝",
    "I wrote it in my neatest handwriting, so it must be right ✨",
    "My hamster agrees with me, by the way 🐹",
    "I highlighted it in three colors. Very official 🖍️"
  ];

  function buildQuestion(topic, analysis, opts) {
    const rnd = seeded(hash(topic.name + (opts && opts.seed || "")));
    const terms = analysis.terms;
    const ranked = topic.sentences.filter(goodSentence)
      .map((s) => ({ s, sc: sentenceScore(s, topic) }))
      .sort((a, b) => b.sc - a.sc);
    const used = (opts && opts.used) || new Set();
    for (const { s } of ranked) {
      if (used.has(s)) continue;
      const c = corrupt(s, terms, topic, rnd);
      if (!c) continue;
      // transfer: a different sentence from the same topic, as fill-in-the-gap
      let t = null;
      const avoid = new Set([phraseKey(c.right), phraseKey(c.wrong)]);
      for (const other of shuffle(topic.sentences.filter((x) => x !== s && goodSentence(x)), rnd)) {
        t = cloze(other, terms, avoid, rnd);
        if (t) break;
      }
      let transfer;
      if (t) {
        transfer = {
          q: `Okay, quiz me back! Fill the gap in this other bit of your notes: “${t.blanked}”`,
          options: [
            { t: t.answer, correct: true },
            { t: t.distract[0] },
            { t: t.distract[1] }
          ]
        };
      } else {
        const other = terms.find((x) => !avoid.has(x.key) && !containsPhrase(s, x.phrase));
        transfer = {
          q: `Okay, quiz me! What should go in the gap? “${s.replace(new RegExp("\\b" + escapeRe(c.right) + "\\b", "i"), "_____")}”`,
          options: [
            { t: c.right, correct: true },
            { t: c.wrong, misconception: true },
            ...(other ? [{ t: other.phrase }] : [])
          ]
        };
      }
      used.add(s);
      const rightRe = c.kind === "flip" ? flipRegex(c.right) : phraseRegex(c.right);
      const wrongRe = c.kind === "flip" ? flipRegex(c.wrong) : phraseRegex(c.wrong);
      return {
        id: "gen-" + topic.id,
        generated: true,
        contrastWins: true,
        title: topic.name,
        heading: `Milo's notes: ${topic.name}`,
        law: "From your notes",
        scene: `Milo copied a line from your notes on “${topic.name}”… but something got mixed up.`,
        milo: `I wrote this down from the part about <strong>${escapeHtml(topic.name)}</strong>:<span class="note">“${escapeHtml(c.wrongSentence)}”</span>${CONFIDENT[Math.floor(rnd() * CONFIDENT.length)]}`,
        truth: s,
        truthLabel: "What your notes actually say",
        review: `The part of your notes about “${topic.name}”.`,
        fix: [rightRe],
        reinforce: [wrongRe, /^(yes|yeah|yep|yup|ya|correct|right|true|exactly|that's (right|correct|true)|thats (right|correct|true)|i agree|agreed|looks (right|good))\b/],
        replies: {
          fixed: pickFrom(rnd, [
            `OHHH. So it's “${c.right}”, not “${c.wrong}”! Fixing my notes right now ✏️`,
            `Wait, “${c.right}”?! My whole page is wrong 🙈 Thank you!`,
            `Ahh, “${c.right}”! That actually makes way more sense.`
          ]),
          reinforced: pickFrom(rnd, [
            `Yesss! “${c.wrong}”, just like I wrote. High five ✋`,
            `See? I knew it was “${c.wrong}”. My notes are perfect 😌`
          ]),
          probe: pickFrom(rnd, [
            "Hmm, but which word in my note is wrong? What should it say instead? 🤔",
            "Okay… so what should I change in my note, exactly?"
          ]),
          clarify: "Now I'm confused 😵‍💫 Which one is what your notes say?"
        },
        clarify: { right: s, wrong: c.wrongSentence },
        transfer,
        meta: { kind: c.kind, right: c.right, wrong: c.wrong }
      };
    }
    return null;
  }
  function flipRegex(word) {
    const base = word.toLowerCase();
    const root = base.length > 5 ? base.replace(/(es|s|ed|ing|d)$/, "") : base;
    return new RegExp("\\b" + escapeRe(root) + (root === base ? "" : "\\w*") + "\\b", "i");
  }
  function pickFrom(rnd, arr) { return arr[Math.floor(rnd() * arr.length)]; }
  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

  function buildQuestions(analysis, topicIds, opts) {
    const out = [];
    const o = { ...(opts || {}), used: new Set() };
    for (const t of analysis.topics.filter((x) => topicIds.includes(x.id))) {
      const q = buildQuestion(t, analysis, o);
      if (q) out.push(q);
    }
    return out;
  }

  const api = { analyse, buildQuestions, buildQuestion, splitSentences, rake, phraseRegex, goodSentence };
  if (typeof module !== "undefined") module.exports = api;
  else root.MiloBook = api;
})(typeof window !== "undefined" ? window : globalThis);
