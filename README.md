# Branches

**Branch Off. Be Better. Be The Best.**

Branches is a website where students post questions they're stuck on and help each other out. It started as our AP CSP project.

## Pages

- `index.html`: home page
- `boards.html`: every question. Picking a class opens its hub (`boards.html?board=AP Biology`) with Overview, Questions, and Flashcards tabs. Leaves is on every hub; Grove and Roots show on the classes they help with (`HUB_TOOLS` in the file)
- `create.html`: ask a question
- `login.html`: log in / make an account
- `about.html`: about the team
- `extensions.html`: a card for each Branches extension with links to its pages (to add one, copy a card and add it to `TOOLS` in `js/nav.js`)
- `profile.html`: profile with a round picture, name, grade, bio, points, badges, and your questions and answers (`profile.html?user=name` for someone else; the admin also sees reports here)
- `Leaves/`: Leaves, a Branches extension for study card sets (`index.html` your sets and the public sets (only the admin can make a set public, with the "Make public" button on one of their own sets), `study.html` flashcards for one set, `edit.html` create or edit a set (with "Import from text" to paste notes and turn them into cards), `quiz.html` multiple-choice quiz, `write.html` type the answer, `match.html` matching game, `test.html` practice test with a grade). Piles, stars, smart review dates, and best times are saved in the browser.
- `Grove/`: Grove, a Branches extension with Lizardpoint-style map quizzes for AP Human Geography (`index.html` pick a mode and a map, or check several maps to put them together, `play.html` the map quiz; `js/grove.js` has every country, capital, region, and subregion like East Africa; `data/china-provinces.json` has the shapes for the China maps). Cram mode keeps bringing back the ones you miss. Map shapes load from the world-atlas package on jsDelivr, so it needs internet. Best scores are saved in the browser.
- `Roots/`: Roots, a Branches extension with a calculator (`index.html` scientific calculator that also solves equations with letters, `graph.html` graphs up to three equations; `js/roots.js` does the math for both). Past answers and equations are saved in the browser.

## Styles

- `css/shared.css`: the colors, fonts, top bar, page titles, buttons, form fields, and footer used by every page (loaded last on each page). The colors are at the top. Change one there and it changes everywhere.
- The top bar and page titles are navy on every page, extensions included. Leaves (dark green), Grove (blue), and Roots (oxblood) use their own color only on logo tiles and panels (the `--cloth-` colors)
- Fonts are EB Garamond (headings and big numbers) and Libre Franklin (everything else), loaded from Google Fonts
- Logos: `images/BranchesMark.svg`, `Leaves/images/LeavesMark.svg`, `Grove/images/GroveMark.svg`, and `Roots/images/RootsMark.svg` are drawn in black, and the CSS turns them white on dark backgrounds. The `Icon` files next to them are for browser tabs.
- Phones: `site.webmanifest` and the `images/BranchesIcon-` PNGs put the logo on the home screen, and `images/BranchesCover.png` is the picture shown when someone shares a link. If the site moves to a new web address, change the `og:image` line in every page.
- `css/branches.css`: everything else on the Branches pages
- `Leaves/css/styles.css`: everything else on the Leaves pages
- `Grove/css/grove.css`: everything on the Grove pages
- `Roots/css/roots.css`: everything on the Roots pages
- `js/nav.js`: the right side of the top bar (bell and account). Every page calls `buildNavRight()` right after its nav bar, so the buttons never pop in late. Extension pages also call `buildToolBar("Leaves")`, which adds the row with that extension's pages and links to the other extensions.
- `js/classes.js`: the list of every class, and My Classes (the classes you pinned, saved in the browser)
- `js/class-picker.js`: the class box with suggestions, used on the Ask page and when making a Leaves set
- `js/notifications.js`: the notifications bell (new answers, new badges, and an occasional reminder to ask a question). What you have already seen is saved in the browser.

## Run it

It's a plain HTML/CSS/JS site with no build step. Open `index.html` in a browser, or deploy the repo folder as-is (e.g. Netlify with no build command and publish directory `/`).
