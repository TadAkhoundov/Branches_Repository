// Saves and loads the cards so both pages can use them.
// Every account has its own cards, so you only ever see the cards you made.

// The starter cards, shown to new accounts and to people who are not logged in
var defaultQuestions = ["What does CPU stand for?", "What is 1 byte?", "What does RAM stand for?"];
var defaultAnswers = ["Central Processing Unit", "8 bits", "Random Access Memory"];

// The username of whoever is logged in on Branches, or "" if nobody is
function currentUser() {
  var user = localStorage.getItem("branchesUser");
  if (user == null) {
    return "";
  }
  return user;
}

// Each user's cards are saved under their own name, like "leavesQuestions:tad"
function cardKey(listName) {
  return listName + ":" + currentUser().toLowerCase();
}

// Load the logged-in user's saved lists (or the starter cards if they have none yet)
function loadQuestions() {
  if (currentUser() == "") {
    return defaultQuestions.slice();
  }
  var saved = localStorage.getItem(cardKey("leavesQuestions"));
  if (saved == null) {
    return defaultQuestions.slice();
  }
  return JSON.parse(saved);
}

function loadAnswers() {
  if (currentUser() == "") {
    return defaultAnswers.slice();
  }
  var saved = localStorage.getItem(cardKey("leavesAnswers"));
  if (saved == null) {
    return defaultAnswers.slice();
  }
  return JSON.parse(saved);
}

// Save both lists for the logged-in user so they stay after the page closes
function saveCards(questions, answers) {
  if (currentUser() == "") {
    return;
  }
  localStorage.setItem(cardKey("leavesQuestions"), JSON.stringify(questions));
  localStorage.setItem(cardKey("leavesAnswers"), JSON.stringify(answers));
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
    link.onclick = function (event) {
      event.preventDefault();
      localStorage.removeItem("branchesUser");
      window.location.href = "index.html";
    };
  }
  navLinks.insertBefore(link, navLinks.querySelector(".back-link"));
}

document.addEventListener("DOMContentLoaded", addNavLogin);
