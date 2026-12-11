# Branches v1.1

**Branch Off. Be Better. Be The Best.**

Branches is a website where students post questions they're stuck on and help each other out. It started as our AP CSP project.

## Pages

- `index.html`: home page
- `boards.html`: question boards
- `create.html`: ask a question
- `login.html`: log in / make an account
- `about.html`: about the team
- `profile.html`: points, level, badges, and your questions and answers (`profile.html?user=name` for someone else; the admin also sees reports here)
- `Leaves/`: Leaves, a Branches extension for study card sets (`index.html` your sets, `study.html` flashcards for one set, `edit.html` create or edit a set, `quiz.html` multiple-choice quiz for one set)

## Database

Run `supabase/new-features.sql` once in the Supabase SQL Editor. It adds upvotes, best answers, reports, and classes for Leaves sets.

## Run it

It's a plain HTML/CSS/JS site with no build step. Open `index.html` in a browser, or deploy the repo folder as-is (e.g. Netlify with no build command and publish directory `/`).
