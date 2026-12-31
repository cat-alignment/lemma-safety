/*
  Draws the forms described in form-fields.js, checks the answers and sends them.
  Unsent answers are kept in this browser's localStorage. Files are not.
*/
(() => {
  const { settings, forms, toProject, esc } = window.LEMMA_FORMS;

  const localDate = (d = new Date()) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const wordCount = (s) => (String(s || "").trim().match(/\S+/g) || []).length;

  const mount = (form) => {
    const name = form.dataset.form;
    const def = forms[name];
    const KEY = `lemma-form-${name}`;
    const fields = def.sections.flatMap((s) => s.fields.map((f) => ({ ...f, section: s, optional: f.optional || s.optional })));
    const byId = Object.fromEntries(fields.map((f) => [f.id, f]));
    const uid = (id) => `${name}-${id}`;
    const el = (id) => document.getElementById(uid(id));

    /* ---------- Answers ---------- */

    let v = {};
    let cv = {}; // chosen files, by question id
    const defaults = () => {
      const d = {};
      fields.forEach((f) => {
        if (f.start && f.type === "select") d[f.id] = f.start;
        else if (f.type === "checks") d[f.id] = [];
        else if (f.type === "rows") d[f.id] = f.optional && !f.open ? [] : [{}];
      });
      return d;
    };
    const load = () => {
      v = defaults();
      try { Object.assign(v, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { /* no storage */ }
      // Drop saved answers that no longer fit the question.
      const d = defaults();
      fields.forEach((f) => {
        const x = v[f.id], list = f.type === "checks" || f.type === "rows";
        const ids = Array.isArray(f.opts) && f.opts.map((o) => o[0]);
        if (x == null) return;
        if (list !== Array.isArray(x)) v[f.id] = d[f.id];
        else if (ids && f.type === "checks") v[f.id] = x.filter((i) => ids.includes(i));
        else if (ids && x && !ids.includes(x)) v[f.id] = d[f.id];
      });
    };
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* no storage */ } };
    const forget = () => { try { localStorage.removeItem(KEY); } catch (e) { /* no storage */ } };

    const visible = (f) => !f.when || !!f.when(v);
    const optsOf = (f) => (typeof f.opts === "function" ? f.opts(v) : f.opts || []);

    /* ---------- Drawing ---------- */

    const described = (f) => `aria-describedby="${f.hint ? uid(f.id) + "-h " : ""}${uid(f.id)}-e"`;

    const choice = (f, [id, label, help]) => {
      const on = f.type === "radio" ? v[f.id] === id : (v[f.id] || []).includes(id);
      return `<label class="opt"><input type="${f.type === "radio" ? "radio" : "checkbox"}" name="${uid(f.id)}" id="${uid(f.id)}--${esc(id)}" data-k="${f.id}" value="${esc(id)}"${on ? " checked" : ""}><span>${esc(label)}${help ? `<small>${esc(help)}</small>` : ""}</span></label>`;
    };

    const row = (f, r, i) => `<div class="row" data-i="${i}">${f.cols
      .map((c) => `<label class="${c.narrow ? "narrow" : c.wide ? "wide" : ""}"><span>${esc(c.label)}</span><input type="${c.url ? "url" : "text"}" id="${uid(f.id)}-${i}-${c.id}" data-k="${f.id}" data-c="${c.id}" value="${esc(r[c.id])}" placeholder="${esc(c.ph)}"></label>`)
      .join("")}<button type="button" class="link" data-remove="${f.id}" aria-label="Remove ${esc(f.label)}, row ${i + 1}">Remove</button></div>`;

    const control = (f) => {
      const id = uid(f.id), d = described(f), val = esc(v[f.id]);
      const ph = f.ph ? ` placeholder="${esc(f.ph)}"` : "";
      switch (f.type) {
        case "textarea":
          return `<textarea id="${id}" data-k="${f.id}" rows="${f.rows || (f.words > 120 ? 6 : 4)}" ${d}${ph}>${val}</textarea>`;
        case "select": {
          const o = optsOf(f);
          const first = f.start ? "" : `<option value="">${esc(f.blank || "Choose one")}</option>`;
          return `<select id="${id}" data-k="${f.id}" ${d}>${first}${o.map(([a, b]) => `<option value="${esc(a)}"${a === v[f.id] ? " selected" : ""}>${esc(b)}</option>`).join("")}</select>`;
        }
        case "radio":
        case "checks": {
          const o = optsOf(f);
          const tall = f.tall || o.some((x) => x[2]);
          return `<div class="opts${tall ? " tall" : ""}">${o.map((x) => choice(f, x)).join("")}</div>${
            o.some((x) => x[0] === "other") && f.type === "checks"
              ? `<label class="otherbox" id="${id}-otherbox"><span>What else?</span><input type="text" id="${id}_other" data-k="${f.id}_other" maxlength="120" value="${esc(v[f.id + "_other"])}"></label>`
              : ""}`;
        }
        case "rows":
          return `<div class="rows">${(v[f.id] || []).map((r, i) => row(f, r, i)).join("")}</div><button type="button" class="link add" id="${id}-add" data-add="${f.id}">${esc(f.add)}</button>`;
        case "file":
          return `<input type="file" id="${id}" data-k="${f.id}" accept="application/pdf,.pdf" ${d}>`;
        case "number":
          return `<input type="number" inputmode="numeric" id="${id}" data-k="${f.id}" min="${f.min}" max="${f.max}" value="${val}" ${d}>`;
        case "date":
          return `<input type="date" id="${id}" data-k="${f.id}" min="${localDate()}" value="${val}" ${d}>`;
        default:
          return `<input type="${f.type}" id="${id}" data-k="${f.id}" value="${val}"${f.auto ? ` autocomplete="${f.auto}"` : ""}${ph} ${d}>`;
      }
    };

    const fieldHTML = (f) => {
      const id = uid(f.id);
      if (f.type === "html") return `<div class="f" data-f="${f.id}"></div>`;
      const group = ["radio", "checks", "rows"].includes(f.type);
      const mark = f.optional && !f.section.optional ? ` <span class="maybe">optional</span>` : "";
      const lab = group ? `<legend class="lab">${esc(f.label)}${mark}</legend>` : `<label class="lab" for="${id}">${esc(f.label)}${mark}</label>`;
      const count = f.words || (f.max && f.type !== "number") ? `<span class="count" id="${id}-n"></span>` : "";
      const inner = `${lab}${f.hint ? `<p class="hint" id="${id}-h">${esc(f.hint)}</p>` : ""}<div class="ctl">${control(f)}</div><p class="err" id="${id}-e" hidden></p>${count ? `<div class="under">${count}</div>` : ""}`;
      return group
        ? `<fieldset class="f" data-f="${f.id}" ${described(f)}>${inner}</fieldset>`
        : `<div class="f${f.half ? " half" : ""}" data-f="${f.id}">${inner}</div>`;
    };

    const draw = () => {
      form.noValidate = true;
      form.innerHTML = `<div class="catalog formgrid">
<div class="steps" role="navigation" aria-label="Sections of this form"><ul>${def.sections
        .map((s) => `<li><a href="#${uid("s-" + s.id)}" data-jump="${s.id}"><span>${esc(s.title)}</span><small data-status="${s.id}"></small></a></li>`)
        .join("")}</ul></div>
<div class="fields">
<p class="req">Every question needs an answer unless it’s marked optional. Your answers are saved in this browser until you send them. <button type="button" class="link" data-clear>Clear answers</button></p>
${def.sections
        .map((s) => `<section id="${uid("s-" + s.id)}" class="sec" tabindex="-1"><h2>${esc(s.title)}${s.optional ? ` <span class="maybe">optional</span>` : ""}</h2>${s.intro ? `<p class="intro">${esc(s.intro)}</p>` : ""}<div class="grid">${s.fields
          .map((f) => fieldHTML(byId[f.id]))
          .join("")}</div></section>`)
        .join("")}
<p class="trap" aria-hidden="true"><label>Leave this empty <input name="_gotcha" tabindex="-1" autocomplete="off"></label></p>
<div class="problems" tabindex="-1" hidden></div>
<div class="sendbar"><button type="submit" class="button">${esc(def.submit)}</button><span class="left" role="status"></span></div>
</div></div>`;
      form.querySelectorAll("[data-f]").forEach((n) => { const f = byId[n.dataset.f]; if (f.opts) f._last = JSON.stringify(optsOf(f)); });
    };

    /* ---------- Checking ---------- */

    const empty = (f) => {
      const x = v[f.id];
      if (f.type === "file") return !cv[f.id];
      if (f.type === "rows") return !(x || []).some((r) => f.cols.some((c) => (r[c.id] || "").trim()));
      if (f.type === "checks") return f.all ? optsOf(f).some((o) => !(x || []).includes(o[0])) : !(x || []).length;
      return !String(x == null ? "" : x).trim();
    };

    const okUrl = (s) => { try { const u = new URL(s); return /^https?:$/.test(u.protocol) && u.hostname.includes("."); } catch (e) { return false; } };

    const problem = (f) => {
      if (f.type === "html" || !visible(f)) return "";
      const x = v[f.id];
      if (empty(f)) {
        if (f.optional) return "";
        if (f.miss) return f.miss;
        return { radio: "Choose one", select: "Choose one", checks: "Choose at least one", rows: "Add at least one", date: "Choose a date", number: "Enter a number" }[f.type] || "Fill this in";
      }
      if (f.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x.trim())) return "Enter a full email address, like name@example.com";
      if (f.type === "number" && (!/^\d+$/.test(String(x)) || +x < f.min || +x > f.max)) return `Enter a whole number from ${f.min} to ${f.max}`;
      if (f.type === "date" && x < localDate()) return "Choose today or a later date";
      if (f.words && wordCount(x) > f.words) return `Shorten this to ${f.words} words`;
      if (f.max && f.type !== "number" && x.length > f.max) return `Shorten this to ${f.max} characters`;
      if (f.type === "checks" && x.includes("other") && !(v[f.id + "_other"] || "").trim()) return "Say what “Other” is";
      if (f.type === "rows") {
        for (const r of x) {
          if (!f.cols.some((c) => (r[c.id] || "").trim())) continue;
          for (const c of f.cols) {
            const s = (r[c.id] || "").trim();
            if (c.need && !s) return `Each row needs a ${c.label.toLowerCase()}`;
            if (c.url && !okUrl(s)) return `Check this link: ${s}`;
          }
        }
      }
      if (f.type === "file") {
        const file = cv[f.id];
        if (!/\.pdf$/i.test(file.name)) return "Choose a PDF";
        if (file.size > settings.maxFileMB * 1048576) return `Choose a file under ${settings.maxFileMB} MB`;
      }
      return f.check ? f.check(v) : "";
    };

    const show = (f, text) => {
      const e = el(f.id + "-e");
      if (!e) return;
      e.textContent = text;
      e.hidden = !text;
      const box = form.querySelector(`[data-f="${f.id}"]`);
      box.classList.toggle("bad", !!text);
      const input = el(f.id);
      if (input) input.setAttribute("aria-invalid", !!text);
    };

    /* ---------- Keeping the page in step with the answers ---------- */

    const refresh = () => {
      fields.forEach((f) => {
        const box = form.querySelector(`[data-f="${f.id}"]`);
        const on = visible(f);
        box.hidden = !on;
        if (f.type === "html") {
          const h = on ? f.html(v) : "";
          if (f._h !== h) { box.innerHTML = h; f._h = h; }
          return;
        }
        if (typeof f.opts === "function") {
          const o = optsOf(f), now = JSON.stringify(o);
          if (now !== f._last) {
            const ids = o.map((x) => x[0]);
            if (Array.isArray(v[f.id])) v[f.id] = v[f.id].filter((x) => ids.includes(x));
            else if (!ids.includes(v[f.id])) v[f.id] = ids.includes(f.fallback) ? f.fallback : "";
            box.querySelector(".ctl").innerHTML = control(f);
            f._last = now;
          }
        }
        const other = el(f.id + "-otherbox");
        if (other) other.hidden = !(v[f.id] || []).includes("other");
        const n = el(f.id + "-n");
        if (n) {
          const used = f.words ? wordCount(v[f.id]) : String(v[f.id] || "").length;
          const limit = f.words || f.max;
          n.textContent = `${used} of ${limit} ${f.words ? "words" : "characters"}`;
          n.classList.toggle("over", used > limit);
        }
        if (f.type === "rows") el(f.id + "-add").hidden = (v[f.id] || []).length >= f.limit;
      });

      let left = 0;
      def.sections.forEach((s) => {
        const mine = s.fields.map((f) => byId[f.id]).filter((f) => f.type !== "html" && visible(f));
        const todo = mine.filter((f) => problem(f)).length;
        left += todo;
        const tag = form.querySelector(`[data-status="${s.id}"]`);
        tag.textContent = todo ? `${todo} to go` : s.optional ? (mine.some((f) => !empty(f)) ? "Started" : "Optional") : "Done";
        tag.parentElement.classList.toggle("done", !todo && !s.optional);
      });
      form.querySelector(".left").textContent = left ? `${left} ${left === 1 ? "answer" : "answers"} still needed` : "Ready to send";
    };

    const start = () => { fields.forEach((f) => { f._h = f._last = undefined; }); draw(); refresh(); };

    /* ---------- Events ---------- */

    form.addEventListener("input", (e) => {
      const t = e.target, k = t.dataset.k;
      if (!k) return;
      const f = byId[k] || byId[k.replace(/_other$/, "")];
      if (t.type === "file") cv[k] = t.files[0] || null;
      else if (t.type === "checkbox") {
        let list = (v[k] || []).filter((x) => x !== t.value);
        if (t.checked) {
          const only = f.only || [];
          list = only.includes(t.value) ? [t.value] : [...list.filter((x) => !only.includes(x)), t.value];
        }
        const order = optsOf(f).map((o) => o[0]);
        v[k] = list.sort((a, b) => order.indexOf(a) - order.indexOf(b));
        form.querySelectorAll(`input[name="${uid(k)}"]`).forEach((b) => { b.checked = v[k].includes(b.value); });
      } else if (t.dataset.c) {
        const i = +t.closest(".row").dataset.i;
        v[k][i] = { ...v[k][i], [t.dataset.c]: t.value };
      } else v[k] = t.value;
      save();
      refresh();
      if (!el(f.id + "-e").hidden) show(f, problem(f));
    });

    form.addEventListener("focusout", (e) => {
      const t = e.target, k = t.dataset.k;
      if (!k) return;
      if (t.type === "url" && t.value.trim() && !/^[a-z][a-z0-9+.-]*:/i.test(t.value.trim())) {
        t.value = "https://" + t.value.trim();
        t.dispatchEvent(new Event("input", { bubbles: true }));
      }
      const f = byId[k];
      // Speak up about a wrong answer straight away, but not about one still to come.
      if (f && !empty(f) && !["checks", "radio", "rows"].includes(f.type)) show(f, problem(f));
    });
    form.addEventListener("change", (e) => { const f = byId[e.target.dataset.k]; if (f && f.type === "file") show(f, problem(f)); });

    const redrawRows = (f) => {
      form.querySelector(`[data-f="${f.id}"] .rows`).innerHTML = v[f.id].map((r, i) => row(f, r, i)).join("");
      save();
      refresh();
    };

    form.addEventListener("click", (e) => {
      const b = e.target.closest("button,a");
      if (!b) return;
      if (b.dataset.add) {
        const f = byId[b.dataset.add];
        v[f.id] = [...(v[f.id] || []), {}];
        redrawRows(f);
        el(`${f.id}-${v[f.id].length - 1}-${f.cols[0].id}`).focus();
      } else if (b.dataset.remove) {
        const f = byId[b.dataset.remove];
        v[f.id] = v[f.id].filter((_, i) => i !== +b.closest(".row").dataset.i);
        redrawRows(f);
        show(f, "");
        el(f.id + "-add").focus();
      } else if ("clear" in b.dataset) {
        if (b.dataset.clear !== "sure") {
          b.dataset.clear = "sure";
          b.textContent = "Clear everything? Press again to confirm";
          setTimeout(() => { if (b.isConnected) { b.dataset.clear = ""; b.textContent = "Clear answers"; } }, 5000);
          return;
        }
        forget(); cv = {}; load(); start();
      } else if (b.dataset.jump || b.dataset.goto) {
        e.preventDefault();
        const target = b.dataset.jump ? el("s-" + b.dataset.jump) : form.querySelector(`[data-f="${b.dataset.goto}"]`);
        target.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
        (b.dataset.jump ? target : target.querySelector("input,select,textarea,button")).focus({ preventScroll: true });
      }
    });

    /* ---------- Sending ---------- */

    const record = () => {
      const out = {};
      fields.forEach((f) => {
        if (f.type === "html" || f.type === "file" || !visible(f) || empty(f)) return;
        let x = v[f.id];
        if (f.type === "rows") x = x.filter((r) => f.cols.some((c) => (r[c.id] || "").trim()));
        else if (f.type === "number") x = +x;
        else if (typeof x === "string") x = x.trim();
        out[f.id] = x;
        if (f.type === "checks" && x.includes("other")) out[f.id + "_other"] = v[f.id + "_other"].trim();
      });
      const files = Object.entries(cv).filter(([, file]) => file);
      return { form: name, answers: out, ...(files.length ? { files: Object.fromEntries(files.map(([k, file]) => [k, file.name])) } : {}), ...(name === "propose" ? { project: out.show_project === "all" ? toProject(out) : null } : {}) };
    };

    const flat = (x) => (Array.isArray(x) ? x.map((r) => (typeof r === "object" ? Object.values(r).filter(Boolean).join(" – ") : r)).join("; ") : String(x));

    const finish = (title, text, extra = "") => {
      form.innerHTML = `<div class="result" tabindex="-1"><h2>${title}</h2><p>${text}</p>${extra}</div>`;
      const r = form.querySelector(".result");
      r.focus({ preventScroll: true });
      r.scrollIntoView({ block: "center" });
    };

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const bad = fields.map((f) => [f, problem(f)]).filter(([f, p]) => { if (f.type !== "html") show(f, p); return p; });
      const box = form.querySelector(".problems");
      box.hidden = !bad.length;
      if (bad.length) {
        box.innerHTML = `<h3>${bad.length === 1 ? "One answer needs" : bad.length + " answers need"} another look</h3><ul>${bad.map(([f, p]) => `<li><a href="#" data-goto="${f.id}">${esc(f.label)}</a>: ${esc(p)}</li>`).join("")}</ul>`;
        box.focus();
        return;
      }
      const data = record();
      // TODO: once Supabase is connected, this branch is only used for testing.
      if (!settings.endpoint) {
        finish(
          "This form is in beta, so nothing was sent",
          "Your answers passed all the checks. They’re still saved in this browser.",
          `<details class="eg"><summary>What would be sent</summary><pre></pre></details><p><button type="button" class="button" data-back>Back to the form</button></p>`
        );
        form.querySelector("pre").textContent = JSON.stringify(data, null, 2);
        form.querySelector("[data-back]").addEventListener("click", () => { cv = {}; start(); form.scrollIntoView(); });
        return;
      }
      const body = new FormData();
      Object.entries(data.answers).forEach(([k, x]) => body.append(k, flat(x)));
      body.append("form", name);
      body.append("record", JSON.stringify(data));
      body.append("_gotcha", form.querySelector('[name="_gotcha"]').value);
      Object.entries(cv).forEach(([k, file]) => file && body.append(k, file, file.name));
      const button = form.querySelector('[type="submit"]');
      button.disabled = true;
      button.textContent = "Sending…";
      try {
        const res = await fetch(settings.endpoint, { method: "POST", body, headers: { Accept: "application/json" } });
        if (!res.ok) throw new Error(res.status);
        forget();
        finish(esc(def.done), esc(def.doneText));
      } catch (err) {
        button.disabled = false;
        button.textContent = def.submit;
        box.hidden = false;
        box.innerHTML = `<h3>We couldn’t send your answers</h3><p>They’re still saved in this browser. Check your connection and try again${settings.contact ? `, or write to ${esc(settings.contact)}` : ""}.</p>`;
        box.focus();
      }
    });

    load();
    start();
    form.lemma = { fill: (x) => { v = { ...defaults(), ...x }; save(); start(); } };
  };

  document.querySelectorAll("[data-beta]").forEach((n) => { n.hidden = !!settings.endpoint; });
  document.querySelectorAll("form[data-form]").forEach(mount);
})();
