// Saves and loads card sets using the Supabase database (set up in ../js/db.js).
// A set is a titled group of cards, like a Quizlet set. Every account has its own sets.

// The starter sets, shown to people who are not logged in
var starterSets = [
  {
    id: "starter-1",
    title: "Computer Basics",
    description: "Parts of a computer and how data is measured.",
    cards: [
      { question: "What does CPU stand for?", answer: "Central Processing Unit" },
      { question: "What is 1 byte?", answer: "8 bits" },
      { question: "What does RAM stand for?", answer: "Random Access Memory" },
      { question: "What is a bit?", answer: "The smallest unit of data: a 0 or a 1" }
    ]
  },
  {
    id: "starter-2",
    title: "AP CSP Vocab",
    description: "Key words from AP Computer Science Principles.",
    cards: [
      { question: "Algorithm", answer: "A list of steps that solves a problem or does a task" },
      { question: "Abstraction", answer: "Hiding details to make something easier to use or understand" },
      { question: "Iteration", answer: "Repeating a set of steps (a loop)" },
      { question: "Selection", answer: "Choosing which steps to run based on a condition (if / else)" },
      { question: "Variable", answer: "A named place that stores a value" }
    ]
  }
];

// Make a starter set look like a set from the database
function copyStarter(starter) {
  var cards = [];
  for (var i = 0; i < starter.cards.length; i++) {
    cards.push({ id: null, question: starter.cards[i].question, answer: starter.cards[i].answer });
  }
  return { id: starter.id, title: starter.title, description: starter.description, cards: cards, starter: true };
}

// Load every set for the library page, as a list like [ { id, title, description, count } ]
async function loadSets() {
  if (currentUser() == "") {
    var list = [];
    for (var i = 0; i < starterSets.length; i++) {
      list.push({
        id: starterSets[i].id,
        title: starterSets[i].title,
        description: starterSets[i].description,
        count: starterSets[i].cards.length,
        starter: true
      });
    }
    return list;
  }
  var result = await db.from("sets")
    .select("id, title, description, cards(count)")
    .order("created_at", { ascending: false });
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
      count: row.cards.length > 0 ? row.cards[0].count : 0
    });
  }
  return sets;
}

// Load one set with all its cards: { id, title, description, cards: [ { id, question, answer } ] }
// Gives back null if there is no set with that id.
async function loadSet(id) {
  for (var i = 0; i < starterSets.length; i++) {
    if (starterSets[i].id == id) {
      return copyStarter(starterSets[i]);
    }
  }
  if (currentUser() == "") {
    return null;
  }
  var setResult = await db.from("sets").select("id, title, description").eq("id", id).maybeSingle();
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
  return set;
}

// Save a set and its cards. Pass id = null to make a new set.
// cards is a list like [ { id, question, answer } ]; cards with id null are new.
// removedIds are the ids of cards that were deleted while editing.
// Gives back the set's id.
async function saveSet(id, title, description, cards, removedIds) {
  var result;
  if (id == null) {
    result = await db.from("sets").insert({ title: title, description: description }).select("id").single();
    if (result.error) {
      throw result.error;
    }
    id = result.data.id;
  } else {
    result = await db.from("sets").update({ title: title, description: description }).eq("id", id);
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

// Read a value from the page address, like the 7 in study.html?set=7
function pageParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

// Add a Log In or Log Out button to the Leaves nav bar
function addNavLogin() {
  var navLinks = document.querySelector(".nav-links");
  if (navLinks == null) {
    return;
  }
  var link = document.createElement("a");
  var user = currentUser();
  if (user == "") {
    link.textContent = "Log In";
    link.href = "../login.html?next=leaves";
  } else {
    link.textContent = "Log Out (" + user + ")";
    link.href = "index.html";
    link.onclick = async function (event) {
      event.preventDefault();
      await logOut();
      window.location.href = "index.html";
    };
  }
  navLinks.insertBefore(link, navLinks.querySelector(".back-link"));
}

document.addEventListener("DOMContentLoaded", addNavLogin);
