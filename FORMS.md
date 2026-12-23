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
- [ ] Decide how long to keep profiles, proposals and CVs, and delete old ones on a schedule

Store the answers

- [ ] Tables for profiles, proposals and applications. Keep `name`, `email`, `institution` and the written "About you" answers in a separate table from the match summary.
- [ ] A private storage bucket for CVs, opened only through links that expire
- [ ] Row Level Security on every table, following "Who can see what" below
- [ ] A function that receives the forms, checks the answers again, limits file size and type, and discards spam (`_gotcha`)
- [ ] Set `endpoint` in `assets/form-fields.js` to that function's address. This also hides the beta notice.
- [ ] Test the access rules by signing in as each kind of person

Accounts and matching

- [ ] Sign-in by emailed link, once the LEMMA team approves an account
- [ ] Let people edit their profile, and ask for the missing parts before their first application
- [ ] Matching, using the rules at the end of this file
- [ ] Emails about matching projects, only for people who ticked the box
- [ ] Load published projects from Supabase instead of `assets/projects.js`

Before opening

- [ ] Write a privacy notice and set `privacyUrl` and `contact` in `assets/form-fields.js`
- [ ] Decide whether to accept people under 18
- [ ] Remove the "Beta" label and the `noindex` line from `join.html` and `propose.html`
- [ ] Once the forms are connected, remove the "Write to us" email link from the bottom of `index.html` if it’s no longer needed
- [ ] When the first project outside the five subject areas is ready, add `{ id: "other", name: "Other", icon: "info" }` to `categories`

### Who can see what

| What | Who |
|---|---|
| Published projects | Everyone |
| Match summary, listed at the end of this file | The LEMMA team and proposers whose projects match |
| Name, email, institution, "About you" answers and CV | The LEMMA team, and proposers the person applies to |

This repository is public. Never save applications, CVs or secret keys in it.

## What gets sent

A `multipart/form-data` POST with one readable field per answer, plus:

- `record`: all the answers as JSON
- `cv`: the PDF, if one was added (up to 5 MB). Check that your form service accepts files.
- `_gotcha`: a hidden field that people leave empty. Discard anything that fills it in.

Any 2xx response counts as success. If the endpoint is on another domain, it must allow requests from lemma-safety.com (CORS). Check answers again on the server, and store CVs somewhere private.

For proposals, `record.project` is already in the format of an entry in `projects.js`. If the proposer ticked "I already have a proposer account", fill in their affiliation and role from that account. `stipendAmount` is new, and the board doesn't show it yet.

## Matching

Every answer used in the table is compulsory on the applicant form whenever it applies, so a missing answer never hides a project from someone. The rules below are a suggested starting point; the matching itself isn't part of these files.

| Proposer | Applicant | Match when |
|---|---|---|
| `applicants` | `role`, `seeking` | student: `role` is student. junior: `role` is researcher. Both also need `seeking` to include mentor or supervisor. collaborator: `seeking` includes collaborator |
| `stage` | `stage` | applicant is at that stage or later (everything after `masters` in the list counts as `phd` or later, except `other`, which needs checking by hand) |
| `areas` | `areas` | at least one in common, or the applicant chose `any` or `unsure`. Compare `areas_other` by hand |
| `coding` | `coding` | applicant's number is the same or higher. Each value is the lowest number of hours in its band |
| `networks` | `networks` | if the proposer chose yes, the applicant did too |
| `hours` | `hours` | applicant has at least as many |
| `length` | `lengths` | the project's length is one the applicant chose |
| `start` | `start` | applicant can start by then. Allow a few weeks either way |
| `remote`, `based` | `remote`, `based`, `relocate` | remote work: both chose `remote` or `either`. In-person work: both chose `inperson` or `either`, and they are based in the same place or the applicant would relocate (`yes` or `maybe`). One of the two is enough. `based` is a written answer, so compare it loosely |
| `overlap`, `zone` | `timezone` | within that many hours, for online work |

**Mathematical background is a written answer on both sides** (`prerequisites` and `maths`), so it can't be a pass-or-fail rule. Either show it to the proposer beside each match, or have someone on the LEMMA team compare the two.

Use `involvement` to rank matches, not to rule anyone out.

If `access` is `matched`, only people who match can apply. If it's `open`, anyone can.

A proposer who matches with someone should see only these answers until that person applies: `role`, `stage`, `course` or `field`, `areas`, `areas_other`, `maths`, `coding`, `networks`, `hours`, `start`, `lengths`, `remote`, `based`, `relocate`, `timezone`, `availability`. The applicant form promises this.
