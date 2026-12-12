"use strict";
/* ===== DATA ===== */
const $ = id => document.getElementById(id);
const SAVE_KEY = "lastPageSave", END_KEY = "lastPageEndings";
const CHAPTERS = ["The Reading Room", "The Two Doors", "Ilse Corvin", "The Ledger", "The Mirror Hall", "The Last Page"];
const CH_START = { 1: "s1", 2: "s2", 3: "s3", 4: "s4", 5: "s5", 6: "s6" };

// Clue database: id -> [name, description]
const CLUES = {
  ink:    ["Wet Ink", "The words on the final page were still wet, as if written seconds ago."],
  key:    ["Brass Key", "A key stamped 'Archive', hidden in a teacup."],
  diary:  ["Edmund's Diary", "A torn diary: 'Do not trust the woman who offers help.'"],
  ledger: ["Ledger of Readers", "Every reader vanished on the night they opened the book. Ilse's name is crossed out."],
  mirror: ["The Honest Mirror", "In the glass, Ilse is made of paper and ink."],
  quill:  ["Edmund's Quill", "A grey quill under a loose floorboard. It writes without ink."]
};

// Endings: each has a requirement function, a bonus score and its story text
const ENDINGS = {
  ashes: { name: "Ashes", bonus: 10, req: () => true,
    text: ["You tear the book from the air and throw it into the fire. The pages scream, shrink and curl into black petals. At the desk, Edmund's pen falls silent.",
      "Ilse walks out into the rain, laughing, free at last. If you had listened to the ink, you would have understood what Edmund was trying to tell you.", "In the end, this resulted in silence: you never see him again."] },
  author: { name: "The New Author", bonus: 15, req: () => st.trust >= 2,
    text: ["You take the pen. Ilse bows, sighs with relief and dissolves into the dark corridor.",
      "Words pour out of you, line after line. Your name is the first on a fresh page. If someone finds this book in a hundred years, they will see a blank last page, and then the ink will begin to move."] },
  rewrite: { name: "Rewritten", bonus: 30, req: () => st.clues.length >= 3 && st.trust < 2,
    text: ["You open the final page and write: 'Ilse returns to the ink, and Edmund walks free.' Had it not been for the clues you gathered, the book would have won.",
      "Ilse screams as the words pull her into the paper. Edmund rises, shaking, and holds you. 'If you had trusted her, I would never have escaped.'", "You leave Aldermoor together as the sun rises."] },
  secret: { name: "The Unwritten", bonus: 50, req: () => st.clues.length === 6 && st.trust <= 0,
    text: ["You lift Edmund's quill. It needs no ink. You write only two words: 'The End.'",
      "The book shudders, and every name in the ledger rises like smoke: the readers, Edmund, even Ilse. The pages turn white, and the cover closes for ever.",
      "'Had you chosen differently,' Edmund whispers, 'this story would never have ended.' The library is silent at last."] }
};

// Scene helpers
const go = (t, to, fx) => ({ t, to, fx });
const cont = to => [go("Continue", to)];
const S = {
  s1: { ch: 1, title: "The Blank Pages",
    on: () => addClue("ink"),
    text: () => ["Rain hammers the broken windows of Aldermoor Library. It all began when your mentor, Edmund Hale, vanished from this building three days ago. Tonight you have found his reading room. On the desk lies a heavy leather book called The Last Page, and beside it a legacy computer still runs his groundbreaking catalogue software.",
      "You turn to the end. If you open a book at the last page, the story is normally over. Here, the pages are blank. Then, in real-time, a thin line of ink creeps across the paper: 'Mara will open the book wider. If she hesitates, she will read on anyway.'", "The ink is still wet."],
    choices: [go("Read the new words aloud", "s1a", () => { st.flags.aloud = 1; st.score += 5; }),
              go("Close the book and search the room", "s1b", () => { st.flags.searched = 1; st.score += 5; })] },
  s1a: { ch: 1, title: "The Book Answers",
    text: () => ["Your voice shakes. Unexpectedly, new words appear the moment you finish: 'She reads aloud. If she had stayed silent, the library would not have noticed her.'", "Somewhere above you, a door unlocks."],
    choices: cont("s2") },
  s1b: { ch: 1, title: "A Careful Search",
    text: () => ["You shut the cover and sweep your torch around the room. The floorboards under the desk are scratched, as if something was dragged across them. Two doors wait in the dark.", "If you had kept reading, you would have missed the scratches. Behind you, the cover creaks open by itself."],
    choices: cont("s2") },
  s2: { ch: 2, title: "Two Doors",
    text: () => ["Two doors face you. The Reading Room glows with a dying fire. The Locked Archive is cold as iron, guarded by a state-of-the-art keypad. Its front-end is a cracked screen with a simple user-interface of green numbers. The book whispers in fresh ink: 'She will choose the door she fears least.'"],
    choices: [go("Enter the Reading Room", "s2a"), go("Force open the Archive door", "s2b", () => st.score += 5)] },
  s2a: { ch: 2, title: "The Reading Room",
    on: () => { addClue("key"); if (st.flags.searched) addClue("quill"); },
    text: () => ["Inside a chipped teacup you find a small brass key stamped 'Archive'.",
      st.flags.searched ? "Because you searched earlier, you notice a loose floorboard. Beneath it lies a long grey quill, stained black at the tip. It is Edmund's." : "Everything else is dust and cold ashes. If you had searched the room before, you might have found more."],
    choices: [go("Use the key on the Archive", "s2c"), go("Leave the key and move on", "s3")] },
  s2c: { ch: 2, title: "The Archive",
    on: () => addClue("diary"),
    text: () => ["The key turns easily. If you had not found it, you would have spent hours trying to troubleshoot the keypad. Between rotting files lies Edmund's diary, torn in half. The last line reads: 'If anyone finds this, I am inside the book. Do not trust the woman who offers help.'"],
    choices: cont("s3") },
  s2b: { ch: 2, title: "The Archive",
    on: () => addClue("diary"),
    text: () => ["You break the lock with a heavy candlestick. Between rotting files lies Edmund's diary, torn in half. The last line reads: 'If anyone finds this, I am inside the book. Do not trust the woman who offers help.'"],
    choices: cont("s3") },
  s3: { ch: 3, title: "A Voice in the Dark",
    text: () => ["A lantern swings into the hall. Ilse Corvin, the library's archivist, steps out of the shadows. 'Mara! Thank goodness. That book is dangerous. Searching alone is inefficient. If you give it to me, I will keep you safe. If I were you, I would not read another word.'",
      has("diary") ? "Her smile makes the diary's warning burn in your pocket." : "Her smile is warm, but her eyes never leave the book."],
    choices: [go("Trust her and listen to her advice", "s3a", () => st.trust += 2),
              go("Question her: 'Where is Edmund?'", "s3b", () => { st.trust -= 1; st.score += 5; }),
              { t: "Show her the wet ink on the page", to: "s3c", req: () => has("ink"), fx: () => { st.trust -= 1; st.score += 5; } }] },
  s3a: { ch: 3, title: "A Helping Hand",
    text: () => ["Ilse's fingers close around your wrist, not around the book. 'Good girl. If you listen to me, you will live.'", "She leads you down a spiral staircase. Behind you, the book writes: 'Mara follows. She will regret it.'"],
    choices: cont("s4") },
  s3b: { ch: 3, title: "A Slip of the Tongue",
    text: () => ["'Gone,' says Ilse. Her smile flickers. 'If you keep asking, you will end up like him.'", "The words come out too fast. The book writes: 'Ilse lied.' She pretends not to see it."],
    choices: cont("s4") },
  s3c: { ch: 3, title: "Fresh Ink",
    text: () => ["You hold up the page. Ilse goes pale. 'Wet? It cannot be. If the ink had been dry, you would have been safe.'", "She takes a step back. Under your thumb the Scribe writes: 'Now she is afraid.'"],
    choices: cont("s4") },
  s4: { ch: 4, title: "The Ledger",
    text: () => ["In the cellar, a ledger lies open on a stone lectern. It is a data-driven record of every reader who ever entered. The narrow doorway behind you is a bottleneck: only one person can pass at a time. Ilse tugs your sleeve. 'Do not waste time. If you read it, you will only frighten yourself.'"],
    choices: [go("Read the ledger carefully", "s4a", () => { addClue("ledger"); st.score += 5; }),
              go("Follow Ilse's advice and skip it", "s4b", () => st.trust += 1)] },
  s4a: { ch: 4, title: "Names on the Page",
    text: () => ["Every name is a reader. One vanished every ten years, always on the night they opened the book, a catastrophic pattern. The last name is Ilse Corvin, crossed out, with one word beside it: 'Returned.'", "The book is fault-tolerant: if one reader vanishes, it simply waits for the next. If Ilse was a reader, she must have escaped, but who took her place?"],
    choices: cont("s5") },
  s4b: { ch: 4, title: "A Closed Book",
    text: () => ["You leave the ledger shut. Ilse nods, relieved. The book writes: 'Some questions are never asked, so some answers never come.'"],
    choices: cont("s5") },
  s5: { ch: 5, title: "The Mirror Hall",
    text: () => ["A hallway of tall mirrors stretches ahead. Candles flicker in every glass. At the far end stands a black door marked with a single page. Ilse waits beside it. 'Hurry,' she says.", "The reflections move like multi-threading processes, each Mara living a different path at the same time. In the nearest mirror, something moves that you did not."],
    choices: [go("Look into the mirror", "s5a", () => { addClue("mirror"); st.score += 5; }), go("Rush to the final room", "s6")] },
  s5a: { ch: 5, title: "The Honest Glass",
    text: () => ["The mirror shows Ilse beside you, but in the glass her face is made of paper and ink, and her mouth is stitched with black thread. She is a page that learned to walk.", "'If I had known,' you whisper, 'I would have stopped sooner.'"],
    choices: cont("s6") },
  s6: { ch: 6, title: "The Last Page",
    text: () => ["The black door opens onto a round room. Edmund Hale sits at a desk, his sentences flowing seamlessly into the book's pages. Behind him, the book floats, hungry. Looking back, you realise that every door you opened had been written for you.",
      "'Mara,' he says. 'I wrote your path so you would reach me. Had it not been for my guidance, you would never have found this room. Every reader before you became a page. I dreamed of a revolutionary, open-source library, free for everyone, but Ilse wanted it locked. Now the book needs a new author.'",
      st.trust >= 2 ? "Ilse smiles and presses a pen into your hand. 'Take it. You trusted me, remember?'" : "Ilse steps forward, tense. 'The ending is yours to write. Choose wisely.'"],
    choices: [{ t: "Burn the book", to: "e_ashes" },
              { t: "Surrender and take the pen", to: "e_author", req: ENDINGS.author.req },
              { t: "Rewrite the last page with what you have learned", to: "e_rewrite", req: ENDINGS.rewrite.req },
              { t: "Lift Edmund's quill and write your own words", to: "e_secret", req: ENDINGS.secret.req }] }
};
// Build one ending scene per ending
Object.keys(ENDINGS).forEach(k => {
  S["e_" + k] = { ch: 6, title: ENDINGS[k].name, end: k, text: () => ENDINGS[k].text, choices: [go("See your results", "RESULTS")] };
});

/* ===== STATE ===== */
const fresh = () => ({ scene: "s1", score: 0, clues: [], trust: 0, flags: {}, history: [], maxCh: 1, snaps: {}, ending: null });
let st = fresh(), timer = null, typing = false, skipFn = null;
const has = c => st.clues.includes(c);

function addClue(c) {
  if (has(c)) return;
  st.clues.push(c); st.score += 10;
  const t = $("toast"); t.textContent = "Clue found: " + CLUES[c][0]; t.hidden = false;
  setTimeout(() => t.hidden = true, 2200);
}

/* ===== SCENES ===== */
function show(id) {
  const sc = S[id];
  if (!sc) return;                                   // error prevention
  $("panel").classList.add("out");
  setTimeout(() => {
    st.scene = id; st.maxCh = Math.max(st.maxCh, sc.ch);
    if (CH_START[sc.ch] === id && !st.snaps[sc.ch]) { const { snaps, ...rest } = st; st.snaps[sc.ch] = JSON.stringify(rest); }
    if (sc.on) sc.on();
    if (sc.end && !st.ending) { st.ending = sc.end; st.score += ENDINGS[sc.end].bonus; recordEnding(sc.end); }
    document.body.dataset.ch = sc.ch;
    setStage(id);
    $("chName").textContent = "Chapter " + sc.ch + ": " + CHAPTERS[sc.ch - 1];
    $("barFill").style.width = (sc.end ? 100 : (sc.ch - 1) / 6 * 100 + 8) + "%";
    $("score").textContent = st.score;
    $("sceneTitle").textContent = sc.title;
    $("choices").innerHTML = "";
    $("panel").classList.remove("out");
    save();
    const text = sc.text(); const full = Array.isArray(text) ? text.join("\n\n") : text;
    typewriter(full, () => showChoices(sc));
  }, 350);
}

function typewriter(text, done) {
  clearInterval(timer); const el = $("text"); let i = 0; typing = true;
  const finish = () => { if (!typing) return; clearInterval(timer); typing = false; el.textContent = text; done(); };
  skipFn = finish;
  timer = setInterval(() => { i += 2; el.textContent = text.slice(0, i); if (i >= text.length) finish(); }, 16);
}

function showChoices(sc) {
  const box = $("choices"); box.innerHTML = "";
  sc.choices.filter(c => !c.req || c.req()).forEach((c, n) => {   // hide choices whose requirement fails
    const b = document.createElement("button");
    b.textContent = c.t; b.style.animationDelay = n * 0.15 + "s";
    b.addEventListener("click", () => { $("mara").classList.remove("lean"); pick(c); });
    b.addEventListener("mouseenter", () => $("mara").classList.add("lean"));   // Mara leans toward the choice
    b.addEventListener("mouseleave", () => $("mara").classList.remove("lean"));
    box.appendChild(b);
  });
}

function pick(c) {
  if (c.to !== "RESULTS") st.history.push(c.t);
  if (c.fx) c.fx();
  if (c.to === "RESULTS") return showResults();
  show(c.to);
}

/* ===== RESULTS, JOURNAL, CHAPTERS ===== */
function recordEnding(k) {
  try { const e = JSON.parse(localStorage.getItem(END_KEY) || "[]"); if (!e.includes(k)) { e.push(k); localStorage.setItem(END_KEY, JSON.stringify(e)); } } catch (e) {}
}
function endingsSeen() { try { return JSON.parse(localStorage.getItem(END_KEY) || "[]").length; } catch (e) { return 1; } }

function showResults() {
  $("game").hidden = true; $("results").hidden = false; document.body.dataset.ch = 6;
  const sc = st.score;
  const rank = sc >= 130 ? "Master Detective" : sc >= 90 ? "Sharp Investigator" : sc >= 60 ? "Curious Reader" : "Lost in the Pages";
  $("rTitle").textContent = ENDINGS[st.ending].name;
  $("rRank").textContent = "In the end, this resulted in the ending \u201C" + ENDINGS[st.ending].name + "\u201D. Rank: " + rank + ". Your score rewards the clues you gathered and the questions you asked.";
  $("rScore").textContent = sc; $("rClues").textContent = st.clues.length + "/6"; $("rEnds").textContent = endingsSeen() + "/4";
  $("rPath").innerHTML = "";
  st.history.forEach(h => { const li = document.createElement("li"); li.textContent = h; $("rPath").appendChild(li); });
}

function openModal(title, node) { $("mTitle").textContent = title; $("mBody").innerHTML = ""; $("mBody").appendChild(node); $("modal").hidden = false; }

function openJournal() {
  const wrap = document.createElement("div");
  Object.keys(CLUES).forEach(k => {
    const d = document.createElement("div"); d.className = "clue" + (has(k) ? "" : " locked");
    d.innerHTML = has(k) ? "<b></b><br><span></span>" : "<b>Undiscovered</b>";
    if (has(k)) { d.querySelector("b").textContent = CLUES[k][0]; d.querySelector("span").textContent = CLUES[k][1]; }
    wrap.appendChild(d);
  });
  openModal("Clue Journal (" + st.clues.length + "/6)", wrap);
}

function openChapters() {
  const wrap = document.createElement("div");
  CHAPTERS.forEach((name, i) => {
    const b = document.createElement("button"); b.className = "chbtn"; b.textContent = (i + 1) + ". " + name;
    b.disabled = i + 1 > st.maxCh || st.ending !== null;
    b.addEventListener("click", () => jumpTo(i + 1));
    wrap.appendChild(b);
  });
  openModal("Chapters", wrap);
}

function jumpTo(n) {                                  // restore the saved snapshot from the start of chapter n
  const snap = st.snaps[n]; if (!snap) return;
  const keep = { snaps: st.snaps, maxCh: st.maxCh };
  st = Object.assign(JSON.parse(snap), keep);
  $("modal").hidden = true; show(CH_START[n]);
}

/* ===== SAVE / LOAD / RESTART ===== */
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(st)); } catch (e) {} }
function load() {
  try { const d = JSON.parse(localStorage.getItem(SAVE_KEY)); return d && S[d.scene] && !d.ending ? d : null; } catch (e) { return null; }
}
function startGame(data) {
  clearInterval(timer);
  st = data || fresh();
  $("title").hidden = true; $("results").hidden = true; $("game").hidden = false; $("modal").hidden = true;
  show(st.scene);
}
function restart() { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} startGame(null); }

/* ===== EVENT LISTENERS ===== */
$("btnStart").addEventListener("click", restart);
$("btnContinue").addEventListener("click", () => startGame(load()));
$("btnAgain").addEventListener("click", restart);
$("btnRestart").addEventListener("click", () => { if (confirm("Restart the story? All progress will be reset.")) restart(); });
$("btnJournal").addEventListener("click", openJournal);
$("btnChapters").addEventListener("click", openChapters);
$("mClose").addEventListener("click", () => $("modal").hidden = true);
$("text").addEventListener("click", () => { if (typing && skipFn) skipFn(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") $("modal").hidden = true; });
if (load()) $("btnContinue").hidden = false;

/* ===== ANIMATED STAGE ===== */
// Where each character stands in each scene (percent of stage width). Missing key = off-stage.
const POS = {
  s1:{m:30}, s1a:{m:30,talk:1}, s1b:{m:62}, s2:{m:50}, s2a:{m:16}, s2b:{m:84}, s2c:{m:84},
  s3:{m:30,i:75}, s3a:{m:42,i:58}, s3b:{m:30,i:84,back:1}, s3c:{m:35,i:88,back:1},
  s4:{m:28,i:55}, s4a:{m:60,i:35}, s4b:{m:28,i:60}, s5:{m:20,i:82}, s5a:{m:50,i:78,paper:1},
  s6:{m:20,i:84,e:55}, e_ashes:{m:25,i:108,e:55,fx:"fire"}, e_author:{m:50,talk:1},
  e_rewrite:{m:35,i:50,e:58,fx:"absorb"}, e_secret:{m:40,e:58,fx:"white"}
};
const MARA_LINES = ["The ink is still wet. Somebody is writing this right now.", "Which door would I fear least? Maybe that is the wrong question.",
  "Ilse is smiling, but her eyes never leave the book.", "Hundreds of names, and every one stops on the same page.",
  "Why does my reflection move before I do?", "If I choose wrongly, I will become a page."];
let bubbleTimer;

function setStage(id) {
  const P = POS[id] || {}, stg = $("stage"), ch = S[id].ch;
  stg.dataset.ch = ch; stg.dataset.fx = P.fx || ""; $("bubble").hidden = true;
  [["mara", "m"], ["ilse", "i"], ["edmund", "e"]].forEach(([name, key]) => {
    const el = $(name), x = P[key], gone = x == null;
    el.dataset.mood = (MOOD[id] || {})[name] || "n";
    el.style.opacity = gone ? 0 : 1; el.style.pointerEvents = gone ? "none" : "auto";
    if (!gone && el.style.getPropertyValue("--x") !== String(x)) {          // character walks to the new spot
      el.style.setProperty("--x", x); el.classList.add("walk");
      setTimeout(() => el.classList.remove("walk"), 1600);
    }
  });
  $("mara").classList.toggle("talk", !!P.talk);
  $("ilse").classList.toggle("back", !!P.back);
  $("ilse").classList.toggle("paper", !!P.paper);
  $("ghost").style.opacity = ch === 5 ? 0.4 : 0;                            // mirror reflection of Mara
  $("ghost").style.setProperty("--x", 100 - (P.m == null ? 50 : P.m));
  playDialogue(id);
}

function speak(who) {                                                        // click a character to hear a line
  const ch = S[st.scene].ch; let t;
  if (who === "book") {
    t = ["The ink writes: 'If you keep touching me, I will keep writing.'", "'If you had closed me, I would still know your name.'",
         "'Mara has " + st.clues.length + " of 6 clues. If she finds more, I will tremble.'"][Math.floor(Math.random() * 3)];
  } else if (who === "mara") t = MARA_LINES[ch - 1];
  else if (who === "ilse") t = st.trust >= 2 ? "Trust me, Mara. If you hesitate, the book will choose for you." : "Why do you look at me like that? If you were me, you would be afraid too.";
  else t = "I wrote every step, Mara. If I had been braver, you would not be here.";
  dlgTimers.forEach(clearTimeout); say(who, t);
}

(function initStage() {
  const stg = $("stage");
  for (let i = 0; i < 14; i++) {                                             // drifting ink particles
    const p = document.createElement("span"); p.className = "ink";
    p.style.left = Math.random() * 100 + "%"; p.style.animationDelay = Math.random() * 8 + "s"; p.style.animationDuration = 6 + Math.random() * 5 + "s";
    stg.appendChild(p);
  }
  stg.addEventListener("mousemove", e => { const r = stg.getBoundingClientRect(); stg.style.setProperty("--px", ((e.clientX - r.left) / r.width - 0.5).toFixed(2)); });
  stg.addEventListener("click", e => { const t = e.target.closest("[data-who]"); if (t) speak(t.dataset.who); });
})();

/* ===== COMIC CHARACTERS AND DIALOGUE ===== */
const CHARS = {
  mara:   { skin:"#f1c7a0", hair:"#3b2a1f", coat:"#2f5d9e", acc:"#e0b44c", long:1 },
  ilse:   { skin:"#f4e3d0", hair:"#17171f", coat:"#7a1f3a", acc:"#c9c9d6", long:1 },
  edmund: { skin:"#e8bf98", hair:"#c9c9c9", coat:"#5c6b4a", acc:"#8b5a2b", glasses:1 }
};
function charSVG(c) {   // draws one cartoon character as an SVG string
  const o = 'stroke="#000" stroke-width="2.5"';
  return `<svg viewBox="0 0 60 130" width="60" height="130">
  <ellipse cx="30" cy="127" rx="20" ry="4" fill="#0007"/>
  <rect x="19" y="92" width="9" height="32" rx="4" fill="#2a2a35" ${o}/><rect x="32" y="92" width="9" height="32" rx="4" fill="#2a2a35" ${o}/>
  <path d="M13 56 Q4 76 10 90M47 56 Q56 76 50 90" fill="none" stroke="#000" stroke-width="10" stroke-linecap="round"/>
  <path d="M13 56 Q4 76 10 90M47 56 Q56 76 50 90" fill="none" stroke="${c.coat}" stroke-width="6" stroke-linecap="round"/>
  <path d="M12 96 Q10 52 24 48 H36 Q50 52 48 96 Z" fill="${c.coat}" ${o}/>
  <rect x="23" y="52" width="14" height="7" rx="2" fill="${c.acc}" ${o}/>
  ${c.long ? `<path d="M12 26 Q6 48 16 54 L20 30Z M48 26 Q54 48 44 54 L40 30Z" fill="${c.hair}" ${o}/>` : ""}
  <circle class="face" cx="30" cy="28" r="17" fill="${c.skin}" ${o}/>
  <path d="M12 27 Q13 6 30 8 Q47 6 48 27 Q40 14 30 17 Q20 14 12 27Z" fill="${c.hair}" ${o}/>
  <circle cx="24" cy="29" r="3.4" fill="#fff" stroke="#000" stroke-width="1.5"/><circle cx="36" cy="29" r="3.4" fill="#fff" stroke="#000" stroke-width="1.5"/>
  <circle cx="24.6" cy="29.6" r="1.6" fill="#000"/><circle cx="36.6" cy="29.6" r="1.6" fill="#000"/>
  ${c.glasses ? '<circle cx="24" cy="29" r="5.5" fill="none" stroke="#000" stroke-width="1.5"/><circle cx="36" cy="29" r="5.5" fill="none" stroke="#000" stroke-width="1.5"/>' : ""}
  <path class="mn" d="M23 38 Q30 43 37 38"/><ellipse class="mo" cx="30" cy="39" rx="4" ry="5" fill="#5a1010" stroke="#000" stroke-width="1.5"/><path class="ma" d="M23 42 Q30 35 37 42"/>
  </svg>`;
}
document.querySelectorAll(".ch").forEach(el => el.innerHTML = charSVG(CHARS[el.id === "ghost" ? "mara" : el.id]));

const NAMES = { mara:"Mara", ilse:"Ilse", edmund:"Edmund", book:"The Scribe" };
const MOOD = { s1:{mara:"o"}, s3b:{ilse:"a",mara:"o"}, s3c:{ilse:"o"}, s4a:{mara:"o",ilse:"a"}, s5:{mara:"o"}, s5a:{mara:"o",ilse:"a"}, e_ashes:{mara:"a"} };
const DIA = {   // speech bubbles played in order for each scene: [speaker, line]
  s1:[["book","Mara will open the book wider. If she hesitates, she will read on anyway."],["mara","The ink... it is still wet!"]],
  s1a:[["mara","If I read it aloud, will the book answer?"],["book","She reads aloud. Had she stayed silent, no one would have noticed."]],
  s1b:[["mara","These scratches point toward two doors."],["book","She closes me. I open again."]],
  s2:[["book","She will choose the door she fears least."],["mara","Which door do I fear least?"]],
  s2a:[["mara","A brass key, hidden in a teacup!"]],
  s2c:[["mara","Edmund's diary: 'Do not trust the woman who offers help.'"]],
  s2b:[["mara","Edmund's diary! It is torn in half."]],
  s3:[["ilse","Mara! If you give me that book, I will keep you safe."],["mara","Something about her smile feels wrong."]],
  s3a:[["ilse","Good girl. If you listen to me, you will live."]],
  s3b:[["mara","Where is Edmund?"],["ilse","Gone! If you keep asking, you will end up like him!"],["book","Ilse lied."]],
  s3c:[["mara","Look at this wet ink, Ilse."],["ilse","Impossible! If it had dried, you would have been safe!"]],
  s4:[["ilse","Do not waste time. If you read it, you will only frighten yourself."]],
  s4a:[["mara","Every reader vanished... and Ilse's name is crossed out!"],["ilse","Put the ledger down, Mara."]],
  s4b:[["ilse","Wise choice. Some questions are better left unasked."],["book","Some answers never come."]],
  s5:[["ilse","Hurry, Mara! The door is waiting."],["mara","My reflection moved before I did!"]],
  s5a:[["mara","Ilse is made of paper and ink! If I had known, I would have stopped sooner."],["ilse","Now you have seen too much."]],
  s6:[["edmund","Mara, I wrote your path so you would reach me."],["ilse","The ending is yours to write. Choose wisely."]],
  e_ashes:[["ilse","Free at last! Goodbye, Mara!"],["edmund","No... my pen..."]],
  e_author:[["mara","If someone reads this in a hundred years, they will meet me."]],
  e_rewrite:[["ilse","No! Not back into the ink!"],["edmund","Thank you, Mara. I am free."]],
  e_secret:[["mara","The End."],["edmund","Had you chosen differently, this story would never have ended."]]
};
const dlgTimers = [];
function say(who, t) {                                  // show one speech bubble above the speaker
  const b = $("bubble"), x = who === "book" ? 50 : Number($(who).style.getPropertyValue("--x")) || 50;
  b.textContent = NAMES[who] + ": " + t; b.className = who === "book" ? "scribe" : "";
  b.style.left = Math.min(76, Math.max(24, x)) + "%"; b.hidden = false;
  document.querySelectorAll(".talking").forEach(e => e.classList.remove("talking"));
  if (who !== "book") $(who).classList.add("talking");  // the speaker's mouth moves
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(() => { b.hidden = true; document.querySelectorAll(".talking").forEach(e => e.classList.remove("talking")); }, 3400);
}
function playDialogue(id) {
  dlgTimers.forEach(clearTimeout); dlgTimers.length = 0;
  (DIA[id] || []).forEach((l, i) => dlgTimers.push(setTimeout(() => say(l[0], l[1]), 700 + i * 3600)));
}
