# Lemma Safety

A static directory of mentored projects in theoretical AI safety, adapted from [Cambridge Alignment Theory](https://cat-alignment.com/mentor-mentee-matching/).

Run `python3 -m http.server 4173 --bind 127.0.0.1` from the repository root and open http://localhost:4173/. GitHub Pages serves the root of `main` at https://lemma-safety.com/.

## Before opening applications

Replace the fictional examples in `assets/projects.js`. Keep each published project ID stable so bookmarks and shared links continue to work. Each project uses a category ID and one of the listed levels of mentor involvement.

Set the application URL and switch `applications.open` to true. Update the metadata in `index.html`, including the robots directive. Change the example label in `assets/matching.js` and review the wording in the copied prompt. Mentor enquiries currently go to CAT’s public address.

Visitors save projects in their own browser. The CSV and AI prompt use the visible results. Visitors choose where to paste the prompt.

`join.html` and `propose.html` are beta versions of the account and project forms. They don’t send anything yet. [FORMS.md](FORMS.md) has the to-do list for connecting Supabase.

The site serves Geist, Source Serif 4 and Caveat locally under the licences in `assets/`.
