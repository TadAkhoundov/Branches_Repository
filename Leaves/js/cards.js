// Saves and loads card sets using the Supabase database (set up in ../js/db.js).
// A set is a titled group of cards, like a Quizlet set. Every account has its own sets.
// The admin can also make a set public, so everyone can study it (see supabase/public-sets.sql).

// Load your own sets for the library page, as a list like [ { id, title, description, className, count, isPublic } ]
async function loadSets() {
  var me = await myUserId();
  if (me == null) {
    return [];
  }
  var result = await db.from("sets")
    .select("*, cards(count)")
    .eq("owner", me)
    .order("created_at", { ascending: false });
  return readSetRows(result);
}

// Load every public set, as the same kind of list
async function loadPublicSets() {
  var result = await db.from("sets")
    .select("*, cards(count)")
    .eq("is_public", true)
    .order("created_at", { ascending: false });
  return readSetRows(result);
}

// Turn the rows from the database into a list of sets
function readSetRows(result) {
  if (result.error) {
    throw result.error;
  }
  var sets = [];
  for (var j = 0; j < result.data.length; j++) {
    var row = result.data[j];
    sets.push({
      id: row.id,
      title: row.title,
      description: row.description,
      className: row.class_name,
      count: row.cards.length > 0 ? row.cards[0].count : 0,
      isPublic: row.is_public == true
    });
  }
  return sets;
}

// Load one set with all its cards:
// { id, title, description, class_name, is_public, isMine, cards: [ { id, question, answer } ] }
// isMine is false when it is someone else's public set, which you can study but not change.
// Gives back null if there is no set with that id.
async function loadSet(id) {
  var setResult = await db.from("sets").select("*").eq("id", id).maybeSingle();
  if (setResult.error) {
    throw setResult.error;
  }
  if (setResult.data == null) {
    return null;
  }
  var cardResult = await db.from("cards").select("id, question, answer").eq("set_id", id).order("id");
  if (cardResult.error) {
    throw cardResult.error;
  }
  var set = setResult.data;
  set.cards = cardResult.data;
  set.isMine = (set.owner == await myUserId());
  return set;
}

// Save a set and its cards. Pass id = null to make a new set.
// className is the Branches class the set is for, or "" for none.
// cards is a list like [ { id, question, answer } ]; cards with id null are new.
// removedIds are the ids of cards that were deleted while editing.
// Gives back the set's id.
async function saveSet(id, title, description, className, cards, removedIds) {
  var result;
  if (id == null) {
    result = await db.from("sets").insert({ title: title, description: description, class_name: className }).select("id").single();
    if (result.error) {
      throw result.error;
    }
    id = result.data.id;
  } else {
    result = await db.from("sets").update({ title: title, description: description, class_name: className }).eq("id", id);
    if (result.error) {
      throw result.error;
    }
  }

  if (removedIds.length > 0) {
    result = await db.from("cards").delete().in("id", removedIds);
    if (result.error) {
      throw result.error;
    }
  }

  var newCards = [];
  for (var i = 0; i < cards.length; i++) {
    if (cards[i].id == null) {
      newCards.push({ set_id: id, question: cards[i].question, answer: cards[i].answer });
    } else {
      result = await db.from("cards")
        .update({ question: cards[i].question, answer: cards[i].answer })
        .eq("id", cards[i].id);
      if (result.error) {
        throw result.error;
      }
    }
  }
  if (newCards.length > 0) {
    result = await db.from("cards").insert(newCards);
    if (result.error) {
      throw result.error;
    }
  }
  return id;
}

// Delete a set (its cards are deleted with it)
async function deleteSet(id) {
  var result = await db.from("sets").delete().eq("id", id);
  if (result.error) {
    throw result.error;
  }
}

// Make a set public (isPublic true) or private again. The database only lets the admin make a set public.
async function setPublic(id, isPublic) {
  var result = await db.from("sets").update({ is_public: isPublic }).eq("id", id).select("id").single();
  if (result.error) {
    throw result.error;
  }
}

// Read a value from the page address, like the 7 in study.html?set=7
function pageParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

// ===== Know it / Still learning =====
// Which pile each card is in is saved in this browser, separately for every account and set,
// as an object like { "<card id>": "know" } or { "<card id>": "learning" }. Cards not in it are new.

function pileKey(setId) {
  return "leavesPiles_" + currentUser().toLowerCase() + "_" + setId;
}

function loadPiles(setId) {
  var saved = localStorage.getItem(pileKey(setId));
  if (saved == null) {
    return {};
  }
  return JSON.parse(saved);
}

function savePiles(setId, piles) {
  localStorage.setItem(pileKey(setId), JSON.stringify(piles));
}

// Count how many cards are in each pile: { know, learning, fresh }
function countPiles(cards, piles) {
  var counts = { know: 0, learning: 0, fresh: 0 };
  for (var i = 0; i < cards.length; i++) {
    var pile = piles[cards[i].id];
    if (pile == "know") {
      counts.know = counts.know + 1;
    } else if (pile == "learning") {
      counts.learning = counts.learning + 1;
    } else {
      counts.fresh = counts.fresh + 1;
    }
  }
  return counts;
}

// ===== Smart review =====
// Cards you get right come back after longer and longer waits, so you remember them for the test.
// Saved in this browser like the piles: { "<card id>": { step: 2, due: "2026-12-15" } }

// How many days until a card comes back, after getting it right 1, 2, 3... times
var REVIEW_DAYS = [1, 3, 7, 14, 30];

// A day as text, like "2026-12-15", which can be compared with < and >. daysAway 0 is today.
function dayText(daysAway) {
  var day = new Date();
  day.setDate(day.getDate() + daysAway);
  var month = String(day.getMonth() + 1).padStart(2, "0");
  return day.getFullYear() + "-" + month + "-" + String(day.getDate()).padStart(2, "0");
}

function reviewKey(setId) {
  return "leavesReviews_" + currentUser().toLowerCase() + "_" + setId;
}

function loadReviews(setId) {
  var saved = localStorage.getItem(reviewKey(setId));
  return (saved == null ? {} : JSON.parse(saved));
}

// True if it is time to see this card again (cards you have never done are always due)
function isDue(cardId, reviews) {
  return reviews[cardId] == undefined || reviews[cardId].due <= dayText(0);
}

// Every study mode calls this when you answer a card. It moves the card to the right pile
// and plans when it comes back.
function recordAnswer(setId, piles, cardId, right) {
  piles[cardId] = (right ? "know" : "learning");
  savePiles(setId, piles);

  var reviews = loadReviews(setId);
  if (!right) {
    reviews[cardId] = { step: 0, due: dayText(0) };
  } else if (isDue(cardId, reviews)) {
    // Getting it right again on the same day doesn't count, since the card isn't due
    var step = (reviews[cardId] == undefined ? 0 : reviews[cardId].step);
    var wait = REVIEW_DAYS[Math.min(step, REVIEW_DAYS.length - 1)];
    reviews[cardId] = { step: step + 1, due: dayText(wait) };
  }
  localStorage.setItem(reviewKey(setId), JSON.stringify(reviews));
}

// ===== Stars =====
// The cards you starred in a set, saved in this browser as { "<card id>": true }

function starKey(setId) {
  return "leavesStars_" + currentUser().toLowerCase() + "_" + setId;
}

function loadStars(setId) {
  var saved = localStorage.getItem(starKey(setId));
  return (saved == null ? {} : JSON.parse(saved));
}

// Star a card, or take the star off
function toggleStar(setId, stars, cardId) {
  if (stars[cardId]) {
    delete stars[cardId];
  } else {
    stars[cardId] = true;
  }
  localStorage.setItem(starKey(setId), JSON.stringify(stars));
}

// Puts a "Only starred cards" checkbox in the element with id="starSwitch".
// onChange gets the list of cards to study, right away and every time the box is clicked.
// study.html adds &stars=1 to the address when you were studying starred cards.
function addStarSwitch(setId, cards, onChange) {
  var stars = loadStars(setId);
  var starred = cards.filter(function (card) { return stars[card.id]; });
  if (starred.length == 0) {
    onChange(cards);
    return;
  }
  var label = document.createElement("label");
  label.className = "switch";
  var box = document.createElement("input");
  box.type = "checkbox";
  box.checked = (pageParam("stars") == "1");
  label.appendChild(box);
  label.appendChild(document.createTextNode("★ Only starred cards (" + starred.length + ")"));
  box.onchange = function () {
    onChange(box.checked ? starred : cards);
  };
  document.getElementById("starSwitch").appendChild(label);
  box.onchange();
}

// ===== Helpers for the study modes =====

// Mix up a list (a copy, so the original stays the same)
function shuffled(list) {
  var copy = list.slice();
  for (var i = copy.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var temp = copy[i];
    copy[i] = copy[j];
    copy[j] = temp;
  }
  return copy;
}

// Up to "count" wrong definitions for a card, taken from the other cards in the set
function wrongDefinitions(card, cards, count) {
  var wrong = [];
  var others = shuffled(cards);
  for (var i = 0; i < others.length && wrong.length < count; i++) {
    var answer = others[i].answer;
    if (answer != card.answer && wrong.indexOf(answer) == -1) {
      wrong.push(answer);
    }
  }
  return wrong;
}

// One line for a list of cards: the term, then the definition
function makeCardItem(card) {
  var item = document.createElement("li");
  var term = document.createElement("strong");
  term.textContent = card.question;
  var definition = document.createElement("span");
  definition.textContent = card.answer;
  item.appendChild(term);
  item.appendChild(definition);
  return item;
}

// Load the set from the address and put its title on the page. Gives back null (and shows
// a message in the element with id messageId) if it can't be opened.
async function openSet(setId, pageName, messageId) {
  var set;
  var message = "";
  try {
    set = await loadSet(setId);
    if (set == null) {
      message = "This set does not exist, or it is private.";
    }
  } catch (problem) {
    set = null;
    message = "Could not load this set. Refresh to try again.";
  }
  if (set == null) {
    document.getElementById("setTitle").textContent = pageName;
    document.getElementById(messageId).textContent = message;
    return null;
  }
  document.title = pageName + ": " + set.title + " · Leaves";
  document.getElementById("setTitle").textContent = set.title;
  var links = document.querySelectorAll(".study-link");
  for (var i = 0; i < links.length; i++) {
    links[i].href = "study.html?set=" + set.id;
  }
  return set;
}

// ===== Checking typed answers =====

// Ignore capitals, accents, extra spaces, punctuation, and "the" or "a" at the start
function simplifyAnswer(text) {
  return text
    .toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .replace(/[.,;:!?'"’‘“”]+(?=\s|$)|['"’‘“”]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(the|an|a) (?=.)/, "");
}

// How many letters you would have to change to get from one word to the other.
// Two letters in the wrong order ("teh") count as one change.
function letterDistance(a, b) {
  var beforeThat = [];
  var previous = [];
  for (var j = 0; j <= b.length; j++) {
    previous.push(j);
  }
  for (var i = 1; i <= a.length; i++) {
    var current = [i];
    for (var k = 1; k <= b.length; k++) {
      var change = (a.charAt(i - 1) == b.charAt(k - 1) ? 0 : 1);
      var fewest = Math.min(previous[k] + 1, current[k - 1] + 1, previous[k - 1] + change);
      if (i > 1 && k > 1 && a.charAt(i - 1) == b.charAt(k - 2) && a.charAt(i - 2) == b.charAt(k - 1)) {
        fewest = Math.min(fewest, beforeThat[k - 2] + 1);
      }
      current.push(fewest);
    }
    beforeThat = previous;
    previous = current;
  }
  return previous[b.length];
}

// Gives back "right", "typo" (close enough to count), or "wrong".
// otherAnswers are the answers to the other cards, so typing one of those is never called a typo.
function checkTyped(typed, rightAnswer, otherAnswers) {
  var guess = simplifyAnswer(typed);
  var right = simplifyAnswer(rightAnswer);
  // "Mitochondria (organelle)" can be answered without the part in parentheses
  var short = simplifyAnswer(rightAnswer.replace(/\([^)]*\)/g, " "));
  if (guess == "") {
    return "wrong";
  }
  if (guess == right || guess == short) {
    return "right";
  }
  for (var i = 0; i < otherAnswers.length; i++) {
    if (simplifyAnswer(otherAnswers[i]) == guess) {
      return "wrong";
    }
  }
  // Numbers and math have to be exact: 1945 is not a typo of 1946
  var symbols = /[^a-z\s-]/g;
  var options = [right, short];
  for (var o = 0; o < options.length; o++) {
    var allowed = (options[o].length >= 14 ? 2 : (options[o].length >= 5 ? 1 : 0));
    var sameSymbols = (guess.match(symbols) || []).join("") == (options[o].match(symbols) || []).join("");
    if (allowed > 0 && sameSymbols && letterDistance(guess, options[o]) <= allowed) {
      return "typo";
    }
  }
  return "wrong";
}

// Add "My Profile" to the right side of the Leaves nav bar (or "Log In" if nobody is logged in).
// Logging out is done from the profile page.
function addNavLogin() {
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

document.addEventListener("DOMContentLoaded", addNavLogin);
