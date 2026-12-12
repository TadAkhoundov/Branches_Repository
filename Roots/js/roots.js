// The math behind Roots. Both the calculator and the graph page use this file.
//
// It works in three steps:
//   1. splitMath   cuts what you typed into pieces, like  2  *  sin  (  x  )
//   2. readMath    follows the order of operations and turns the pieces into a function
//   3. that function is run to get the answer (the graph runs it hundreds of times with different x's)

// ===== Functions you can type =====
// "settings" tells trig functions whether angles are in degrees or radians
var FUNCTIONS = {
  sin: function (n, settings) { return cleanTrig(Math.sin(toRadians(n, settings))); },
  cos: function (n, settings) { return cleanTrig(Math.cos(toRadians(n, settings))); },
  tan: function (n, settings) {
    var bottom = cleanTrig(Math.cos(toRadians(n, settings)));
    if (bottom == 0) {
      throw new Error("tan is undefined there");
    }
    return cleanTrig(Math.sin(toRadians(n, settings))) / bottom;
  },
  asin: function (n, settings) { return fromRadians(Math.asin(n), settings); },
  acos: function (n, settings) { return fromRadians(Math.acos(n), settings); },
  atan: function (n, settings) { return fromRadians(Math.atan(n), settings); },
  ln: function (n) { return logOf(n, Math.log); },
  log: function (n) { return logOf(n, Math.log10); },
  sqrt: function (n) {
    if (n < 0) {
      throw new Error("Can't take the square root of a negative number");
    }
    return Math.sqrt(n);
  },
  abs: function (n) { return Math.abs(n); }
};

// Words the calculator knows, longest first so "asin" is not read as "a" and "sin".
// Any other letter is a variable, except a small e, which is the number 2.718...
var WORDS = ["asin", "acos", "atan", "sqrt", "sin", "cos", "tan", "log", "abs", "ans", "ln", "pi"];

function toRadians(n, settings) {
  return (settings.degrees ? n * Math.PI / 180 : n);
}

function fromRadians(n, settings) {
  return (settings.degrees ? n * 180 / Math.PI : n);
}

// Computers get sin(180°) as 0.0000000000000001. Treat numbers that tiny as 0.
function cleanTrig(n) {
  return (Math.abs(n) < 1e-15 ? 0 : n);
}

function logOf(n, rule) {
  if (n <= 0) {
    throw new Error("Logs only work on numbers above 0");
  }
  return rule(n);
}

// Adding decimals can leave a tiny leftover (0.1 + 0.2 - 0.3 should be 0)
function add(a, b) {
  var sum = a + b;
  return (Math.abs(sum) < 1e-15 * Math.max(Math.abs(a), Math.abs(b)) ? 0 : sum);
}

function divide(a, b) {
  if (b == 0) {
    throw new Error("Can't divide by 0");
  }
  return a / b;
}

function power(a, b) {
  if (a == 0 && b == 0) {
    throw new Error("0^0 is undefined");
  }
  if (a == 0 && b < 0) {
    throw new Error("Can't divide by 0");
  }
  return Math.pow(a, b);
}

function factorial(n) {
  if (n < 0 || n != Math.floor(n)) {
    throw new Error("! only works on whole numbers");
  }
  if (n > 170) {
    throw new Error("That number is too big");
  }
  var total = 1;
  for (var i = 2; i <= n; i++) {
    total = total * i;
  }
  return total;
}

// ===== Step 1: cut the typing into pieces =====
function splitMath(text) {
  // Change the pretty symbols into plain ones
  // A capital E right after a number, like 1.5E20, means "times 10 to the". It becomes @ so that
  // it isn't mixed up with a variable named E.
  text = text.replace(/−|–/g, "-").replace(/(\d\.?)E([+-]?\d)/g, "$1@$2")
    .replace(/×|·/g, "*").replace(/÷/g, "/")
    .replace(/π/g, "pi").replace(/√/g, "sqrt").replace(/²/g, "^2").replace(/³/g, "^3")
    .replace(/,(?=\d{3}(?!\d))/g, "");
  var pieces = [];
  var i = 0;
  while (i < text.length) {
    var rest = text.slice(i);
    var space = rest.match(/^\s+/);
    if (space != null) {
      i += space[0].length;
      continue;
    }
    // A number, like 12 or 3.5 or .5
    var number = rest.match(/^(\d+\.?\d*|\.\d+)(@[+-]?\d+)?/);
    if (number != null) {
      pieces.push({ type: "number", value: Number(number[0].replace("@", "e")) });
      i += number[0].length;
      continue;
    }
    if ("+-*/^()!%⁄".indexOf(rest[0]) != -1) {
      pieces.push({ type: rest[0] });
      i++;
      continue;
    }
    var word = null;
    for (var w = 0; w < WORDS.length; w++) {
      if (rest.toLowerCase().indexOf(WORDS[w]) == 0) {
        word = WORDS[w];
        break;
      }
    }
    // One letter by itself. Capitals are different letters, so V and v can both be used.
    if (word == null && /^[a-z]/i.test(rest)) {
      word = rest[0];
    }
    if (word == null) {
      throw new Error("I don't know what \"" + rest[0] + "\" means");
    }
    pieces.push({ type: (FUNCTIONS[word] ? "function" : "name"), value: word });
    i += word.length;
  }
  return pieces;
}

// The variables in some math, like ["m", "a"] for m*a
function findLetters(text) {
  var found = [];
  var sides = text.split("=");
  for (var i = 0; i < sides.length; i++) {
    var pieces = splitMath(sides[i]);
    for (var p = 0; p < pieces.length; p++) {
      var name = pieces[p].value;
      if (pieces[p].type == "name" && name.length == 1 && name != "e" && found.indexOf(name) == -1) {
        found.push(name);
      }
    }
  }
  return found;
}

// ===== Step 2: follow the order of operations =====
// Each "read" function below handles one level, from last (adding) to first (parentheses).
// They give back a small function that works out the answer when it is called.
function readMath(text) {
  var pieces = splitMath(text);
  var spot = 0;

  if (pieces.length == 0) {
    throw new Error("Type some math first");
  }

  function nextIs(type) {
    return spot < pieces.length && pieces[spot].type == type;
  }

  // Adding and subtracting
  function readSum() {
    var left = readProduct();
    while (nextIs("+") || nextIs("-")) {
      var minus = nextIs("-");
      spot++;
      left = joinSum(left, readProduct(), minus);
    }
    return left;
  }

  function joinSum(left, right, minus) {
    return function (s) { return add(left(s), (minus ? -right(s) : right(s))); };
  }

  // Multiplying and dividing. 2x and 3(4) count as multiplying too.
  function readProduct() {
    var left = readNegative();
    while (true) {
      if (nextIs("*") || nextIs("/")) {
        var dividing = nextIs("/");
        spot++;
        left = joinProduct(left, readNegative(), dividing);
      } else if (nextIs("number") && pieces[spot - 1].type == "number") {
        throw new Error("Two numbers in a row. Is a sign missing?");
      } else if (nextIs("number") || nextIs("name") || nextIs("function") || nextIs("(")) {
        left = joinProduct(left, readFraction(), false);
      } else {
        return left;
      }
    }
  }

  function joinProduct(left, right, dividing) {
    return function (s) { return (dividing ? divide(left(s), right(s)) : left(s) * right(s)); };
  }

  // A minus sign in front. It comes after powers, so -3^2 is -9, like in math class.
  function readNegative() {
    if (nextIs("-")) {
      spot++;
      var inside = readNegative();
      return function (s) { return -inside(s); };
    }
    if (nextIs("+")) {
      spot++;
      return readNegative();
    }
    return readFraction();
  }

  // The fraction button's bar. It holds tighter than ÷, so 1÷3⁄4 means 1 divided by three fourths.
  function readFraction() {
    var top = readPower();
    while (nextIs("⁄")) {
      spot++;
      top = joinProduct(top, (nextIs("-") ? readNegative() : readPower()), true);
    }
    return top;
  }

  // Powers go right to left: 2^3^2 is 2^9
  function readPower() {
    var base = readAfter();
    if (nextIs("^")) {
      spot++;
      var exponent = readNegative();
      return function (s) { return power(base(s), exponent(s)); };
    }
    return base;
  }

  // Things that come after a number: 5! and 20%
  function readAfter() {
    var value = readOne();
    while (nextIs("!") || nextIs("%")) {
      value = joinAfter(value, nextIs("!"));
      spot++;
    }
    return value;
  }

  function joinAfter(value, isFactorial) {
    return function (s) { return (isFactorial ? factorial(value(s)) : value(s) / 100); };
  }

  // One number, name, function, or set of parentheses
  function readOne() {
    if (spot >= pieces.length) {
      throw new Error("Something is missing at the end");
    }
    var piece = pieces[spot];
    spot++;

    if (piece.type == "number") {
      return function () { return piece.value; };
    }
    if (piece.type == "name") {
      return function (s) {
        if (piece.value == "pi") { return Math.PI; }
        if (piece.value == "e") { return Math.E; }
        if (piece.value == "ans") { return s.ans || 0; }
        if (s.letters == undefined || s.letters[piece.value] == undefined) {
          throw new Error("What number is " + piece.value + "?");
        }
        return s.letters[piece.value];
      };
    }
    if (piece.type == "function") {
      // sin(30) or sin 30
      var input = (nextIs("(") ? readOne() : readNegative());
      return function (s) { return FUNCTIONS[piece.value](input(s), s); };
    }
    if (piece.type == "(") {
      var inside = readSum();
      if (nextIs(")")) {
        spot++;
      } else if (spot < pieces.length) {
        throw new Error("Check your parentheses");
      }
      // A missing ) at the very end is okay
      return inside;
    }
    if (piece.type == ")") {
      throw new Error("Check your parentheses");
    }
    if (piece.type == "⁄") {
      throw new Error("Type the top of the fraction first");
    }
    throw new Error("Check the " + piece.type + " sign");
  }

  var answer = readSum();
  if (spot < pieces.length) {
    throw new Error(nextIs(")") ? "There is an extra )" : "Check what you typed");
  }
  return answer;
}

// ===== Step 3: get the answer =====
// settings: { degrees: true or false, ans: the last answer, letters: the variables, like { x: 5 } }
function solve(text, settings) {
  var answer = readMath(text)(settings);
  if (isNaN(answer)) {
    throw new Error("Not a real number");
  }
  if (!isFinite(answer)) {
    throw new Error("That number is too big");
  }
  return answer;
}

// ===== Solving equations =====
// Finds every number that makes both sides equal when it is put in for the letter.
// Gives back { answers: [2, 3], any: true if every number works, more: true if there are too many to list }
function solveEquation(text, letter, settings) {
  var sides = text.split("=");
  if (sides.length != 2) {
    throw new Error("Use just one = sign");
  }
  var left = readMath(sides[0]);
  var right = readMath(sides[1]);
  var letters = Object.assign({}, settings.letters);
  var now = { degrees: settings.degrees, ans: settings.ans, letters: letters };

  // How big the two sides are, for telling real differences from rounding mistakes
  function sizeAt(x) {
    letters[letter] = x;
    return Math.abs(left(now)) + Math.abs(right(now));
  }

  // Left side minus right side. It is 0 at an answer, and null where the math doesn't work (like 1/0).
  function gap(x) {
    letters[letter] = x;
    try {
      var a = left(now);
      var b = right(now);
      if (!isFinite(a) || !isFinite(b)) {
        return null;
      }
      return (Math.abs(a - b) <= 1e-14 * (Math.abs(a) + Math.abs(b)) ? 0 : a - b);
    } catch (error) {
      return null;
    }
  }

  var found = solveQuadratic(gap, sizeAt);
  return (found != null ? found : searchForAnswers(gap));
}

// Works for equations that are a line or a parabola: ax² + bx + c = 0.
// Gives back null if the equation is some other shape.
function solveQuadratic(gap, sizeAt) {
  var c = gap(0);
  if (c == null) {
    return null;
  }
  // Pick how far apart to test points, so equations with huge or tiny numbers work too
  var tries = [1, 1e4, 1e8, 1e12, 1e-4, 1e-8, 1e-12];
  var far = 1;
  var i;
  for (i = 0; i < tries.length; i++) {
    var test = gap(tries[i]);
    if (test != null && Math.abs(test - c) > 1e-6 * Math.abs(c) && Math.abs(test - c) > 1e-12 * sizeAt(tries[i])) {
      far = tries[i];
      break;
    }
  }
  var up = gap(far);
  var down = gap(-far);
  if (up == null || down == null) {
    return null;
  }
  // Three points are enough to find a, b, and c (measured in steps of "far")
  var a = (up + down) / 2 - c;
  var b = (up - down) / 2;
  var size = Math.max(Math.abs(a), Math.abs(b), Math.abs(c), sizeAt(far));
  if (Math.abs(a) < 1e-12 * size) { a = 0; }
  if (Math.abs(b) < 1e-12 * size) { b = 0; }

  // Make sure other points are on the same curve
  var checks = [2, -3, 0.5, -1.7, 7];
  for (i = 0; i < checks.length; i++) {
    var t = checks[i];
    var real = gap(t * far);
    if (real == null || Math.abs(real - (a * t * t + b * t + c)) > 1e-10 * (size + sizeAt(t * far))) {
      return null;
    }
  }

  var answers = [];
  if (a == 0 && b == 0) {
    return { answers: [], any: Math.abs(c) < 1e-12 * size || c == 0, more: false };
  }
  if (a == 0) {
    answers = [-c / b];
  } else {
    var inside = b * b - 4 * a * c;
    if (Math.abs(inside) < 1e-12 * (b * b + Math.abs(4 * a * c))) {
      inside = 0;
    }
    if (inside == 0) {
      answers = [-b / (2 * a)];
    } else if (inside > 0) {
      // Same as the quadratic formula, written so close numbers don't cancel out
      var q = -(b + (b < 0 ? -1 : 1) * Math.sqrt(inside)) / 2;
      answers = [q / a, c / q];
    }
  }
  // Put each answer back in to check it
  for (i = 0; i < answers.length; i++) {
    answers[i] = tidy(gap, sharpen(gap, answers[i] * far));
    var leftover = gap(answers[i]);
    if (leftover == null || Math.abs(leftover) > 1e-9 * (sizeAt(answers[i]) + Math.abs(c))) {
      return null;
    }
  }
  answers.sort(function (x, y) { return x - y; });
  return { answers: answers, any: false, more: false };
}

// For every other equation: try thousands of numbers, and zoom in wherever the two sides cross
function searchForAnswers(gap) {
  var spots = [];
  var i;
  for (i = -8000; i <= 8000; i++) {
    spots.push(i / 20);
  }
  for (i = 157; i <= 540; i++) {
    spots.push(Math.pow(10, i / 60), -Math.pow(10, i / 60)); // up to a billion
  }
  for (i = -480; i < -54; i++) {
    spots.push(Math.pow(10, i / 40), -Math.pow(10, i / 40)); // very close to 0
  }
  spots.sort(function (x, y) { return x - y; });
  var gaps = spots.map(gap);

  var answers = [];
  var zeros = 0;
  var works = 0;

  // "from" is how far off a nearby number was. A real answer is much closer than that.
  function keep(x, from) {
    var leftover = gap(x);
    if (leftover == null || Math.abs(leftover) > 1e-6 * from) {
      return;
    }
    x = tidy(gap, x);
    for (var a = 0; a < answers.length; a++) {
      if (Math.abs(answers[a] - x) <= 1e-6 * Math.max(Math.abs(x), 1e-9)) {
        return;
      }
    }
    answers.push(x);
  }

  for (i = 0; i < spots.length; i++) {
    var here = gaps[i];
    var before = (i > 0 ? gaps[i - 1] : null);
    var after = (i < spots.length - 1 ? gaps[i + 1] : null);
    if (here != null) {
      works++;
    }
    if (here == 0 && here != null) {
      zeros++;
      // Several zeros in a row isn't one answer (e^x rounds to 0 when x is very negative)
      if (before !== 0 && after !== 0) {
        answers.push(spots[i]);
      }
      continue;
    }
    // The sides crossed between these two numbers
    if (here != null && before != null && before != 0 && (here < 0) != (before < 0)) {
      keep(cutInHalf(spots[i - 1], spots[i], function (x) {
        var g = gap(x);
        return g != null && (g < 0) == (before < 0);
      }), Math.max(Math.abs(here), Math.abs(before)));
    }
    // The sides touched without crossing, like (x-1)^2 = 0
    if (here != null && before != null && after != null && before != 0 && after != 0 &&
        (here < 0) == (before < 0) && (here < 0) == (after < 0) &&
        Math.abs(here) <= Math.abs(before) && Math.abs(here) <= Math.abs(after)) {
      keep(closest(gap, spots[i - 1], spots[i + 1]), 1e-4 * Math.max(Math.abs(before), Math.abs(after)));
    }
    // The math stops working near here, like sqrt(3x-1) = 0 at 1/3
    if (here != null && here != 0 && before == null && i > 1 && gaps[i - 2] == null) {
      keep(cutInHalf(spots[i], spots[i - 1], function (x) { return gap(x) != null; }), Math.abs(here));
    }
    if (here != null && here != 0 && after == null && i < spots.length - 2 && gaps[i + 2] == null) {
      keep(cutInHalf(spots[i], spots[i + 1], function (x) { return gap(x) != null; }), Math.abs(here));
    }
  }

  if (works > 0 && zeros == works) {
    return { answers: [], any: true, more: false };
  }
  if (answers.length == 0) {
    throw new Error("Couldn't find an answer");
  }
  // Something like sin(x) = 0 goes on forever, so show the ones closest to 0
  var more = answers.length > 6;
  if (more) {
    answers.sort(function (x, y) { return Math.abs(x) - Math.abs(y) || y - x; });
    answers = answers.slice(0, 4);
  }
  answers.sort(function (x, y) { return x - y; });
  return { answers: answers, any: false, more: more };
}

// Keeps cutting the space between two numbers in half. "good" is true on the first number's side.
function cutInHalf(start, end, good) {
  for (var i = 0; i < 100; i++) {
    var middle = (start + end) / 2;
    if (good(middle)) {
      start = middle;
    } else {
      end = middle;
    }
  }
  return start;
}

// The number between start and end where the two sides are closest
function closest(gap, start, end) {
  for (var i = 0; i < 100; i++) {
    var one = start + (end - start) / 3;
    var two = end - (end - start) / 3;
    var gapOne = gap(one);
    var gapTwo = gap(two);
    if (gapOne == null || gapTwo == null) {
      return one;
    }
    if (Math.abs(gapOne) < Math.abs(gapTwo)) {
      end = two;
    } else {
      start = one;
    }
  }
  return (start + end) / 2;
}

// Fixes the last few digits: draw a straight line through two close points and see where it hits 0
function sharpen(gap, x) {
  var now = gap(x);
  var near = x * 1.001;
  var there = gap(near);
  if (now == null || there == null || now == 0 || now == there) {
    return x;
  }
  var better = x - now * (near - x) / (there - now);
  var then = gap(better);
  return (then != null && Math.abs(then) < Math.abs(now) ? better : x);
}

// Use 2 instead of 1.9999999999 when 2 works at least as well
function tidy(gap, x) {
  var now = gap(x);
  for (var digits = 6; digits <= 14; digits += 4) {
    var rounded = Number(x.toPrecision(digits));
    var then = gap(rounded);
    if (then != null && now != null && Math.abs(then) <= Math.abs(now)) {
      return rounded;
    }
  }
  return x;
}

// ===== Showing answers =====
// 12 digits hides tiny computer rounding mistakes, so 0.1 + 0.2 shows 0.3
function showNumber(n) {
  var rounded = Number(n.toPrecision(12));
  if (rounded == 0) {
    return "0";
  }
  var size = Math.abs(rounded);
  if (size >= 1e12 || size < 1e-6) {
    return rounded.toExponential().replace("e+", "E").replace("e", "E").replace(/-/g, "−");
  }
  return String(rounded).replace("-", "−");
}

// Finds a simple fraction for a decimal (0.75 is 3/4), or "" if there isn't one
function showFraction(n) {
  var size = Math.abs(n);
  if (size > 10000 || size == Math.floor(size)) {
    return "";
  }
  for (var bottom = 2; bottom <= 1000; bottom++) {
    var top = Math.round(size * bottom);
    if (top > 0 && Math.abs(size - top / bottom) < 1e-12 * Math.max(1, size)) {
      return (n < 0 ? "−" : "") + top + "/" + bottom;
    }
  }
  return "";
}

// ===== Nav bar account button =====
// Adds "My Profile" (with your picture) or "Log In" to the right side of the Roots nav bar
function addRootsNavLogin() {
  var navRight = document.querySelector(".nav-actions");
  if (navRight == null) {
    return;
  }
  var link = document.createElement("a");
  link.className = "nav-account";
  if (currentUser() == "") {
    link.textContent = "Log In";
    link.href = "../login.html";
  } else {
    showProfileLink(link);
    link.href = "../profile.html";
  }
  navRight.appendChild(link);
}

if (typeof document != "undefined") {
  document.addEventListener("DOMContentLoaded", addRootsNavLogin);
}
