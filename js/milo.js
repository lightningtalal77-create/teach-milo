// Milo, drawn in SVG. miloSVG(mood) returns markup; moods change his eyes, brows and mouth.
// Moods: neutral, smug, confused, happy, excited, thinking, sad
(function (root) {
  const INK = "#1c2747";
  const eyesFor = {
    neutral: () => openEyes(0, 0),
    smug: () => openEyes(2, 1) + `<path d="M36 46 q9 -5 18 0 M66 46 q9 -5 18 0" fill="#ffcf5c" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><rect x="34" y="38" width="22" height="9" fill="#ffcf5c"/><rect x="64" y="38" width="22" height="9" fill="#ffcf5c"/><path d="M34 47 h22 M64 47 h22" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
    confused: () => openEyes(-2, 0, 1.15, 0.85),
    happy: () => `<path d="M37 51 q8 -10 16 0 M67 51 q8 -10 16 0" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`,
    excited: () => star(45, 50) + star(75, 50),
    thinking: () => openEyes(-3, -4),
    sad: () => openEyes(0, 3)
  };
  function openEyes(dx, dy, s1 = 1, s2 = 1) {
    return `<g class="eyes">
      <ellipse cx="45" cy="50" rx="${9 * s1}" ry="${11 * s1}" fill="#fff" stroke="${INK}" stroke-width="3"/>
      <ellipse cx="75" cy="50" rx="${9 * s2}" ry="${11 * s2}" fill="#fff" stroke="${INK}" stroke-width="3"/>
      <circle cx="${46 + dx}" cy="${52 + dy}" r="5" fill="${INK}"/><circle cx="${76 + dx}" cy="${52 + dy}" r="5" fill="${INK}"/>
      <circle cx="${48 + dx}" cy="${49 + dy}" r="1.8" fill="#fff"/><circle cx="${78 + dx}" cy="${49 + dy}" r="1.8" fill="#fff"/>
    </g>`;
  }
  function star(cx, cy) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 4.5 : 11, a = (Math.PI / 5) * i - Math.PI / 2;
      pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
    }
    return `<polygon points="${pts.join(" ")}" fill="#fff" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;
  }
  const browsFor = {
    smug: `<path d="M35 34 l18 4 M85 34 l-18 4" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`,
    confused: `<path d="M35 33 q9 -7 18 -2 M67 38 l18 0" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" fill="none"/>`,
    sad: `<path d="M36 36 l16 -5 M84 36 l-16 -5" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`,
    thinking: `<path d="M36 33 q8 -5 16 0" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" fill="none"/>`
  };
  const mouthFor = {
    neutral: `<path d="M52 72 q8 6 16 0" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`,
    smug: `<path d="M50 72 q10 4 20 -4" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`,
    confused: `<path d="M49 74 q4 -4 8 0 q4 4 8 0 q4 -4 8 0" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`,
    happy: `<path d="M48 68 q12 16 24 0 z" fill="#e8636f" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`,
    excited: `<path d="M46 67 q14 22 28 0 z" fill="#e8636f" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M53 76 q7 5 14 0" fill="#ff9aa5"/>`,
    thinking: `<ellipse cx="62" cy="73" rx="4" ry="3.5" fill="${INK}"/>`,
    sad: `<path d="M51 77 q9 -8 18 0" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`
  };
  const extrasFor = {
    confused: `<text class="qmark" x="92" y="26" font-size="26" font-weight="800" fill="${INK}" font-family="Georgia, serif">?</text>`,
    excited: `<g class="sparkles"><path d="M14 30 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" fill="#ffcf5c" stroke="${INK}" stroke-width="1.5"/><path d="M101 18 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#7cc4ff" stroke="${INK}" stroke-width="1.5"/></g>`,
    thinking: `<g class="dots"><circle cx="94" cy="30" r="3" fill="${INK}"/><circle cx="102" cy="22" r="4" fill="${INK}"/><circle cx="111" cy="12" r="5" fill="${INK}"/></g>`,
    sad: `<path class="tear" d="M38 62 q-3 6 0 8 q3 -2 0 -8z" fill="#7cc4ff" stroke="${INK}" stroke-width="1.5"/>`,
    smug: ""
  };

  function miloSVG(mood = "neutral", cls = "") {
    mood = eyesFor[mood] ? mood : "neutral";
    return `<svg class="milo-svg mood-${mood} ${cls}" viewBox="0 0 120 120" aria-hidden="true">
      <ellipse cx="60" cy="112" rx="30" ry="5" fill="${INK}" opacity=".12" class="shadow"/>
      <g class="bob">
        <g class="antenna"><path d="M60 22 q-2 -10 6 -15" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><circle cx="67" cy="7" r="5.5" fill="#e8636f" stroke="${INK}" stroke-width="2.5"/></g>
        <path d="M60 20 C92 20 104 44 104 70 C104 96 86 108 60 108 C34 108 16 96 16 70 C16 44 28 20 60 20 Z" fill="#ffcf5c" stroke="${INK}" stroke-width="3.5"/>
        <path d="M60 86 C76 86 86 92 88 100 C80 106 70 108 60 108 C50 108 40 106 32 100 C34 92 44 86 60 86 Z" fill="#fff0c2"/>
        <path d="M17 76 q-9 2 -10 12 M103 76 q9 2 10 12" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" class="arms"/>
        <ellipse cx="33" cy="66" rx="7" ry="4.5" fill="#ff9aa5" opacity=".75"/><ellipse cx="87" cy="66" rx="7" ry="4.5" fill="#ff9aa5" opacity=".75"/>
        ${browsFor[mood] || ""}
        ${eyesFor[mood]()}
        ${mouthFor[mood]}
      </g>
      ${extrasFor[mood] || ""}
    </svg>`;
  }

  function confetti(anchor) {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = anchor.getBoundingClientRect();
    const colors = ["#ffcf5c", "#e8636f", "#7cc4ff", "#2c8a57", "#b48cff"];
    for (let i = 0; i < 28; i++) {
      const p = document.createElement("span");
      p.className = "confetti";
      p.style.left = r.left + r.width / 2 + "px";
      p.style.top = r.top + r.height / 3 + "px";
      p.style.background = colors[i % colors.length];
      p.style.setProperty("--dx", (Math.random() * 2 - 1) * 180 + "px");
      p.style.setProperty("--dy", -(60 + Math.random() * 160) + "px");
      p.style.setProperty("--rot", Math.random() * 720 + "deg");
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 1300);
    }
  }

  root.Milo = { svg: miloSVG, confetti };
})(window);
