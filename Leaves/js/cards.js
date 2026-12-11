// Saves and loads card sets using the Supabase database (set up in ../js/db.js).
// A set is a titled group of cards, like a Quizlet set. Every account has its own sets.

// Load every set for the library page, as a list like [ { id, title, description, className, count } ]
async function loadSets() {
  var result = await db.from("sets")
    .select("id, title, description, class_name, cards(count)")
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
      className: row.class_name,
      count: row.cards.length > 0 ? row.cards[0].count : 0
    });
  }
  return sets;
}

// Load one set with all its cards: { id, title, description, class_name, cards: [ { id, question, answer } ] }
// Gives back null if there is no set with that id.
async function loadSet(id) {
  var setResult = await db.from("sets").select("id, title, description, class_name").eq("id", id).maybeSingle();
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

// Add a Log Out button to the Leaves nav bar (you have to be logged in to see Leaves)
function addNavLogin() {
  var navLinks = document.querySelector(".nav-links");
  if (navLinks == null) {
    return;
  }
  var link = document.createElement("a");
  link.textContent = "Log Out (" + currentUser() + ")";
  link.href = "../login.html";
  link.onclick = async function (event) {
    event.preventDefault();
    await logOut();
    window.location.href = "../login.html";
  };
  navLinks.insertBefore(link, navLinks.querySelector(".back-link"));

  // "My Profile" button just before Log Out
  if (currentUser() == "") {
    return;
  }
  var profile = document.createElement("a");
  profile.textContent = "My Profile";
  profile.href = "../profile.html";
  navLinks.insertBefore(profile, link);
}

document.addEventListener("DOMContentLoaded", addNavLogin);
