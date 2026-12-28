(function () {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const stripTags = (s) => String(s).replace(/<[^>]+>/g, "");
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  const STATUS = {
    fixed: { label: "Fixed", cls: "fixed" },
    partial: { label: "Partly fixed", cls: "partial" },
    agreed: { label: "Agreed with Milo", cls: "agreed" },
    none: { label: "Not addressed", cls: "none" }
  };

  let S = null; // the running session
  let sampleMode = false;
  let runToken = 0; // cancels pending timers when a session is abandoned
  let book = null; // { analysis, questions: Map(topicId -> concept|null) }

  // ---------- navigation ----------
  function show(id) {
    document.querySelectorAll(".view").forEach((v) => v.classList.toggle("active", v.id === id));
    window.scrollTo({ top: 0 });
    const h = document.querySelector(`#${id} h1`);
    if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
  }
  document.querySelectorAll("[data-goto]").forEach((b) =>
    b.addEventListener("click", () => {
      if (b.dataset.goto === "home") abandon();
      show(b.dataset.goto);
    })
  );

  // ---------- Milo on the home page ----------
  const HERO_LINES = [
    ["neutral", "Hi! I'm Milo. I take <em>excellent</em> notes. Mostly."],
    ["smug", "I'm basically a genius. Ask anyone. (Don't ask anyone.)"],
    ["confused", "Wait, is mitochondria the powerhouse of the… library?"],
    ["excited", "Ooh, are we studying? I LOVE studying!"],
    ["thinking", "Hmm. If I fall asleep in class, do I still learn by osmosis?"],
    ["happy", "Teach me something and I'll owe you a snack 🍪"]
  ];
  let heroI = 0;
  function renderHero() {
    const [mood, line] = HERO_LINES[heroI % HERO_LINES.length];
    $("#hero-char").innerHTML = Milo.svg(mood, "big");
    $("#hero-bubble").innerHTML = line;
  }
  $("#hero-char").addEventListener("click", () => { heroI++; renderHero(); });
  $("#hero-char").title = "Poke Milo";
  $("#logo-milo").innerHTML = Milo.svg("happy");

  // ---------- notes → topics ----------
  const notesStatus = (t) => ($("#notes-status").textContent = t);
  const startStatus = (t) => ($("#start-status").textContent = t);

  $("#notes-input").addEventListener("input", () => {
    const n = ($("#notes-input").value.match(/[A-Za-z]+/g) || []).length;
    notesStatus(n ? `${n.toLocaleString()} words` : "");
  });

  $("#sample-notes-btn").addEventListener("click", async () => {
    try {
      const res = await fetch("samples/photosynthesis.txt");
      if (!res.ok) throw new Error();
      $("#notes-input").value = await res.text();
      $("#notes-input").dispatchEvent(new Event("input"));
      analyseNotes();
    } catch {
      notesStatus("Couldn't load the sample. Open the page through a web server.");
    }
  });

  $("#file-input").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    notesStatus(`Reading ${file.name}…`);
    try {
      const text = /\.pdf$/i.test(file.name) || file.type === "application/pdf" ? await pdfToText(file) : await file.text();
      if (!text.trim()) throw new Error("No text found. Scanned PDFs (pictures of pages) don't have text Milo can read.");
      $("#notes-input").value = text;
      $("#notes-input").dispatchEvent(new Event("input"));
      analyseNotes();
    } catch (err) {
      notesStatus(err && err.message ? err.message : "Couldn't read that file.");
    }
    e.target.value = "";
  });

  async function pdfToText(file) {
    const base = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/";
    const pdfjs = await import(base + "pdf.min.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = base + "pdf.worker.min.mjs";
    const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
    const pages = [];
    const max = Math.min(doc.numPages, 150);
    for (let p = 1; p <= max; p++) {
      notesStatus(`Reading page ${p} of ${max}…`);
      const tc = await (await doc.getPage(p)).getTextContent();
      pages.push(tc.items.map((it) => it.str + (it.hasEOL ? "\n" : " ")).join(""));
    }
    return pages.join("\n\n");
  }

  $("#analyse-btn").addEventListener("click", analyseNotes);

  function analyseNotes() {
    const text = $("#notes-input").value;
    const n = (text.match(/[A-Za-z]+/g) || []).length;
    if (n < 60) {
      notesStatus("Milo needs a bit more to read: at least a paragraph or two.");
      $("#notes-input").focus();
      return;
    }
    const analysis = MiloBook.analyse(text);
    const used = new Set(); // each sentence is used for at most one topic
    const questions = new Map(analysis.topics.map((t) => [t.id, MiloBook.buildQuestion(t, analysis, { used })]));
    book = { analysis, questions };
    const usable = analysis.topics.filter((t) => questions.get(t.id));
    if (!usable.length) {
      notesStatus("Milo couldn't find facts to work with. Try notes with full sentences and a few headings.");
      $("#topics-panel").hidden = true;
      return;
    }
    $("#topics-sub").textContent = `Milo read ${analysis.wordCount.toLocaleString()} words and found ${analysis.topics.length} topic${analysis.topics.length === 1 ? "" : "s"}` +
      `${analysis.topics[0].from === "heading" ? " from your headings" : " from repeated key phrases"}. Pick up to 8.`;
    let on = 0;
    $("#topic-picker").innerHTML = analysis.topics.map((t) => {
      const ok = !!questions.get(t.id);
      const checked = ok && on++ < 6;
      return `<li><label class="${ok ? "" : "disabled"}"><input type="checkbox" value="${t.id}" ${checked ? "checked" : ""} ${ok ? "" : "disabled"}>
        <span><strong>${esc(t.name)}</strong><span class="law">${ok ? esc(t.terms.slice(0, 4).join(" · ") || `${t.sentences.length} sentences`) : "Not enough facts here for Milo"}</span></span></label></li>`;
    }).join("");
    $("#topics-panel").hidden = false;
    notesStatus(`${n.toLocaleString()} words ✓`);
    $("#topics-panel").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // Claude key (optional)
  try {
    const saved = localStorage.getItem("milo-claude-key");
    if (saved) { $("#claude-key").value = saved; $("#claude-remember").checked = true; }
    const m = localStorage.getItem("milo-claude-model");
    if (m) $("#claude-model").value = m;
  } catch { /* storage blocked */ }

  $("#start-notes-btn").addEventListener("click", async () => {
    if (!book) return;
    const ids = [...document.querySelectorAll("#topic-picker input:checked")].map((i) => i.value).slice(0, 8);
    if (!ids.length) { startStatus("Pick at least one topic."); return; }
    const key = $("#claude-key").value.trim();
    let queue = ids.map((id) => book.questions.get(id)).filter(Boolean);
    if (key) {
      const model = $("#claude-model").value;
      try {
        if ($("#claude-remember").checked) { localStorage.setItem("milo-claude-key", key); localStorage.setItem("milo-claude-model", model); }
        else { localStorage.removeItem("milo-claude-key"); }
      } catch { /* storage blocked */ }
      const btn = $("#start-notes-btn");
      btn.disabled = true;
      startStatus("Claude is writing Milo's mistakes…");
      try {
        const topics = book.analysis.topics.filter((t) => ids.includes(t.id));
        const gen = await MiloClaude.generate(topics, { apiKey: key, model });
        if (gen.length) queue = gen;
        startStatus("");
      } catch (err) {
        startStatus(`Claude didn't work (${(err && err.message || "error").slice(0, 120)}). Using Milo's own mistakes instead.`);
        await new Promise((r) => setTimeout(r, 1800));
      }
      btn.disabled = false;
    }
    start(queue, false);
  });

  $("#physics-btn").addEventListener("click", () => start(CONCEPTS.slice(), false));
  $("#sample-btn").addEventListener("click", () => start(CONCEPTS.slice(), true));

  // ---------- rules list on the How page ----------
  $("#rules-list").innerHTML = CONCEPTS.map(
    (c, i) => `<details><summary>${i + 1}. ${esc(c.title)}</summary>
      <p><strong>Milo says:</strong> ${stripTags(c.milo)}</p>
      <p><strong>What's actually true:</strong> ${esc(c.truth)}</p>
      <h4>Phrases that show the correct idea</h4>
      <div>${c.fix.map((r) => `<code>${esc(r.source)}</code>`).join("")}</div>
      <h4>Phrases that back the misconception</h4>
      <div>${c.reinforce.map((r) => `<code>${esc(r.source)}</code>`).join("")}</div>
      <h4>Quiz-back question</h4>
      <p>${esc(c.transfer.q.replace(/^Okay, test me\. /, ""))}</p>
    </details>`
  ).join("");

  // ---------- chat helpers ----------
  const chat = () => $("#chat");
  function scrollDown() {
    requestAnimationFrame(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" }));
  }
  function wait(ms) {
    const token = runToken;
    return new Promise((res, rej) => setTimeout(() => (token === runToken ? res() : rej("cancelled")), ms));
  }
  function setStage(mood) {
    $("#stage-milo").innerHTML = Milo.svg(mood, "big");
  }
  async function miloSays(html, { delay, mood = "neutral" } = {}) {
    const row = document.createElement("div");
    row.className = "row milo";
    row.innerHTML = Milo.svg("thinking", "avatar") + '<div class="bubble milo"><span class="typing" aria-label="Milo is typing"><i></i><i></i><i></i></span></div>';
    chat().appendChild(row);
    setStage("thinking");
    scrollDown();
    const ms = delay != null ? delay : Math.min(1400, 450 + stripTags(html).length * 6) * (sampleMode ? 0.6 : 1);
    await wait(ms);
    row.querySelector(".avatar").outerHTML = Milo.svg(mood, "avatar");
    row.querySelector(".bubble").innerHTML = html;
    setStage(mood);
    scrollDown();
  }
  function youSay(text) {
    const row = document.createElement("div");
    row.className = "row you";
    row.innerHTML = `<div class="bubble you">${esc(text)}</div>`;
    chat().appendChild(row);
    scrollDown();
  }
  const VERDICT_TEXT = {
    fix: "correct idea → Milo updates his thinking",
    reinforce: "backs Milo's mistake → Milo agrees with you",
    mixed: "both kinds of phrase → Milo asks which you mean",
    unclear: "nothing recognized → Milo asks a follow-up"
  };
  function inspect(a) {
    const d = document.createElement("div");
    d.className = "inspect";
    const chips = [
      ...a.fixHits.map((h) => `<span class="chip fix">✓ ${esc(h.text)}</span>`),
      ...a.reinforceHits.map((h) => `<span class="chip mis">✗ ${esc(h.text)}</span>`),
      ...a.ignored.map((h) => `<span class="chip ign" title="ignored: ${esc(h.why)}">${esc(h.text)}</span>`)
    ].join("");
    d.innerHTML = `<b>Milo heard:</b> ${chips || "<em>no phrases he knows</em>"}<br><b>Verdict:</b> ${VERDICT_TEXT[a.verdict]}`;
    chat().appendChild(d);
  }

  // ---------- brain meter ----------
  function renderBrain() {
    const segs = S.queue.map((c, i) => {
      const r = S.results[i];
      const cls = r ? STATUS[r.status].cls : i === S.idx ? "current" : "";
      return `<span class="seg ${cls}" title="${esc(c.title)}"></span>`;
    }).join("");
    const fixed = S.results.filter((r) => r.status === "fixed").length;
    $("#brain").innerHTML = `<span class="brain-label">🧠 Milo's brain</span><span class="segs">${segs}</span><span class="brain-count">${fixed}/${S.queue.length} fixed</span>`;
  }

  // ---------- input modes ----------
  let pendingChoice = null;
  function showText(placeholder) {
    $("#choices").hidden = true;
    $("#explain-form").hidden = false;
    const ta = $("#explain-input");
    ta.value = "";
    ta.placeholder = placeholder || "Explain it to Milo in your own words…";
    ta.disabled = sampleMode;
    $("#send-btn").disabled = sampleMode;
    $("#unsure-btn").disabled = sampleMode;
    if (!sampleMode) ta.focus({ preventScroll: true });
    scrollDown();
    autoplay();
  }
  function showChoices(prompt, options) {
    $("#explain-form").hidden = true;
    const box = $("#choices");
    box.hidden = false;
    box.innerHTML = (prompt ? `<p class="prompt">${esc(prompt)}</p>` : "") + options.map((o, i) =>
      `<button class="choice${o.muted ? " muted" : ""}${o.next ? " next" : ""}" data-i="${i}" ${sampleMode ? "disabled" : ""}><span class="key">${o.key || String.fromCharCode(65 + i)}</span><span>${esc(o.t)}</span></button>`
    ).join("");
    return new Promise((resolve) => {
      pendingChoice = { options, resolve };
      box.querySelectorAll(".choice").forEach((b) => b.addEventListener("click", () => pick1(Number(b.dataset.i))));
      if (!sampleMode) box.querySelector(".choice").focus({ preventScroll: true });
      scrollDown();
      autoplay();
    });
  }
  function pick1(i) {
    if (!pendingChoice) return;
    const { options, resolve } = pendingChoice;
    pendingChoice = null;
    $("#choices").innerHTML = "";
    resolve(options[i]);
  }
  function hideInputs() {
    $("#explain-form").hidden = true;
    $("#choices").hidden = true;
  }
  function shuffle(a) {
    const b = a.slice();
    for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
    return b;
  }

  // ---------- session ----------
  function abandon() {
    runToken++;
    S = null;
    sampleMode = false;
    pendingChoice = null;
  }

  function start(queue, isSample) {
    abandon();
    sampleMode = isSample;
    if (!queue.length) return;
    S = { queue, idx: -1, results: [], script: null };
    $("#sample-note").hidden = !isSample;
    if (isSample) $("#inspect-toggle").checked = true;
    document.body.classList.toggle("inspecting", $("#inspect-toggle").checked);
    show("session");
    nextConcept().catch(() => {});
  }

  const ASK_LINES = [
    "Can you explain what's really going on? Use your own words!",
    "Am I right? If not, explain it to me like I'm five 🙏",
    "Tell me what you think, in your own words."
  ];

  async function nextConcept() {
    S.idx++;
    if (S.idx >= S.queue.length) return finish();
    const c = S.queue[S.idx];
    S.cur = { c, texts: [], analyses: [], own: null, clar: null, transfer: null, attempts: 0 };
    S.script = sampleMode ? (SAMPLE[c.id] || []).slice() : null;
    $("#progress-label").textContent = `Idea ${S.idx + 1} of ${S.queue.length} · ${c.law}`;
    $("#session-h").textContent = c.heading || "Milo thinks: " + c.title;
    $("#scene").textContent = c.scene;
    renderBrain();
    chat().innerHTML = "";
    hideInputs();
    await miloSays(c.milo, { mood: "smug" });
    await miloSays(pick(ASK_LINES), { delay: 500, mood: "neutral" });
    showText();
  }

  async function onExplain(text, unsure) {
    const cur = S.cur, c = cur.c;
    hideInputs();
    youSay(unsure ? "I'm not sure." : text);
    const a = unsure
      ? { verdict: "unclear", text: "", fixHits: [], reinforceHits: [], ignored: [] }
      : MiloMatcher.analyze(c, text);
    if (!unsure) { cur.texts.push(text); cur.analyses.push(a); inspect(a); }
    cur.attempts++;

    if (a.verdict === "fix") {
      cur.own = "fix";
      await miloSays(c.replies.fixed, { mood: "excited" });
      Milo.confetti($("#stage-milo"));
      return askTransfer();
    }
    if (a.verdict === "reinforce") {
      cur.own = "reinforce";
      await miloSays(c.replies.reinforced, { mood: "happy" });
      return askTransfer();
    }
    if (a.verdict === "mixed") {
      cur.own = "mixed";
      await miloSays("Hmm, part of that sounds like one idea and part sounds like the opposite 🤨", { mood: "confused" });
      return askClarify();
    }
    if (cur.attempts < 2 && !unsure) {
      await miloSays(c.replies.probe, { mood: "confused" });
      return showText("Try explaining it another way…");
    }
    return askClarify();
  }

  async function askClarify() {
    const c = S.cur.c;
    await miloSays(c.replies.clarify, { mood: "confused" });
    const opts = shuffle([{ t: c.clarify.right, v: "right" }, { t: c.clarify.wrong, v: "wrong" }]);
    opts.push({ t: "I'm not sure either.", v: "unsure", muted: true });
    const o = await showChoices("Pick the one closest to what you think:", opts);
    youSay(o.t);
    S.cur.clar = o.v;
    if (o.v === "right") await miloSays(c.replies.fixed, { mood: "excited" });
    else if (o.v === "wrong") await miloSays(c.replies.reinforced, { mood: "happy" });
    else await miloSays("Okay, no worries. Let's figure it out together with a question.", { mood: "neutral" });
    return askTransfer();
  }

  async function askTransfer() {
    const c = S.cur.c;
    await miloSays(esc(c.transfer.q), { mood: "thinking" });
    const o = await showChoices("Which answer should Milo pick?", shuffle(c.transfer.options));
    youSay(o.t);
    S.cur.transfer = o;
    if (o.correct) {
      await miloSays(pick(["Okay, I think that actually makes sense now. Thanks! 🙌", "Yes! My brain just grew three sizes 🧠✨", "Got it! You're a way better teacher than my textbook."]), { mood: "happy" });
    } else if (o.misconception) {
      await miloSays(pick(["Yeah, that's what I'd pick too 😌", "Great minds think alike! …right? 😎"]), { mood: "smug" });
    } else {
      await miloSays(pick(["Hmm, I'm not sure that's it either. I'll keep thinking 🤔", "Huh. Now we're BOTH confused 😵‍💫"]), { mood: "confused" });
    }
    S.results.push(score(S.cur));
    renderBrain();
    if (S.results[S.results.length - 1].status === "fixed") Milo.confetti($("#brain"));
    const last = S.idx + 1 >= S.queue.length;
    await showChoices("", [{ t: last ? "See Milo's report card →" : "Next idea →", key: "→", next: true }]);
    return nextConcept();
  }

  // ---------- scoring ----------
  function score(cur) {
    const tr = cur.transfer || {};
    const reasons = [];
    let status;
    if (cur.own === "fix" && tr.correct) status = "fixed";
    else if (cur.own === "fix") status = "partial";
    else if (cur.own === "reinforce" || cur.clar === "wrong" || tr.misconception) status = "agreed";
    else if (tr.correct || cur.clar === "right") status = "partial";
    else status = "none";

    let verdict;
    const c = cur.c;
    if (status === "fixed") verdict = "You explained the correct idea in your own words, and you got Milo's quiz-back question right.";
    else if (status === "partial" && cur.own === "fix" && tr.misconception) verdict = "Your explanation had the correct idea, but on the quiz-back you picked Milo's mistake. The idea may not be solid yet.";
    else if (status === "partial" && cur.own === "fix") verdict = "Your explanation had the correct idea, but the quiz-back question tripped you up.";
    else if (status === "partial" && tr.correct && cur.clar === "right") verdict = "You got there with a nudge: you picked the correct idea when Milo offered two options, and got the quiz-back right. Next time, try explaining it in your own words.";
    else if (status === "partial" && tr.correct) verdict = "You got the quiz-back right, but your explanation didn't show why. Try putting the reason into words.";
    else if (status === "partial") verdict = "You picked the correct idea when Milo offered options, but the quiz-back didn't go right.";
    else if (status === "agreed") {
      const why = [];
      if (cur.own === "reinforce") why.push("your explanation backed his idea");
      if (cur.clar === "wrong") why.push("you picked his version when he asked which you meant");
      if (tr.misconception) why.push("you chose his idea in the quiz-back");
      verdict = `You agreed with Milo's mistake: ${why.join(", and ")}. This is worth a closer look.`;
      if (tr.correct) verdict += " (You did get the quiz-back right, so you may be partly there.)";
    } else verdict = "Milo couldn't tell what you think about this one.";

    let ev = null;
    for (let i = cur.analyses.length - 1; i >= 0; i--) {
      if (cur.analyses[i].verdict !== "unclear") { ev = { raw: cur.texts[i], a: cur.analyses[i] }; break; }
    }
    if (!ev && cur.texts.length) ev = { raw: cur.texts[cur.texts.length - 1], a: cur.analyses[cur.analyses.length - 1] };

    if (ev) {
      const a = ev.a;
      if (a.fixHits.length) reasons.push(`Your words showed the correct idea: ${a.fixHits.map((h) => `“${h.text}”`).join(", ")}`);
      if (a.reinforceHits.length) reasons.push(`Your words backed Milo's mistake: ${a.reinforceHits.map((h) => `“${h.text}”`).join(", ")}`);
      if (!a.fixHits.length && !a.reinforceHits.length) reasons.push("Milo didn't recognize any phrases in your explanation.");
    } else reasons.push("You didn't write an explanation.");
    if (cur.clar) reasons.push(`When Milo asked which you meant, you picked: “${cur.clar === "right" ? c.clarify.right : cur.clar === "wrong" ? c.clarify.wrong : "I'm not sure either."}”`);
    if (tr.t) reasons.push(`Quiz-back: you picked “${tr.t}” ${tr.correct ? "(correct)" : tr.misconception ? "(Milo's mistake)" : "(not correct)"}`);

    return { c, status, verdict, reasons, ev };
  }

  function highlight(raw, a) {
    const text = String(raw).replace(/\s+/g, " ").trim();
    const marks = [
      ...a.fixHits.map((h) => ({ ...h, cls: "fix" })),
      ...a.reinforceHits.map((h) => ({ ...h, cls: "mis" }))
    ].sort((x, y) => x.start - y.start);
    let out = "", pos = 0;
    for (const m of marks) {
      if (m.start < pos) continue;
      out += esc(text.slice(pos, m.start)) + `<mark class="${m.cls}">${esc(text.slice(m.start, m.end))}</mark>`;
      pos = m.end;
    }
    return out + esc(text.slice(pos));
  }

  function finish() {
    const R = S.results;
    const count = (s) => R.filter((r) => r.status === s).length;
    $("#tally").innerHTML = ["fixed", "partial", "agreed", "none"].map(
      (s) => `<div class="t ${s}"><span class="n">${count(s)}</span>${STATUS[s].label}</div>`
    ).join("");
    const agreed = R.filter((r) => r.status === "agreed");
    const [You, you] = sampleMode ? ["The sample student", "they"] : ["You", "you"];
    let summary = `${sampleMode ? "Sample session. " : ""}${You} taught Milo ${R.length} idea${R.length === 1 ? "" : "s"} and fully fixed ${count("fixed")}.`;
    const list = agreed.map((r) => `“${r.c.title}”`);
    if (agreed.length) summary += ` Watch out: ${you} agreed with Milo's mistake about ${list.length > 1 ? list.slice(0, -1).join(", ") + " and " + list[list.length - 1] : list[0]}. ${agreed.length > 1 ? "Those are" : "That's"} the first thing${agreed.length > 1 ? "s" : ""} to review.`;
    else if (count("fixed") === R.length) summary += ` ${You} didn't fall for a single one of Milo's mistakes. Gold star ⭐`;
    else summary += ` ${You} didn't agree with any of Milo's mistakes, but a few ideas aren't solid yet.`;
    $("#report-summary").textContent = summary;

    const mood = count("fixed") === R.length ? "excited" : agreed.length ? "confused" : "happy";
    const line = mood === "excited" ? "You're the best teacher ever!! 🎉" : agreed.length ? "Wait… so we were BOTH wrong about some stuff? 😅" : "I learned so much. Thank you, teacher! 🍎";
    $("#report-milo").innerHTML = Milo.svg(mood, "big") + `<div class="hero-bubble small">${line}</div>`;

    const order = { agreed: 0, partial: 1, none: 2, fixed: 3 };
    $("#report-cards").innerHTML = R.slice().sort((x, y) => order[x.status] - order[y.status]).map((r) => `
      <article class="card ${STATUS[r.status].cls}">
        <div class="card-top">
          <div><h3>${esc(r.c.title)}</h3><span class="law">${esc(r.c.law)}</span></div>
          <span class="pill ${STATUS[r.status].cls}">${STATUS[r.status].label}</span>
        </div>
        <p class="verdict">${esc(r.verdict)}</p>
        ${r.ev ? `<blockquote>${highlight(r.ev.raw, r.ev.a)}</blockquote>` : ""}
        <details><summary>How Milo decided</summary><ul>${r.reasons.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></details>
        <div class="truth"><strong>${esc(r.c.truthLabel || "What's actually true")}:</strong> ${esc(r.c.truth)}<br><span class="fine">Review: ${esc(r.c.review)}</span></div>
      </article>`).join("");
    sampleMode = false;
    $("#sample-note").hidden = true;
    show("report");
    if (mood === "excited") setTimeout(() => Milo.confetti($("#report-milo")), 300);
  }

  // ---------- sample autoplay ----------
  async function autoplay() {
    if (!sampleMode || !S) return;
    const token = runToken;
    try {
      await wait(900);
      if (token !== runToken) return;
      if (pendingChoice) {
        const opts = pendingChoice.options;
        if (opts.length === 1) { await wait(700); return pick1(0); }
        const step = S.script.shift() || { pick: "unsure" };
        let i = opts.findIndex((o) => o.v === step.pick ||
          (step.pick === "correct" && o.correct) ||
          (step.pick === "misconception" && o.misconception) ||
          (step.pick === "other" && !o.correct && !o.misconception && !o.v));
        if (i < 0) i = opts.length - 1;
        return pick1(i);
      }
      const step = S.script.shift();
      if (!step || !step.text) return onExplain("", true);
      const ta = $("#explain-input");
      for (let k = 1; k <= step.text.length; k += 3) {
        ta.value = step.text.slice(0, k);
        await wait(18);
      }
      ta.value = step.text;
      await wait(350);
      onExplain(step.text, false).catch(() => {});
    } catch (e) { /* cancelled */ }
  }

  // ---------- wiring ----------
  $("#explain-form").addEventListener("submit", (e) => {
    e.preventDefault();
    if (sampleMode || !S) return;
    const text = $("#explain-input").value.trim();
    if (!text) { $("#explain-input").focus(); return; }
    onExplain(text, false).catch(() => {});
  });
  $("#explain-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("#explain-form").requestSubmit(); }
  });
  $("#unsure-btn").addEventListener("click", () => { if (!sampleMode && S) onExplain("", true).catch(() => {}); });
  $("#inspect-toggle").addEventListener("change", (e) => document.body.classList.toggle("inspecting", e.target.checked));
  $("#again-btn").addEventListener("click", () => { abandon(); show("home"); });
  $("#stop-sample").addEventListener("click", () => { abandon(); show("home"); });
  $("#print-btn").addEventListener("click", () => window.print());

  renderHero();
})();
