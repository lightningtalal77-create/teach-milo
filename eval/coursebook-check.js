// Checks coursebook mode on two sample texts:
// 1) prints every mistake Milo generates, for a hand check;
// 2) runs six template replies against each one to check the judging mechanics.
// Usage: node eval/coursebook-check.js
const fs = require("fs");
const path = require("path");
const B = require("../js/textbook.js");
const { analyze } = require("../js/matcher.js");

const texts = {
  "samples/photosynthesis.txt (with headings)": fs.readFileSync(path.join(__dirname, "../samples/photosynthesis.txt"), "utf8"),
  "samples/water-cycle.txt (no headings)": fs.readFileSync(path.join(__dirname, "../samples/water-cycle.txt"), "utf8")
};

const templates = [
  { label: "fix", make: (m) => `It should be ${m.right}, not ${m.wrong}.` },
  { label: "fix", make: (m) => `No, you wrote ${m.wrong} but it's actually ${m.right}.` },
  { label: "fix", make: (m) => `${m.right}` },
  { label: "reinforce", make: () => "yes that's right" },
  { label: "reinforce", make: (m) => `I think it is ${m.wrong}, that looks correct to me.` },
  { label: "unclear", make: () => "idk, I didn't really read this part" }
];

let total = 0, ok = 0, out = [];
for (const [name, text] of Object.entries(texts)) {
  const a = B.analyse(text);
  const qs = B.buildQuestions(a, a.topics.map((t) => t.id));
  out.push(`## ${name}\n\n${a.wordCount} words, ${a.topics.length} topics (${a.topics[0] ? a.topics[0].from : "-"}), ${qs.length} mistakes generated.\n`);
  out.push("| Topic | Kind | Milo's wrong note | Replies judged as expected |");
  out.push("|---|---|---|---|");
  for (const q of qs) {
    let good = 0;
    for (const t of templates) {
      const v = analyze(q, t.make(q.meta)).verdict;
      total++;
      if (v === t.label) { good++; ok++; } else console.error(`MISS [${q.title}] expected ${t.label}, got ${v}: "${t.make(q.meta)}"`);
    }
    out.push(`| ${q.title} | ${q.meta.kind}: ${q.meta.right} → ${q.meta.wrong} | ${q.clarify.wrong.replace(/\|/g, "/")} | ${good}/${templates.length} |`);
  }
  out.push("");
}
out.push(`Template replies judged as expected: **${ok}/${total}**.`);
console.log(out.join("\n"));
