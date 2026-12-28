// OPTIONAL: let Claude write Milo's misconceptions instead of the JS algorithm.
// Only runs if the user pastes their own Anthropic API key. The key stays in this
// browser and is sent only to Anthropic. Explanations are still judged by the
// same transparent rules (matcher.js), using keywords Claude provides.
(function (root) {
  const SCHEMA = {
    type: "object",
    additionalProperties: false,
    required: ["items"],
    properties: {
      items: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["topic", "wrong_claim", "correct_statement", "right_keywords", "wrong_keywords", "probe", "transfer_question", "transfer_correct", "transfer_misconception", "transfer_other"],
          properties: {
            topic: { type: "string" },
            wrong_claim: { type: "string" },
            correct_statement: { type: "string" },
            right_keywords: { type: "array", items: { type: "string" } },
            wrong_keywords: { type: "array", items: { type: "string" } },
            probe: { type: "string" },
            transfer_question: { type: "string" },
            transfer_correct: { type: "string" },
            transfer_misconception: { type: "string" },
            transfer_other: { type: "string" }
          }
        }
      }
    }
  };

  async function generate(topics, { apiKey, model }) {
    const { default: Anthropic } = await import("https://esm.sh/@anthropic-ai/sdk");
    const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });

    const notes = topics.map((t) => `## ${t.name}\n${t.sentences.join(" ").slice(0, 2500)}`).join("\n\n");
    const prompt =
`You are helping a study app. "Milo" is a friendly, confused classmate. For EACH topic below, write one misconception that real students commonly hold about it, grounded in these notes. Milo states it confidently in one or two short, casual sentences. The student must teach him why it's wrong.

For each topic give:
- wrong_claim: Milo's confident wrong statement (casual, student voice).
- correct_statement: what the notes actually say (one sentence).
- right_keywords: 2-5 short words or phrases a student who understands would likely use (lowercase).
- wrong_keywords: 1-3 short words or phrases that would show the student agrees with Milo (lowercase).
- probe: a short follow-up question Milo asks if the student's explanation is vague.
- transfer_question: a new situation that tests the same idea, as a multiple-choice question.
- transfer_correct, transfer_misconception (the answer Milo's wrong idea predicts), transfer_other (another wrong answer).

Topics and notes:

${notes}`;

    const isHaiku = /haiku/.test(model);
    const req = {
      model,
      max_tokens: 8000,
      output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
      messages: [{ role: "user", content: prompt }]
    };
    const msg = isHaiku
      ? await client.messages.create(req)
      : await client.beta.messages.create({ ...req, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" });

    if (msg.stop_reason !== "end_turn") throw new Error(`Claude stopped early (${msg.stop_reason}).`);
    const text = msg.content.filter((b) => b.type === "text").map((b) => b.text).join("");
    const data = JSON.parse(text);
    if (!data || !Array.isArray(data.items)) throw new Error("Claude's answer wasn't in the expected format.");
    return data.items.map((it, i) => toConcept(it, i)).filter(Boolean);
  }

  function kwRegex(list) {
    return list
      .map((k) => String(k).toLowerCase().trim())
      .filter((k) => k.length >= 3)
      .map((k) => MiloBook.phraseRegex(k));
  }

  function toConcept(it, i) {
    const fix = kwRegex(it.right_keywords || []);
    const reinforce = kwRegex(it.wrong_keywords || []);
    if (!fix.length || !it.wrong_claim || !it.transfer_question) return null;
    const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    return {
      id: "claude-" + i,
      generated: true,
      title: it.topic,
      heading: `Milo thinks: ${it.topic}`,
      law: "From your notes · written with Claude",
      scene: `A misconception about “${it.topic}”, based on your notes.`,
      milo: esc(it.wrong_claim) + " 😤",
      truth: it.correct_statement,
      truthLabel: "What your notes say",
      review: `The part of your notes about “${it.topic}”.`,
      fix,
      reinforce: [...reinforce, /^(yes|yeah|yep|yup|correct|right|true|exactly|i agree|agreed)\b/],
      replies: {
        fixed: "Ohhh! Okay, that changes everything. Let me check I get it ✏️",
        reinforced: "Yesss, I knew it! We're both geniuses 😌",
        probe: esc(it.probe),
        clarify: "Now I'm confused 😵‍💫 Which one do you mean?"
      },
      clarify: { right: it.correct_statement, wrong: it.wrong_claim },
      transfer: {
        q: "Okay, test me! " + it.transfer_question,
        options: [
          { t: it.transfer_correct, correct: true },
          { t: it.transfer_misconception, misconception: true },
          { t: it.transfer_other }
        ]
      }
    };
  }

  root.MiloClaude = { generate };
})(window);
