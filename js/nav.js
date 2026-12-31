// The right side of the top bar: notifications bell, and your account.
// This file loads in the <head>, and every page calls buildNavRight() right after its nav bar.
// That way the buttons are there the first time the page is drawn, instead of popping in late.

// The username of whoever is logged in, or "" if nobody is.
// It is saved in the browser when you log in so every page can show it right away.
function currentUser() {
  var user = localStorage.getItem("branchesUser");
  if (user == null) {
    return "";
  }
  return user;
}

var PERSON_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" ' +
  'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.8-4 3.7-6 7.5-6s6.7 2 7.5 6"/></svg>';

// Turn a nav link into "My Profile" with your profile picture
// (or a small outline of a person if you have no picture)
function showProfileLink(link) {
  link.textContent = "";
  var holder = document.createElement("span");
  holder.className = "nav-picture";
  holder.setAttribute("aria-hidden", "true");
  var picture = localStorage.getItem("branchesAvatar");
  if (picture != null && picture != "") {
    var image = document.createElement("img");
    image.decoding = "sync"; // draw it together with the page if it is already downloaded
    image.src = picture;
    image.alt = "";
    holder.appendChild(image);
  } else {
    holder.innerHTML = PERSON_ICON;
  }
  link.appendChild(holder);
  link.appendChild(document.createTextNode("My Profile"));
}

// ===== Notifications bell =====
// This only draws the bell. js/notifications.js makes it work.
var BELL_ICON = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" ' +
  'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>';

// Where the number on the bell is saved, so the next page can show it right away
function bellCountName() {
  return "branchesBellCount-" + currentUser().toLowerCase();
}

// Put a number on the bell, or hide it for 0
function showBellCount(count) {
  var bubble = document.getElementById("notifCount");
  bubble.hidden = (count == 0);
  bubble.textContent = (count > 9 ? "9+" : String(count));
  document.getElementById("notifBell").setAttribute("aria-label",
    "Notifications" + (count == 0 ? "" : ", " + count + " new"));
}

function makeBell() {
  var wrapper = document.createElement("div");
  wrapper.className = "notif";
  wrapper.id = "notif";
  wrapper.innerHTML = '<button type="button" id="notifBell" class="nav-icon-button notif-bell" title="Notifications" ' +
    'aria-expanded="false">' + BELL_ICON + '<span id="notifCount" class="notif-count" hidden></span></button>' +
    '<div id="notifPanel" class="notif-panel" hidden></div>';
  return wrapper;
}

// ===== Put it all together =====
function buildNavRight() {
  var navRight = document.querySelector(".nav-actions");
  var path = window.location.pathname;
  // Extension pages are one folder down, so links need to go up one folder
  var up = (/\/(Leaves|Grove|Roots)\//i.test(path) ? "../" : "");
  var loggedIn = (currentUser() != "");

  if (loggedIn) {
    navRight.insertBefore(makeBell(), navRight.firstChild);
    showBellCount(Number(localStorage.getItem(bellCountName())) || 0);
  }

  // Your account. Branches pages already have a "Log In" link, and extension pages get a new one.
  var link = document.getElementById("navLogin");
  if (link == null) {
    link = document.createElement("a");
    link.id = "navLogin";
    link.className = "nav-account";
    link.textContent = "Log In";
    link.href = up + "login.html";
    navRight.appendChild(link);
  }
  // When someone is logged in, it becomes "My Profile". Logging out is done from the profile page.
  if (loggedIn) {
    showProfileLink(link);
    link.href = up + "profile.html";
    link.removeAttribute("aria-current");
    if (/\/profile(\.html)?$/i.test(path) && new URLSearchParams(window.location.search).get("user") == null) {
      link.setAttribute("aria-current", "page");
    }
  }
}
