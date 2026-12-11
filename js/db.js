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
