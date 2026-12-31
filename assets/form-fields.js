/*
  LEMMA forms: every question, option and piece of guidance.

  To change a question, edit it here; forms.js draws the page from this file.
    id        the name the answer is saved under
    type      text, email, number, date, select, radio, checks, textarea, file,
              rows (a list people can add to), html (text or a preview, no answer)
    label     the question
    hint      a line of help under the question
    optional  true if people can leave it blank
    words     word limit for a textarea; max is a character limit
    when      show the question only if this returns true
    start     the choice a select begins on; fallback is used if that choice goes away
    opts      choices, as [id, label, help]. "other" opens a text box.

  The lists under "Shared by both forms" are what matching compares, so a
  change there applies to applicants and proposers together.
*/
(() => {
  /* ---------- Settings: fill these in before launch ---------- */

  const settings = {
    // TODO: connect Supabase (see the to-do list in FORMS.md).
    // Where answers are sent. Blank: the form is a beta, and nothing is sent.
    endpoint: "",
    // Address of your privacy notice.
    privacyUrl: "",
    // Address for questions and data requests. Blank: no address is shown.
    contact: "",
    // Where people under 18 write before joining.
    under18: "cat.alignment@gmail.com",
    maxFileMB: 5,
  };

  /* ---------- Shared by both forms ---------- */

  // The first five ids match `categories` in projects.js.
  const AREAS = [
    ["game", "Game theory & protocols"],
    ["learning", "Learning theory"],
    ["agents", "Agent foundations"],
    ["estimation", "Mechanistic estimation"],
    ["interp", "Interpretability"],
    ["other", "Other"],
  ];

  const STAGES = [
    ["undergraduate", "Undergraduate"],
    ["masters", "Master’s"],
    ["phd", "PhD student"],
    ["postdoc", "Postdoc"],
    ["faculty", "Faculty"],
    ["industry", "Researcher at a company or non-profit"],
    ["independent", "Independent researcher"],
    ["other", "Other"],
  ];

  // Each id is the lowest number of hours in that band.
  const CODING = [
    ["0", "0"],
    ["1", "Under 50"],
    ["50", "50 to 200"],
    ["200", "200 to 1,000"],
    ["1000", "Over 1,000"],
  ];

  // Standard time, ignoring summer time.
  const ZONES = [
    ["-11", "Niue, American Samoa"], ["-10", "Hawaii"], ["-9", "Alaska"], ["-8", "Los Angeles, Seattle"],
    ["-7", "Denver, Phoenix"], ["-6", "Chicago, Mexico City"], ["-5", "New York, Toronto, Bogotá"], ["-4", "Halifax, Santiago"],
    ["-3:30", "Newfoundland"], ["-3", "São Paulo, Buenos Aires"], ["-2", "Nuuk"], ["-1", "Azores, Cape Verde"],
    ["+0", "London, Dublin, Lisbon, Accra"], ["+1", "Paris, Berlin, Lagos"], ["+2", "Athens, Cairo, Johannesburg"],
    ["+3", "Istanbul, Nairobi, Riyadh"], ["+3:30", "Tehran"], ["+4", "Dubai, Tbilisi"], ["+4:30", "Kabul"],
    ["+5", "Karachi, Tashkent"], ["+5:30", "Delhi, Mumbai, Colombo"], ["+5:45", "Kathmandu"], ["+6", "Dhaka"],
    ["+6:30", "Yangon"], ["+7", "Bangkok, Jakarta, Hanoi"], ["+8", "Beijing, Singapore, Perth"], ["+9", "Tokyo, Seoul"],
    ["+9:30", "Adelaide, Darwin"], ["+10", "Sydney, Melbourne, Brisbane"], ["+11", "Solomon Islands"], ["+12", "Auckland, Fiji"],
    ["+13", "Samoa, Tonga"], ["+14", "Kiritimati"],
  ].map(([o, places]) => [`GMT${o}`, `GMT${o.replace("-", "−")} (${places})`]);

  // The visitor's own standard offset, if it's on the list.
  const myZone = (() => {
    const y = new Date().getFullYear();
    const m = -Math.max(new Date(y, 0, 1).getTimezoneOffset(), new Date(y, 6, 1).getTimezoneOffset());
    const h = Math.floor(Math.abs(m) / 60), rest = Math.abs(m) % 60;
    const id = `GMT${m < 0 ? "-" : "+"}${h}${rest ? ":" + String(rest).padStart(2, "0") : ""}`;
    return ZONES.some((z) => z[0] === id) ? id : "";
  })();
  const zoneField = { type: "select", label: "Time zone", hint: "Ignore summer time.", opts: ZONES, start: myZone, half: true };

  const LENGTHS = [
    ["under-1", "Under 1 month"],
    ["1-3", "1 to 3 months"],
    ["3-6", "3 to 6 months"],
    ["6-12", "6 to 12 months"],
    ["over-12", "Over a year"],
  ];

  const REMOTE = [
    ["remote", "Remote only"],
    ["inperson", "In person only"],
    ["either", "Open to either"],
  ];

  // The wording matches `involvement` in projects.js.
  const INVOLVEMENT = [
    "Work together (5+ hours/week)",
    "Detailed guidance (2+ hours/week)",
    "Guidance (1+ hour/week)",
    "Occasional guidance",
  ].map((t) => [t, t]);

  const has = (list, id) => (list || []).includes(id);
  const nameOf = (list, id) => (list.find((o) => o[0] === id) || [])[1] || "";
  const esc = (s) =>
    String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const ask = settings.contact
    ? `To see, correct or delete your information, write to <a href="mailto:${esc(settings.contact)}">${esc(settings.contact)}</a>. ` : "";
  const notice = settings.privacyUrl ? `Read our <a href="${esc(settings.privacyUrl)}">privacy notice</a>.` : "";
  const yourData = ask || notice ? `<p>${ask}${notice}</p>` : "";

  const linkCols = [
    { id: "title", label: "What it is", ph: "e.g. Master’s thesis" },
    { id: "url", label: "Link", ph: "https://", url: true, need: true },
  ];

  /* ---------- Students and researchers ---------- */

  const inPerson = (v) => v.remote === "inperson" || v.remote === "either";
  const online = (v) => v.remote === "remote" || v.remote === "either";
  const isResearcher = (v) => v.role === "researcher";
  const studying = (v) => ["undergraduate", "masters"].includes(v.stage);
  const working = (v) => !!v.stage && !studying(v);
  const did = (id) => (v) => has(v.safety, id);
  // A follow-up asking for a name and a short description.
  const followUp = (id, label, ph) => ({
    id: `safety_${id}`, type: "rows", label, open: true, limit: 4, add: "Add another", when: did(id),
    cols: [{ id: "name", label: "Name", need: true, ph }, { id: "about", label: "Short description", wide: true }],
  });

  const join = {
    submit: "Apply for an account",
    done: "Thanks. We have your application.",
    doneText: "The LEMMA team reads each one. We’ll write to you at the email address you gave.",
    sections: [
      {
        id: "you",
        title: "Your details",
        fields: [
          {
            id: "role", type: "radio", label: "Are you joining as a student or a researcher?", hint: "Choose by what you want to get out of a project. Your academic stage is only a guide.",
            opts: [
              ["student", "Student", "You want a supervised learning experience. Often undergraduates and master’s students."],
              ["researcher", "Researcher", "You want an opportunity to produce real research. Often PhD students and beyond."],
            ],
          },
          { id: "name", type: "text", label: "Name", auto: "name", half: true },
          { id: "email", type: "email", label: "Email", auto: "email", half: true },
          { id: "institution", type: "text", label: "Institution", hint: "Write “Independent” if you don’t have one.", auto: "organization", half: true },
          { id: "stage", type: "select", label: "Academic stage", hint: "Where you are now.", half: true, opts: STAGES },
          { id: "course", type: "text", label: "Course", ph: "e.g. Mathematics", half: true, when: studying },
          { id: "field", type: "text", label: "Research field", ph: "e.g. Probability", half: true, when: working },
          { id: "adult", type: "checks", tall: true, label: "Your age", miss: "Tick this if you’re 18 or over. If not, write to us first", opts: [["yes", "I’m 18 or over"]] },
          { id: "adult_note", type: "html", html: () => `<p class="note">If you’re under 18, write to <a href="mailto:${esc(settings.under18)}">${esc(settings.under18)}</a> before joining. We’ll work out what’s possible case by case.</p>` },
        ],
      },
      {
        id: "fit",
        title: "What you’d like to work on",
        fields: [
          {
            id: "seeking", type: "checks", label: "Who are you looking for?", hint: "Choose any that apply.", tall: true,
            opts: [
              ["mentor", "A mentor", "Someone to provide and oversee a project designed for you to learn"],
              ["supervisor", "A supervisor", "Someone more experienced in the field to oversee and guide your research"],
              ["collaborator", "A collaborator", "Someone to work together on research with"],
            ],
          },
          { id: "seeking_note", type: "html", when: isResearcher, html: () => `<p class="note">Want to mentor someone yourself? <a href="propose.html">Propose a project</a> as well.</p>` },
          { id: "areas", type: "checks", label: "Subject areas", hint: "Choose any that interest you.", opts: [...AREAS.slice(0, 5), AREAS[5], ["any", "Open to any"], ["unsure", "I don’t know yet"]], only: ["any", "unsure"] },
          { id: "maths", type: "textarea", words: 100, label: "Mathematical background", hint: "Include any areas you have a particular specialty in." },
          { id: "coding", type: "radio", label: "Roughly how many hours have you spent programming?", opts: CODING },
          { id: "networks", type: "radio", label: "Has this involved work with neural networks or transformers?", opts: [["yes", "Yes"], ["no", "No"]], when: (v) => !!v.coding && v.coding !== "0" },
        ],
      },
      {
        id: "time",
        title: "Time and place",
        fields: [
          { id: "hours", type: "number", label: "Hours per week", hint: "What you could keep up in a normal week.", min: 1, max: 60, half: true },
          { id: "start", type: "date", label: "Earliest start date", hint: "A rough date is fine.", half: true },
          { id: "lengths", type: "checks", label: "Project length", hint: "Choose any that would work.", opts: LENGTHS },
          { id: "remote", type: "radio", label: "Where could you work?", opts: REMOTE },
          { id: "based", type: "text", label: "Where are you based?", ph: "City and country", when: inPerson },
          { id: "relocate", type: "radio", label: "Would you be willing to relocate to pursue a project?", opts: [["yes", "Yes"], ["maybe", "Depends on the project"], ["no", "No"]], when: inPerson },
          { id: "timezone", ...zoneField },
          { id: "availability", type: "text", optional: true, label: "Anything else about your availability", ph: "e.g. no time in May because of exams" },
        ],
      },
      {
        id: "more",
        title: "About you",
        optional: true,
        intro: "You can open an account without these and add them later. Proposers will read them when you apply to a project.",
        fields: [
          { id: "bio", type: "textarea", words: 150, label: "Short bio", hint: "Include questions or topics you’d like to work on." },
          {
            id: "safety", type: "checks", tall: true, label: "What have you done in AI safety so far?", hint: "Select all that apply. Some will show a follow-up question. You don’t need any experience in AI safety to join.",
            opts: [
              ["none", "Nothing yet"],
              ["media", "Listened to podcasts or other media about AI safety"],
              ["reading", "Regularly read books, papers or blog posts on AI safety"],
              ["group", "Took part in a university AI safety reading group or intro fellowship"],
              ["organiser", "Led or organised a university AI safety group"],
              ["event", "Attended an AI safety conference or workshop"],
              ["course", "Took a structured AI safety course, or taking one now"],
              ["fellowship", "Took part in an AI safety research programme or fellowship, or in one now"],
              ["posts", "Posted on LessWrong, the Alignment Forum, the EA Forum or a similar site"],
              ["published", "Published AI safety research"],
              ["job", "Worked at an AI safety organisation"],
              ["else", "Other"],
            ],
            only: ["none"],
          },
          followUp("group", "Which reading group or intro fellowship?", ""),
          followUp("organiser", "Which university group did you lead or organise?", ""),
          followUp("course", "Which course?", ""),
          followUp("fellowship", "Which research programme or fellowship?", ""),
          { id: "safety_job", type: "text", max: 120, label: "Which organisation?", when: did("job") },
          followUp("else", "What else have you done?", ""),
          { id: "courses", type: "textarea", words: 100, label: "Relevant courses", hint: "Include anything you’ve studied on your own.", when: studying },
          { id: "research", type: "textarea", words: 150, label: "Your research so far", when: (v) => isResearcher(v) || working(v) },
          { id: "links", type: "rows", label: "Links to past work", hint: "Academic research, AI safety work, code or write-ups. A thesis or course project counts. Feel free to just attach a Google Scholar link.", cols: linkCols, add: "Add a link", limit: 8 },
          { id: "cv", type: "file", label: "CV", hint: `PDF, up to ${settings.maxFileMB} MB.` },
          { id: "aims", type: "textarea", words: 150, label: "What would you like to do next, and how would a project help?", hint: "Your career plans can be tentative." },
          { id: "style", type: "textarea", words: 100, label: "What kind of mentor or collaborator suits you?", hint: "For example, how often you’d like to meet, or how much direction you want." },
          { id: "involvement", type: "select", label: "Preferred level of guidance", opts: INVOLVEMENT, blank: "No preference" },
        ],
      },
      {
        id: "send",
        title: "Who sees your information",
        fields: [
          {
            id: "who", type: "html",
            html: () => `<dl class="who">
<div><dt>The LEMMA team</dt><dd>Everything on this form.</dd></div>
<div><dt>Proposers whose projects you match</dt><dd>A summary without your name: your academic stage, course or field, subject areas, mathematical background, programming experience, availability and location.</dd></div>
<div><dt>Proposers you apply to</dt><dd>Your full profile, including your name, email and CV.</dd></div>
</dl>${yourData}`,
          },
          { id: "agree", type: "checks", tall: true, label: "Your agreement", miss: "Tick the box to continue", opts: [["yes", "I agree to LEMMA storing my information and sharing it as described above"]] },
          { id: "emails", type: "checks", tall: true, optional: true, label: "Emails", opts: [["yes", "Email me about projects that match my profile"]] },
        ],
      },
    ],
  };

  /* ---------- Proposers ---------- */

  const fresh = (v) => !has(v.returning, "yes");
  const tips = {
    student: ["For a student", "They may not know what research output looks like in this area. Say how long a good result would be and link to a post or paper of about that size. Give a first step they could finish in a week or two."],
    junior: ["For a junior researcher", "Say which parts are fixed and which are theirs to shape. Mention whether you hope to publish and how you’d handle authorship."],
    collaborator: ["For a collaborator", "Say what you’ve already tried, where you’re stuck and what you’d like them to bring."],
  };

  // Who sees a part of the proposal. Nothing can be more public than the project itself.
  const EVERYONE = ["all", "Everyone, on the website"];
  const MATCHES = ["matches", "Matches only, in their email"];
  const NOBODY = ["hidden", "Not shown"];
  const levels = (v) => (v.show_project === "matches" ? [MATCHES, NOBODY] : [EVERYONE, MATCHES, NOBODY]);
  const shows = (id, label, more) => ({ id: `show_${id}`, type: "select", label, half: true, start: "all", fallback: "matches", opts: levels, ...more });

  const propose = {
    submit: "Send proposal",
    done: "Thanks. We have your proposal.",
    doneText: "The LEMMA team reads each one before it goes on the board. We’ll write to you at the email address you gave.",
    sections: [
      {
        id: "you",
        title: "About you",
        fields: [
          { id: "returning", type: "checks", tall: true, optional: true, label: "Have you proposed a project before?", opts: [["yes", "I already have a proposer account", "We’ll use the bio and links from your account"]] },
          { id: "name", type: "text", label: "Name", hint: "As you’d like it to appear.", auto: "name", half: true },
          { id: "email", type: "email", label: "Email", hint: "You can choose who sees it below.", auto: "email", half: true },
          { id: "institution", type: "text", label: "Institution", hint: "Write “Independent” if you don’t have one.", auto: "organization", half: true, when: fresh },
          { id: "position", type: "text", label: "Role", hint: "Shown beside your name.", ph: "e.g. Postdoc", half: true, when: fresh },
          { id: "bio", type: "textarea", words: 100, label: "Short bio", hint: "What you work on and, if you’ve mentored before, who and on what.", when: fresh },
          { id: "work", type: "rows", label: "Links to past work", hint: "Google Scholar, a personal page, a CV or a few papers.", cols: [{ ...linkCols[0], ph: "e.g. Google Scholar" }, linkCols[1]], add: "Add a link", limit: 8, when: fresh },
          { id: "otherlinks", type: "rows", optional: true, label: "Any other links", cols: [{ ...linkCols[0], ph: "e.g. Research group" }, linkCols[1]], add: "Add a link", limit: 5, when: fresh },
          { id: "zone", ...zoneField },
        ],
      },
      {
        id: "who",
        title: "Who you’re looking for",
        fields: [
          {
            id: "applicants", type: "checks", label: "Who is this project for?", hint: "Choose any that apply.", tall: true,
            opts: [
              ["student", "Student", "Someone who wants a supervised learning experience"],
              ["junior", "Junior researcher", "Someone who wants to produce research with your guidance"],
              ["collaborator", "Collaborator", "Someone to work together on research with"],
            ],
          },
          { id: "min", type: "number", label: "How many people, at least?", min: 1, max: 20, half: true },
          { id: "max", type: "number", label: "And at most?", min: 1, max: 20, half: true, check: (v) => (+v.max < +v.min ? "This is lower than the smallest number" : "") },
          { id: "comentors", type: "rows", optional: true, label: "Co-mentors", cols: [{ id: "name", label: "Name", need: true }, { id: "affiliation", label: "Institution" }, { id: "role", label: "Role" }], add: "Add a co-mentor", limit: 4 },
          { id: "host", type: "text", optional: true, label: "Host organisation" },
          {
            id: "thesis", type: "radio", optional: true, label: "Could this be someone’s thesis or dissertation?", when: (v) => has(v.applicants, "student") || has(v.applicants, "junior"),
            opts: [["yes", "Yes"], ["maybe", "Possibly, if their department agrees"], ["no", "No"]],
          },
        ],
      },
      {
        id: "project",
        title: "The project",
        fields: [
          {
            id: "tips", type: "html",
            html: (v) => {
              const picked = Object.keys(tips).filter((k) => has(v.applicants, k));
              return `<div class="guide"><h3>Writing your description</h3>
<p>Applicants most often want to know what they’d be aiming for: what a good result looks like and how substantial it should be.</p>
${(picked.length ? picked : Object.keys(tips)).map((k) => `<p><b>${tips[k][0]}.</b> ${tips[k][1]}</p>`).join("")}</div>`;
            },
          },
          { id: "title", type: "text", max: 80, label: "Title", hint: "A question often works well." },
          { id: "summary", type: "textarea", max: 200, rows: 3, label: "Summary", hint: "One or two sentences. This is what people see on the board." },
          { id: "areas", type: "checks", label: "Subject area", hint: "Choose any that apply.", opts: AREAS },
          { id: "tags", type: "text", max: 120, label: "Research areas", hint: "Up to four, separated by commas.", ph: "e.g. Debate, Scalable oversight", check: (v) => ((v.tags || "").split(",").filter((t) => t.trim()).length > 4 ? "Give up to four areas" : "") },
          { id: "question", type: "textarea", words: 200, label: "What is the question, and why does it matter for AI safety?" },
          { id: "goals", type: "textarea", words: 250, label: "What are the goals of the project, and what would a successful result look like?", hint: "Include what would still be worth having if the main goal doesn’t work out." },
          { id: "steps", type: "textarea", words: 150, label: "How would you start?", hint: "What someone would do in the first few weeks." },
          {
            id: "output", type: "radio", label: "How substantial should the output be?",
            opts: [
              ["writeup", "Short write-up", "A few pages"],
              ["post", "Blog post", "For example on LessWrong or the Alignment Forum"],
              ["workshop", "Workshop paper or preprint"],
              ["paper", "Full paper"],
              ["open", "Too early to say"],
            ],
          },
          { id: "references", type: "rows", optional: true, label: "Posts or papers of about the right size or scope", hint: "One or two examples of the kind of output you have in mind.", cols: [{ ...linkCols[0], ph: "Title" }, linkCols[1]], add: "Add an example", limit: 4 },
          { id: "extensions", type: "textarea", words: 100, optional: true, label: "Potential extensions", hint: "Where the project could go if it goes well." },
        ],
      },
      {
        id: "match",
        title: "Requirements",
        intro: "People whose profiles meet your requirements will be shown the project and invited to apply. You’ll see everyone who matches. Each thing you require rules people out.",
        fields: [
          { id: "coding", type: "radio", label: "How many hours of programming experience do they need?", opts: [["0", "None"], ["50", "At least 50"], ["200", "At least 200"], ["1000", "At least 1,000"]] },
          { id: "networks", type: "radio", label: "Do they need experience with neural networks or transformers?", opts: [["yes", "Yes"], ["no", "No"]], when: (v) => !!v.coding && v.coding !== "0" },
          {
            id: "stage", type: "select", label: "Earliest academic stage", half: true, start: "any",
            opts: [
              ["any", "Any stage"],
              ["masters", "Master’s"],
              ["phd", "PhD student"],
            ],
          },
          { id: "prerequisites", type: "textarea", words: 150, label: "What background do they need already?", hint: "Include the areas of maths. This is shown on the project page." },
          { id: "learn", type: "textarea", words: 150, optional: true, label: "What could they learn along the way?" },
        ],
      },
      {
        id: "time",
        title: "Time and place",
        fields: [
          { id: "hours", type: "number", label: "Applicant’s hours per week, at least", min: 1, max: 60, half: true },
          { id: "involvement", type: "select", label: "Your involvement", opts: INVOLVEMENT, half: true },
          { id: "start", type: "date", label: "Start date", hint: "A rough date is fine.", half: true },
          { id: "length", type: "select", label: "Project length", hint: "Your best guess.", opts: LENGTHS, half: true },
          { id: "remote", type: "radio", label: "Where can they work?", opts: REMOTE },
          { id: "based", type: "text", label: "Where are you based?", ph: "City and country", when: inPerson },
          { id: "overlap", type: "select", label: "Time zones", hint: "For people working remotely.", start: "any", half: true, when: online, opts: [["any", "Any time zone"], ["3", "Within 3 hours of mine"], ["6", "Within 6 hours of mine"]] },
          { id: "funding", type: "radio", label: "Is there funding for the applicant?", opts: [["none", "No"], ["stipend", "Yes, a stipend is planned"], ["maybe", "Not confirmed yet"]] },
          { id: "stipend", type: "text", max: 120, label: "How much is the stipend?", hint: "An estimate is fine.", ph: "e.g. £400 a month", when: (v) => v.funding === "stipend" },
          { id: "place_note", type: "text", optional: true, label: "Anything else about time or location", ph: "e.g. one in-person visit expected" },
        ],
      },
      {
        id: "apply",
        title: "Applications",
        fields: [
          { id: "deadline", type: "date", optional: true, label: "Application deadline", hint: "Leave this blank to stay open until the places are filled.", half: true },
          {
            id: "format", type: "checks", tall: true, label: "What will applicants do?", hint: "Every application comes with the person’s profile: a short bio, their background, institution and academic stage, and their CV if they’ve added one. Choose anything you’d like on top of that.",
            opts: [
              ["profile", "Nothing more", "You’ll choose from their profiles"],
              ["written", "Written responses", "We’ll ask your questions as part of the application and send you the answers with it"],
              ["interview", "Interview"],
              ["task", "Short task", "Say below how long it should take"],
            ],
            only: ["profile"],
          },
          { id: "questions", type: "rows", label: "Your questions", hint: "We’ll include these in the application. Two or three is usually enough.", cols: [{ id: "q", label: "Question", need: true, ph: "e.g. Which part of this project interests you, and why?" }, { id: "limit", label: "Word limit", ph: "e.g. 150", narrow: true }], add: "Add a question", limit: 5, when: (v) => has(v.format, "written") },
          { id: "rounds", type: "select", label: "Number of rounds", start: "1", half: true, when: (v) => (v.format || []).some((f) => f !== "profile"), opts: [["1", "One"], ["2", "Two"], ["3", "Three"]] },
          { id: "process", type: "textarea", words: 150, optional: true, label: "Anything applicants should know about the process", hint: "For example, what each round involves and when they’ll hear back." },
        ],
      },
      {
        id: "visibility",
        title: "Who can see what",
        intro: "“Matches only” details go in the email we send to people who match, and stay off the website. “Not shown” details are seen only by the LEMMA team.",
        fields: [
          shows("project", "The whole project", { opts: [EVERYONE, MATCHES] }),
          shows("apply", "The link to apply", { opts: (v) => levels(v).slice(0, -1) }),
          shows("you", "Your name, institution, role and bio", { hint: "Includes any co-mentors." }),
          shows("email", "Your email address", { start: "hidden" }),
          shows("links", "Your links", { hint: "Past work and any others." }),
          shows("host", "Host organisation", { when: (v) => !!(v.host || "").trim() }),
        ],
      },
      {
        id: "reading",
        title: "Background reading",
        optional: true,
        fields: [
          { id: "first", type: "rows", label: "One thing to read before applying", hint: "Something short that helps people decide whether the project is for them.", cols: [{ ...linkCols[0], label: "Title", ph: "" }, linkCols[1]], add: "Add it", limit: 1 },
          { id: "reading", type: "rows", label: "More reading for later", cols: [{ ...linkCols[0], label: "Title", ph: "" }, linkCols[1]], add: "Add a reading", limit: 8 },
        ],
      },
      {
        id: "send",
        title: "Check and send",
        fields: [
          { id: "card", type: "html", html: (v) => card(v) },
          {
            id: "who", type: "html",
            html: () => `<p>Once the project is approved, people will see it as you chose under “Who can see what”. When someone matches, you’ll see a summary without their name. You’ll see their full profile and CV if they apply.</p>${yourData}`,
          },
          {
            id: "agree", type: "checks", tall: true, label: "Your agreement", miss: "Tick both boxes to continue", all: true,
            opts: [
              ["publish", "I agree to LEMMA storing my information and sharing this project as I chose above"],
              ["confidential", "I’ll use applicants’ information only to choose people for this project"],
            ],
          },
        ],
      },
    ],
  };

  /* ---------- From a proposal to an entry in projects.js ---------- */

  // audience is "all" (the website) or "matches" (their email). Leaves out what they shouldn't see.
  const toProject = (v, audience = "all") => {
    const sees = (id) => (audience === "all" ? v[`show_${id}`] === "all" : ["all", "matches"].includes(v[`show_${id}`]));
    const links = [...(v.work || []), ...(v.otherlinks || [])].filter((l) => l.url);
    const where = [inPerson(v) && (v.based || "").trim(), online(v) && "online"].filter(Boolean).join(" or ");
    const noun = (v.applicants || []).every((a) => a === "collaborator") ? "collaborator" : has(v.applicants, "collaborator") ? "" : "mentee";
    const few = +v.min || 0, many = +v.max || few;
    const count = few ? (many > few ? `${few}–${many}` : `${few}`) : "";
    const people = noun ? noun + (many === 1 ? "" : "s") : many === 1 ? "person" : "people";
    const tags = (v.tags || "").split(",").map((t) => t.trim()).filter(Boolean);
    return {
      id: (v.title || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50),
      title: v.title || "",
      ...(v.host && sees("host") ? { host: v.host } : {}),
      mentors: sees("you") ? [{ name: v.name || "", affiliation: v.institution || "", role: v.position || "" }, ...(v.comentors || []).filter((m) => m.name)] : [],
      ...(sees("you") ? { bio: v.bio || "" } : { mentorsHidden: true }),
      ...(sees("email") ? { email: v.email || "" } : {}),
      ...(sees("links") && links.length ? { links } : {}),
      canApply: sees("apply"),
      ...(v.funding === "stipend" ? { stipend: true, stipendAmount: v.stipend || "" } : {}),
      summary: v.summary || "",
      categories: v.areas || [],
      areas: [...tags, ...(has(v.areas, "other") && v.areas_other ? [v.areas_other] : [])],
      hours: +v.hours || 0,
      involvement: v.involvement || "",
      team: count && `${count} ${people}`,
      location: where.charAt(0).toUpperCase() + where.slice(1),
      inPerson: inPerson(v),
      online: online(v),
      recent: true,
      about: [v.question, v.goals, v.steps, v.extensions].filter(Boolean),
      prerequisites: [v.prerequisites, v.learn && `You can learn along the way: ${v.learn}`].filter(Boolean),
    };
  };

  function card(v) {
    const listed = v.show_project !== "matches";
    const p = toProject(v, listed ? "all" : "matches");
    const blank = (t) => `<span class="blank">${t}</span>`;
    const topic = p.categories.map((c) => (c === "other" && v.areas_other ? v.areas_other : nameOf(AREAS, c))).filter(Boolean);
    const names = p.mentors.map((m) => m.name).filter(Boolean).map(esc).join(" &amp; ");
    const orgs = [...new Set(p.mentors.map((m) => m.affiliation).filter(Boolean))].map(esc).join(", ");
    return `<p class="lab">${listed ? "How it will look on the board" : "How matches will see it. It won’t be on the board."}</p><div class="card">
<p class="mm-title">${esc(p.title) || blank("Your title")}</p>
<p class="mm-abs">${esc(p.summary) || blank("Your summary")}</p>
<div class="details"><div><b>${p.mentorsHidden ? "Proposer not shown" : names || blank("Your name")}</b>${orgs ? `<span>${orgs}</span>` : ""}</div>
<div>${topic.map((t) => `<span>${esc(t)}</span>`).join("") || blank("Subject area")}</div>
<div>${esc(p.location) || blank("Location")}</div>
<div><span>${p.hours ? p.hours + "+ hours/week" : blank("Hours")}</span>${p.stipend ? "<span>Stipend planned</span>" : ""}</div></div></div>`;
  }

  window.LEMMA_FORMS = { settings, forms: { join, propose }, toProject, esc };
})();
