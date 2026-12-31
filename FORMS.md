# LEMMA forms

| File | What it is |
|---|---|
| `join.html` | Account application for students and researchers |
| `propose.html` | Project proposal, which also opens a proposer account |
| `assets/form-fields.js` | Every question, option and piece of guidance. Edit this to change the forms. |
| `assets/forms.js` | Draws the forms, checks the answers, sends them |
| `assets/forms.css` | Styles, loaded after the existing `site.css` |

**Status: beta.** Both forms can be filled in and check their answers, but nothing is sent or stored. The home page links to both.

## To do: connect Supabase

Set up

- [ ] Create a Supabase project in the London region, under a shared account rather than one person's
- [ ] Move to a paid plan before real people sign up, because free projects can pause when they're quiet
- [ ] Delete old data on the schedule in [DATA.md](DATA.md)

Store the answers

- [ ] Tables for profiles, proposals and applications. Keep `name`, `email`, `institution` and the written "About you" answers in a separate table from the match summary.
- [ ] A private storage bucket for CVs, opened only through links that expire
- [ ] Row Level Security on every table, following "Who can see what" in [DATA.md](DATA.md)
- [ ] A function that receives the forms, checks the answers again, limits file size and type, and discards spam (`_gotcha`)
- [ ] Set `endpoint` in `assets/form-fields.js` to that function's address. This also hides the beta notice.
- [ ] Test the access rules by signing in as each kind of person

Accounts and matching

- [ ] Confirm each person's email address with a link in the "Join form completion email". Matching starts once they click it.
- [ ] One profile per email address. If it's already registered, the form only says to check the inbox, and the email links to editing.
- [ ] A page for approving proposals. Check the proposer as well as the project.
- [ ] Update the messages after each form (`done` and `doneText` in `assets/form-fields.js`). People are added without review, so the join form shouldn't say the team reads each application.
- [ ] Let people edit their profile, and ask for the missing parts before their first application
- [ ] Matching, using the rules at the end of this file
- [ ] Run matching when a proposal is approved, and when someone confirms their email or edits their profile
- [ ] Emails, only for people who ticked the box, with an unsubscribe link in each:
  - a summary of every match as soon as they join
  - a weekly email if there are new matches, with earlier open ones listed below
  - straight away if a new match closes before the next weekly email
- [ ] An application page that asks the proposer's questions and sends the answers with the profile
- [ ] Load published projects from Supabase instead of `assets/projects.js`

Before opening

- [ ] Write a privacy notice and set `privacyUrl` and `contact` in `assets/form-fields.js`
- [ ] Show "Proposer not shown" on the board for projects with `mentorsHidden`, and the new `bio`, `email`, `links` and `canApply` details
- [ ] Remove the `noindex` line from `join.html` and `propose.html`
- [ ] Once the forms are connected, remove the "Write to us" email link from the bottom of `index.html` if it’s no longer needed
- [ ] When the first project outside the five subject areas is ready, add `{ id: "other", name: "Other" }` to `categories`

This repository is public. Never save applications, CVs or secret keys in it.

## What gets sent

A `multipart/form-data` POST with one readable field per answer, plus:

- `record`: all the answers as JSON
- `cv`: the PDF, if one was added (up to 5 MB). Check that your form service accepts files.
- `_gotcha`: a hidden field that people leave empty. Discard anything that fills it in.

Any 2xx response counts as success. If the endpoint is on another domain, it must allow requests from lemma-safety.com (CORS). Check answers again on the server, and store CVs somewhere private.

For proposals, `record.project` is already in the format of an entry in `projects.js`. If the proposer ticked "I already have a proposer account", fill in their affiliation and role from that account. It leaves out anything the proposer chose not to put on the website, and is `null` if the whole project is for matches only. `toProject(answers, "matches")` gives the version for the match email.

## Matching

Every answer used in the table is compulsory on the applicant form whenever it applies, so a missing answer never hides a project from someone. These are the agreed rules; the matching itself isn't part of these files.

| Proposer | Applicant | Match when |
|---|---|---|
| `applicants` | `role`, `seeking` | student: `role` is student. junior: `role` is researcher. Both also need `seeking` to include mentor or supervisor. collaborator: `seeking` includes collaborator |
| `stage` | `stage` | applicant is at that stage or later (everything after `masters` in the list counts as `phd` or later, and `other` matches any stage) |
| `areas` | `areas` | at least one in common, or the applicant chose `any` or `unsure`. If the project is only `other`, match everyone, since `areas_other` is a written answer |
| `coding` | `coding` | applicant's number is the same or higher. Each value is the lowest number of hours in its band |
| `networks` | `networks` | if the proposer chose yes, the applicant did too |
| `hours` | `hours` | applicant has at least as many |
| `length` | `lengths` | the project's length is one the applicant chose |
| `start` | `start` | applicant can start by then. Allow a few weeks either way |
| `remote` | `remote` | remote work: both chose `remote` or `either`. In-person work: both chose `inperson` or `either`. One of the two is enough. City (`based`) and `relocate` are shown but not matched |
| `overlap`, `zone` | `timezone` | within that many hours, for online work |

Written answers are shown but never matched. That includes mathematical background (`prerequisites` and `maths`), so match emails should show the background needed.

Use `involvement` to rank matches, not to rule anyone out.

If `show_apply` is `matches`, only people who match can apply. If it's `all`, anyone can.

A proposer who matches with someone should see only these answers until that person applies: `role`, `stage`, `course` or `field`, `areas`, `areas_other`, `maths`, `coding`, `networks`, `hours`, `start`, `lengths`, `remote`, `based`, `relocate`, `timezone`, `availability`. The applicant form promises this.
