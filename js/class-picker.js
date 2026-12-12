// The "Class" box with suggestions, used when you ask a question and when you make a Leaves set.
// The page needs an input with id="classInput", a list with id="classSuggestions",
// and js/classes.js loaded first.

// Every class someone is allowed to pick (the list is in js/classes.js)
var allClasses = CLASS_NAMES;

var classInput = document.getElementById("classInput");
var suggestionBox = document.getElementById("classSuggestions");
var shownClasses = []; // the suggestions on screen right now
var highlighted = 0;   // which suggestion Enter or Tab will pick

// Finds classes that match what was typed. Every word you type has to be the start
// of a word in the class name, so "honors b" finds Honors Biology and Honors Band.
function findClasses(typed) {
  var typedWords = typed.toLowerCase().split(" ").filter(function (w) { return w != ""; });
  if (typedWords.length == 0) {
    return [];
  }
  var startsWith = []; // classes that start with what you typed go first
  var others = [];
  for (var i = 0; i < allClasses.length; i++) {
    var name = allClasses[i];
    var nameWords = name.toLowerCase().replace(/[()]/g, "").split(" ");
    var allFound = true;
    for (var j = 0; j < typedWords.length; j++) {
      var found = false;
      for (var k = 0; k < nameWords.length; k++) {
        if (nameWords[k].indexOf(typedWords[j]) == 0) {
          found = true;
        }
      }
      if (!found) {
        allFound = false;
      }
    }
    if (allFound) {
      if (name.toLowerCase().indexOf(typed.toLowerCase().trim()) == 0) {
        startsWith.push(name);
      } else {
        others.push(name);
      }
    }
  }
  return startsWith.concat(others);
}

// Shows the matching classes under the box. Before you type anything, it shows My Classes.
function showSuggestions() {
  if (classInput.value.trim() == "") {
    shownClasses = myClasses();
  } else {
    shownClasses = findClasses(classInput.value).slice(0, 8);
  }
  highlighted = 0;
  drawSuggestions();
}

function drawSuggestions() {
  suggestionBox.innerHTML = "";
  if (shownClasses.length == 0) {
    // Typed something that is not a class
    if (classInput.value.trim() != "" && document.activeElement == classInput) {
      var none = document.createElement("li");
      none.className = "no-match";
      none.textContent = "No class matches that. Try a different spelling.";
      suggestionBox.appendChild(none);
      suggestionBox.hidden = false;
    } else {
      suggestionBox.hidden = true;
    }
    classInput.setAttribute("aria-expanded", String(!suggestionBox.hidden));
    return;
  }
  for (var i = 0; i < shownClasses.length; i++) {
    var item = document.createElement("li");
    item.textContent = shownClasses[i];
    item.setAttribute("role", "option");
    if (i == highlighted) {
      item.className = "active";
      item.setAttribute("aria-selected", "true");
    }
    item.dataset.name = shownClasses[i];
    // mousedown (not click) so the box does not lose focus first
    item.addEventListener("mousedown", function (event) {
      event.preventDefault();
      chooseClass(this.dataset.name);
    });
    suggestionBox.appendChild(item);
  }
  suggestionBox.hidden = false;
  classInput.setAttribute("aria-expanded", "true");
}

// Puts a class in the box and closes the list
function chooseClass(name) {
  classInput.value = name;
  shownClasses = [];
  suggestionBox.hidden = true;
  classInput.setAttribute("aria-expanded", "false");
  classInput.classList.remove("not-a-class");
}

// The class that was picked: an exact match from the list, or the only/best match
// for what was typed. Returns "" if what was typed is not a class.
function pickedClass() {
  var typed = classInput.value.trim();
  if (typed == "") {
    return "";
  }
  for (var i = 0; i < allClasses.length; i++) {
    if (allClasses[i].toLowerCase() == typed.toLowerCase()) {
      return allClasses[i];
    }
  }
  var matches = findClasses(typed);
  if (matches.length == 1) {
    return matches[0];
  }
  return "";
}

classInput.addEventListener("input", function () {
  classInput.classList.remove("not-a-class");
  showSuggestions();
});
classInput.addEventListener("focus", showSuggestions);

// Arrow keys move through the list, Enter or Tab picks, Escape closes it
classInput.addEventListener("keydown", function (event) {
  if (suggestionBox.hidden || shownClasses.length == 0) {
    return;
  }
  // Pressing Tab on an empty box just moves on, instead of picking one of My Classes
  if (event.key == "Tab" && classInput.value.trim() == "") {
    return;
  }
  if (event.key == "ArrowDown") {
    event.preventDefault();
    highlighted = (highlighted + 1) % shownClasses.length;
    drawSuggestions();
  } else if (event.key == "ArrowUp") {
    event.preventDefault();
    highlighted = (highlighted - 1 + shownClasses.length) % shownClasses.length;
    drawSuggestions();
  } else if (event.key == "Enter" || event.key == "Tab") {
    if (event.key == "Enter") {
      event.preventDefault(); // pick the class instead of posting the form
    }
    chooseClass(shownClasses[highlighted]);
  } else if (event.key == "Escape") {
    suggestionBox.hidden = true;
  }
});

// When you leave the box, fill in the class if what you typed only matches one.
// If it is not a class at all, outline it in red.
classInput.addEventListener("blur", function () {
  suggestionBox.hidden = true;
  classInput.setAttribute("aria-expanded", "false");
  var picked = pickedClass();
  if (picked != "") {
    classInput.value = picked;
  } else if (classInput.value.trim() != "") {
    classInput.classList.add("not-a-class");
  }
});
