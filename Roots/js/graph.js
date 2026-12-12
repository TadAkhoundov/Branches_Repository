// The graph page: draws up to three equations on a canvas.
// The math itself is in roots.js.

var canvas = document.getElementById("graph");
var pen = canvas.getContext("2d");
var inputs = document.querySelectorAll(".equation-input");
var errors = document.querySelectorAll(".equation-error");
var pointsText = document.getElementById("points");
var HELP_TEXT = pointsText.textContent;

// What part of the graph you see: the middle point, and how many pixels wide one unit is
var view = { x: 0, y: 0, scale: 40 };
var width = 0;
var height = 0;

var lines = [null, null, null]; // a function for each equation, or null if it's empty or has a mistake
var mouseX = null;              // where you are pointing, or null

// ===== Equations =====
function readEquations() {
  var saved = [];
  for (var i = 0; i < inputs.length; i++) {
    var text = inputs[i].value;
    saved.push(text);
    lines[i] = null;
    errors[i].textContent = "";
    // People often type the "y =" too, so skip it
    text = text.replace(/^\s*(y|f\(x\))\s*=/i, "").replace(/X/g, "x");
    if (text.trim() == "") {
      continue;
    }
    try {
      var others = findLetters(text).filter(function (letter) { return letter != "x"; });
      if (text.indexOf("=") != -1) {
        throw new Error("Start with y =, like y = 2x + 1");
      }
      if (others.length > 0) {
        throw new Error("Graphs can only use x, not " + others[0]);
      }
      lines[i] = readMath(text);
    } catch (error) {
      errors[i].textContent = error.message;
    }
  }
  localStorage.setItem("rootsEquations", JSON.stringify(saved));
  draw();
}

// The y value of a line, or null where it doesn't exist (like 1/x at 0)
function heightAt(line, x) {
  try {
    var y = line({ letters: { x: x }, degrees: false, ans: 0 });
    return (isFinite(y) ? y : null);
  } catch (error) {
    return null;
  }
}

// ===== Graph units to pixels and back =====
function toPixelX(x) { return width / 2 + (x - view.x) * view.scale; }
function toPixelY(y) { return height / 2 - (y - view.y) * view.scale; }
function toGraphX(pixel) { return view.x + (pixel - width / 2) / view.scale; }
function toGraphY(pixel) { return view.y - (pixel - height / 2) / view.scale; }

function color(name) {
  return getComputedStyle(document.documentElement).getPropertyValue("--roots-" + name).trim();
}

// ===== Drawing =====
function draw() {
  // Extra pixels on sharp screens, so lines aren't blurry
  var sharp = window.devicePixelRatio || 1;
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  canvas.width = Math.round(width * sharp);
  canvas.height = Math.round(height * sharp);
  pen.setTransform(sharp, 0, 0, sharp, 0, 0);

  pen.fillStyle = color("paper");
  pen.fillRect(0, 0, width, height);
  drawGrid();
  var names = ["one", "two", "three"];
  for (var i = 0; i < lines.length; i++) {
    if (lines[i] != null) {
      drawLine(lines[i], color(names[i]));
    }
  }
  drawPoints(names);
}

// Picks a grid size of 1, 2, or 5 (or 10, 20, 50, 0.1, ...) so lines are about 70 pixels apart
function gridStep() {
  var about = 70 / view.scale;
  var ten = Math.pow(10, Math.floor(Math.log10(about)));
  var rest = about / ten;
  return ten * (rest < 1.5 ? 1 : rest < 3.5 ? 2 : rest < 7.5 ? 5 : 10);
}

function drawGrid() {
  var step = gridStep();
  var i;
  pen.lineWidth = 1;
  pen.font = "12px -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";

  // The axis numbers stay at the edge when the axis is off the screen
  var axisX = Math.min(Math.max(toPixelX(0), 0), width);
  var axisY = Math.min(Math.max(toPixelY(0), 0), height);

  function straight(x1, y1, x2, y2, isAxis) {
    pen.strokeStyle = color(isAxis ? "axis" : "grid");
    pen.beginPath();
    pen.moveTo(Math.round(x1) + 0.5, Math.round(y1) + 0.5);
    pen.lineTo(Math.round(x2) + 0.5, Math.round(y2) + 0.5);
    pen.stroke();
  }

  var firstX = Math.ceil(toGraphX(0) / step);
  var lastX = Math.floor(toGraphX(width) / step);
  var firstY = Math.ceil(toGraphY(height) / step);
  var lastY = Math.floor(toGraphY(0) / step);
  for (i = firstX; i <= lastX; i++) {
    straight(toPixelX(i * step), 0, toPixelX(i * step), height, false);
  }
  for (i = firstY; i <= lastY; i++) {
    straight(0, toPixelY(i * step), width, toPixelY(i * step), false);
  }
  straight(toPixelX(0), 0, toPixelX(0), height, true);
  straight(0, toPixelY(0), width, toPixelY(0), true);

  // Numbers
  pen.fillStyle = color("numbers");
  pen.textAlign = "center";
  pen.textBaseline = "top";
  for (i = firstX; i <= lastX; i++) {
    var number = showNumber(i * step);
    var half = pen.measureText(number).width / 2;
    var middle = toPixelX(i * step);
    // Skip numbers that would be cut off at the edge (a cut off 10 looks like a 1)
    if (i != 0 && middle - half >= 2 && middle + half <= width - 2) {
      pen.fillText(number, middle, Math.min(axisY + 5, height - 17));
    }
  }
  pen.textBaseline = "middle";
  for (i = firstY; i <= lastY; i++) {
    if (i != 0) {
      var label = showNumber(i * step);
      var room = pen.measureText(label).width + 6;
      pen.textAlign = "right";
      pen.fillText(label, Math.max(axisX - 6, room), toPixelY(i * step));
    }
  }
}

function drawLine(line, lineColor) {
  pen.strokeStyle = lineColor;
  pen.lineWidth = 2.5;
  pen.lineJoin = "round";
  pen.beginPath();
  var lastY = null;
  for (var pixel = 0; pixel <= width; pixel += 0.5) {
    var y = heightAt(line, toGraphX(pixel));
    if (y == null) {
      lastY = null;
      continue;
    }
    // Very far off the screen is the same as a little off the screen
    var pixelY = Math.min(Math.max(toPixelY(y), -height * 2), height * 3);
    // A jump from above the screen to below it is a gap (like in tan(x)), so don't connect it
    var jumped = lastY != null && ((lastY < 0 && pixelY > height) || (lastY > height && pixelY < 0)) &&
      !isSteepLine(line, pixel);
    if (lastY == null || jumped) {
      pen.moveTo(pixel, pixelY);
    } else {
      pen.lineTo(pixel, pixelY);
    }
    lastY = pixelY;
  }
  pen.stroke();
}

// Tells a real steep line (like 5000x) from a gap: a real one is in between the two ends at its middle
function isSteepLine(line, pixel) {
  var left = toGraphX(pixel - 0.5);
  var right = toGraphX(pixel);
  var start = heightAt(line, left);
  var end = heightAt(line, right);
  // Keep cutting in half toward the jump. At a gap the values keep growing.
  var biggest = Math.max(Math.abs(start), Math.abs(end));
  for (var i = 0; i < 20; i++) {
    var middle = (left + right) / 2;
    var y = heightAt(line, middle);
    if (y == null || Math.abs(y) > biggest * 1.01) {
      return false;
    }
    if ((y < 0) == (start < 0)) {
      left = middle;
    } else {
      right = middle;
    }
  }
  return true;
}

// Dots on each line above or below where you are pointing, with the values written under the graph
function drawPoints(names) {
  if (mouseX == null) {
    pointsText.textContent = HELP_TEXT;
    return;
  }
  var x = toGraphX(mouseX);
  // Round x to what one pixel can show, so it reads 1.25 and not 1.2534871
  var places = Math.min(Math.max(Math.ceil(Math.log10(view.scale)), 0), 10);
  x = Number(x.toFixed(places));
  pointsText.textContent = "x = " + showNumber(x);
  for (var i = 0; i < lines.length; i++) {
    if (lines[i] == null) {
      continue;
    }
    var y = heightAt(lines[i], x);
    var words = document.createElement("strong");
    words.className = names[i];
    words.textContent = (y == null ? "undefined" : "y = " + showNumber(Number(y.toPrecision(5))));
    pointsText.appendChild(words);
    if (y != null) {
      pen.fillStyle = color(names[i]);
      pen.strokeStyle = color("paper");
      pen.lineWidth = 2;
      pen.beginPath();
      pen.arc(toPixelX(x), toPixelY(y), 6, 0, Math.PI * 2);
      pen.fill();
      pen.stroke();
    }
  }
}

// ===== Moving and zooming =====
// Zooms in on one spot, so whatever is under your mouse stays there
function zoom(amount, pixelX, pixelY) {
  var x = toGraphX(pixelX);
  var y = toGraphY(pixelY);
  view.scale = Math.min(Math.max(view.scale * amount, 0.001), 100000);
  view.x = x - (pixelX - width / 2) / view.scale;
  view.y = y + (pixelY - height / 2) / view.scale;
  draw();
}

function resetView() {
  view = { x: 0, y: 0, scale: canvas.clientWidth / 20 };
  draw();
}

document.getElementById("zoomIn").onclick = function () { zoom(1.5, width / 2, height / 2); };
document.getElementById("zoomOut").onclick = function () { zoom(1 / 1.5, width / 2, height / 2); };
document.getElementById("zoomReset").onclick = resetView;

canvas.addEventListener("wheel", function (event) {
  event.preventDefault();
  zoom(Math.exp(-Math.max(-100, Math.min(100, event.deltaY)) * 0.004), event.offsetX, event.offsetY);
}, { passive: false });

// Fingers (or the mouse button) that are down right now
var fingers = {};

function pinchSize(list) {
  return Math.hypot(list[0].x - list[1].x, list[0].y - list[1].y);
}

function fingerList() {
  return Object.keys(fingers).map(function (id) { return fingers[id]; });
}

canvas.addEventListener("pointerdown", function (event) {
  canvas.setPointerCapture(event.pointerId);
  fingers[event.pointerId] = { x: event.offsetX, y: event.offsetY };
  mouseX = event.offsetX;
  draw();
});

canvas.addEventListener("pointermove", function (event) {
  var finger = fingers[event.pointerId];
  mouseX = event.offsetX;
  if (finger != undefined) {
    var before = fingerList();
    var oldSize = (before.length == 2 ? pinchSize(before) : 0);
    // With two fingers, each one moves the graph half as much
    view.x -= (event.offsetX - finger.x) / view.scale / before.length;
    view.y += (event.offsetY - finger.y) / view.scale / before.length;
    finger.x = event.offsetX;
    finger.y = event.offsetY;
    if (before.length == 2 && oldSize > 0) {
      zoom(Math.max(pinchSize(before), 1) / oldSize, (before[0].x + before[1].x) / 2, (before[0].y + before[1].y) / 2);
    }
  }
  draw();
});

function fingerUp(event) {
  delete fingers[event.pointerId];
}
canvas.addEventListener("pointerup", fingerUp);
canvas.addEventListener("pointercancel", fingerUp);
canvas.addEventListener("pointerleave", function (event) {
  // On phones the point stays after you lift your finger, so you can read it
  if (event.pointerType == "mouse") {
    mouseX = null;
    draw();
  }
});

canvas.addEventListener("keydown", function (event) {
  var step = 40 / view.scale;
  if (event.key == "ArrowLeft") { view.x -= step; }
  else if (event.key == "ArrowRight") { view.x += step; }
  else if (event.key == "ArrowUp") { view.y += step; }
  else if (event.key == "ArrowDown") { view.y -= step; }
  else if (event.key == "+" || event.key == "=") { zoom(1.5, width / 2, height / 2); }
  else if (event.key == "-") { zoom(1 / 1.5, width / 2, height / 2); }
  else { return; }
  event.preventDefault();
  draw();
});

// ===== Start =====
// Bring back your equations from last time, or start with an example
var savedEquations = null;
try {
  savedEquations = JSON.parse(localStorage.getItem("rootsEquations"));
} catch (error) {
  savedEquations = null;
}
if (!Array.isArray(savedEquations)) {
  savedEquations = ["x^2 - 4", "", ""];
}
for (var i = 0; i < inputs.length; i++) {
  inputs[i].value = savedEquations[i] || "";
  inputs[i].addEventListener("input", readEquations);
}
resetView();
readEquations();
window.addEventListener("resize", draw);
// Redraw in the new colors when dark mode is switched
new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
