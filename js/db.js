// Connects the site to our Supabase database, so everyone sees the same boards and accounts.
// The two values come from Supabase: Project Settings -> API.
// This key is meant to be public. The rules in supabase/setup.sql decide what people are allowed to do.
var SUPABASE_URL = "https://mvnknoghdvkltqoilbbo.supabase.co";
var SUPABASE_KEY = "sb_publishable_Wri6jS_qu04jusm4uwCqvA_-9yrrcsD";

var db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// currentUser() and showProfileLink() are in js/nav.js, so the nav bar can use them before this file loads.

// Remember your profile picture's address and redraw the nav bar circle with it.
// The profile page calls this when your picture loads or changes.
function setNavAvatar(url) {
  if (url == null || url == undefined) {
    url = "";
  }
  localStorage.setItem("branchesAvatar", url);
  var links = document.querySelectorAll(".nav-account");
  for (var i = 0; i < links.length; i++) {
    if (links[i].querySelector(".nav-picture") != null) {
      showProfileLink(links[i]);
    }
  }
}

// Look up your profile picture in the database, so the nav bar matches it even after you
// change it on another computer
async function syncNavAvatar() {
  if (currentUser() == "") {
    return;
  }
  var me = await myUserId();
  if (me == null) {
    return;
  }
  var result = await db.from("profile_details").select("avatar_url").eq("id", me).maybeSingle();
  if (result.error) {
    return;
  }
  var url = (result.data == null ? "" : result.data.avatar_url);
  if (url != localStorage.getItem("branchesAvatar")) {
    setNavAvatar(url);
  }
}

document.addEventListener("DOMContentLoaded", syncNavAvatar);

// Log out of the database and forget the saved username
async function logOut() {
  await db.auth.signOut();
  localStorage.removeItem("branchesUser");
  localStorage.removeItem("branchesAvatar");
}

// If the browser thinks someone is logged in but the database login has ended, log them out
async function checkLogin() {
  var result = await db.auth.getSession();
  if (result.data.session == null && currentUser() != "") {
    localStorage.removeItem("branchesUser");
    localStorage.removeItem("branchesAvatar");
    window.location.reload();
  }
}

checkLogin();

// The database id of whoever is logged in, or null if nobody is.
// Questions and answers save this id as their "owner", so it tells us which ones are yours.
async function myUserId() {
  var result = await db.auth.getSession();
  if (result.data.session == null) {
    return null;
  }
  return result.data.session.user.id;
}

// You have to be logged in to use most of Branches. Anyone who is not gets sent to the Log In page,
// and after they log in they come back to the page they wanted.
// The home page, About page, Extensions page, Leaves "My Sets" page, Grove, and Roots can be seen without an account;
// trying to post or make a set there shows a "log in or create an account" popup instead.
function requireLogin() {
  var path = window.location.pathname;
  var onLoginPage = /\/(login|create)(\.html)?$/i.test(path);
  var openPage = /\/((index|about|extensions)(\.html)?)?$/i.test(path);
  // Grove (map quizzes) and Roots (calculator) save nothing to the database, so anyone can use them
  var inOpenExtension = /\/(Grove|Roots)\//i.test(path);
  if (onLoginPage || openPage || inOpenExtension || currentUser() != "") {
    return;
  }
  sessionStorage.setItem("branchesNext", window.location.href);
  document.documentElement.style.display = "none";
  // Leaves pages are one folder down, so the Log In page is one folder up from them
  var inLeaves = /\/Leaves\//i.test(path);
  window.location.replace((inLeaves ? "../" : "") + "login.html");
}

// Where to go after logging in: the page they wanted, or the home page
function pageAfterLogin() {
  var next = sessionStorage.getItem("branchesNext");
  sessionStorage.removeItem("branchesNext");
  // Only go back to a page on this same site
  if (next != null && new URL(next, window.location.href).origin == window.location.origin) {
    return next;
  }
  return "index.html";
}

// Shows a popup asking the visitor to log in or make an account.
// After they do, they come back to this page.
function promptLogin(message) {
  sessionStorage.setItem("branchesNext", window.location.href);
  var inLeaves = /\/Leaves\//i.test(window.location.pathname);
  var up = inLeaves ? "../" : "";

  var old = document.getElementById("loginPrompt");
  if (old != null) {
    old.remove();
  }

  // Dark see-through background that covers the page (the look is in css/shared.css)
  var overlay = document.createElement("div");
  overlay.id = "loginPrompt";
  overlay.className = "login-overlay";

  // The white box in the middle
  var box = document.createElement("div");
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.className = "login-prompt";

  var heading = document.createElement("h2");
  heading.textContent = "You need an account";

  var text = document.createElement("p");
  text.textContent = message;

  var loginButton = document.createElement("a");
  loginButton.href = up + "login.html";
  loginButton.textContent = "Log In";

  var createButton = document.createElement("a");
  createButton.href = up + "create.html";
  createButton.textContent = "Create an Account";
  createButton.className = "second";

  var cancelButton = document.createElement("button");
  cancelButton.type = "button";
  cancelButton.textContent = "Not now";

  function close() {
    overlay.remove();
    sessionStorage.removeItem("branchesNext");
    document.removeEventListener("keydown", onKey);
  }
  function onKey(event) {
    if (event.key == "Escape") {
      close();
    }
  }
  cancelButton.onclick = close;
  overlay.onclick = function (event) {
    if (event.target == overlay) {
      close();
    }
  };
  document.addEventListener("keydown", onKey);

  box.appendChild(heading);
  box.appendChild(text);
  box.appendChild(loginButton);
  box.appendChild(createButton);
  box.appendChild(cancelButton);
  overlay.appendChild(box);
  document.body.appendChild(overlay);
  loginButton.focus();
}

requireLogin();
