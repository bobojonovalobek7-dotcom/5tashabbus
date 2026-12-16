/**
 * Dekan kabineti: dekan o'z fakulteti ishlarini kiritadi, markaz tasdiqlagach ball qo'shiladi.
 * Maydonlar serverdan (api/dean/me → types) olinadi. Huquqlarni server tekshiradi.
 */
(function () {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const dmy = (d) => (d || "").split("-").reverse().join(".");
  const fmt = (n) => Number(n || 0).toLocaleString("ru-RU");
  const STATUS = {
    pending: ["fa-regular fa-clock", "Kutilmoqda"], approved: ["fa-solid fa-check", "Tasdiqlandi"], rejected: ["fa-solid fa-rotate-left", "Qaytarildi"]
  };
  let data = null, tab = "club", editing = null, clubId = "";

  async function api(method, path, body) {
    const res = await fetch("api/dean/" + path, {
      method, credentials: "same-origin", cache: "no-store",
      headers: body ? { "Content-Type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined
    });
    let d = null;
    try { d = await res.json(); } catch (e) { /* bo'sh javob */ }
    if (!res.ok) {
      if (res.status === 401 && path !== "login") { closeModals(); show("login-view"); }
      const err = new Error((d && d.error) || `Xato: ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return d;
  }

  function show(id) { ["login-view", "offline-view", "app"].forEach((x) => { $("#" + x).hidden = x !== id; }); }
  let timer;
  function toast(msg) {
    const t = $("#toast");
    t.innerHTML = `<i class="fa-solid fa-circle-check"></i><span>${esc(msg)}</span>`;
    t.classList.add("show");
    clearTimeout(timer);
    timer = setTimeout(() => t.classList.remove("show"), 3500);
  }
  function openModal(id) { $(id).classList.add("open"); document.body.style.overflow = "hidden"; }
  function closeModals() { $$(".modal.open").forEach((m) => m.classList.remove("open")); document.body.style.overflow = ""; }

  async function load() {
    data = await api("GET", "me");
    show("app");
    render();
  }

  /* ---------- Ko'rinish ---------- */
  const entriesOf = (t) => data.entries.filter((e) => e.type === t);
  // Tasdiqlangan to'garak arizasi ro'yxatda to'garakning o'zi bo'lib chiqadi
  const openEntries = (t) => entriesOf(t).filter((e) => t !== "club" || e.status !== "approved");

  function render() {
    const f = data.faculty;
    $("#fac-name").textContent = f.name;
    $("#fac-link").href = "fakultet.html?id=" + encodeURIComponent(f.id);
    $("#score").innerHTML = `
      <div class="score-main"><b>${fmt(f.points)}</b><span>umumiy ball</span><p>${f.points ? `${data.total} fakultet ichida ${f.rank}-o'rin` : "Hali ball yo'q"}</p></div>
      <div class="parts">${f.parts.map((p) => `<div class="part"><b>${fmt(p.points)} ball</b><span>${esc(p.label)}: ${fmt(p.n)}</span></div>`).join("")}</div>`;
    $("#tabs").innerHTML = Object.entries(data.types).map(([k, t]) => {
      const n = k === "club" ? data.clubs.length + openEntries("club").length : entriesOf(k).length;
      return `<button type="button" class="chip${k === tab ? " active" : ""}" data-tab="${k}" aria-pressed="${k === tab}">${esc(t.label)} <span class="count">${n}</span></button>`;
    }).join("");
    $("#add span").textContent = `${data.types[tab].one} qo'shish`;
    $("#rows").innerHTML = rowsHtml();
  }

  function entryRow(e) {
    const [ic, label] = STATUS[e.status];
    const opt = (key) => { const f = data.types[e.type].fields.find((x) => x.key === key); const o = f && f.options && f.options.find((x) => String(x.value) === String(e[key])); return o ? o.label : ""; };
    const sub = {
      club: () => [opt("initiativeId"), `${e.students} a'zo`, e.clubId ? "mavjud to'garakni yangilash" : "yangi to'garak"],
      science: () => [e.work, dmy(e.date), e.people.join(", ")],
      contest: () => [e.place, opt("level"), dmy(e.date), e.people.join(", ")],
      event: () => [dmy(e.date), e.where, e.count ? `${e.count} qatnashchi` : ""]
    }[e.type]().filter(Boolean).join(" · ");
    return `<div class="card erow"><div><strong>${esc(e.title)}</strong><small>${esc(sub)}</small>
        ${e.status === "rejected" ? `<p class="why"><b>Markaz izohi:</b> ${esc(e.note)}</p>` : ""}</div>
      <div class="acts"><span class="st ${e.status}"><i class="${ic}"></i> ${label}</span>
        ${e.status === "approved" ? "" : `<button type="button" class="btn btn-outline btn-sm" data-edit="${esc(e.id)}">${e.status === "rejected" ? "Tuzatish" : "Tahrirlash"}</button>
        <button type="button" class="icon-btn" data-del="${esc(e.id)}" aria-label="O'chirish" title="O'chirish"><i class="fa-solid fa-trash"></i></button>`}</div></div>`;
  }

  function rowsHtml() {
    const list = openEntries(tab);
    if (tab !== "club") {
      return list.map(entryRow).join("") || `<div class="card empty"><i class="fa-regular fa-folder-open"></i>Hali yozuv yo'q. Yuqoridagi tugma bilan birinchisini qo'shing.</div>`;
    }
    const clubs = data.clubs.map((c) => `<div class="card erow"><div><strong>${esc(c.name)}</strong>
        <small>${esc([c.students ? `${c.students} a'zo` : "a'zolar soni kiritilmagan", c.schedule, c.place].filter(Boolean).join(" · "))}</small></div>
        <div class="acts"><button type="button" class="btn btn-outline btn-sm" data-club="${esc(c.id)}">O'zgartirish</button></div></div>`).join("");
    return (list.length ? `<h2>Tekshiruvda</h2>${list.map(entryRow).join("")}` : "") +
      `<h2>Fakultet to'garaklari</h2>` + (clubs || `<div class="card empty"><i class="fa-solid fa-people-group"></i>Fakultetga hali to'garak biriktirilmagan.</div>`);
  }

  /* ---------- Shakl ---------- */
  function fieldHtml(f, item) {
    const id = "f-" + f.key;
    let v = item ? item[f.key] : "";
    const ph = f.placeholder ? ` placeholder="${esc(f.placeholder)}"` : "";
    const hint = f.hint ? `<p class="hint">${esc(f.hint)}</p>` : "";
    const label = `<label for="${id}">${esc(f.label)}${f.required ? " *" : ""}</label>`;
    const wrap = (x) => `<div class="field">${label}${x}${hint}</div>`;
    if (f.type === "lines") {
      v = (v || []).map((x) => (typeof x === "object" ? x.text : x)).join("\n");
      return wrap(`<textarea id="${id}" name="${f.key}" rows="3"${ph}>${esc(v)}</textarea>`);
    }
    if (f.type === "textarea") return wrap(`<textarea id="${id}" name="${f.key}" rows="3" maxlength="${f.limit || 2000}"${ph}>${esc(v)}</textarea>`);
    if (f.type === "select") return wrap(`<select id="${id}" name="${f.key}">${f.options.map((o) => `<option value="${esc(o.value)}"${String(o.value) === String(v) ? " selected" : ""}>${esc(o.label)}</option>`).join("")}</select>`);
    if (f.type === "images") {
      const list = v || [];
      return `<div class="field" data-imgs><label>${esc(f.label)}</label><div class="gal">${list.map(galItem).join("")}
        <label class="gal-add"><i class="fa-solid fa-plus"></i><span>Rasm qo'shish</span><input type="file" accept="image/jpeg,image/png,image/webp" multiple data-images hidden></label></div>
        <input type="hidden" name="${f.key}" value="${esc(list.join("\n"))}">${hint}</div>`;
    }
    if (f.type === "doc") {
      return wrap(`<div class="docf"><input id="${id}" name="${f.key}" type="text" value="${esc(v)}" placeholder="https://... yoki PDF yuklang">
        <label class="btn btn-outline btn-sm"><i class="fa-solid fa-upload"></i> <span>PDF yuklash</span><input type="file" accept="application/pdf,.pdf" data-pdf hidden></label></div>`);
    }
    const type = { int: "number", date: "date", url: "url" }[f.type] || "text";
    return wrap(`<input id="${id}" name="${f.key}" type="${type}"${f.type === "int" ? ' min="0" step="1" inputmode="numeric"' : ""} value="${esc(v ?? "")}"${ph}>`);
  }
  const galItem = (p) => `<span class="gal-item" data-path="${esc(p)}"><img src="${esc(p)}" alt=""><button type="button" data-gal-del aria-label="Rasmni olib tashlash"><i class="fa-solid fa-xmark"></i></button></span>`;
  const syncGallery = (box) => { $("input[type=hidden]", box).value = $$(".gal-item", box).map((x) => x.dataset.path).join("\n"); };

  function formHtml(fields, item) {
    let out = "", half = [];
    const flush = () => { if (half.length) out += half.length === 2 ? `<div class="form-row">${half.join("")}</div>` : half[0]; half = []; };
    fields.forEach((f) => { const h = fieldHtml(f, item); if (f.half) { half.push(h); if (half.length === 2) flush(); } else { flush(); out += h; } });
    flush();
    return out;
  }

  // item — tahrirlanadigan yozuv yoki mavjud to'garak ma'lumoti
  function openEdit(item, entryId) {
    editing = entryId || null;
    clubId = (item && item.clubId) || "";
    const t = data.types[tab];
    $("#edit-title").textContent = item ? `${t.one}: o'zgartirish` : `Yangi: ${t.one.toLowerCase()}`;
    $("#edit-error").textContent = "";
    const pick = tab === "club" && !item && data.freeClubs.length
      ? `<div class="field"><label for="pick-club">To'garak saytda bormi?</label><select id="pick-club"><option value="">Yo'q, yangi to'garak</option>
          ${data.freeClubs.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("")}</select>
          <p class="hint">Bor bo'lsa, ro'yxatdan tanlang: ma'lumotlari o'zi to'ladi va tasdiqlangach fakultetingizga bog'lanadi.</p></div>` : "";
    $("#fields").innerHTML = pick + `<div class="form" id="type-fields">${formHtml(t.fields, item)}</div>`;
    openModal("#edit-modal");
  }

  async function submit(e) {
    e.preventDefault();
    const form = e.target, err = $("#edit-error"), btn = $("button[type=submit]", form);
    err.textContent = "";
    const body = { type: tab, clubId };
    for (const f of data.types[tab].fields) {
      body[f.key] = form.elements[f.key].value;
      if (f.required && !body[f.key].trim()) { err.textContent = `«${f.label}» to'ldirilmagan`; form.elements[f.key].focus(); return; }
    }
    btn.disabled = true;
    try {
      await (editing ? api("PUT", "entries/" + encodeURIComponent(editing), body) : api("POST", "entries", body));
      closeModals();
      await load();
      toast("Markazga yuborildi. Tasdiqlangach ball qo'shiladi.");
    } catch (ex) { err.textContent = ex.message; }
    btn.disabled = false;
  }

  // Telefon kamerasidagi katta rasm brauzerning o'zida 1600px gacha kichraytiriladi
  function prepareImage(file) {
    return new Promise((resolve, reject) => {
      const fail = () => reject(new Error("Rasmni o'qib bo'lmadi. JPG, PNG yoki WEBP tanlang."));
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return fail();
      const url = URL.createObjectURL(file), img = new Image();
      img.onerror = () => { URL.revokeObjectURL(url); fail(); };
      img.onload = () => {
        URL.revokeObjectURL(url);
        const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
        c.width = Math.round(img.naturalWidth * k);
        c.height = Math.round(img.naturalHeight * k);
        const x = c.getContext("2d");
        x.fillStyle = "#fff";
        x.fillRect(0, 0, c.width, c.height);
        x.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", 0.86));
      };
      img.src = url;
    });
  }

  async function onFile(e) {
    const input = e.target.closest("[data-images],[data-pdf]");
    if (!input || !input.files.length) return;
    const files = [...input.files], save = $("#edit-form button[type=submit]"), label = input.closest("label"), text = $("span", label), old = text.textContent;
    $("#edit-error").textContent = "";
    save.disabled = true;
    label.classList.add("busy");
    try {
      if (input.hasAttribute("data-pdf")) {
        if (files[0].size > 40 * 1024 * 1024) throw new Error("PDF 40 MB dan katta");
        text.textContent = "Yuklanmoqda…";
        const r = await fetch("api/dean/upload-pdf", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/pdf" }, body: files[0] });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || `Yuklab bo'lmadi (${r.status})`);
        $("input[type=text]", input.closest(".docf")).value = d.path;
      } else {
        const box = input.closest("[data-imgs]");
        for (let i = 0; i < files.length; i++) {
          text.textContent = `Yuklanmoqda ${i + 1}/${files.length}`;
          const d = await api("POST", "upload", { data: await prepareImage(files[i]) });
          label.insertAdjacentHTML("beforebegin", galItem(d.path));
          syncGallery(box);
        }
      }
    } catch (ex) { $("#edit-error").textContent = ex.message; }
    text.textContent = old;
    label.classList.remove("busy");
    save.disabled = false;
    input.value = "";
  }

  /* ---------- Hodisalar ---------- */
  $("#login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = $("button", e.target);
    $("#login-error").textContent = "";
    btn.disabled = true;
    try {
      await api("POST", "login", { login: $("#login").value.trim(), password: $("#password").value });
      $("#password").value = "";
      await load();
    } catch (ex) { $("#login-error").textContent = ex.message; }
    btn.disabled = false;
  });
  $("#logout").addEventListener("click", async () => { await api("POST", "logout").catch(() => {}); show("login-view"); });
  $("#tabs").addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b) { tab = b.dataset.tab; render(); } });
  $("#add").addEventListener("click", () => openEdit(null));
  $("#rows").addEventListener("click", async (e) => {
    const ed = e.target.closest("[data-edit]"), del = e.target.closest("[data-del]"), cl = e.target.closest("[data-club]");
    if (ed) { const x = data.entries.find((y) => y.id === ed.dataset.edit); openEdit(x, x.id); }
    if (cl) {
      const wait = data.entries.find((y) => y.clubId === cl.dataset.club && y.status !== "approved");
      if (wait) { openEdit(wait, wait.id); return; }  // shu to'garak bo'yicha ochiq ariza bor
      const c = data.clubs.find((y) => y.id === cl.dataset.club);
      openEdit({ ...c, clubId: c.id });
    }
    if (del) {
      const x = data.entries.find((y) => y.id === del.dataset.del);
      if (!confirm(`«${x.title}» o'chirilsinmi?`)) return;
      try { await api("DELETE", "entries/" + encodeURIComponent(x.id)); await load(); toast("O'chirildi"); } catch (ex) { alert(ex.message); }
    }
  });
  $("#fields").addEventListener("change", (e) => {
    if (e.target.id === "pick-club") {
      clubId = e.target.value;
      $("#type-fields").innerHTML = formHtml(data.types.club.fields, data.freeClubs.find((c) => c.id === clubId));
    } else onFile(e);
  });
  $("#fields").addEventListener("click", (e) => {
    const d = e.target.closest("[data-gal-del]");
    if (d) { const box = d.closest("[data-imgs]"); d.closest(".gal-item").remove(); syncGallery(box); }
  });
  $("#edit-form").addEventListener("submit", submit);
  $("#pw-btn").addEventListener("click", () => { $("#pw-form").reset(); $("#pw-error").textContent = ""; openModal("#pw-modal"); });
  $("#pw-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    $("#pw-error").textContent = "";
    try {
      await api("POST", "password", { old: $("#pw-old").value, new: $("#pw-new").value });
      closeModals();
      toast("Parol almashtirildi");
    } catch (ex) { $("#pw-error").textContent = ex.message; }
  });
  // Shakl to'ldirilayotganda fonni bosish uni yopib yubormaydi: faqat × va Esc
  $$(".modal-close").forEach((b) => b.addEventListener("click", closeModals));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModals(); });

  load().catch((e) => { if (e.status !== 401) show("offline-view"); });
})();
