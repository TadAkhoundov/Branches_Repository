// The calculator page: the buttons, the screen, and the list of past answers.
// The math itself is in roots.js.

var mathInput = document.getElementById("mathInput");
var answerBox = document.getElementById("answer");
var fractionBox = document.getElementById("fraction");

var lastAnswer = 0;
var justSolved = false; // true right after pressing =, so the next number starts over

// ===== Past answers (saved in the browser) =====
// Each one is { math: "1+2", value: 3 }, newest first
function loadHistory() {
  try {
    var saved = JSON.parse(localStorage.getItem("rootsHistory"));
    return (Array.isArray(saved) ? saved : []);
  } catch (error) {
    return [];
  }
}

var past = loadHistory();
if (past.length > 0) {
  lastAnswer = past[0].value;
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
  math.textContent = item.math;
  var value = document.createElement("strong");
  value.textContent = "= " + showNumber(item.value);
  button.appendChild(math);
  button.appendChild(value);
  // Clicking puts the math back on the screen so you can change it
  button.onclick = function () {
    justSolved = false;
    mathInput.value = item.math;
    mathInput.focus();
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

// Shows the answer in gray while you type. Unfinished math shows nothing instead of an error.
function preview() {
  try {
    var value = solve(mathInput.value, settings());
    showAnswer("= " + showNumber(value), "", "preview");
  } catch (error) {
    showAnswer("", "", "preview");
  }
}

// The = button
function pressEquals() {
  if (mathInput.value.trim() == "" || justSolved) {
    return;
  }
  var value;
  try {
    value = solve(mathInput.value, settings());
  } catch (error) {
    showAnswer(error.message, "", "error");
    return;
  }
  var fraction = showFraction(value);
  showAnswer("= " + showNumber(value), (fraction == "" ? "" : "= " + fraction), "done");
  lastAnswer = value;
  justSolved = true;
  past.unshift({ math: mathInput.value, value: value });
  past = past.slice(0, 30);
  saveHistory();
  showHistory();
}

// After =, typing + keeps going from your answer, and typing a number starts over
function startNextMath(typed) {
  if (justSolved) {
    justSolved = false;
    mathInput.value = (/^[+\-−*×\/÷^²³!%]/.test(typed) ? "Ans" : "");
  }
}

// Put text where the cursor is
function typeText(text) {
  startNextMath(text);
  mathInput.setRangeText(text, mathInput.selectionStart, mathInput.selectionEnd, "end");
  // Keep the end of long math in view
  if (mathInput.selectionEnd == mathInput.value.length) {
    mathInput.scrollLeft = mathInput.scrollWidth;
  }
  preview();
}

function pressBackspace() {
  justSolved = false;
  var start = mathInput.selectionStart;
  var end = mathInput.selectionEnd;
  if (start == end) {
    // Delete a whole "sin(" or "Ans" at once
    var before = mathInput.value.slice(0, start).match(/(a?(sin|cos|tan)\(|ln\(|log\(|√\(|Ans|.)$/);
    start = start - (before == null ? 0 : before[0].length);
  }
  mathInput.setRangeText("", start, end, "end");
  preview();
}

function clearAll() {
  justSolved = false;
  mathInput.value = "";
  preview();
}

// ===== Buttons =====
var keys = document.querySelectorAll(".key");
for (var k = 0; k < keys.length; k++) {
  // Stops the button from taking the cursor out of the screen
  keys[k].addEventListener("mousedown", function (event) { event.preventDefault(); });
  keys[k].addEventListener("click", function () {
    var key = this.getAttribute("data-key");
    if (key == "SOLVE") {
      pressEquals();
    } else if (key == "BACK") {
      pressBackspace();
    } else if (key == "CLEAR") {
      clearAll();
    } else {
      typeText(key);
    }
  });
}

// ===== Keyboard =====
mathInput.addEventListener("keydown", function (event) {
  if (event.key == "Enter" || event.key == "=") {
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
});

// Runs after any other change, like deleting or pasting
mathInput.addEventListener("input", function () {
  justSolved = false;
  preview();
});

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

showHistory();
mathInput.focus();
