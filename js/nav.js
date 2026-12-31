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

  // Your account. Every page starts with a "Log In" link.
  var link = document.getElementById("navLogin");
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

// ===== The row under the top bar on extension pages =====
// To add an extension, add it here and call buildToolBar("Its Name") on its pages.
// The first page in each list is the one other extensions link to.
var TOOLS = [
  { name: "Leaves", swatch: "swatch-leaves", pages: [
    { name: "Card Sets", link: "index.html" },
    { name: "Create Set", link: "edit.html" }
  ] },
  { name: "Grove", swatch: "swatch-grove", pages: [
    { name: "Regions", link: "index.html" },
    { name: "World Map", link: "play.html?region=world&mode=learn&ask=countries" }
  ] },
  { name: "Roots", swatch: "swatch-roots", pages: [
    { name: "Calculator", link: "index.html" },
    { name: "Graph", link: "graph.html" }
  ] }
];

// The logo and name of an extension, linking to its first page
function makeToolLink(tool, className) {
  var link = document.createElement("a");
  link.className = className;
  link.href = "../" + tool.name + "/" + tool.pages[0].link;
  var tile = document.createElement("span");
  tile.className = "tool-tile cloth " + tool.swatch;
  var logo = document.createElement("img");
  logo.src = "../" + tool.name + "/images/" + tool.name + "Mark.svg";
  logo.alt = "";
  tile.appendChild(logo);
  link.appendChild(tile);
  var name = document.createElement("span");
  name.className = "tool-name";
  name.textContent = tool.name;
  link.appendChild(name);
  return link;
}

// Is this link the page you are on? (Some web hosts leave ".html" and "index" out of addresses.)
function isThisPage(link) {
  function shorten(path) {
    return path.replace(/\.html$/i, "").replace(/\/index$/i, "/").toLowerCase();
  }
  var here = window.location;
  if (shorten(link.pathname) != shorten(here.pathname)) {
    return false;
  }
  // Editing a set is not the Create Set page, and other maps are not the World Map
  var hereWords = new URLSearchParams(here.search);
  var linkWords = new URLSearchParams(link.search);
  return hereWords.get("set") == linkWords.get("set") && hereWords.get("region") == linkWords.get("region");
}

function buildToolBar(name) {
  var bar = document.createElement("nav");
  bar.className = "tool-bar";
  bar.setAttribute("aria-label", name);
  var others = document.createElement("div");
  others.className = "tool-others";

  TOOLS.forEach(function (tool) {
    if (tool.name != name) {
      others.appendChild(makeToolLink(tool, "tool-other"));
      return;
    }
    bar.appendChild(makeToolLink(tool, "tool-current"));
    var pages = document.createElement("div");
    pages.className = "tool-pages";
    tool.pages.forEach(function (page) {
      var link = document.createElement("a");
      link.href = page.link;
      link.textContent = page.name;
      if (isThisPage(link)) {
        link.setAttribute("aria-current", "page");
      }
      pages.appendChild(link);
    });
    bar.appendChild(pages);
  });

  bar.appendChild(others);
  document.querySelector(".navbar").after(bar);
}
