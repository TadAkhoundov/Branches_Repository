// Saves and loads the questions so the Ask page and the Boards page can share them.

// Each question is an object like this:
// { id, className, unit, grade, title, body, author, time, answers: [ { author, body, time } ] }

// Load the saved list of questions from the browser (an empty list if nothing is saved yet)
function loadPosts() {
  var saved = localStorage.getItem("branchesPosts");
  if (saved == null) {
    return [];
  }
  return JSON.parse(saved);
}

// Save the whole list to the browser so it stays after the page closes
function savePosts(posts) {
  localStorage.setItem("branchesPosts", JSON.stringify(posts));
}

// Add one new question to the saved list and give back its id
function addPost(post) {
  var posts = loadPosts();
  post.id = "q" + Date.now();
  post.time = Date.now();
  post.answers = [];
  posts.push(post);
  savePosts(posts);
  return post.id;
}

// Add an answer to the question with this id
function addAnswer(postId, answer) {
  var posts = loadPosts();
  for (var i = 0; i < posts.length; i++) {
    if (posts[i].id == postId) {
      answer.time = Date.now();
      posts[i].answers.push(answer);
    }
  }
  savePosts(posts);
}

// Remove the question with this id
function deletePost(postId) {
  var posts = loadPosts();
  var kept = [];
  for (var i = 0; i < posts.length; i++) {
    if (posts[i].id != postId) {
      kept.push(posts[i]);
    }
  }
  savePosts(kept);
}

// Turn a saved time into words like "5 min ago"
function timeAgo(time) {
  var seconds = Math.floor((Date.now() - time) / 1000);
  if (seconds < 60) {
    return "just now";
  }
  var minutes = Math.floor(seconds / 60);
  if (minutes < 60) {
    return minutes + " min ago";
  }
  var hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return hours + " hr ago";
  }
  var days = Math.floor(hours / 24);
  if (days < 7) {
    return days + (days == 1 ? " day ago" : " days ago");
  }
  return new Date(time).toLocaleDateString();
}

// ===== Accounts =====
// Accounts are saved in this browser only. This is a class project, so the
// passwords are not protected the way a real website would protect them.

// Load the saved list of accounts
function loadAccounts() {
  var saved = localStorage.getItem("branchesAccounts");
  if (saved == null) {
    return [];
  }
  return JSON.parse(saved);
}

// Make a new account. Gives back an error message, or "" if it worked.
function createAccount(username, email, password) {
  var accounts = loadAccounts();
  for (var i = 0; i < accounts.length; i++) {
    if (accounts[i].email.toLowerCase() == email.toLowerCase()) {
      return "There is already an account with that email.";
    }
    if (accounts[i].username.toLowerCase() == username.toLowerCase()) {
      return "That username is taken.";
    }
  }
  accounts.push({ username: username, email: email, password: password });
  localStorage.setItem("branchesAccounts", JSON.stringify(accounts));
  localStorage.setItem("branchesUser", username);
  return "";
}

// Log in. Gives back an error message, or "" if it worked.
function logIn(email, password) {
  var accounts = loadAccounts();
  for (var i = 0; i < accounts.length; i++) {
    if (accounts[i].email.toLowerCase() == email.toLowerCase() && accounts[i].password == password) {
      localStorage.setItem("branchesUser", accounts[i].username);
      return "";
    }
  }
  return "That email and password do not match an account.";
}

function logOut() {
  localStorage.removeItem("branchesUser");
}

// The username of whoever is logged in, or "" if nobody is
function currentUser() {
  var user = localStorage.getItem("branchesUser");
  if (user == null) {
    return "";
  }
  return user;
}

// The one admin account. Only this user can delete questions.
var ADMIN_USERNAME = "TadAkhoundov";

// True if the admin account is logged in
function isAdmin() {
  return currentUser().toLowerCase() == ADMIN_USERNAME.toLowerCase();
}

// Change the "Log In" button in the nav bar to "Log Out" when someone is logged in
function updateNavLogin() {
  var user = currentUser();
  if (user == "") {
    return;
  }
  var links = document.querySelectorAll(".nav-links a");
  for (var i = 0; i < links.length; i++) {
    if (links[i].getAttribute("href") == "login.html") {
      links[i].textContent = "Log Out (" + user + ")";
      links[i].removeAttribute("aria-current");
      links[i].onclick = function (event) {
        event.preventDefault();
        logOut();
        window.location.href = "index.html";
      };
    }
  }
}

document.addEventListener("DOMContentLoaded", updateNavLogin);
