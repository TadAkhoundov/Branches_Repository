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

// Words the calculator knows, longest first so "asin" is not read as "a" and "sin"
var WORDS = ["asin", "acos", "atan", "sqrt", "sin", "cos", "tan", "log", "abs", "ans", "ln", "pi", "e", "x"];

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
  // it isn't mixed up with the number e once everything is lowercase.
  text = text.replace(/−|–/g, "-").replace(/(\d\.?)E([+-]?\d)/g, "$1@$2").toLowerCase()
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
    if ("+-*/^()!%".indexOf(rest[0]) != -1) {
      pieces.push({ type: rest[0] });
      i++;
      continue;
    }
    var word = null;
    for (var w = 0; w < WORDS.length; w++) {
      if (rest.indexOf(WORDS[w]) == 0) {
        word = WORDS[w];
        break;
      }
    }
    if (word == null) {
      throw new Error("I don't know what \"" + rest[0] + "\" means");
    }
    pieces.push({ type: (FUNCTIONS[word] ? "function" : "name"), value: word });
    i += word.length;
  }
  return pieces;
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
        left = joinProduct(left, readPower(), false);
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
    return readPower();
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
        if (s.x == undefined) {
          throw new Error("x only works on the Graph page");
        }
        return s.x;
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
    throw new Error("Check the " + piece.type + " sign");
  }

  var answer = readSum();
  if (spot < pieces.length) {
    throw new Error(nextIs(")") ? "There is an extra )" : "Check what you typed");
  }
  return answer;
}

// ===== Step 3: get the answer =====
// settings: { degrees: true or false, ans: the last answer, x: a number (graph only) }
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
