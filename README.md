# Branches

**Branch Off. Be Better. Be The Best.**

Branches is a website where students post questions they're stuck on and help each other out. It started as our AP CSP project.

## Pages

- `index.html`: home page
- `boards.html`: question boards
- `create.html`: ask a question
- `login.html`: log in / make an account
- `about.html`: about the team
- `extensions.html`: cards for each Branches extension (copy the template in the file to add one)
- `profile.html`: Instagram-style profile with a round picture, name, grade, bio, points, level, badges, and your questions and answers (`profile.html?user=name` for someone else; the admin also sees reports here)
- `Leaves/`: Leaves, a Branches extension for study card sets (`index.html` your sets and the public sets (only the admin can make a set public, with the "Make public" button on one of their own sets), `study.html` flashcards for one set, `edit.html` create or edit a set (with "Import from text" to paste notes and turn them into cards), `quiz.html` multiple-choice quiz, `write.html` type the answer, `match.html` matching game, `test.html` practice test with a grade). Piles, stars, smart review dates, and best times are saved in the browser.
- `Grove/`: Grove, a Branches extension with Lizardpoint-style map quizzes for AP Human Geography (`index.html` pick a region and mode, `play.html` the map quiz; `js/grove.js` has every country, capital, and region). Map shapes load from the world-atlas package on jsDelivr, so it needs internet. Best scores are saved in the browser.
- `Roots/`: Roots, a Branches extension with a calculator (`index.html` scientific calculator that also solves equations with letters, `graph.html` graphs up to three equations; `js/roots.js` does the math for both). Past answers and equations are saved in the browser.

## Styles

- `css/shared.css`: the nav bar, font, colors, and page title area used by every Branches and Leaves page (loaded last on each page)
- `css/branches.css`: everything else on the Branches pages
- `Leaves/css/styles.css`: everything else on the Leaves pages
- `Grove/css/grove.css`: everything on the Grove pages
- `Roots/css/roots.css`: everything on the Roots pages
- `js/theme.js`: the dark mode button
- `js/nav.js`: the right side of the nav bar (dark mode, bell, and account). Every page calls `buildNavRight()` right after its nav bar, so the buttons never pop in late.
- `js/classes.js`: the list of every class, and My Classes (the classes you pinned, saved in the browser)
- `js/class-picker.js`: the class box with suggestions, used on the Ask page and when making a Leaves set
- `js/notifications.js`: the notifications bell (new answers, new badges, and an occasional reminder to ask a question). What you have already seen is saved in the browser.

## Run it

It's a plain HTML/CSS/JS site with no build step. Open `index.html` in a browser, or deploy the repo folder as-is (e.g. Netlify with no build command and publish directory `/`).
