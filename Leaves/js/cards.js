// Claude wrote this file: it saves and loads the cards so both pages can use them.

// The starter cards, used the first time before you make any of your own
var defaultQuestions = ["What does CPU stand for?", "What is 1 byte?", "What does RAM stand for?"];
var defaultAnswers = ["Central Processing Unit", "8 bits", "Random Access Memory"];

// Load the saved lists from the browser (or the starter cards if nothing is saved yet)
function loadQuestions() {
  var saved = localStorage.getItem("leavesQuestions");
  if (saved == null) {
    return defaultQuestions;
  }
  return JSON.parse(saved);
}

function loadAnswers() {
  var saved = localStorage.getItem("leavesAnswers");
  if (saved == null) {
    return defaultAnswers;
  }
  return JSON.parse(saved);
}

// Save both lists to the browser so they stay after the page closes
function saveCards(questions, answers) {
  localStorage.setItem("leavesQuestions", JSON.stringify(questions));
  localStorage.setItem("leavesAnswers", JSON.stringify(answers));
}
