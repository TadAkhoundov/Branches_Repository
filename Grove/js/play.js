// Grove quiz page: draws the map for one region and runs the quiz.
// play.html?region=af&mode=click&ask=countries
//   region: a key from REGIONS in grove.js, or several with commas between them, like cn-west,cn-east
//   mode:   click (click the country), type (type its name), choice (multiple choice),
//           learn (study, no quiz), cram (click, and the ones you miss keep coming back)
//   ask:    countries or capitals

var MAP_FILE = "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json";
var PROVINCE_FILE = "data/china-provinces.json";
var WIDTH = 1000;
var HEIGHT = 620;
var MAX_TRIES = 3;
var TINY_AREA = 130;     // countries smaller than this (in map units) also get a circle you can click
var tinyArea = TINY_AREA;
var MARKER_RADIUS = 6;

var params = new URLSearchParams(window.location.search);
var regionKey = findRegion(params.get("region")) || "af";
var mode = (["click", "type", "choice", "learn", "cram"].indexOf(params.get("mode")) != -1 ? params.get("mode") : "click");
var ask = (params.get("ask") == "capitals" ? "capitals" : "countries");
var region = REGIONS[regionKey];

// Everything quizzed on this map
var quizCountries = countriesIn(regionKey).filter(function (c) {
  return ask == "countries" || mode == "learn" || c.capital != null;
});
var inQuiz = {};
for (var q = 0; q < quizCountries.length; q++) {
  inQuiz[quizCountries[q].id] = true;
}

// Map pieces: shapes[id] is a list of the SVG things (outlines and circles) for that country
var shapes = {};
var labelSpot = {};      // where to write each country's name, [x, y]
var labelArea = {};      // how big each country is on the map
var svg, zoomLayer, labelLayer, zoomer;
var zoomScale = 1;

// Quiz state
var queue = [];          // countries still to ask
var current = null;      // the one being asked now
var tries = 0;           // wrong tries on the current one
var results = {};        // id -> 1, 2, 3 (which try you got it on) or "missed"
var roundList = [];      // everything in this round
var fullRound = true;    // false when practicing only the missed ones (those don't count for best score)
var startTime = 0;
var timerId = null;
var waiting = false;     // true during the short pause after an answer
var nextTimer = null;    // the pause itself
var namesOn = false;     // names of every country are showing
var usedNames = false;   // names were showing during this round (then it doesn't count for best score)

// Cram state
var needed = {};         // id -> how many more times you have to get it right
var missCount = {};      // id -> how many times you missed it
var asked = {};          // id -> true once it has been asked
var shown = false;       // true while the answer is lit up, waiting for you to click it

// ===== Small helpers =====

function byId(id) {
  return document.getElementById(id);
}

function shuffle(list) {
  var copy = list.slice();
  for (var i = copy.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var temp = copy[i];
    copy[i] = copy[j];
    copy[j] = temp;
  }
  return copy;
}

// Add or remove a class on every shape of a country
function markCountry(id, className, on) {
  var list = shapes[id] || [];
  for (var i = 0; i < list.length; i++) {
    list[i].classList.toggle(className, on);
  }
}

function resultClass(result) {
  return { 1: "first", 2: "second", 3: "third", missed: "missed" }[result];
}

// The name of a feature in the map file, with pieces like "Somaliland" counted as their country
function featureId(feature) {
  var name = feature.properties.name;
  return MAP_PARTS[name] || name;
}

// ===== Drawing the map =====

// Points all along the edge of the region's box, used to fit the map to the screen
function regionOutline(bounds) {
  var west = bounds[0], south = bounds[1], east = bounds[2], north = bounds[3];
  var points = [];
  for (var i = 0; i <= 24; i++) {
    var t = i / 24;
    points.push([west + (east - west) * t, south]);
    points.push([west + (east - west) * t, north]);
    points.push([west, south + (north - south) * t]);
    points.push([east, south + (north - south) * t]);
  }
  return { type: "MultiPoint", coordinates: points };
}

function makeProjection() {
  var b = region.bounds;
  var projection;
  if (region.projection == "world") {
    projection = d3.geoNaturalEarth1();
  } else if (region.projection == "azimuthal") {
    projection = d3.geoAzimuthalEqualArea().rotate([-region.center[0], -region.center[1]]);
  } else if (region.projection == "conic") {
    projection = d3.geoConicConformal().parallels([40, 65]).rotate([-region.center[0], 0]);
  } else {
    projection = d3.geoMercator().rotate([-(b[0] + b[2]) / 2, 0]);
  }
  projection.fitExtent([[10, 10], [WIDTH - 10, HEIGHT - 10]], regionOutline(b));
  return projection;
}

async function drawMap() {
  var response = await fetch(MAP_FILE);
  if (!response.ok) {
    throw new Error("map");
  }
  var topology = await response.json();
  var features = topojson.feature(topology, topology.objects.countries).features;
  if (region.provinces) {
    // Swap China for its provinces
    var provinceResponse = await fetch(PROVINCE_FILE);
    if (!provinceResponse.ok) {
      throw new Error("provinces");
    }
    var provinces = (await provinceResponse.json()).features;
    features = features.filter(function (f) { return f.properties.name != "China"; }).concat(provinces);
  }
  var projection = makeProjection();
  var path = d3.geoPath(projection);
  // The same map cut off at its edges, so names go on the part of a country you can see (like Russia's on the Europe map)
  var visiblePath = d3.geoPath(makeProjection().clipExtent([[0, 0], [WIDTH, HEIGHT]]));

  svg = d3.select("#map");
  svg.selectAll("*").remove();
  svg.append("rect").attr("class", "ocean").attr("width", WIDTH).attr("height", HEIGHT);
  zoomLayer = svg.append("g");
  var countryLayer = zoomLayer.append("g");
  var markerLayer = zoomLayer.append("g");
  labelLayer = zoomLayer.append("g").attr("class", "labels");

  // Biggest piece of each country, for where its circle and name go
  var biggest = {};
  var totalArea = {};

  for (var i = 0; i < features.length; i++) {
    var feature = features[i];
    if (feature.properties.name == "Antarctica" && region.projection != "world") {
      continue;
    }
    var id = featureId(feature);
    var d = path(feature);
    if (d == null || d == "") {
      continue;
    }
    var shape = countryLayer.append("path").attr("d", d).node();
    shape.classList.add("land");
    if (inQuiz[id]) {
      shape.classList.add("quiz");
      shape.dataset.id = id;
      (shapes[id] = shapes[id] || []).push(shape);
      totalArea[id] = (totalArea[id] || 0) + path.area(feature);
      // Check each piece (islands etc.) to find the biggest one
      var polygons = (feature.geometry.type == "MultiPolygon" ? feature.geometry.coordinates : [feature.geometry.coordinates]);
      for (var p = 0; p < polygons.length; p++) {
        var piece = { type: "Polygon", coordinates: polygons[p] };
        var area = visiblePath.area(piece);
        if (biggest[id] == undefined || area > biggest[id].area) {
          biggest[id] = { area: area, center: visiblePath.centroid(piece) };
        }
      }
    }
  }

  // Tiny countries get a circle on top so you can click them. The map is smaller on phones, so more of them need one.
  tinyArea = TINY_AREA / Math.min(1, screenScale());
  for (var cid in biggest) {
    var spot = biggest[cid].center;
    if (isNaN(spot[0])) {
      continue;
    }
    labelSpot[cid] = spot;
    labelArea[cid] = totalArea[cid];
    if (totalArea[cid] < tinyArea) {
      var circle = markerLayer.append("circle")
        .attr("cx", spot[0]).attr("cy", spot[1]).attr("r", MARKER_RADIUS).node();
      circle.classList.add("quiz", "marker");
      circle.dataset.id = cid;
      shapes[cid].push(circle);
    }
  }

  // Zoom with the wheel, pinch, or buttons; drag to move around
  zoomer = d3.zoom()
    .scaleExtent([1, 24])
    .translateExtent([[0, 0], [WIDTH, HEIGHT]])
    .clickDistance(5)
    .on("zoom", function (event) {
      zoomScale = event.transform.k;
      zoomLayer.attr("transform", event.transform);
      sizeMarkers();
      drawLabels();
    });
  svg.call(zoomer);
  sizeMarkers();
  window.addEventListener("resize", function () {
    sizeMarkers();
    drawLabels();
  });

  // Clicks and hovering on any country (one listener for the whole map)
  svg.on("click", function (event) {
    var target = event.target.closest(".quiz");
    if (target != null) {
      clickedCountry(target.dataset.id, event);
    }
  });
  svg.on("mousemove", function (event) {
    var target = event.target.closest(".quiz");
    showHoverTip(target == null ? null : target.dataset.id, event);
  });
  svg.on("mouseleave", function () {
    showHoverTip(null);
  });
}

// ===== Names on the map and the hover box =====

// How many screen pixels one map unit takes up, before zooming (small on phones)
function screenScale() {
  var box = byId("map").getBoundingClientRect();
  return Math.min(box.width / WIDTH, box.height / HEIGHT) || 1;
}

// Circles stay big enough to tap on a phone
function sizeMarkers() {
  svg.selectAll("circle.marker").attr("r", MARKER_RADIUS / Math.min(1, screenScale()) / Math.sqrt(zoomScale));
}

// Names stay the same size on the screen however far you zoom in. A name moves a little if another one
// is in its way, and waits until you zoom in if there is no room at all.
function drawLabels() {
  labelLayer.selectAll("*").remove();
  var unit = 1 / (screenScale() * zoomScale); // one screen pixel
  var size = 13 * unit;
  var hiddenNames = 0;
  // The part of the map on the screen: [left, top, right, bottom]
  var view = d3.zoomTransform(svg.node());
  var corner = view.invert([0, 0]);
  var far = view.invert([WIDTH, HEIGHT]);
  // Names can't cover the circles
  var taken = [];
  svg.selectAll("circle.marker").each(function () {
    var x = Number(this.getAttribute("cx")), y = Number(this.getAttribute("cy")), r = Number(this.getAttribute("r"));
    taken.push([x - r, y - r, x + r, y + r]);
  });

  // The one you picked or are being shown goes first, then the biggest countries
  var list = quizCountries.filter(function (country) {
    var done = (mode != "cram" && results[country.id] != undefined);
    return labelSpot[country.id] != undefined && (namesOn || done);
  });
  list.sort(function (a, b) {
    return (b.id == studyPick) - (a.id == studyPick) || labelArea[b.id] - labelArea[a.id];
  });

  for (var i = 0; i < list.length; i++) {
    var spot = labelSpot[list[i].id];
    var text = labelLayer.append("text").attr("x", spot[0]).attr("y", spot[1])
      .style("font-size", size + "px").style("stroke-width", (3 * unit) + "px").text(list[i].name);
    var wide = text.node().getComputedTextLength() + 4 * unit;
    var tall = 15 * unit;
    var isTiny = (labelArea[list[i].id] < tinyArea);
    var gap = (isTiny ? MARKER_RADIUS / Math.min(1, screenScale()) / Math.sqrt(zoomScale) + unit : 0);
    var side = wide / 2 + gap + 2 * unit;
    var above = tall / (isTiny ? 2 : 1) + gap;
    var places = [[0, 0], [0, above], [0, -above], [side, 0], [-side, 0]];
    if (isTiny) {
      places.shift(); // the circle is there
    }
    var fits = false;
    for (var p = 0; p < places.length && !fits; p++) {
      var x = spot[0] + places[p][0];
      var y = spot[1] + places[p][1];
      var box = [x - wide / 2, y - tall / 2, x + wide / 2, y + tall / 2];
      var onScreen = (box[0] >= corner[0] && box[1] >= corner[1] && box[2] <= far[0] && box[3] <= far[1]);
      fits = onScreen && !taken.some(function (other) {
        return box[0] < other[2] && box[2] > other[0] && box[1] < other[3] && box[3] > other[1];
      });
      if (fits) {
        taken.push(box);
        text.attr("x", x).attr("y", y);
      }
    }
    if (!fits) {
      text.remove();
      if (spot[0] > corner[0] && spot[0] < far[0] && spot[1] > corner[1] && spot[1] < far[1]) {
        hiddenNames++;
      }
    }
  }
  byId("namesNote").hidden = !(namesOn && hiddenNames > 0);
}

// The button on the map: turn every name on or off
function setNames(on) {
  namesOn = on;
  if (on) {
    usedNames = true;
  }
  byId("namesButton").textContent = (on ? "Hide names" : "Show names");
  byId("namesButton").setAttribute("aria-pressed", String(on));
  drawLabels();
}

function tipText(country) {
  if (country.capital == null) {
    return "<strong>" + country.name + "</strong>";
  }
  return "<strong>" + country.name + "</strong><span>Capital: " + country.capital + "</span>";
}

function placeTip(event) {
  var tip = byId("tooltip");
  var box = byId("mapWrap").getBoundingClientRect();
  var x = event.clientX - box.left + 14;
  var y = event.clientY - box.top + 14;
  tip.style.left = Math.min(x, box.width - tip.offsetWidth - 6) + "px";
  tip.style.top = Math.min(y, box.height - tip.offsetHeight - 6) + "px";
}

// Hovering shows the name in study mode, when names are on, and in a quiz for countries you already answered
function showHoverTip(id, event) {
  var tip = byId("tooltip");
  if (id == null || (mode != "learn" && !namesOn && results[id] == undefined)) {
    tip.hidden = true;
    return;
  }
  tip.innerHTML = tipText(COUNTRIES[id]);
  tip.hidden = false;
  placeTip(event);
}

// A message near the mouse for a moment, like "That's Kenya"
var flashTimer = null;
function flashTip(html, event) {
  var tip = byId("tooltip");
  tip.innerHTML = html;
  tip.hidden = false;
  if (event != undefined) {
    placeTip(event);
  }
  clearTimeout(flashTimer);
  flashTimer = setTimeout(function () {
    tip.hidden = true;
  }, 1300);
}

// ===== Zoom buttons and moving to a country =====

function zoomBy(amount) {
  svg.transition().duration(250).call(zoomer.scaleBy, amount);
}

function zoomReset() {
  svg.transition().duration(350).call(zoomer.transform, d3.zoomIdentity);
}

// Slide the map so a country is in view (used in study mode)
function zoomToCountry(id) {
  var list = shapes[id];
  if (list == undefined) {
    return;
  }
  var left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  for (var i = 0; i < list.length; i++) {
    var box = list[i].getBBox();
    left = Math.min(left, box.x);
    top = Math.min(top, box.y);
    right = Math.max(right, box.x + box.width);
    bottom = Math.max(bottom, box.y + box.height);
  }
  var scale = Math.min(8, 0.5 / Math.max((right - left) / WIDTH, (bottom - top) / HEIGHT));
  scale = Math.max(1, scale);
  var transform = d3.zoomIdentity
    .translate(WIDTH / 2, HEIGHT / 2)
    .scale(scale)
    .translate(-(left + right) / 2, -(top + bottom) / 2);
  svg.transition().duration(600).call(zoomer.transform, transform);
}

// ===== The quiz =====

function startRound(list, isFull) {
  clearTimeout(nextTimer);
  results = {};
  usedNames = namesOn;
  roundList = list;
  fullRound = isFull;
  queue = shuffle(list);
  for (var id in shapes) {
    markCountry(id, "first", false);
    markCountry(id, "second", false);
    markCountry(id, "third", false);
    markCountry(id, "missed", false);
    markCountry(id, "target", false);
    // Countries not in this round (when practicing missed ones) are shown as done
    markCountry(id, "resting", list.indexOf(COUNTRIES[id]) == -1);
  }
  startTime = Date.now();
  clearInterval(timerId);
  timerId = setInterval(updateStats, 1000);
  drawLabels();
  nextQuestion();
}

function updateStats() {
  byId("timer").textContent = formatTime(Math.floor((Date.now() - startTime) / 1000));
  if (mode == "cram") {
    var learned = roundList.filter(function (c) { return needed[c.id] == 0; }).length;
    var seen = Object.keys(asked).length;
    var missed = Object.keys(missCount).length;
    byId("progress").textContent = learned + " / " + roundList.length;
    byId("score").textContent = (seen == 0 ? "–" : Math.round(100 * (seen - missed) / seen) + "%");
    return;
  }
  var done = Object.keys(results).length;
  byId("progress").textContent = done + " / " + roundList.length;
  var firstTries = 0;
  for (var id in results) {
    if (results[id] == 1) {
      firstTries++;
    }
  }
  byId("score").textContent = (done == 0 ? "–" : Math.round(100 * firstTries / done) + "%");
}

// What the question says
function promptHtml(country) {
  if (mode == "click" || mode == "cram") {
    if (ask == "capitals") {
      return "Click the " + placeWord(regionKey) + " whose capital is <strong>" + country.capital + "</strong>";
    }
    return "Click on <strong>" + country.name + "</strong>";
  }
  if (ask == "capitals") {
    return "What is the capital of the <span class='glow'>highlighted</span> " + placeWord(regionKey) + "?";
  }
  return "Name the <span class='glow'>highlighted</span> " + placeWord(regionKey);
}

function nextQuestion() {
  waiting = false;
  if (current != null) {
    markCountry(current.id, "target", false);
  }
  updateStats();
  if (queue.length == 0) {
    current = null;
    finishRound();
    return;
  }
  current = queue.shift();
  tries = 0;
  byId("prompt").innerHTML = promptHtml(current);
  byId("feedback").textContent = "";
  byId("feedback").className = "feedback";

  if (mode == "type" || mode == "choice") {
    markCountry(current.id, "target", true);
  }
  if (mode == "type") {
    var input = byId("typeInput");
    input.value = "";
    input.disabled = false;
    input.focus();
  }
  if (mode == "choice") {
    showChoices();
  }
}

// Right answers for type mode
function acceptedAnswers(country) {
  if (ask == "capitals") {
    return [country.capital].concat(country.capitalAliases);
  }
  return [country.name, country.id].concat(country.aliases);
}

function answerText(country) {
  return (ask == "capitals" ? country.capital : country.name);
}

// Got it: color it by which try it was, then go on
function gotIt() {
  waiting = true;
  results[current.id] = tries + 1;
  markCountry(current.id, "target", false);
  markCountry(current.id, resultClass(tries + 1), true);
  var feedback = byId("feedback");
  feedback.className = "feedback good";
  feedback.textContent = (tries == 0 ? "Correct!" : "Got it on try " + (tries + 1) + ".");
  if (ask == "capitals") {
    feedback.textContent += " " + current.capital + " is the capital of " + current.name + ".";
  }
  drawLabels();
  updateStats();
  nextTimer = setTimeout(nextQuestion, (mode == "click" ? 350 : 750));
}

// Out of tries: show where it is, then go on
function missedIt() {
  waiting = true;
  results[current.id] = "missed";
  var feedback = byId("feedback");
  feedback.className = "feedback bad";
  if (ask == "capitals") {
    feedback.textContent = "The capital of " + current.name + " is " + current.capital + ".";
  } else {
    feedback.textContent = "That one was " + current.name + ".";
  }
  markCountry(current.id, "target", false);
  markCountry(current.id, "missed", true);
  markCountry(current.id, "blink", true);
  var missedId = current.id;
  setTimeout(function () {
    markCountry(missedId, "blink", false);
  }, 1800);
  drawLabels();
  updateStats();
  nextTimer = setTimeout(nextQuestion, 1900);
}

// A wrong guess: one less try left
function wrongTry(message) {
  tries++;
  if (tries >= MAX_TRIES) {
    missedIt();
    return;
  }
  var left = MAX_TRIES - tries;
  var feedback = byId("feedback");
  feedback.className = "feedback bad";
  feedback.textContent = message + " " + left + (left == 1 ? " try" : " tries") + " left.";
}

// Click mode (and study mode)
function clickedCountry(id, event) {
  var country = COUNTRIES[id];
  if (mode == "learn") {
    flashTip(tipText(country), event);
    highlightStudyItem(id);
    return;
  }
  if (mode == "cram") {
    cramClick(id, event);
    return;
  }
  if (mode != "click" || current == null || waiting) {
    // In the other modes, clicking a done country just shows its name
    if (results[id] != undefined) {
      flashTip(tipText(country), event);
    }
    return;
  }
  if (id == current.id) {
    gotIt();
    return;
  }
  if (results[id] != undefined) {
    flashTip(tipText(country), event);
    return;
  }
  // Wrong: flash it red and say what it was
  markCountry(id, "wrong", true);
  setTimeout(function () {
    markCountry(id, "wrong", false);
  }, 700);
  flashTip("That's <strong>" + country.name + "</strong>", event);
  wrongTry("Not " + country.name + ".");
}

// Type mode
byId("typeForm").addEventListener("submit", function (event) {
  event.preventDefault();
  var input = byId("typeInput");
  if (current == null || waiting || input.value.trim() == "") {
    return;
  }
  if (answerMatches(input.value, acceptedAnswers(current))) {
    input.value = answerText(current);
    gotIt();
    return;
  }
  var typed = input.value;
  input.value = "";
  input.classList.remove("shake");
  void input.offsetWidth;
  input.classList.add("shake");
  wrongTry("\"" + typed + "\" isn't it.");
});

// Multiple choice mode: the right answer and three others from the same region
function showChoices() {
  var box = byId("choices");
  box.innerHTML = "";
  var others = shuffle(quizCountries.filter(function (c) {
    return c.id != current.id && (ask == "countries" || c.capital != null);
  })).slice(0, 3);
  var options = shuffle(others.concat([current]));
  for (var i = 0; i < options.length; i++) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "choice";
    button.innerHTML = "<span class='key'>" + (i + 1) + "</span>" + answerText(options[i]);
    button.dataset.id = options[i].id;
    button.onclick = pickChoice;
    box.appendChild(button);
  }
}

function pickChoice() {
  if (current == null || waiting || this.disabled) {
    return;
  }
  if (this.dataset.id == current.id) {
    this.classList.add("right");
    gotIt();
    return;
  }
  this.disabled = true;
  this.classList.add("wrong");
  wrongTry("Not that one.");
  if (results[current.id] == "missed") {
    var buttons = byId("choices").querySelectorAll(".choice");
    for (var i = 0; i < buttons.length; i++) {
      if (buttons[i].dataset.id == current.id) {
        buttons[i].classList.add("right");
      }
    }
  }
}

// Number keys 1 to 4 pick a choice
document.addEventListener("keydown", function (event) {
  if (mode != "choice" || byId("results").open) {
    return;
  }
  var number = Number(event.key);
  var buttons = byId("choices").querySelectorAll(".choice");
  if (number >= 1 && number <= buttons.length) {
    buttons[number - 1].click();
  }
});

// ===== Cram =====
// Get one right the first time and it is done. Miss it and the answer lights up. Then it comes back
// a few questions later, and you have to get it right twice before it counts as learned.
// The map stays green where you were right last time, and red where you were wrong.

var CRAM_SOON = 2;       // how many questions until a missed one comes back
var CRAM_LATER = 6;      // how many until it is checked again after you get it right

function startCram(list) {
  clearTimeout(nextTimer);
  clearInterval(timerId);
  // The ones you missed most last time come first
  var before = missCount;
  queue = shuffle(list).sort(function (a, b) {
    return (before[b.id] || 0) - (before[a.id] || 0);
  });
  roundList = list;
  needed = {};
  missCount = {};
  asked = {};
  current = null;
  list.forEach(function (country) { needed[country.id] = 1; });
  for (var id in shapes) {
    markCountry(id, "target", false);
    markCountry(id, "first", false);
    markCountry(id, "missed", false);
    markCountry(id, "resting", list.indexOf(COUNTRIES[id]) == -1);
  }
  startTime = Date.now();
  timerId = setInterval(updateStats, 1000);
  nextCram();
}

function nextCram() {
  waiting = false;
  shown = false;
  if (queue.length == 0) {
    updateStats();
    current = null;
    finishCram();
    return;
  }
  current = queue.shift();
  byId("prompt").innerHTML = promptHtml(current);
  byId("feedback").textContent = "";
  byId("skipButton").disabled = false;
  updateStats();
}

// Light up the answer. You click it to go on, so you practice where it is.
function cramShow(message) {
  shown = true;
  asked[current.id] = true;
  missCount[current.id] = (missCount[current.id] || 0) + 1;
  needed[current.id] = 2;
  markCountry(current.id, "first", false);
  markCountry(current.id, "missed", true);
  markCountry(current.id, "target", true); // blue until you click it, then red
  byId("skipButton").disabled = true;
  byId("feedback").className = "feedback bad";
  byId("feedback").textContent = message + current.name + " is lit up. Click it to keep going.";
  if (zoomScale > 1) {
    zoomReset(); // so it can't be off the screen
  }
  updateStats();
}

function cramClick(id, event) {
  if (current == null || waiting) {
    return;
  }
  if (id != current.id) {
    flashTip("That's <strong>" + COUNTRIES[id].name + "</strong>", event);
    if (!shown) {
      markCountry(id, "wrong", true);
      setTimeout(function () {
        markCountry(id, "wrong", false);
      }, 700);
      cramShow("Not " + COUNTRIES[id].name + ". ");
    }
    return;
  }
  waiting = true;
  if (shown) {
    queue.splice(CRAM_SOON, 0, current);
  } else {
    asked[id] = true;
    needed[id]--;
    if (needed[id] > 0) {
      queue.splice(CRAM_LATER, 0, current);
    }
    byId("feedback").className = "feedback good";
    byId("feedback").textContent = (needed[id] > 0 ? "Correct! It will come back once more." : "Correct!");
  }
  markCountry(id, "target", false);
  markCountry(id, "missed", shown);
  markCountry(id, "first", !shown);
  updateStats();
  nextTimer = setTimeout(nextCram, 350);
}

function finishCram() {
  clearInterval(timerId);
  var seconds = Math.floor((Date.now() - startTime) / 1000);
  var tricky = roundList.filter(function (c) { return missCount[c.id] > 0; });
  tricky.sort(function (a, b) {
    return missCount[b.id] - missCount[a.id] || a.name.localeCompare(b.name);
  });
  var score = Math.round(100 * (roundList.length - tricky.length) / roundList.length);
  byId("prompt").textContent = "Done! You got all " + roundList.length + ".";
  byId("feedback").textContent = "";
  byId("skipButton").disabled = true;
  byId("resultsTitle").textContent = (tricky.length == 0 ? "Perfect! You know them all." : "You got all " + roundList.length);
  byId("resultsScore").textContent = score + "%";
  byId("resultsTime").textContent = "Finished in " + formatTime(seconds) + "." +
    (usedNames ? " Names were showing for some of it, so go again without them." : "");
  byId("newBest").hidden = true;
  byId("resultsBreakdown").innerHTML = "";
  showMissedList(tricky, function (country) {
    return country.name + (missCount[country.id] > 1 ? " (missed " + missCount[country.id] + " times)" : "");
  }, function () { return "missed"; }, startCramAgain);
}

function startCramAgain(list) {
  usedNames = namesOn;
  startCram(list);
}

// Skip: ask this one again at the end. In a cram it is "Show me" instead.
byId("skipButton").addEventListener("click", function () {
  if (current == null || waiting) {
    return;
  }
  if (mode == "cram") {
    if (!shown) {
      cramShow("");
    }
    return;
  }
  queue.push(current);
  markCountry(current.id, "target", false);
  current = null;
  nextQuestion();
});

byId("restartButton").addEventListener("click", function () {
  if (mode == "learn") {
    zoomReset();
    return;
  }
  startOver();
});

function startOver() {
  if (mode == "cram") {
    startCramAgain(quizCountries);
    return;
  }
  if (current != null) {
    markCountry(current.id, "target", false);
    current = null;
  }
  startRound(quizCountries, true);
}

// ===== End of a round =====

function finishRound() {
  clearInterval(timerId);
  var seconds = Math.floor((Date.now() - startTime) / 1000);
  var counts = { 1: 0, 2: 0, 3: 0, missed: 0 };
  var practice = [];
  for (var id in results) {
    counts[results[id]]++;
    if (results[id] != 1) {
      practice.push(COUNTRIES[id]);
    }
  }
  var score = Math.round(100 * counts[1] / roundList.length);

  byId("prompt").innerHTML = "Done! <strong>" + score + "%</strong> on the first try.";
  byId("feedback").textContent = "";
  byId("choices").innerHTML = "";
  byId("typeInput").disabled = true;

  byId("resultsTitle").textContent = (score == 100 ? "Perfect! The whole map is green." : region.name + " finished");
  byId("resultsScore").textContent = score + "%";
  byId("resultsTime").textContent = counts[1] + " of " + roundList.length + " right the first time, in " + formatTime(seconds) + "." +
    (!fullRound ? " (Practice round, so it doesn't change your best.)" :
      usedNames ? " (Names were showing, so it doesn't change your best.)" : "");

  var isBest = false;
  if (fullRound && !usedNames) {
    isBest = saveBest(regionKey, mode, ask, score, seconds);
  }
  byId("newBest").hidden = !isBest;

  var breakdown = byId("resultsBreakdown");
  breakdown.innerHTML = "";
  var rows = [["first", counts[1], "first try"], ["second", counts[2], "second try"], ["third", counts[3], "third try"], ["missed", counts.missed, "missed"]];
  for (var r = 0; r < rows.length; r++) {
    var item = document.createElement("li");
    item.innerHTML = "<span class='swatch " + rows[r][0] + "'></span> " + rows[r][1] + " " + rows[r][2];
    breakdown.appendChild(item);
  }

  practice.sort(function (a, b) { return a.name.localeCompare(b.name); });
  showMissedList(practice, function (country) {
    return country.name + (ask == "capitals" ? " – " + country.capital : "");
  }, function (country) {
    return resultClass(results[country.id]);
  }, function (list) {
    startRound(list, false);
  });
}

// Fill in the ones to practice, then open the results popup
function showMissedList(practice, words, color, startAgain) {
  var list = byId("missedList");
  list.innerHTML = "";
  for (var m = 0; m < practice.length; m++) {
    var row = document.createElement("li");
    row.innerHTML = "<span class='swatch " + color(practice[m]) + "'></span> " + words(practice[m]);
    list.appendChild(row);
  }
  byId("missedBox").hidden = (practice.length == 0);
  var practiceButton = byId("practiceMissed");
  practiceButton.hidden = (practice.length == 0);
  practiceButton.textContent = "Practice these " + practice.length;
  practiceButton.onclick = function () {
    byId("results").close();
    startAgain(practice);
  };
  byId("results").showModal();
}

byId("playAgain").addEventListener("click", function () {
  byId("results").close();
  startOver();
});

// ===== Study mode =====

function buildStudyList() {
  var list = byId("studyItems");
  list.innerHTML = "";
  for (var i = 0; i < quizCountries.length; i++) {
    var country = quizCountries[i];
    var item = document.createElement("li");
    var button = document.createElement("button");
    button.type = "button";
    button.dataset.id = country.id;
    button.innerHTML = "<strong>" + country.name + "</strong>" + (country.capital != null ? "<span>" + country.capital + "</span>" : "");
    button.onclick = function () {
      var id = this.dataset.id;
      highlightStudyItem(id);
      zoomToCountry(id);
    };
    item.appendChild(button);
    list.appendChild(item);
  }
}

// Light up one country on the map and in the list
var studyPick = null;
function highlightStudyItem(id) {
  if (studyPick != null) {
    markCountry(studyPick, "target", false);
  }
  studyPick = id;
  markCountry(id, "target", true);
  drawLabels();
  var buttons = byId("studyItems").querySelectorAll("button");
  for (var i = 0; i < buttons.length; i++) {
    buttons[i].classList.toggle("picked", buttons[i].dataset.id == id);
  }
  var country = COUNTRIES[id];
  byId("prompt").innerHTML = "<strong>" + country.name + "</strong>" +
    (country.capital != null ? " · Capital: <strong>" + country.capital + "</strong>" : "");
}

// ===== Start =====

async function start() {
  var modeNames = { click: "Click the map", type: "Type the name", choice: "Multiple choice", learn: "Study", cram: "Cram" };
  byId("quizTitle").textContent = region.name + " · " + (ask == "capitals" ? "Capitals" : { country: "Countries", province: "Provinces", place: "Countries and provinces" }[placeWord(regionKey)]) + " · " + modeNames[mode];
  document.title = region.name + " · Branches";
  byId("typeForm").hidden = (mode != "type");
  byId("choices").hidden = (mode != "choice");

  try {
    await drawMap();
  } catch (problem) {
    byId("prompt").textContent = "Could not load the map. Check your internet connection and refresh the page.";
    return;
  }

  byId("zoomIn").onclick = function () { zoomBy(1.6); };
  byId("zoomOut").onclick = function () { zoomBy(1 / 1.6); };
  byId("zoomReset").onclick = zoomReset;
  byId("namesButton").hidden = false;
  byId("namesButton").onclick = function () { setNames(!namesOn); };

  // After this map, go straight to the next one in the group
  var next = nextRegion(regionKey);
  if (next != null) {
    byId("nextMap").textContent = "Next: " + REGIONS[next].name;
    byId("nextMap").href = "play.html?region=" + next + "&mode=" + mode + "&ask=" + ask;
    byId("nextMap").hidden = false;
  }

  if (mode == "learn") {
    document.body.classList.add("learn-mode");
    byId("quizStats").hidden = true;
    byId("skipButton").hidden = true;
    byId("restartButton").textContent = "Fit whole region";
    byId("mapLegend").hidden = true;
    byId("studyList").hidden = false;
    byId("studyTitle").textContent = { country: "Countries", province: "Provinces", place: "Countries and provinces" }[placeWord(regionKey)] + " on this map";
    byId("prompt").textContent = "Hover over or tap any " + placeWord(regionKey) + " to see its name and capital.";
    buildStudyList();
    setNames(true);
    return;
  }
  if (mode == "cram") {
    byId("skipButton").textContent = "Show me";
    byId("progressWord").textContent = "learned";
    byId("mapLegend").hidden = true;
    startCram(quizCountries);
    return;
  }
  startRound(quizCountries, true);
}

start();
