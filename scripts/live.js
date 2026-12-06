/*
 * live.js — liga as páginas aos dados (data/*.json):
 *   index   -> contador de visitas (se houver um ligado)
 *   configs -> renderiza as specs  ([data-render="specs"])
 *   storage -> renderiza o storage ([data-render="storage"])
 */
import { loadSite, bumpViews, readViews } from "./firebase.js";
import { isFs, fetchFile, downloadFs, resolveUrl } from "./files.js";

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
/** Só deixa passar http(s) e caminhos relativos (nada de javascript:, data: etc.). */
const safeUrl = (u) => {
  u = String(u ?? "").trim();
  if (!u) return "";
  if (u.startsWith("fs:")) return /^fs:[a-z0-9]+$/.test(u) ? u : "";
  if (/^https?:\/\//i.test(u)) return u;
  if (/^[a-z][a-z0-9+.-]*:/i.test(u) || u.startsWith("//")) return "";
  return u;
};
const isExternal = (u) => /^https?:\/\//i.test(u);
const icon = (name, cls = "") => window.Icons?.svg(name, cls) || "";

export function compact(n) {
  for (const [v, u] of [[1e9, "B"], [1e6, "M"], [1e3, "K"]]) if (n >= v) return (Math.floor((n / v) * 10) / 10).toString().replace(/\.0$/, "") + u;
  return String(n);
}

/* ---------------- specs ---------------- */
export function renderSpecs(data) {
  return (data.sections || []).map((s) => `
    <section class="panel spec ${s.wide ? "spec--wide" : ""}">
      <div class="panel__bar"><span><b>${esc(s.title)}</b>${esc(s.tag)}</span><span>${esc(s.meta)}</span></div>
      <div class="panel__body">
        <dl class="kv ${s.wide ? "kv--cols" : ""}">
          ${(s.items || []).map((it) => `<div><dt>${esc(it.k)}</dt><dd>${esc(it.v)}</dd></div>`).join("")}
        </dl>
      </div>
    </section>`).join("");
}

/* ---------------- storage ---------------- */
const FILE_ICONS = { file: "assets/svg/others/file.svg", zip: "assets/svg/others/zip.svg", exe: "assets/svg/others/exe.svg" };

export function renderStorage(data) {
  return (data.sections || []).map((s) => {
    const files = s.files || [];
    return `
    <section class="panel">
      <div class="panel__bar"><span><b>${esc(s.title)}</b>${esc(s.tag)}</span><span>${files.length} ${files.length === 1 ? "item" : "itens"}</span></div>
      <div class="panel__body files">
        ${files.map((f) => {
          const dl = safeUrl(f.download), link = safeUrl(f.link);
          const dlAttrs = dl ? (f.filename ? `download="${esc(f.filename)}"` : isExternal(dl) ? `target="_blank" rel="noopener"` : "download") : "";
          return `
          <article class="file">
            <img class="file__icon" src="${FILE_ICONS[f.icon] || FILE_ICONS.file}" alt="">
            <div class="file__info"><h3>${esc(f.name)}</h3><p>${esc(f.desc)}</p></div>
            <div class="file__actions">
              ${dl ? (isFs(dl) ? `<button class="btn ih" type="button" data-fsdl="${esc(dl)}" data-name="${esc(f.filename || f.name)}">${icon("download")}<span>Download</span></button>` : `<a class="btn ih" href="${esc(dl)}" ${dlAttrs}>${icon("download")}<span>Download</span></a>`) : ""}
              ${link ? linkButton(f, link, dl) : ""}
            </div>
          </article>`;
        }).join("")}
      </div>
    </section>`;
  }).join("");
}

/* botão secundário: arquivos locais e vídeos do YouTube abrem no popup; o resto em nova aba */
function linkButton(f, link, dl) {
  const label = esc(f.linkLabel || "View");
  if (!isExternal(link) || youtubeId(link)) {
    return `<button class="btn ih" type="button" data-view="${esc(link)}" data-title="${esc(f.name)}" data-dl="${esc(dl)}" data-dlname="${esc(f.filename || "")}">${icon(youtubeId(link) ? "play" : "eye")}<span>${label}</span></button>`;
  }
  return `<a class="btn ih" href="${esc(link)}" target="_blank" rel="noopener">${icon("external-link")}<span>${label}</span></a>`;
}

function youtubeId(u) {
  const m = String(u).match(/(?:youtube\.com\/watch\?[^#]*v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{11})/);
  return m ? m[1] : null;
}

/* ---------------- popup de visualização ---------------- */
let viewer;
function openViewer({ url, title, dl, dlname }) {
  if (!viewer) {
    viewer = document.createElement("div");
    viewer.className = "modal viewer";
    viewer.innerHTML = `
      <div class="panel viewer__win" role="dialog" aria-modal="true" aria-labelledby="viewer-title">
        <div class="panel__bar">
          <span class="viewer__name"><b id="viewer-title"></b> <span class="viewer__meta"></span></span>
          <span class="viewer__tools">
            <button class="btn btn--icon ih" type="button" data-copy aria-label="Copiar" data-tip="copiar">${icon("copy")}</button>
            <a class="btn btn--icon ih" data-get aria-label="Baixar" data-tip="baixar">${icon("download")}</a>
            <button class="x-btn" type="button" data-close aria-label="Fechar">${icon("x")}</button>
          </span>
        </div>
        <div class="viewer__body"></div>
      </div>`;
    document.body.append(viewer);
    viewer.addEventListener("click", (e) => {
      if (e.target === viewer || e.target.closest("[data-close]")) closeViewer();
      if (e.target.closest("[data-copy]")) {
        const code = viewer.querySelector("code");
        if (code) navigator.clipboard?.writeText(code.textContent).then(() => {
          const b = viewer.querySelector("[data-copy]"); b.dataset.tip = "copiado!"; setTimeout(() => (b.dataset.tip = "copiar"), 1400);
        });
      }
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeViewer(); });
  }
  const body = viewer.querySelector(".viewer__body");
  const get = viewer.querySelector("[data-get]");
  const yt = youtubeId(url);
  viewer.querySelector("#viewer-title").textContent = title;
  const shortName = isFs(url) ? title : url.split("/").pop();
  viewer.querySelector(".viewer__meta").textContent = yt ? "// vídeo" : "// " + shortName;
  viewer.querySelector("[data-copy]").hidden = !!yt;
  get.hidden = !dl;
  get.removeAttribute("data-fsdl");
  if (dl && isFs(dl)) { get.removeAttribute("href"); get.dataset.fsdl = dl; get.dataset.name = dlname || title; }
  else if (dl) { get.href = dl; dlname ? get.setAttribute("download", dlname) : get.removeAttribute("download"); }
  viewer.classList.toggle("viewer--video", !!yt);

  if (yt) {
    const start = (String(url).match(/[?&]t=(\d+)/) || [])[1];
    body.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${yt}?autoplay=1${start ? "&start=" + start : ""}" title="${esc(title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
  } else {
    body.innerHTML = `<p class="loading">&gt; abrindo ${esc(shortName)}<span class="caret">_</span></p>`;
    const load = isFs(url) ? fetchFile(url).then(({ blob }) => blob.text()) : fetch(url).then((r) => (r.ok ? r.text() : Promise.reject(new Error(r.status))));
    load.then((text) => {
      text = text.replace(/\r\n/g, "\n");
      const lines = text.split("\n");
      viewer.querySelector(".viewer__meta").textContent = `// ${shortName} · ${lines.length} linhas`;
      body.innerHTML = `<pre class="viewer__code"><span class="viewer__ln" aria-hidden="true">${lines.map((_, i) => i + 1).join("\n")}</span><code>${esc(text)}</code></pre>`;
    }).catch(() => {
      body.innerHTML = `<p class="loading">&gt; não foi possível abrir este arquivo. <a href="${esc(url)}" target="_blank" rel="noopener">abrir em nova aba</a></p>`;
    });
  }
  viewer.classList.add("is-open");
  document.documentElement.style.overflow = "hidden";
  viewer.querySelector("[data-close]").focus();
}

function closeViewer() {
  if (!viewer?.classList.contains("is-open")) return;
  viewer.classList.remove("is-open");
  document.documentElement.style.overflow = "";
  setTimeout(() => { if (!viewer.classList.contains("is-open")) viewer.querySelector(".viewer__body").innerHTML = ""; }, 260);
}

/* download de arquivos enviados (fs:) */
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-fsdl]");
  if (!b || b.classList.contains("is-busy")) return;
  e.preventDefault();
  const label = b.querySelector("span");
  const old = label?.textContent;
  b.classList.add("is-busy");
  if (label) label.textContent = "baixando…";
  try { await downloadFs(b.dataset.fsdl, b.dataset.name); }
  catch { if (label) label.textContent = "erro"; await new Promise((r) => setTimeout(r, 1500)); }
  b.classList.remove("is-busy");
  if (label) label.textContent = old;
});

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-view]");
  if (!b) return;
  e.preventDefault();
  openViewer({ url: b.dataset.view, title: b.dataset.title, dl: b.dataset.dl, dlname: b.dataset.dlname });
});

async function mountSite(name, render) {
  const host = $(`[data-render="${name}"]`);
  if (!host) return;
  const data = await loadSite(name);
  host.innerHTML = render(data);
  host.setAttribute("aria-busy", "false");
  host.dataset.source = data.source;
  return data;
}

/* ---------------- views ----------------
   Só aparece se houver um contador ligado (veja scripts/firebase.js). */
function setupViews() {
  const el = $("#views");
  if (!el) return;
  const show = (n) => { el.textContent = compact(n); $("#views-wrap")?.removeAttribute("hidden"); };
  readViews().then(show).catch(() => {});
  window.addEventListener("reki:revealed", () => bumpViews().then(show).catch(() => {}), { once: true });
}

setupViews();
// página restaurada do cache do "voltar" do navegador: busca os dados de novo
if (document.querySelector("[data-render]")) {
  window.addEventListener("pageshow", (e) => { if (e.persisted) location.reload(); });
}

mountSite("specs", renderSpecs);
