// Connects the site to our Supabase database, so everyone sees the same boards and accounts.
// The two values come from Supabase: Project Settings -> API.
// This key is meant to be public. The rules in supabase/setup.sql decide what people are allowed to do.
var SUPABASE_URL = "https://mvnknoghdvkltqoilbbo.supabase.co";
var SUPABASE_KEY = "sb_publishable_Wri6jS_qu04jusm4uwCqvA_-9yrrcsD";

var db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// The username of whoever is logged in, or "" if nobody is.
// It is saved in the browser when you log in so every page can show it right away.
function currentUser() {
  var user = localStorage.getItem("branchesUser");
  if (user == null) {
    return "";
  }
  return user;
}

// Log out of the database and forget the saved username
async function logOut() {
  await db.auth.signOut();
  localStorage.removeItem("branchesUser");
}

// If the browser thinks someone is logged in but the database login has ended, log them out
async function checkLogin() {
  var result = await db.auth.getSession();
  if (result.data.session == null && currentUser() != "") {
    localStorage.removeItem("branchesUser");
    window.location.reload();
  }
}

checkLogin();

// You have to be logged in to use Branches. Anyone who is not gets sent to the Log In page,
// and after they log in they come back to the page they wanted.
function requireLogin() {
  var path = window.location.pathname;
  var onLoginPage = /\/(login|create)(\.html)?$/i.test(path);
  if (onLoginPage || currentUser() != "") {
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

requireLogin();
