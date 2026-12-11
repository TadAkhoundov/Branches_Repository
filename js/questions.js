// Saves and loads the questions and accounts using the Supabase database (set up in js/db.js),
// so everyone who visits the site sees the same boards.
// Talking to the database takes a moment, so these functions are "async": call them with await.

// Each question is an object like this:
// { id, dbId, owner, mine, className, unit, grade, title, body, author, time, bestAnswer,
//   answers: [ { id, owner, mine, author, body, time, votes, myVote } ] }
// owner is the database id of the account that posted it; mine is true if that is you.
// bestAnswer is the id of the answer the asker picked as best, or null.

// What to ask the database for: every question, its answers, and who upvoted each answer.
// "answers!answers_post_id_fkey" means "the answers that belong to this question". It has to be
// named because posts.best_answer is a second link between questions and answers.
var POST_COLUMNS = "*, answers!answers_post_id_fkey(*, votes(voter))";

// Turn one row from the database into a question object
function convertPost(row, me) {
  var answers = [];
  for (var j = 0; j < row.answers.length; j++) {
    var a = row.answers[j];
    var votes = (a.votes == undefined ? [] : a.votes);
    var myVote = false;
    for (var k = 0; k < votes.length; k++) {
      if (votes[k].voter == me) {
        myVote = true;
      }
    }
    answers.push({
      id: a.id,
      owner: a.owner,
      mine: (me != null && a.owner == me),
      author: a.author,
      body: a.body,
      time: Date.parse(a.created_at),
      votes: votes.length,
      myVote: myVote
    });
  }
  var post = {
    id: "q" + row.id,
    dbId: row.id,
    owner: row.owner,
    mine: (me != null && row.owner == me),
    className: row.class_name,
    unit: row.unit,
    grade: row.grade,
    title: row.title,
    body: row.body,
    author: row.author,
    time: Date.parse(row.created_at),
    bestAnswer: (row.best_answer == undefined ? null : row.best_answer),
    answers: answers
  };
  sortAnswers(post);
  return post;
}

// Put a question's answers in order: the best answer first, then most upvotes, then oldest
function sortAnswers(post) {
  post.answers.sort(function (a, b) {
    if (a.id == post.bestAnswer) { return -1; }
    if (b.id == post.bestAnswer) { return 1; }
    if (a.votes != b.votes) { return b.votes - a.votes; }
    return a.time - b.time;
  });
}

// Load every question (and its answers) from the database
async function loadPosts() {
  var me = await myUserId();
  var result = await db.from("posts").select(POST_COLUMNS);
  if (result.error) {
    throw result.error;
  }
  var posts = [];
  for (var i = 0; i < result.data.length; i++) {
    posts.push(convertPost(result.data[i], me));
  }
  return posts;
}

// Load one question by its database id, or null if it is not there
async function loadPost(dbId) {
  var me = await myUserId();
  var result = await db.from("posts").select(POST_COLUMNS).eq("id", dbId).maybeSingle();
  if (result.error) {
    throw result.error;
  }
  if (result.data == null) {
    return null;
  }
  return convertPost(result.data, me);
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

// Remove one answer (the database only lets the admin do this)
async function deleteAnswer(answerId) {
  var result = await db.from("answers").delete().eq("id", answerId);
  if (result.error) {
    throw result.error;
  }
}

// ===== Upvotes and best answers =====

// Upvote an answer
async function addVote(answerId) {
  var result = await db.from("votes").insert({ answer_id: answerId });
  if (result.error) {
    throw result.error;
  }
}

// Take back your upvote (the database only lets you remove your own)
async function removeVote(answerId) {
  var result = await db.from("votes").delete().eq("answer_id", answerId);
  if (result.error) {
    throw result.error;
  }
}

// Mark an answer as the best one for a question (answerId null takes it away).
// Only the person who asked can do this.
async function setBestAnswer(postDbId, answerId) {
  var result = await db.from("posts").update({ best_answer: answerId }).eq("id", postDbId).select("id");
  if (result.error) {
    throw result.error;
  }
  if (result.data.length == 0) {
    throw new Error("Only the person who asked can pick the best answer.");
  }
}

// ===== Reports =====

// Flag a question (answerId null) or one of its answers for the admin to look at
async function reportContent(postDbId, answerId, reason) {
  var result = await db.from("reports").insert({ post_id: postDbId, answer_id: answerId, reason: reason });
  if (result.error) {
    throw result.error;
  }
}

// Every report, newest first (only the admin can see them)
async function loadReports() {
  var result = await db.from("reports")
    .select("id, post_id, answer_id, reason, reporter, created_at, posts(title, class_name), answers(body, author)")
    .order("created_at", { ascending: false });
  if (result.error) {
    throw result.error;
  }
  return result.data;
}

// Remove a report without deleting what was reported
async function dismissReport(reportId) {
  var result = await db.from("reports").delete().eq("id", reportId);
  if (result.error) {
    throw result.error;
  }
}

// ===== Usernames, points, and badges =====

// Every account's username, as an object like { "<account id>": "tad" }.
// Gives back an empty object if the usernames cannot be loaded.
async function loadUsernames() {
  var names = {};
  var result = await db.from("profiles").select("id, username");
  if (result.error) {
    return names;
  }
  for (var i = 0; i < result.data.length; i++) {
    names[result.data[i].id] = result.data[i].username;
  }
  return names;
}

// ===== Profile details: picture, name, grade, and bio =====

// The grades you can pick on the Edit Profile screen
var GRADES = ["Freshman", "Sophomore", "Junior", "Senior"];

// Everyone's profile details, as an object like
// { "<account id>": { firstName, lastName, grade, bio, avatarUrl } }.
// Gives back an empty object if they cannot be loaded.
async function loadProfileDetails() {
  var details = {};
  var result = await db.from("profile_details").select("id, first_name, last_name, grade, bio, avatar_url");
  if (result.error) {
    return details;
  }
  for (var i = 0; i < result.data.length; i++) {
    var row = result.data[i];
    details[row.id] = {
      firstName: row.first_name,
      lastName: row.last_name,
      grade: row.grade,
      bio: row.bio,
      avatarUrl: row.avatar_url
    };
  }
  return details;
}

// An empty set of details, for accounts that never edited their profile
function blankDetails() {
  return { firstName: "", lastName: "", grade: "", bio: "", avatarUrl: "" };
}

// Save your own profile details (makes the row the first time)
async function saveProfileDetails(details) {
  var me = await myUserId();
  var result = await db.from("profile_details").upsert({
    id: me,
    first_name: details.firstName,
    last_name: details.lastName,
    grade: details.grade,
    bio: details.bio,
    avatar_url: details.avatarUrl,
    updated_at: new Date().toISOString()
  });
  if (result.error) {
    throw result.error;
  }
}

// Upload a new profile picture (a JPEG blob) to your own folder and give back its web address.
// Every upload gets a new file name, so browsers never show an old cached picture.
async function uploadAvatar(blob) {
  var me = await myUserId();
  var path = me + "/" + Date.now() + ".jpg";
  var result = await db.storage.from("avatars").upload(path, blob, { contentType: "image/jpeg" });
  if (result.error) {
    throw result.error;
  }
  return db.storage.from("avatars").getPublicUrl(path).data.publicUrl;
}

// Delete an old profile picture file, given its web address (nothing happens if it is not one of ours)
async function deleteAvatarFile(url) {
  var marker = "/storage/v1/object/public/avatars/";
  var spot = url.indexOf(marker);
  if (url == "" || spot == -1) {
    return;
  }
  await db.storage.from("avatars").remove([url.substring(spot + marker.length)]);
}

// "First Last" if they set a name, otherwise ""
function fullName(details) {
  if (details == undefined) {
    return "";
  }
  return (details.firstName + " " + details.lastName).trim();
}

// A round profile picture. With no picture, it shows the first letter of their name on a color
// that is always the same for the same username.
function makeAvatar(username, details, size) {
  var circle = document.createElement("span");
  circle.className = "avatar";
  circle.style.width = size + "px";
  circle.style.height = size + "px";
  circle.style.fontSize = Math.round(size * 0.42) + "px";

  if (details != undefined && details.avatarUrl != "") {
    var image = document.createElement("img");
    image.src = details.avatarUrl;
    image.alt = "";
    image.loading = "lazy";
    circle.appendChild(image);
    return circle;
  }

  var colors = ["#008080", "#2f7d5a", "#4d7a0a", "#1f6f8b", "#6a5acd", "#b05a2a", "#a0306a", "#3f6b9e"];
  var total = 0;
  for (var i = 0; i < username.length; i++) {
    total = total + username.charCodeAt(i);
  }
  circle.style.backgroundColor = colors[total % colors.length];
  var name = fullName(details);
  circle.textContent = (name != "" ? name : username).charAt(0).toUpperCase();
  return circle;
}

// How to earn points
var POINTS_PER_QUESTION = 1;
var POINTS_PER_ANSWER = 2;
var POINTS_PER_UPVOTE = 1;
var POINTS_PER_BEST_ANSWER = 5;

// Count what every account has done, as an object like
// { "<account id>": { questions, answers, upvotes, best, points } }
function computeStats(posts) {
  var stats = {};
  function statsFor(owner) {
    if (stats[owner] == undefined) {
      stats[owner] = { questions: 0, answers: 0, upvotes: 0, best: 0, points: 0 };
    }
    return stats[owner];
  }

  for (var i = 0; i < posts.length; i++) {
    var post = posts[i];
    // Anonymous questions do not count, so nobody can tell who asked them
    if (post.owner != null && post.author != "Anonymous") {
      statsFor(post.owner).questions = statsFor(post.owner).questions + 1;
    }
    for (var j = 0; j < post.answers.length; j++) {
      var answer = post.answers[j];
      if (answer.owner == null) {
        continue;
      }
      var s = statsFor(answer.owner);
      s.answers = s.answers + 1;
      s.upvotes = s.upvotes + answer.votes;
      // Picking your own answer to your own question does not count
      if (answer.id == post.bestAnswer && answer.owner != post.owner) {
        s.best = s.best + 1;
      }
    }
  }

  for (var owner in stats) {
    var t = stats[owner];
    t.points = t.questions * POINTS_PER_QUESTION + t.answers * POINTS_PER_ANSWER +
      t.upvotes * POINTS_PER_UPVOTE + t.best * POINTS_PER_BEST_ANSWER;
  }
  return stats;
}

// Levels go up as you earn points, from a seed to a whole forest
var LEVELS = [
  { name: "Seed", icon: "🌰", min: 0 },
  { name: "Sprout", icon: "🌱", min: 10 },
  { name: "Sapling", icon: "🌿", min: 25 },
  { name: "Branch", icon: "🪴", min: 50 },
  { name: "Tree", icon: "🌳", min: 100 },
  { name: "Forest", icon: "🌲", min: 250 }
];

// The level for a number of points, plus the next level (null at the top)
function levelFor(points) {
  var level = LEVELS[0];
  var next = null;
  for (var i = 0; i < LEVELS.length; i++) {
    if (points >= LEVELS[i].min) {
      level = LEVELS[i];
      next = (i + 1 < LEVELS.length ? LEVELS[i + 1] : null);
    }
  }
  return { level: level, next: next };
}

// Badges, and the rule for earning each one
var BADGES = [
  { name: "First Answer", icon: "💬", about: "Answer a question", earned: function (s) { return s.answers >= 1; } },
  { name: "Helper", icon: "🤝", about: "Answer 10 questions", earned: function (s) { return s.answers >= 10; } },
  { name: "Super Helper", icon: "🦸", about: "Answer 50 questions", earned: function (s) { return s.answers >= 50; } },
  { name: "Liked", icon: "👍", about: "Get 5 upvotes", earned: function (s) { return s.upvotes >= 5; } },
  { name: "Crowd Favorite", icon: "🔥", about: "Get 25 upvotes", earned: function (s) { return s.upvotes >= 25; } },
  { name: "Problem Solver", icon: "✅", about: "Have an answer picked as best", earned: function (s) { return s.best >= 1; } },
  { name: "Expert", icon: "🎓", about: "Have 5 answers picked as best", earned: function (s) { return s.best >= 5; } },
  { name: "Curious", icon: "❓", about: "Ask 5 questions", earned: function (s) { return s.questions >= 5; } }
];

// A profile page link for a username
function profileLink(username, folderUp) {
  return (folderUp ? "../" : "") + "profile.html?user=" + encodeURIComponent(username);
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

// Moderator accounts. They get a "Moderator" tag on their profile and can delete
// questions and answers. (Also add them in supabase/moderators.sql.)
// Add usernames here, like ["FriendName", "OtherFriend"]
var MODERATOR_USERNAMES = ["masonb"];

// True if the admin account is logged in
function isAdmin() {
  return currentUser().toLowerCase() == ADMIN_USERNAME.toLowerCase();
}

// True if the logged-in account can delete questions and answers (the admin or a moderator)
function canDelete() {
  return isAdmin() || roleFor(currentUser()) == "Moderator";
}

// The tag to show on someone's profile: "Admin", "Moderator", or "" for nobody special
function roleFor(username) {
  var name = username.toLowerCase();
  if (name == ADMIN_USERNAME.toLowerCase()) {
    return "Admin";
  }
  for (var i = 0; i < MODERATOR_USERNAMES.length; i++) {
    if (name == MODERATOR_USERNAMES[i].toLowerCase()) {
      return "Moderator";
    }
  }
  return "";
}

// When someone is logged in, the "Log In" button in the nav bar becomes "My Profile".
// Logging out is done from the profile page, so the nav bar stays short.
function updateNavLogin() {
  if (currentUser() == "") {
    return;
  }
  // Found by its id, because some hosts (like Netlify) rewrite "login.html" to "/login"
  var link = document.getElementById("navLogin");
  if (link == null) {
    return;
  }
  showProfileLink(link);
  link.href = "profile.html";
  link.removeAttribute("aria-current");
  if (/\/profile(\.html)?$/i.test(window.location.pathname) &&
      new URLSearchParams(window.location.search).get("user") == null) {
    link.setAttribute("aria-current", "page");
  }
}

document.addEventListener("DOMContentLoaded", updateNavLogin);
