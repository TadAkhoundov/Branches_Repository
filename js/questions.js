// Saves and loads the questions and accounts using the Supabase database (set up in js/db.js),
// so everyone who visits the site sees the same boards.
// Talking to the database takes a moment, so these functions are "async": call them with await.

// Each question is an object like this:
// { id, dbId, className, unit, grade, title, body, author, time, answers: [ { author, body, time } ] }

// Load every question (and its answers) from the database
async function loadPosts() {
  var result = await db.from("posts").select("*, answers(*)");
  if (result.error) {
    throw result.error;
  }
  var posts = [];
  for (var i = 0; i < result.data.length; i++) {
    var row = result.data[i];
    var answers = [];
    for (var j = 0; j < row.answers.length; j++) {
      answers.push({
        author: row.answers[j].author,
        body: row.answers[j].body,
        time: Date.parse(row.answers[j].created_at)
      });
    }
    answers.sort(function (a, b) { return a.time - b.time; });
    posts.push({
      id: "q" + row.id,
      dbId: row.id,
      className: row.class_name,
      unit: row.unit,
      grade: row.grade,
      title: row.title,
      body: row.body,
      author: row.author,
      time: Date.parse(row.created_at),
      answers: answers
    });
  }
  return posts;
}

// Save one new question and give back its id (like "q12")
async function addPost(post) {
  var result = await db.from("posts").insert({
    class_name: post.className,
    unit: post.unit,
    grade: post.grade,
    title: post.title,
    body: post.body,
    author: post.author
  }).select("id").single();
  if (result.error) {
    throw result.error;
  }
  return "q" + result.data.id;
}

// Add an answer to the question with this database id
async function addAnswer(dbId, answer) {
  var result = await db.from("answers").insert({
    post_id: dbId,
    author: answer.author,
    body: answer.body
  });
  if (result.error) {
    throw result.error;
  }
}

// Remove the question with this database id (the database only lets the admin do this)
async function deletePost(dbId) {
  var result = await db.from("posts").delete().eq("id", dbId);
  if (result.error) {
    throw result.error;
  }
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
// People sign up with just a username and password. Supabase needs an email for every account,
// so we make one up from the username (no email is ever sent to it).
// Supabase must have "Confirm email" turned OFF (Authentication -> Sign In / Providers -> Email).
var ACCOUNT_EMAIL_DOMAIN = "users.branches.local";

// Turn a username into the made-up email Supabase uses for it
function usernameToEmail(username) {
  return username.toLowerCase() + "@" + ACCOUNT_EMAIL_DOMAIN;
}

// Usernames can use letters, numbers, _ . and - (3 to 30 characters)
function isGoodUsername(username) {
  return /^[A-Za-z0-9_.-]{3,30}$/.test(username);
}

// Make a new account. Gives back an error message, or "" if it worked.
async function createAccount(username, password) {
  if (!isGoodUsername(username)) {
    return "Usernames need 3 to 30 letters or numbers (you can also use _ . -).";
  }
  var result = await db.auth.signUp({
    email: usernameToEmail(username),
    password: password,
    options: { data: { username: username } }
  });
  if (result.error) {
    var message = result.error.message.toLowerCase();
    // "already registered" means the username's email is used; "database error" means
    // the username is already saved (any capitalization)
    if (message.indexOf("already registered") != -1 || message.indexOf("database error") != -1) {
      return "That username is taken.";
    }
    return result.error.message;
  }
  if (result.data.user != null && result.data.user.identities != null && result.data.user.identities.length == 0) {
    return "That username is taken.";
  }
  if (result.data.session == null) {
    return "Account made, but Supabase is still asking for email confirmation. Turn off \"Confirm email\" in Supabase.";
  }
  localStorage.setItem("branchesUser", username);
  return "";
}

// Log in with a username (or, for accounts made before usernames-only, their email).
// Gives back an error message, or "" if it worked.
async function logIn(name, password) {
  var email = (name.indexOf("@") != -1) ? name : usernameToEmail(name);
  var result = await db.auth.signInWithPassword({ email: email, password: password });
  if (result.error) {
    return "That username and password do not match an account.";
  }
  localStorage.setItem("branchesUser", result.data.user.user_metadata.username);
  return "";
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
  // Found by its id, because some hosts (like Netlify) rewrite "login.html" to "/login"
  var link = document.getElementById("navLogin");
  if (link == null) {
    return;
  }
  link.textContent = "Log Out (" + user + ")";
  link.removeAttribute("aria-current");
  link.onclick = async function (event) {
    event.preventDefault();
    await logOut();
    window.location.href = "index.html";
  };
}

document.addEventListener("DOMContentLoaded", updateNavLogin);
