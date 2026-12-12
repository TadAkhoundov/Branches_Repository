// The notifications bell in the nav bar. It tells you when:
//   1. someone answers one of your questions
//   2. you earn a badge
//   3. you have not asked anything in a while (a friendly reminder)
// Nothing extra is saved in the database. The answers and badges come from the questions we already
// load, and what you have already seen is remembered in this browser (localStorage).
// Needs db.js and questions.js to be loaded first.

// Everything is inside this function so its names cannot clash with the names used on each page.
(function () {
  var DAY = 24 * 60 * 60 * 1000;

  // A new reminder shows up at most this often. There is only ever one: a new one replaces the old one.
  var REMINDER_EVERY = 2 * DAY;
  // The most notifications the list will show
  var MOST_SHOWN = 15;
  // The first time you use the bell, answers newer than this count as new
  var FIRST_LOOK_BACK = 3 * DAY;
  // Coming back to an open tab checks for new notifications, but not more often than this
  var CHECK_EVERY = 2 * 60 * 1000;

  var REMINDERS = [
    { title: "Time to branch off!", text: "Stuck on something in class? Ask a question." },
    { title: "Got a question?", text: "Someone else is probably wondering the same thing." },
    { title: "Homework giving you trouble?", text: "Post it and let your classmates help." },
    { title: "Branch off and be better.", text: "Ask about the one thing that confused you this week." },
    { title: "Test coming up?", text: "Ask now so you have an answer before the test." }
  ];

  var BELL_ICON = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>';

  // Leaves, Grove, and Roots pages are one folder down, so links need to go up one folder
  var up = (/\/(Leaves|Grove|Roots)\//i.test(window.location.pathname) ? "../" : "");

  var me = null;          // your account id
  var memory = null;      // what this browser remembers (see loadMemory)
  var items = [];         // the notifications in the list, newest first
  var lastCheck = 0;
  var wrapper, bell, countBubble, panel;

  function makePiece(tag, className, text) {
    var element = document.createElement(tag);
    element.className = className;
    element.textContent = text;
    return element;
  }

  // ===== What this browser remembers =====
  // { seen: when you last opened the bell,
  //   badges: { "First Answer": when we noticed you earned it (0 = before the bell existed) },
  //   reminder: { number, time } or null,
  //   reminderTimer: when the wait for the next reminder started }
  // Each account has its own, in case two people share a computer.

  function memoryName() {
    return "branchesNotifications-" + me;
  }

  function loadMemory() {
    try {
      var saved = JSON.parse(localStorage.getItem(memoryName()));
      if (saved != null && typeof saved.seen == "number" && saved.badges != null) {
        return saved;
      }
    } catch (problem) {
      // The saved text was broken, so start over
    }
    return null;
  }

  function saveMemory() {
    localStorage.setItem(memoryName(), JSON.stringify(memory));
  }

  // ===== Finding notifications =====

  // Answers other people gave to your questions
  function findAnswers(posts) {
    var found = [];
    for (var i = 0; i < posts.length; i++) {
      var post = posts[i];
      if (!post.mine) {
        continue;
      }
      for (var j = 0; j < post.answers.length; j++) {
        var answer = post.answers[j];
        if (!answer.mine) {
          found.push({
            icon: "💬",
            title: answer.author + " answered your question",
            text: post.title,
            time: answer.time,
            link: up + "boards.html?board=" + encodeURIComponent(post.className) + "#" + post.id
          });
        }
      }
    }
    return found;
  }

  // Badges you earned since you started using the bell
  function findBadges(posts, firstTime) {
    var myStats = computeStats(posts)[me];
    var found = [];
    for (var i = 0; i < BADGES.length; i++) {
      var badge = BADGES[i];
      if (memory.badges[badge.name] == undefined && myStats != undefined && badge.earned(myStats)) {
        memory.badges[badge.name] = (firstTime ? 0 : Date.now());
      }
      if (memory.badges[badge.name] > 0) {
        found.push({
          icon: badge.icon,
          title: "You earned the " + badge.name + " badge!",
          text: badge.about,
          time: memory.badges[badge.name],
          link: up + "profile.html"
        });
      }
    }
    return found;
  }

  // The reminder, if there is one. Asking a question clears it and starts the wait over.
  function findReminder(posts) {
    var lastAsked = 0;
    for (var i = 0; i < posts.length; i++) {
      if (posts[i].mine && posts[i].time > lastAsked) {
        lastAsked = posts[i].time;
      }
    }
    if (lastAsked > memory.reminderTimer) {
      memory.reminderTimer = lastAsked;
      memory.reminder = null;
    }
    if (Date.now() - memory.reminderTimer >= REMINDER_EVERY) {
      var number = (memory.reminder == null ? Math.floor(Math.random() * REMINDERS.length) : memory.reminder.number + 1);
      memory.reminder = { number: number % REMINDERS.length, time: Date.now() };
      memory.reminderTimer = Date.now();
    }
    if (memory.reminder == null) {
      return [];
    }
    var words = REMINDERS[memory.reminder.number % REMINDERS.length];
    return [{ icon: "🌱", title: words.title, text: words.text, time: memory.reminder.time, link: up + "index.html" }];
  }

  async function checkNotifications() {
    lastCheck = Date.now();
    var posts;
    try {
      me = await myUserId();
      if (me == null) {
        return;
      }
      posts = await loadPosts();
    } catch (problem) {
      // No internet: keep what is showing and try again later
      return;
    }

    // Read it again every time, because another tab may have changed it
    memory = loadMemory();
    var firstTime = (memory == null);
    if (firstTime) {
      memory = { seen: Date.now() - FIRST_LOOK_BACK, badges: {}, reminder: null, reminderTimer: Date.now() };
    }
    items = findAnswers(posts).concat(findBadges(posts, firstTime), findReminder(posts));
    items.sort(function (a, b) { return b.time - a.time; });
    items = items.slice(0, MOST_SHOWN);
    saveMemory();
    wrapper.hidden = false;
    // If the list is open, leave it alone so it does not change while you read it
    if (panel.hidden) {
      showCount();
    }
  }

  // ===== Showing them =====

  function showCount() {
    var count = 0;
    for (var i = 0; i < items.length; i++) {
      if (items[i].time > memory.seen) {
        count = count + 1;
      }
    }
    countBubble.hidden = (count == 0);
    countBubble.textContent = (count > 9 ? "9+" : String(count));
    bell.title = "Notifications";
    bell.setAttribute("aria-label", "Notifications" + (count == 0 ? "" : ", " + count + " new"));
  }

  function makeItem(item) {
    var link = makePiece("a", item.time > memory.seen ? "notif-item new" : "notif-item", "");
    link.href = item.link;
    var icon = makePiece("span", "notif-icon", item.icon);
    icon.setAttribute("aria-hidden", "true");
    link.appendChild(icon);
    var words = makePiece("span", "notif-words", "");
    words.appendChild(makePiece("strong", "", item.title));
    words.appendChild(makePiece("span", "notif-text", item.text));
    words.appendChild(makePiece("span", "notif-time", timeAgo(item.time)));
    link.appendChild(words);

    link.onclick = function () {
      closePanel();
      // If you are already on that board, only the #question part changes and the browser
      // would not reload, so reload to show the new answer
      var here = window.location;
      if (link.pathname == here.pathname && link.search == here.search && link.hash != "") {
        here.hash = link.hash;
        here.reload();
        return false;
      }
    };
    return link;
  }

  function openPanel() {
    panel.innerHTML = "";
    panel.appendChild(makePiece("p", "notif-heading", "Notifications"));
    for (var i = 0; i < items.length; i++) {
      panel.appendChild(makeItem(items[i]));
    }
    if (items.length == 0) {
      panel.appendChild(makePiece("p", "notif-empty", "Nothing yet. You'll hear about new answers and badges here."));
    }
    panel.hidden = false;
    bell.setAttribute("aria-expanded", "true");

    // Opening the list marks everything in it as seen
    memory.seen = Date.now();
    if (items.length > 0 && items[0].time > memory.seen) {
      memory.seen = items[0].time;
    }
    saveMemory();
    showCount();
  }

  function closePanel() {
    panel.hidden = true;
    bell.setAttribute("aria-expanded", "false");
  }

  // Put the bell in the nav bar, next to the dark mode button. It stays hidden until we know who you are.
  function addBell() {
    var navRight = document.querySelector(".nav-actions");
    if (navRight == null || currentUser() == "") {
      return;
    }
    wrapper = makePiece("div", "notif", "");
    wrapper.hidden = true;

    bell = makePiece("button", "theme-toggle notif-bell", "");
    bell.type = "button";
    bell.innerHTML = BELL_ICON;
    bell.setAttribute("aria-expanded", "false");
    bell.onclick = function () {
      if (panel.hidden) {
        openPanel();
      } else {
        closePanel();
      }
    };
    countBubble = makePiece("span", "notif-count", "");
    countBubble.hidden = true;
    bell.appendChild(countBubble);

    panel = makePiece("div", "notif-panel", "");
    panel.hidden = true;

    wrapper.appendChild(bell);
    wrapper.appendChild(panel);
    var themeButton = document.getElementById("themeToggle");
    navRight.insertBefore(wrapper, themeButton == null ? navRight.firstChild : themeButton.nextSibling);

    // Clicking anywhere else, or pressing Escape, closes the list
    document.addEventListener("click", function (event) {
      if (!wrapper.contains(event.target)) {
        closePanel();
      }
    });
    document.addEventListener("keydown", function (event) {
      if (event.key == "Escape" && !panel.hidden) {
        closePanel();
        bell.focus();
      }
    });
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && Date.now() - lastCheck > CHECK_EVERY) {
        checkNotifications();
      }
    });
    checkNotifications();
  }

  document.addEventListener("DOMContentLoaded", addBell);
})();
