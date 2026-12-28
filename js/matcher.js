// Milo's "ears": a transparent, rule-based reader for a learner's explanation.
// No AI, no network. Given one concept and some text, it returns:
//   verdict: "fix"       – the text contains a correct idea and no sign of the misconception
//            "reinforce" – the text backs the misconception and shows no correct idea
//            "mixed"     – both kinds of signal (Milo will ask which one they mean)
//            "unclear"   – neither (Milo will ask a follow-up question)
//   fixHits / reinforceHits: the exact phrases that triggered each signal
//   ignored: misconception phrases that were skipped because they were negated
//            ("they DON'T cancel") or attributed to someone else ("Milo thinks…")

(function (root) {
  function normalize(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[\u2018\u2019\u02bc`´]/g, "'")
      .replace(/[\u201c\u201d]/g, '"')
      .replace(/\s+/g, " ")
      .trim();
  }

  // A negation or attribution right before a misconception phrase cancels it.
  // It must sit in the same clause (no punctuation in between), within ~20 characters.
  const BEFORE = new RegExp(
    "\\b(not|no|never|isn't|isnt|doesn't|doesnt|don't|dont|won't|wont|can't|cant|cannot|" +
      "aren't|arent|wasn't|wasnt|didn't|didnt|nor|wrong that|false that|myth that|" +
      "you think|you said|you say|you thought|milo thinks|milo said|people think|people say|" +
      "it seems like|it looks like|it might seem|may seem|might think|would think|instead of|rather than|" +
      "you wrote|you put|you have|your note says|your notes say|milo wrote|change|replace|swap|cross out)" +
      "\\b[^.,;!?]{0,20}$"
  );
  // "…heavier falls faster, which is wrong" / "…is a myth"
  const AFTER = /^[^.;!?]{0,25}\b(is|that's|thats|which is|but that's|but thats|isn't|is not)\b[^.;!?]{0,6}\b(wrong|false|a myth|incorrect|not true|untrue|a misconception)\b/;

  function findAll(re, text) {
    const flags = re.flags.includes("g") ? re.flags : re.flags + "g";
    const g = new RegExp(re.source, flags);
    const out = [];
    let m;
    while ((m = g.exec(text)) !== null) {
      if (m[0].length === 0) { g.lastIndex++; continue; }
      out.push({ text: m[0], start: m.index, end: m.index + m[0].length });
    }
    return out;
  }

  function overlaps(a, b) {
    return a.start < b.end && b.start < a.end;
  }

  function dedupe(hits) {
    hits.sort((a, b) => a.start - b.start || b.end - a.end);
    const out = [];
    for (const h of hits) {
      if (!out.some((o) => h.start >= o.start && h.end <= o.end)) out.push(h);
    }
    return out;
  }

  function analyze(concept, rawText) {
    const text = normalize(rawText);
    let fixHits = [];
    let reinforceHits = [];
    const ignored = [];

    for (const re of concept.fix) fixHits.push(...findAll(re, text));
    for (const re of concept.reinforce) {
      for (const h of findAll(re, text)) {
        const before = text.slice(Math.max(0, h.start - 40), h.start);
        const after = text.slice(h.end, h.end + 45);
        if (BEFORE.test(before) || AFTER.test(after)) {
          ignored.push({ ...h, why: "negated" });
        } else {
          reinforceHits.push(h);
        }
      }
    }

    // When a correct phrase and a misconception phrase overlap, the longer
    // (more specific) one wins: "only cancel out if…" is a correct phrase,
    // but the "keep moving" inside "needs a force to keep moving" is not.
    const keepFix = fixHits.filter((f) => !reinforceHits.some((r) => overlaps(f, r) && r.end - r.start > f.end - f.start));
    const keepReinforce = reinforceHits.filter((r) => {
      const beaten = fixHits.some((f) => overlaps(f, r) && f.end - f.start >= r.end - r.start);
      if (beaten) ignored.push({ ...r, why: "inside a correct phrase" });
      return !beaten;
    });
    fixHits = keepFix;
    reinforceHits = keepReinforce;

    fixHits = dedupe(fixHits);
    reinforceHits = dedupe(reinforceHits);

    let verdict;
    if (fixHits.length && !reinforceHits.length) verdict = "fix";
    else if (reinforceHits.length && !fixHits.length) verdict = "reinforce";
    else if (fixHits.length && reinforceHits.length) {
      // Coursebook mode: Milo swapped one word. If the student gave the right word AND
      // explicitly rejected the wrong one somewhere ("glucose, not water"), other neutral
      // mentions of the wrong word ("water comes from the soil") shouldn't cancel that.
      verdict = concept.contrastWins && ignored.some((i) => i.why === "negated") ? "fix" : "mixed";
    }
    else verdict = "unclear";

    return { verdict, text, fixHits, reinforceHits, ignored };
  }

  const api = { analyze, normalize };
  if (typeof module !== "undefined") module.exports = api;
  else root.MiloMatcher = api;
})(typeof window !== "undefined" ? window : globalThis);
