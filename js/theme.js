// Dark mode for every Branches and Leaves page.
// This file is loaded in the <head> so the page is dark right away (no white flash).
// The choice is saved in the browser. If you never picked, it follows your computer's setting.

function savedTheme() {
  var theme = localStorage.getItem("branchesTheme");
  if (theme == "dark" || theme == "light") {
    return theme;
  }
  if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    return "dark";
  }
  return "light";
}

// Line icons for the button (drawn with SVG so they look the same on every computer)
var MOON_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" ' +
  'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
var SUN_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" ' +
  'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/>' +
  '<path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  var button = document.getElementById("themeToggle");
  if (button != null) {
    // The button shows the mode you would switch to (just an icon; the label is read out by screen readers)
    var dark = (theme == "dark");
    button.innerHTML = (dark ? SUN_ICON : MOON_ICON);
    button.title = (dark ? "Switch to light mode" : "Switch to dark mode");
    button.setAttribute("aria-label", button.title);
  }
}

function toggleTheme() {
  var theme = (savedTheme() == "dark" ? "light" : "dark");
  localStorage.setItem("branchesTheme", theme);
  applyTheme(theme);
}

applyTheme(savedTheme());

// Put the moon / sun button at the start of the right side of the nav bar
document.addEventListener("DOMContentLoaded", function () {
  var navRight = document.querySelector(".nav-actions");
  if (navRight == null) {
    return;
  }
  var button = document.createElement("button");
  button.type = "button";
  button.id = "themeToggle";
  button.className = "theme-toggle";
  button.onclick = toggleTheme;
  navRight.insertBefore(button, navRight.firstChild);
  applyTheme(savedTheme());
});
