// Saves and loads the cards using the Supabase database (set up in ../js/db.js).
// Every account has its own cards, so you only ever see the cards you made.

// The starter cards, shown to people who are not logged in
var defaultQuestions = ["What does CPU stand for?", "What is 1 byte?", "What does RAM stand for?"];
var defaultAnswers = ["Central Processing Unit", "8 bits", "Random Access Memory"];

// Load the logged-in user's cards as a list like [ { id, question, answer } ]
async function loadCards() {
  if (currentUser() == "") {
    var starters = [];
    for (var i = 0; i < defaultQuestions.length; i++) {
      starters.push({ id: null, question: defaultQuestions[i], answer: defaultAnswers[i] });
    }
    return starters;
  }
  var result = await db.from("cards").select("id, question, answer").order("created_at");
  if (result.error) {
    throw result.error;
  }
  return result.data;
}

// Save a new card for the logged-in user and give back its id
async function addCardToDb(question, answer) {
  var result = await db.from("cards").insert({ question: question, answer: answer }).select("id").single();
  if (result.error) {
    throw result.error;
  }
  return result.data.id;
}

// Delete the card with this id
async function deleteCardFromDb(id) {
  var result = await db.from("cards").delete().eq("id", id);
  if (result.error) {
    throw result.error;
  }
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
    link.href = "../login.html";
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
