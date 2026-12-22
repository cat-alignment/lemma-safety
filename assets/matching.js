/*
  Mentor–mentee matching. Builds the filters, the list and the project sheet
  from the data in projects.js. Nothing is sent anywhere: bookmarks
  live in this browser's localStorage.
*/
(() => {
  const data = window.LEMMA_MATCHING;
  if (!data) return;

  const projects = data.projects;
  const byId = Object.assign(Object.create(null), Object.fromEntries(projects.map((p) => [p.id, p])));
  const catName = Object.fromEntries(data.categories.map((c) => [c.id, c.name]));
  const $ = (sel, root = document) => root.querySelector(sel);

  const dialog = $("#mm-dialog");

  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const icon = (name, size = 20) =>
    `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" focusable="false">${ICONS[name] || ""}</svg>`;

  const ICONS = {
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
    pin: '<path d="M19.5 10c0 5-7.5 12-7.5 12S4.5 15 4.5 10a7.5 7.5 0 0 1 15 0Z"/><circle cx="12" cy="10" r="2.5"/>',

    all: '<rect x="4" y="4" width="6.5" height="6.5"/><rect x="13.5" y="4" width="6.5" height="6.5"/><rect x="4" y="13.5" width="6.5" height="6.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5"/>',
    game: '<circle cx="12" cy="5.5" r="2"/><circle cx="6" cy="18.5" r="2"/><circle cx="18" cy="18.5" r="2"/><path d="M11.2 7.3 6.8 16.7M12.8 7.3l4.4 9.4"/>',
    learning: '<path d="M4 4v16h16"/><path d="M7 7.5c1.6 7 3 7.6 4.6 3.6 1.5-3.6 2.6 4 8.4 4.6"/>',
    agents: '<circle cx="12" cy="12" r="3.25"/><path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3"/>',
    estimation: '<path d="M4.5 9.5c2.5-3 5-3 7.5 0s5 3 7.5 0"/><path d="M4.5 15.5c2.5-3 5-3 7.5 0s5 3 7.5 0"/>',
    interp: '<path d="M2.75 12S6 5.75 12 5.75 21.25 12 21.25 12 18 18.25 12 18.25 2.75 12 2.75 12Z"/><circle cx="12" cy="12" r="2.5"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
    bookmark: '<path d="M6.25 3.75h11.5v16.5L12 16.1l-5.75 4.15z"/>',
    download: '<path d="M12 4v11m0 0-4-4m4 4 4-4M5 19.5h14"/>',
    copy: '<rect x="8.5" y="8.5" width="11" height="11"/><path d="M5.5 15.5h-1v-11h11v1"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8v.01"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    share: '<path d="M12 14.5v-11m0 0-3.75 3.75M12 3.5l3.75 3.75"/><path d="M8 10.25H5.75v10h12.5v-10H16"/>',
  };

  // Icons for the fixed parts of the page, named in the HTML.
  document.querySelectorAll("[data-icon]").forEach((el) => {
    el.insertAdjacentHTML("afterbegin", icon(el.dataset.icon, Number(el.dataset.iconSize) || 18));
  });

  /* ---------- Bookmarks ---------- */

  const BM_KEY = "lemma-bookmarks";
  let bookmarks = new Set();
  try {
    bookmarks = new Set(JSON.parse(localStorage.getItem(BM_KEY) || "[]").filter((id) => byId[id]));
  } catch (e) { /* private mode: bookmarks last for this visit only */ }
  const saveBookmarks = () => {
    try { localStorage.setItem(BM_KEY, JSON.stringify([...bookmarks])); } catch (e) { /* ignore */ }
  };

  /* ---------- State ---------- */

  const state = {
    saved: false,
    q: "",
    category: "all",
    hours: 0,
    involvement: "",
    location: "",
  };

  const tally = (key) => {
    const counts = new Map();
    projects.forEach((p) => (p[key] || []).forEach((v) => counts.set(v, (counts.get(v) || 0) + 1)));
    return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  };
  const areaCounts = tally("areas");
  const mentorNames = new Set(projects.flatMap((p) => p.mentors.map((m) => m.name)));

  /* ---------- Opening figures ---------- */

  $("#mm-n-projects").textContent = projects.length;
  $("#mm-n-mentors").textContent = mentorNames.size;
  $("#mm-n-areas").textContent = areaCounts.length;

  /* ---------- Filters ---------- */

  const cats = [{ id: "all", name: "All subjects", icon: "all" }, ...data.categories];
  $("#mm-cats").innerHTML = cats
    .map((c) => {
      const n = c.id === "all" ? projects.length : projects.filter((p) => p.categories.includes(c.id)).length;
      return `<button type="button" class="mm-cat" data-cat="${esc(c.id)}" aria-pressed="${c.id === "all"}">${icon(c.icon)}<span>${esc(c.name)}</span><span class="mm-count">${n}</span></button>`;
    })
    .join("");

  $("#mm-involvement").insertAdjacentHTML(
    "beforeend",
    data.involvement.map((v) => `<option value="${esc(v)}">${esc(v)}</option>`).join("")
  );

  /* ---------- List ---------- */

  // Initials of the first and last words: "Ada Lovelace" gives AL.
  const initial = (s) => {
    const words = (s || "?").trim().split(/\s+/);
    const letters = words.length > 1 ? words[0].charAt(0) + words[words.length - 1].charAt(0) : words[0].charAt(0);
    return letters.toUpperCase();
  };

  const whoLine = (p) => {
    if (p.teamLed && p.host) return `Supervised by the ${esc(p.host)} team`;
    if (!p.mentors.length) return "Mentor to be confirmed";
    const names = p.mentors.map((m) => esc(m.name)).join(" &amp; ");
    const orgs = [...new Set(p.mentors.map((m) => m.affiliation).filter(Boolean))].map(esc).join(", ");
    return `<span>${names}</span>${orgs ? ` · ${orgs}` : ""}`;
  };

  const bmButton = (p) =>
    `<button type="button" class="mm-bm" data-bm="${esc(p.id)}" aria-pressed="${bookmarks.has(p.id)}" aria-label="Bookmark ${esc(p.title)}">${icon("bookmark", 22)}</button>`;

  const list = $("#mm-list");
  list.insertAdjacentHTML(
    "afterbegin",
    projects
      .map(
        (p) => `<article class="mm-item" data-id="${esc(p.id)}">
  <div class="entry">
    <p class="topic">${esc(p.categories.map(c => catName[c]).join(" · "))}</p>
    <h2 class="mm-title"><a href="?project=${encodeURIComponent(p.id)}">${esc(p.title)}</a></h2>
    <p class="mm-abs">${esc(p.summary)}</p>
    <div class="details">
      <span class="mm-who">${whoLine(p)}</span>
      <span>${icon("clock",16)}${p.hours}+ hrs/week</span>
      <span>${icon("pin",16)}${esc(p.location)}</span>
      ${p.stipend ? '<span>Stipend planned</span>' : ''}
    </div>
  </div>
  ${bmButton(p)}
</article>`
      )
      .join("")
  );

  const haystack = Object.fromEntries(
    projects.map((p) => [
      p.id,
      [p.title, p.host, p.summary, ...p.prerequisites, ...p.areas, ...p.categories.map((c) => catName[c]), ...p.mentors.flatMap((m) => [m.name, m.affiliation])]
        .filter(Boolean)
        .join(" ")
        .toLowerCase(),
    ])
  );

  const matches = (p) =>
    (!state.saved || bookmarks.has(p.id)) &&
    (state.category === "all" || p.categories.includes(state.category)) &&
    (!state.hours || p.hours <= state.hours) &&
    (!state.involvement || p.involvement === state.involvement) &&
    (state.location !== "online" || p.online) &&
    (state.location !== "cambridge" || p.inCambridge) &&
    state.q.split(/\s+/).every((word) => haystack[p.id].includes(word));

  const filtersActive = () =>
    state.q || state.category !== "all" || state.hours || state.involvement || state.location;

  let shown = projects;

  const apply = () => {
    const order = $("#sort").value;
    const compare = {
      hours: (a,b) => a.hours - b.hours,
      recent: (a,b) => Number(!!b.recent) - Number(!!a.recent),
      title: (a,b) => a.title.localeCompare(b.title),
    };
    const ordered = [...projects];
    if (compare[order]) ordered.sort(compare[order]);
    if (list.dataset.order !== order) {
      ordered.forEach(p => list.append(list.querySelector('[data-id="' + CSS.escape(p.id) + '"]')));
      list.dataset.order = order;
    }
    shown = ordered.filter(matches);
    const visible = new Set(shown.map((p) => p.id));
    list.querySelectorAll(".mm-item").forEach((el) => { el.hidden = !visible.has(el.dataset.id); });
    $("#mm-empty").hidden = shown.length > 0;

    $("#saved-count").textContent = bookmarks.size;
    $("#saved").setAttribute("aria-pressed",state.saved);
    $("#mm-empty").textContent = state.saved && !bookmarks.size
      ? "Use the bookmark beside a project to save it in this browser."
      : "No projects match your filters.";
    $("#mm-status-text").textContent = shown.length + (state.saved ? " saved" : "") +
      (shown.length === 1 ? " project" : " projects");
    $("#mm-clear").hidden = !filtersActive();
    $("#mm-export").disabled = $("#mm-copy-prompt").disabled = !shown.length;
    $("#toggle span").textContent = $("#toggle").getAttribute("aria-expanded") === "true" ? "−" : "+";
  };
  $("#sort").addEventListener("change", apply);
  $("#toggle").addEventListener("click", e => {
    const b = e.currentTarget;
    b.setAttribute("aria-expanded", b.getAttribute("aria-expanded") !== "true");
    apply();
  });
  const view = (saved) => {
    state.saved = saved;
    $("#mm-clear").click();
    $("#projects").focus({preventScroll:true});
    $("#projects").scrollIntoView();
  };
  $("#saved").addEventListener("click", () => view(!state.saved));
  $("#all-projects").addEventListener("click", e => { e.preventDefault(); view(false); });
  document.addEventListener("keydown", e => {
    if (e.key !== "/" || e.metaKey || e.ctrlKey || dialog.open || e.target.matches("input,select")) return;
    e.preventDefault();
    $("#toggle").setAttribute("aria-expanded","true");
    apply();
    $("#mm-q").focus();
  });
  /* ---------- Filter events ---------- */

  const form = $("#mm-filters");
  form.addEventListener("submit", (e) => e.preventDefault());

  $("#mm-q").addEventListener("input", (e) => {
    state.q = e.target.value.trim().toLowerCase();
    apply();
  });

  const setCategory = (id) => {
    state.category = id;
    $("#mm-cats").querySelectorAll(".mm-cat").forEach((b) => b.setAttribute("aria-pressed", b.dataset.cat === id));
  };

  $("#mm-cats").addEventListener("click", (e) => {
    const btn = e.target.closest(".mm-cat");
    if (!btn) return;
    setCategory(btn.dataset.cat);
    apply();
  });

  form.addEventListener("change", (e) => {
    const t = e.target;
    if (t.name === "hours") state.hours = Number(t.value);
    else if (t.name === "involvement") state.involvement = t.value;
    else if (t.name === "location") {
      // Online or in person: ticking one unticks the other; unticking shows both.
      form.querySelectorAll('input[name="location"]').forEach((box) => { if (box !== t) box.checked = false; });
      state.location = t.checked ? t.value : "";
    }
    apply();
  });

  $("#mm-clear").addEventListener("click", () => {
    form.reset();
    Object.assign(state, { q: "", hours: 0, involvement: "", location: "" });
    setCategory("all");
    apply();
  });

  const toggleBookmark = (id) => {
    bookmarks[bookmarks.has(id) ? "delete" : "add"](id);
    saveBookmarks();
    apply();
    document.querySelectorAll(`[data-bm="${CSS.escape(id)}"]`).forEach((b) => b.setAttribute("aria-pressed", bookmarks.has(id)));
  };

  /* ---------- Export and prompt ---------- */

  const linkTo = (id) => `${location.origin}${location.pathname}?project=${encodeURIComponent(id)}`;

  $("#mm-export").addEventListener("click", () => {
    const cell = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`;
    const head = ["Title", "Mentors", "Affiliations", "Subject area", "Research areas", "Min hours per week", "Mentorship", "Team", "Location", "Summary", "Link"];
    const rows = shown.map((p) => [
      p.title,
      p.teamLed && p.host ? `${p.host} team` : p.mentors.map((m) => m.name).join("; "),
      [...new Set([p.host, ...p.mentors.map((m) => m.affiliation)].filter(Boolean))].join("; "),
      p.categories.map((c) => catName[c]).join("; "),
      p.areas.join("; "),
      p.hours,
      p.involvement,
      p.team,
      p.location,
      p.summary,
      linkTo(p.id),
    ]);
    const csv = [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    a.download = "lemma-projects.csv";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  const prompt = () => [
    "Help me compare these example projects from Lemma Safety. Ask about my background and available time before recommending a project. Explain which skills I would need.",
    "",
    ...shown.map(
      (p, i) => `${i + 1}. ${p.title} (${p.areas.join(", ")}; ${p.hours}+ hrs/week). ${p.summary}`
    ),
  ].join("\n");

  // Put text on the clipboard. Browsers that refuse the clipboard API (an
  // embedded view, an old browser) get the older select-and-copy route.
  const toClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch (e) { /* fall through */ }
    const box = document.createElement("textarea");
    box.value = text;
    box.setAttribute("readonly", "");
    box.style.cssText = "position:fixed;top:0;left:0;opacity:0";
    // Inside the open sheet if there is one: the page behind it cannot take focus.
    (dialog.open ? dialog : document.body).append(box);
    box.select();
    const ok = document.execCommand("copy");
    box.remove();
    if (!ok) throw new Error("copy refused");
  };

  const copy = async (text, el, label) => {
    const target = el.querySelector("[data-label]") || el;
    try {
      await toClipboard(text);
      target.textContent = "Copied";
    } catch (e) {
      target.textContent = "Could not copy";
    }
    setTimeout(() => { target.textContent = label; }, 1600);
  };

  $("#mm-copy-prompt").addEventListener("click", (e) => copy(prompt(), e.currentTarget, "Copy AI prompt"));

  // Share a project: the device's share sheet where there is one, otherwise
  // the link goes to the clipboard and a short note says so.
  const share = async (id, btn) => {
    const url = linkTo(id);
    const note = btn.parentElement.querySelector(".mm-d__note");
    const say = (text) => {
      if (!note) return;
      note.textContent = text;
      setTimeout(() => { note.textContent = ""; }, 1800);
    };
    if (navigator.share) {
      try {
        await navigator.share({ title: `${byId[id].title} · Lemma Safety`, url });
        return;
      } catch (e) {
        if (e.name === "AbortError") return;
      }
    }
    try {
      await toClipboard(url);
      say("Link copied");
    } catch (e) {
      say("Could not copy the link");
    }
  };

  /* ---------- Project sheet ---------- */

  const sheet = $("#mm-sheet");
  const pageTitle = document.title;
  const paras = (arr) => (arr || []).map((t) => `<p>${esc(t)}</p>`).join("");
  const section = (title, arr) => (arr && arr.length ? `<h3>${title}</h3>${paras(arr)}` : "");

  const render = (p) => {
    const people = p.mentors.length
      ? p.mentors
          .map(
            (m) => `<div class="mm-d__person"><span class="mm-face" aria-hidden="true">${esc(initial(m.name))}</span><p>${esc(m.name)}<small>${esc([m.role, m.affiliation].filter(Boolean).join(", "))}</small></p></div>`
          )
          .join("")
      : `<div class="mm-d__person"><span class="mm-face" aria-hidden="true">${esc(p.host ? initial(p.host) : "?")}</span><p>${p.host ? `Hosted by ${esc(p.host)}<small>Supervised by the team</small>` : "Mentor to be confirmed"}</p></div>`;

    const apps = data.applications;
    const applyBtn =
      apps.open && apps.url
        ? `<a class="button" href="${esc(apps.url)}">Apply as a mentee</a>`
        : `<span class="button button--closed">${esc(apps.note)}</span>`;

    sheet.innerHTML = `
<div class="mm-d__top">
  <p class="mm-d__meta"><span>Example project</span><span>${p.areas.map(esc).join(", ")}</span>${p.recent ? "<span>Recently added</span>" : ""}</p>
  <div class="mm-d__head">
    <h2 class="mm-d__title" id="mm-d-title">${esc(p.title)}</h2>
    <div class="mm-d__btns">
      <span class="mm-d__note" role="status"></span>
      <button type="button" class="mm-bm" data-share="${esc(p.id)}" aria-label="Share ${esc(p.title)}">${icon("share", 22)}</button>
      ${bmButton(p)}
    </div>
  </div>
  <dl class="mm-facts">
    <div><dt>Time</dt><dd>${esc(p.hours)} hrs/week min.</dd></div>
    <div><dt>Team</dt><dd>${esc(p.team)}</dd></div>
    <div><dt>Mentorship</dt><dd>${esc(p.involvement)}</dd></div>
    ${p.stipend ? "<div><dt>Funding</dt><dd>Stipend planned</dd></div>" : ""}
    <div><dt>Location</dt><dd>${esc(p.location)}</dd></div>
  </dl>
  <div class="mm-d__who">${people}</div>
  <p class="mm-d__summary">${esc(p.summary)}</p>
</div>
<div class="mm-d__body">
  <div class="mm-d__text">
    ${section("About the project", p.about)}
    ${section("Prerequisites", p.prerequisites)}
    <p class="mm-d__apply">${applyBtn}</p>
  </div>
</div>`;
  };

  const currentId = () => new URLSearchParams(location.search).get("project");

  // True while the open sheet has its own history entry, made from the list.
  // Closing it then goes back to the list's entry, so Forward reopens it.
  let pushed = false;

  const openProject = (id, push) => {
    const p = byId[id];
    if (!p) return;
    render(p);
    document.title = `${p.title} · Lemma Safety`;
    if (push && currentId() !== id) {
      history.pushState({ project: id }, "", `?project=${encodeURIComponent(id)}`);
      pushed = true;
    }
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  };

  dialog.addEventListener("close", () => {
    document.title = pageTitle;
    if (!currentId()) return;
    if (pushed) history.back();
    else history.replaceState({}, "", location.pathname);
    pushed = false;
  });

  // A click on the dimmed page behind the sheet closes it.
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });

  $("#mm-d-close").addEventListener("click", () => dialog.close());

  const sync = () => {
    const id = currentId();
    if (id && byId[id]) { pushed = history.state?.project === id; openProject(id, false); }
    else {
      pushed = false;
      if (dialog.open) dialog.close();
    }
  };
  window.addEventListener("popstate", sync);

  document.addEventListener("click", (e) => {
    const bm = e.target.closest("[data-bm]");
    if (bm) {
      toggleBookmark(bm.dataset.bm);
      return;
    }
    const shareBtn = e.target.closest("[data-share]");
    if (shareBtn) {
      share(shareBtn.dataset.share, shareBtn);
      return;
    }
    const item = e.target.closest(".mm-item");
    if (!item) return;
    // Let a new-tab click on the title behave as a link, and leave text selection alone.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    if (String(window.getSelection())) return;
    e.preventDefault();
    openProject(item.dataset.id, true);
  });

  apply();
  sync();
})();
