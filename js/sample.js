// A made-up student for "Watch a sample session". It shows every kind of outcome.
// Steps are used in order whenever Milo waits for input:
//   { text }                      – type an explanation
//   { pick: "right"|"wrong"|"unsure" }               – answer "which do you mean?"
//   { pick: "correct"|"misconception"|"other" }      – answer the new-situation question
const SAMPLE = {
  impetus: [
    { text: "Nothing is pushing the puck once it leaves the stick. Friction from the ice is what slows it down." },
    { pick: "correct" }
  ],
  heavier: [
    { text: "yeah heavier things fall faster, gravity pulls them more" },
    { pick: "misconception" }
  ],
  top: [
    { text: "the ball is at its highest point there" },
    { text: "Gravity is still pulling it down the whole time, that's what turns it around." },
    { pick: "correct" }
  ],
  pairs: [
    { text: "the horse is just stronger than the cart" },
    { text: "um because of newtons third law?" },
    { pick: "right" },
    { pick: "correct" }
  ],
  forcespeed: [
    { text: "If you keep pushing, it keeps speeding up." },
    { pick: "misconception" }
  ],
  normal: [
    { text: "The table pushes up on the book, like a really stiff spring." },
    { pick: "correct" }
  ]
};
