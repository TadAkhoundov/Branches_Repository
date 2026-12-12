// The calculator page: the buttons, the screen, and the list of past answers.
// The math itself is in roots.js.

var mathInput = document.getElementById("mathInput");
var answerBox = document.getElementById("answer");
var fractionBox = document.getElementById("fraction");

var field = mathInput;   // where the buttons type: the main screen or one of the letter boxes
var letterValues = {};   // what you typed in the letter boxes, like { m: "2", a: "9.8" }
var lastAnswer = 0;
var justSolved = false; // true right after pressing =, so the next number starts over

// ===== Past answers (saved in the browser) =====
// Each one is { math: "1+2", value: 3 }, newest first.
// Ones with letters also have the letter boxes, and equations have the answer as text ("x = 2 or 3").
function loadHistory() {
  try {
    var saved = JSON.parse(localStorage.getItem("rootsHistory"));
    return (Array.isArray(saved) ? saved : []);
  } catch (error) {
    return [];
  }
}

var past = loadHistory();
// Ans is the newest answer that is just one number
for (var h = past.length - 1; h >= 0; h--) {
  if (typeof past[h].value == "number") {
    lastAnswer = past[h].value;
  }
}

function saveHistory() {
  localStorage.setItem("rootsHistory", JSON.stringify(past));
}

function showHistory() {
  var list = document.getElementById("historyList");
  list.innerHTML = "";
  for (var i = 0; i < past.length; i++) {
    list.appendChild(makeHistoryItem(past[i]));
  }
  document.getElementById("historyEmpty").hidden = (past.length > 0);
  document.getElementById("clearHistory").hidden = (past.length == 0);
}

function makeHistoryItem(item) {
  var button = document.createElement("button");
  button.type = "button";
  var math = document.createElement("span");
  var known = [];
  for (var letter in item.letters) {
    known.push(letter + " = " + item.letters[letter]);
  }
  math.textContent = item.math + (known.length > 0 ? "  (" + known.join(", ") + ")" : "");
  var value = document.createElement("strong");
  value.textContent = (item.text != undefined ? item.text : "= " + showNumber(item.value));
  button.appendChild(math);
  button.appendChild(value);
  // Clicking puts the math back on the screen so you can change it
  button.onclick = function () {
    justSolved = false;
    mathInput.value = item.math;
    letterValues = Object.assign({}, item.letters);
    mathInput.focus();
    showLetterBoxes();
    preview();
  };
  var row = document.createElement("li");
  row.appendChild(button);
  return row;
}

// ===== The screen =====
function settings() {
  var angle = document.querySelector('input[name="angle"]:checked').value;
  return { degrees: angle == "deg", ans: lastAnswer };
}

function showAnswer(text, fraction, look) {
  answerBox.textContent = text;
  answerBox.className = look;
  fractionBox.textContent = fraction;
}

// ===== Letters =====
// The letters in what you typed, or the ones from before if it isn't finished yet
function lettersNow() {
  try {
    return findLetters(mathInput.value);
  } catch (error) {
    return Object.keys(boxes);
  }
}

var boxes = {}; // the letter boxes on the page right now

// Makes one box per letter. Boxes that are already there stay, so you don't lose your place.
function showLetterBoxes() {
  var letters = lettersNow();
  var holder = document.getElementById("letterBoxes");
  var letter;
  for (letter in boxes) {
    if (letters.indexOf(letter) == -1) {
      boxes[letter].parentNode.remove();
      delete boxes[letter];
    }
  }
  for (var i = 0; i < letters.length; i++) {
    letter = letters[i];
    if (boxes[letter] == undefined) {
      boxes[letter] = makeLetterBox(letter);
    }
    // Keep them in the order you typed them. Only move a box if it has to, since moving it loses the cursor.
    if (holder.children[i] != boxes[letter].parentNode) {
      holder.insertBefore(boxes[letter].parentNode, holder.children[i] || null);
    }
    if (boxes[letter].value != (letterValues[letter] || "")) {
      boxes[letter].value = letterValues[letter] || "";
    }
  }
  if (!field.isConnected) {
    field = mathInput; // the box you were in is gone
  }
  document.getElementById("letterPanel").hidden = (letters.length == 0);
  document.getElementById("letterHelp").textContent = (mathInput.value.indexOf("=") == -1 ?
    "Type a number for each letter, or add = to make an equation." :
    letters.length == 1 ? "Press Solve to find " + letters[0] + "." :
    "Fill in the letters you know. Leave one blank to solve for it.");
}

function makeLetterBox(letter) {
  var label = document.createElement("label");
  label.appendChild(document.createTextNode(letter + " ="));
  var box = document.createElement("input");
  box.type = "text";
  box.setAttribute("inputmode", "none");
  box.autocomplete = "off";
  box.spellcheck = false;
  box.setAttribute("aria-label", "Value of " + letter);
  box.addEventListener("focus", function () { field = box; });
  box.addEventListener("keydown", typeOnKeyboard);
  box.addEventListener("input", changed);
  box.setAttribute("data-letter", letter);
  label.appendChild(box);
  return box;
}

// Turns the letter boxes into numbers. Blank ones go in a separate list.
function readLetters() {
  var letters = findLetters(mathInput.value);
  var known = {};
  var typed = {};
  var blank = [];
  for (var i = 0; i < letters.length; i++) {
    var text = (letterValues[letters[i]] || "").trim();
    if (text == "") {
      blank.push(letters[i]);
    } else {
      if (findLetters(text).length > 0) {
        throw new Error(letters[i] + " needs to be a number");
      }
      known[letters[i]] = solve(text, settings());
      typed[letters[i]] = text;
    }
  }
  return { known: known, typed: typed, blank: blank };
}

// ===== Getting the answer =====
// Shows the answer in gray while you type. Unfinished math shows nothing instead of an error.
function preview() {
  showAnswer("", "", "preview");
  if (mathInput.value.indexOf("=") != -1) {
    return; // equations wait for the Solve button
  }
  try {
    var now = settings();
    now.letters = readLetters().known;
    showAnswer("= " + showNumber(solve(mathInput.value, now)), "", "preview");
  } catch (error) {
    return;
  }
}

// The Solve button
function pressEquals() {
  if (mathInput.value.trim() == "" || justSolved) {
    return;
  }
  var item;
  try {
    var letters = readLetters();
    item = (mathInput.value.indexOf("=") == -1 ? answerMath(letters) : answerEquation(letters));
    item.math = mathInput.value;
    item.letters = letters.typed;
  } catch (error) {
    showAnswer(error.message, "", "error");
    return;
  }
  if (typeof item.value == "number") {
    lastAnswer = item.value;
  }
  justSolved = true;
  past.unshift(item);
  past = past.slice(0, 30);
  saveHistory();
  showHistory();
}

// Regular math, like 1+2
function answerMath(letters) {
  if (letters.blank.length > 0) {
    throw new Error("Type a number for " + letters.blank.join(" and ") + ", or add = to make an equation");
  }
  var now = settings();
  now.letters = letters.known;
  var value = solve(mathInput.value, now);
  var fraction = showFraction(value);
  showAnswer("= " + showNumber(value), (fraction == "" ? "" : "= " + fraction), "done");
  return { value: value };
}

// An equation, like 2x+3=11
function answerEquation(letters) {
  var now = settings();
  now.letters = letters.known;
  if (letters.blank.length > 1) {
    throw new Error("Fill in all but one letter: " + letters.blank.join(", "));
  }
  // With nothing to solve for, say if the two sides match. ("?" is a letter that isn't in the equation.)
  var letter = (letters.blank.length == 1 ? letters.blank[0] : "?");
  var found;
  try {
    found = solveEquation(mathInput.value, letter, now);
  } catch (error) {
    if (letter == "?" && error.message == "Couldn't find an answer") {
      // One side doesn't work at all, like 1/0. Solving it by itself gives the real reason.
      mathInput.value.split("=").forEach(function (side) { solve(side, now); });
    }
    throw error;
  }
  var text;
  var item = {};
  if (letter == "?") {
    text = (found.any ? "True, both sides are equal" : "False, the sides are not equal");
  } else if (found.any) {
    text = "Any number works for " + letter;
  } else if (found.answers.length == 0) {
    text = "No real number works for " + letter;
  } else {
    text = letter + " = " + found.answers.map(showNumber).join(" or ") + (found.more ? " and more" : "");
    if (found.answers.length == 1) {
      item.value = found.answers[0];
    }
  }
  // Only show fractions if at least one answer is a simple fraction
  var fractions = found.answers.map(function (n) { return showFraction(n) || showNumber(n); });
  var hasFraction = found.answers.some(function (n) { return showFraction(n) != ""; });
  showAnswer(text, (hasFraction ? letter + " = " + fractions.join(" or ") : ""), (text.length > 16 ? "done long" : "done"));
  item.text = text;
  return item;
}

// After solving, typing + keeps going from your answer, and typing a number starts over
function startNextMath(typed) {
  if (justSolved && field == mathInput && typed != "=") {
    mathInput.value = (/^[+\-−*×\/÷⁄^²³!%]/.test(typed) ? "Ans" : "");
  }
  justSolved = false;
}

// Runs after anything on the screen or in a letter box changes
function changed() {
  justSolved = false;
  if (field != mathInput) {
    letterValues[field.getAttribute("data-letter")] = field.value;
  }
  showLetterBoxes();
  preview();
}

// Put text where the cursor is
function typeText(text) {
  startNextMath(text);
  field.setRangeText(text, field.selectionStart, field.selectionEnd, "end");
  // Keep the end of long math in view
  if (field.selectionEnd == field.value.length) {
    field.scrollLeft = field.scrollWidth;
  }
  changed();
}

function pressBackspace() {
  var start = field.selectionStart;
  var end = field.selectionEnd;
  if (start == end) {
    // Delete a whole "sin(" or "Ans" at once
    var before = field.value.slice(0, start).match(/(a?(sin|cos|tan)\(|ln\(|log\(|√\(|Ans|.)$/);
    start = start - (before == null ? 0 : before[0].length);
  }
  field.setRangeText("", start, end, "end");
  changed();
}

function clearAll() {
  mathInput.value = "";
  letterValues = {};
  field = mathInput;
  mathInput.focus();
  changed();
}

// ===== The letter buttons =====
var capitals = false;

function showLetterKeys() {
  var holder = document.getElementById("letterKeys");
  holder.innerHTML = "";
  // A small e is already the number 2.718..., so that button is always a capital E
  var names = "abcdEfghijklmnopqrstuvwxyz".split("");
  for (var i = 0; i < names.length; i++) {
    addKey(holder, (capitals ? names[i].toUpperCase() : names[i]), null, "");
  }
  addKey(holder, "⇧", "SHIFT", "capital letters").setAttribute("aria-pressed", capitals);
  addKey(holder, "=", "=", "equals sign");
  addKey(holder, "⌫", "BACK", "delete").classList.add("edit");
  addKey(holder, "123", "NUMBERS", "show numbers");
}

function addKey(holder, text, key, label) {
  var button = document.createElement("button");
  button.type = "button";
  button.className = "key";
  button.textContent = text;
  button.setAttribute("data-key", key || text);
  if (label != "") {
    button.setAttribute("aria-label", label);
  }
  holder.appendChild(button);
  return button;
}

function switchKeys(toLetters) {
  document.getElementById("numberKeys").hidden = toLetters;
  document.getElementById("letterKeys").hidden = !toLetters;
}

// ===== Buttons =====
function pressKey(key) {
  if (key == "SOLVE") {
    pressEquals();
  } else if (key == "BACK") {
    pressBackspace();
  } else if (key == "CLEAR") {
    clearAll();
  } else if (key == "LETTERS" || key == "NUMBERS") {
    switchKeys(key == "LETTERS");
  } else if (key == "SHIFT") {
    capitals = !capitals;
    showLetterKeys();
  } else {
    typeText(key);
  }
}

var keyAreas = document.querySelectorAll(".keys");
for (var k = 0; k < keyAreas.length; k++) {
  // Stops the buttons from taking the cursor out of the screen
  keyAreas[k].addEventListener("mousedown", function (event) { event.preventDefault(); });
  keyAreas[k].addEventListener("click", function (event) {
    var button = event.target.closest(".key");
    if (button != null) {
      pressKey(button.getAttribute("data-key"));
    }
  });
}

// ===== Keyboard =====
// The = key solves plain math like 1+2. If there is a letter, it types an = for your equation.
function isStartingEquation() {
  return field == mathInput && !justSolved && mathInput.value.indexOf("=") == -1 && lettersNow().length > 0;
}

function typeOnKeyboard(event) {
  if (event.key == "Enter" || (event.key == "=" && !isStartingEquation())) {
    event.preventDefault();
    pressEquals();
  } else if (event.key == "Escape") {
    clearAll();
  } else if (event.ctrlKey || event.metaKey || event.altKey) {
    return; // copy, paste, and other shortcuts work like normal
  } else if (event.key == "*") {
    event.preventDefault();
    typeText("×");
  } else if (event.key == "/") {
    event.preventDefault();
    typeText("÷");
  } else if (event.key.length == 1) {
    startNextMath(event.key);
  }
}

mathInput.addEventListener("keydown", typeOnKeyboard);
mathInput.addEventListener("focus", function () { field = mathInput; });
mathInput.addEventListener("input", changed); // typing, deleting, or pasting

var angles = document.querySelectorAll('input[name="angle"]');
for (var a = 0; a < angles.length; a++) {
  angles[a].checked = (angles[a].value == (localStorage.getItem("rootsAngle") == "rad" ? "rad" : "deg"));
  angles[a].addEventListener("change", function () {
    localStorage.setItem("rootsAngle", this.value);
    justSolved = false;
    preview();
  });
}

document.getElementById("clearHistory").onclick = function () {
  past = [];
  saveHistory();
  showHistory();
};

showLetterKeys();
showHistory();
mathInput.focus();
