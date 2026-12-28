// Milo's misconceptions about force and motion.
// Each one has: the scene, what Milo wrongly believes, what is actually true,
// phrase patterns that signal a FIX or a REINFORCEMENT of the misconception,
// Milo's replies, a clarifying choice, and a transfer question.
//
// Patterns run on lower-cased text with curly quotes straightened.
// "reinforce" patterns are ignored when a negation word sits just before them
// (see matcher.js), so "they don't cancel" is not read as "they cancel".

const CONCEPTS = [
  {
    id: "impetus",
    title: "Moving things need a force to keep moving",
    law: "Newton's 1st law",
    scene: "You hit a hockey puck across the ice. It slides a long way, then slowly stops.",
    milo: "I think the stick puts force <em>into</em> the puck. The puck carries that force with it, and when the force runs out, it stops. That's why it slows down, right?",
    truth: "Nothing needs to push a moving object to keep it moving. The puck slows down only because friction with the ice (and air) pushes against its motion. With no friction, it would slide forever.",
    review: "Newton's first law (inertia), and friction as a force that opposes motion.",
    fix: [
      /friction/,
      /air resistance|\bdrag\b/,
      /inertia/,
      /first law/,
      /\b(no|without( a| any)?|doesn't need( a| any)?|does not need( a| any)?|don't need( a| any)?|do not need( a| any)?|not need( a| any)?)( more| extra| other)? (force|push)/,
      /(keeps?|keep on|would keep|will keep|continues?|carry on|carries on) (moving|going|sliding)/,
      /(forever|in a straight line)/,
      /force (is not|isn't|can't be|cannot be|doesn't get|does not get|isnt) (stored|kept|carried|inside|in the puck|put in)/,
      /(nothing|no force) (is )?(inside|stored|carried)/,
      /(ice|ground|surface) (is )?(rubbing|slowing|pushing back|pushes back|slows)/
    ],
    reinforce: [
      /(force|push|power) (runs out|wears off|is used up|gets used up|fades|dies out|goes away|ran out|wore off|is gone)/,
      /runs? out of (force|push|power)/,
      /(force|push) (stays|is stored|is kept|is inside|goes into|gets stored|is carried|stays inside)/,
      /(carries|carry|keeps|holds|has) (the |that |its )?(force|push) (with|in|inside)/,
      /(needs?|need) (a |some )?(force|push) to keep (moving|going|sliding)/
    ],
    replies: {
      fixed: "Ohhh. So the puck doesn't need anything pushing it to keep going, and something is actually slowing it <em>down</em>? Let me check I really get it…",
      reinforced: "Yes! That's exactly what I thought. The push from the stick gets used up and then it stops. Glad we agree!",
      probe: "Hmm, but if nothing is pushing the puck anymore, how is it still moving? And what makes it stop in the end?",
      clarify: "Wait, I'm a bit lost. Which one do you mean?"
    },
    clarify: {
      right: "The puck doesn't need any force to keep sliding. Friction is what stops it.",
      wrong: "The hit gives the puck a force that slowly runs out."
    },
    transfer: {
      q: "Okay, test me. Same puck, but out in deep space with nothing to rub against. You hit it once. What happens?",
      options: [
        { t: "It keeps going at the same speed, basically forever.", correct: true },
        { t: "It slows down and stops once the force from the hit runs out.", misconception: true },
        { t: "It keeps speeding up." }
      ]
    }
  },

  {
    id: "heavier",
    title: "Heavier objects fall faster",
    law: "Gravity & Newton's 2nd law",
    scene: "You drop a bowling ball and a tennis ball from the same height at the same time. Ignore air.",
    milo: "The bowling ball is way heavier, so gravity pulls it harder, so obviously it hits the ground first.",
    truth: "They land at the same time. Gravity does pull harder on the bowling ball, but its extra mass also makes it harder to speed up. The two effects cancel, so every object falls with the same acceleration (about 9.8 m/s²) when air doesn't matter.",
    review: "Free fall, and why a = F/m stays the same when both F and m double.",
    fix: [
      /(same|equal) (time|rate|speed|acceleration|pace)/,
      /at the same time|simultaneous|together/,
      /9\.8|9\.81|\bg\b is (the )?same/,
      /(more|extra|bigger) mass.{0,40}(harder|more difficult|takes more|resists?|more inertia)/,
      /(harder|more difficult|takes more force) to (move|accelerate|speed up|get moving)/,
      /inertia/,
      /\bf ?= ?m ?\*? ?a\b|second law/,
      /galileo|feather|hammer|moon|vacuum/,
      /(acceleration|falling) (does not|doesn't|dont|don't) depend/,
      /(mass|weight) (does not|doesn't|dont|don't) (matter|change|affect)/,
      /(cancels?|balances?) out/,
      /(both|they|the two)( balls)? (land|hit|fall|reach)/
    ],
    reinforce: [
      /heav(y|ier|iest)( one| ball| object| thing|s| ones| things| stuff)? (falls?|fell|hits?|lands?|drops?|goes|reaches|gets) (first|faster|quicker|sooner|down first)/,
      /bowling ball (falls?|fell|hits?|lands?|drops?|gets there|goes|gets down) (first|faster|quicker|sooner)/,
      /bowling ball (wins|would win|will win)/,
      /(falls?|goes|drops?) faster because (it's|it is|its) heavier/,
      /more (weight|mass|gravity).{0,30}(falls?|lands?|hits?) (faster|first)/
    ],
    replies: {
      fixed: "Wait, so even though gravity pulls harder on the bowling ball, they still tie? That's so weird. Let me make sure I've got it…",
      reinforced: "Exactly! Heavier stuff falls faster. That's what I always thought.",
      probe: "But gravity DOES pull harder on the bowling ball. Everyone agrees on that. So why wouldn't it win the race?",
      clarify: "Hold on, I'm confused. Which one do you mean?"
    },
    clarify: {
      right: "They hit the ground at the same time.",
      wrong: "The heavier one hits first because gravity pulls it harder."
    },
    transfer: {
      q: "Okay, test me. An astronaut on the Moon (no air at all) drops a hammer and a feather together. What happens?",
      options: [
        { t: "They land at the same time.", correct: true },
        { t: "The hammer lands first because it's heavier.", misconception: true },
        { t: "The feather lands first." }
      ]
    }
  },

  {
    id: "top",
    title: "At the top of a throw, no force acts",
    law: "Gravity & acceleration",
    scene: "You throw a ball straight up. At the very top, it stops for an instant before falling back.",
    milo: "At the top the ball isn't moving, so there's no force on it at all. Gravity kind of switches off for a moment, then starts again on the way down.",
    truth: "Gravity pulls down the whole time, including at the top. The ball's speed is zero for an instant, but its acceleration is still 9.8 m/s² downward. That steady pull is exactly why it turns around.",
    review: "The difference between velocity (zero at the top) and acceleration (never zero in flight).",
    fix: [
      /(gravity|it) is (still|always)( there| on| pulling| acting| working)?/,
      /still (pulling|acting|there|working|pulls|acts)/,
      /(whole|entire|all the) (time|way)|the whole flight/,
      /never (stops|turns off|switches off|goes away|disappears)/,
      /(doesn't|does not|didn't|dont|don't) (turn|switch|shut) off/,
      /(isn't|is not|wasn't|was not|never|not) (switched|turned|shut) off/,
      /(always|constant(ly)?|keeps?) (pull(s|ing)?|acting|acts|there)/,
      /acceleration (is )?(still|never|always|not zero|isn't zero|is not zero)/,
      /(velocity|speed) (is )?(zero|0)[^.]{0,40}(acceleration|force|gravity)/,
      /9\.8/,
      /(that's|that is|this is) (why|what makes) it (come|comes|fall|falls|turn|turns)/,
      /(makes|turns|pulls) it (come )?(back )?(down|around)/,
      /(speed|velocity) (and|vs|versus|isn't the same as|is different from) (acceleration|force)/
    ],
    reinforce: [
      /no force (at|on it|on the ball|acting|at all)/,
      /gravity (turns|switches|shuts|is switched|is turned|turned|switched) off/,
      /gravity (stops|pauses|disappears|goes away|isn't (acting|working|there|pulling)|is not (acting|working|there|pulling))/,
      /(zero|0|no) (force|gravity)/,
      /nothing (is )?(acting|pulling|pushing) (on it)?/,
      /acceleration (is )?(zero|0)/,
      /(forces?|it) (is |are )?balanced at the top/
    ],
    replies: {
      fixed: "Oh! So gravity never takes a break, and the ball just happens to have zero speed for a split second? Let me check that…",
      reinforced: "Right, that's what I said! Nothing's acting on it at the top, it's just floating for a moment.",
      probe: "Hmm, but if there's no force on the ball at the top, what gets it moving downward again?",
      clarify: "Wait, which one do you mean?"
    },
    clarify: {
      right: "Gravity is still pulling down at the top. That's why the ball turns around.",
      wrong: "At the very top there's no force on the ball for a moment."
    },
    transfer: {
      q: "Okay, test me. At the very top of the throw, what is the ball's acceleration?",
      options: [
        { t: "9.8 m/s² downward, the same as the rest of the flight.", correct: true },
        { t: "Zero, because the ball has stopped.", misconception: true },
        { t: "Upward, because it was going up." }
      ]
    }
  },

  {
    id: "pairs",
    title: "Action and reaction forces cancel",
    law: "Newton's 3rd law",
    scene: "A horse pulls a cart. Newton's third law says the cart pulls back on the horse just as hard.",
    milo: "If the cart pulls back on the horse exactly as hard as the horse pulls the cart, those forces cancel out. So the cart can never move! How does anything move at all?",
    truth: "The two forces act on different objects: one on the cart, one on the horse. Forces only cancel when they act on the same object. The cart speeds up when the horse's pull on it beats the friction on the cart; the horse moves forward because the ground pushes it forward.",
    review: "Newton's third law pairs, and drawing a separate free-body diagram for each object.",
    fix: [
      /different (objects?|things|bodies|stuff)/,
      /(two |2 )?separate (objects?|things|bodies)/,
      /(not|aren't|isn't|are not|is not) (on|acting on|applied to) the same (object|thing|body)/,
      /(act|acts|acting|pushes?|pulls?|is|are|applied) on (two |2 )?(different|separate|other)/,
      /(one|a force|the pull|the force) (is |acts )?on the (cart|horse)[^.]{0,60}(the other|one|another)[^.]{0,20}on the (horse|cart)/,
      /on the cart[^.]{0,60}on the horse|on the horse[^.]{0,60}on the cart/,
      /ground (pushes|pushing|push|gives)/,
      /(push(es|ing)? (off|against) the ground|hooves|feet push)/,
      /(don't|do not|can't|cannot|never|doesn't|does not|won't|dont|cant) (really |actually |even |just )?cancel/,
      /only cancel( out)? (if|when)/,
      /(friction|force) on the cart/,
      /each (object|thing|one) (feels|gets|has) (its own|one|a different)/
    ],
    reinforce: [
      /(they|forces|the forces|it|both forces|those) (cancel|cancels|cancel out|cancel each other|balance out|balance each other)/,
      /\bcancel(s)? (out|each other)/,
      /net force (is )?(zero|0)/,
      /(can't|cannot|can never|won't|will never|never) (move|go|accelerate)/,
      /(so|then) (nothing|it|the cart) (doesn't|does not|won't|can't) move/
    ],
    replies: {
      fixed: "OHHH. One force is on the cart and the other is on the horse, so they're not even fighting over the same thing? Let me test that…",
      reinforced: "See, that's what I mean! They cancel, so it's a total mystery how carts ever move.",
      probe: "Okay but they're equal and opposite. Isn't that literally the definition of cancelling out?",
      clarify: "I'm lost. Which one are you saying?"
    },
    clarify: {
      right: "The two forces act on different objects, so they can't cancel each other.",
      wrong: "They do cancel out, so the cart really shouldn't be able to move."
    },
    transfer: {
      q: "Okay, test me. A skater stands still and pushes off a wall. Her push on the wall and the wall's push on her are equal and opposite. Why does she still roll backward?",
      options: [
        { t: "The wall's push acts on her and her push acts on the wall, so nothing cancels on her.", correct: true },
        { t: "The forces cancel, so she shouldn't move. Something else must push her.", misconception: true },
        { t: "Her push must have been a little stronger than the wall's." }
      ]
    }
  },

  {
    id: "forcespeed",
    title: "A steady force gives a steady speed",
    law: "Newton's 2nd law",
    scene: "On a perfectly smooth floor, you push a shopping cart with a steady, constant push.",
    milo: "A steady push gives a steady speed. Push twice as hard and it goes twice as fast. Force is basically the same thing as speed.",
    truth: "A net force changes speed: it causes acceleration (F = ma). A steady push with nothing opposing it makes the cart keep speeding up. Moving at a steady speed actually means the forces on it are balanced.",
    review: "Newton's second law: force sets acceleration, not velocity.",
    fix: [
      /accelerat/,
      /speed(s|ing)? up|gets? faster|getting faster|go(es)? faster and faster|faster and faster/,
      /keeps? (on )?(speeding|getting faster|going faster|gaining speed)/,
      /(change|changes|changing) (in |of |the |its )?(speed|velocity|motion)/,
      /\bf ?= ?m ?\*? ?a\b|second law/,
      /(forces? (are|is) balanced|balanced forces?|net force (is )?(zero|0)|no net force)[^.]{0,40}(steady|constant|same) (speed|velocity)/,
      /(steady|constant|same) (speed|velocity)[^.]{0,40}(balanced|no net force|net force (is )?(zero|0))/,
      /(force|push)( is| isn't| is not)? not (the same as )?speed|(force|push) (isn't|is not) (the same as )?speed/
    ],
    reinforce: [
      /(force|push) (is|equals|=|is basically|is the same as) (speed|velocity)/,
      /twice as (hard|much)[^.]{0,30}twice as fast/,
      /(steady|constant) (push|force)[^.]{0,40}(steady|constant|same) (speed|velocity)/,
      /(harder|bigger|more|stronger) (push|force)(?![^.]*(accelerat|speed(s|ing)? up|gets? faster))[^.]{0,20}(faster|more speed|higher speed)/,
      /(push|pushing|pull|pulling) (it )?(harder|more|stronger)(?![^.]*(accelerat|speed(s|ing)? up|gets? faster and faster))[^.]{0,25}(goes|moves|will go|it'll go|it goes|runs) faster/,
      /(stop|stops) (pushing|the push)[^.]{0,30}(stops|stop) (moving|right away|immediately)/
    ],
    replies: {
      fixed: "Whoa. So a steady push doesn't hold the speed steady, it keeps <em>changing</em> the speed? Let me check…",
      reinforced: "Yep! Push harder, go faster. Force and speed are basically the same thing.",
      probe: "So if a force isn't the same as speed… what does a force actually DO to the cart?",
      clarify: "Hmm, I'm confused. Which do you mean?"
    },
    clarify: {
      right: "A steady push makes the cart keep speeding up. Force changes speed.",
      wrong: "A steady push gives a steady speed."
    },
    transfer: {
      q: "Okay, test me. On frictionless ice, you push a sled with the same steady force for 5 seconds. What does the sled do during those 5 seconds?",
      options: [
        { t: "It keeps speeding up the whole time.", correct: true },
        { t: "It moves at one steady speed.", misconception: true },
        { t: "It speeds up at first, then slows down." }
      ]
    }
  },

  {
    id: "normal",
    title: "Tables don't push; they're just in the way",
    law: "Normal force",
    scene: "A book is resting on a table, not moving.",
    milo: "Gravity pulls the book down. The table doesn't push on anything. It's just in the way, like a wall. Tables can't push, they're not alive!",
    truth: "The table pushes up on the book with a normal force. The book squashes the table's surface a tiny bit, and like a very stiff spring, the table pushes back. Here that upward push equals the book's weight, so the forces balance and the book stays put.",
    review: "The normal force, and why balanced forces mean no acceleration.",
    fix: [
      /normal force|normal/,
      /push(es|ing)? (the book )?(back )?(up|upward|upwards)/,
      /upward (force|push)|force (going |pointing |acting )?up(ward)?/,
      /support(ing|s)? (force|the book)/,
      /squish|squash|compress|bend|deform|dent/,
      /like a (spring|trampoline|mattress|stiff spring)/,
      /(equal|same|balances?|balanced)[^.]{0,30}(weight|gravity)/,
      /forces? (are|is) balanced|balanced forces?/,
      /atoms|molecules|electr/,
      /(don't|do not|doesn't|does not) (need to|have to) be alive/
    ],
    reinforce: [
      /(just|only) (in the way|blocks?|stops? it|there)/,
      /(doesn't|does not|can't|cannot|won't|dont|cant) push/,
      /no force (from|by) the table/,
      /tables? (don't|do not|can't|cannot) (push|exert)/,
      /(isn't|is not|not) alive/,
      /(just|only) (stops?|blocks?|holds?)/
    ],
    replies: {
      fixed: "Huh. So the table is actually pushing UP, kind of like a super stiff spring? Let me make sure…",
      reinforced: "Exactly! The table is just a blocker. It's not doing anything.",
      probe: "But how could a table push? It's not doing anything, it's just sitting there.",
      clarify: "Wait, which one are you saying?"
    },
    clarify: {
      right: "The table pushes up on the book.",
      wrong: "The table just blocks the book. It doesn't push."
    },
    transfer: {
      q: "Okay, test me. You swap the book for a much heavier one. What happens to the table's upward push?",
      options: [
        { t: "It gets bigger, to match the heavier book.", correct: true },
        { t: "Nothing. There is no upward push, the table just blocks it.", misconception: true },
        { t: "It stays the same as before." }
      ]
    }
  }
];

if (typeof module !== "undefined") module.exports = CONCEPTS;
