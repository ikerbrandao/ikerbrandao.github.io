/* ==========================================================================
   common.js — comportamento compartilhado por todas as páginas
   (título animado, relógio do HUD, modal About, menu, chuva ASCII, tilt,
   efeito de "decodificar" texto)
   ========================================================================== */

(() => {
  "use strict";

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- título da aba digitando ---------- */
  function animateTitle(text) {
    let i = 0;
    const tick = () => {
      i = (i % text.length) + 1;
      document.title = text.slice(0, i) + (i < text.length ? "_" : "");
      setTimeout(tick, i === text.length ? 1800 : text[i - 1] === " " ? 260 : 180);
    };
    tick();
  }

  /* ---------- relógio do HUD ---------- */
  function startClock() {
    const el = $("[data-clock]");
    if (!el) return;
    const pad = (n) => String(n).padStart(2, "0");
    const tick = () => {
      const d = new Date();
      el.innerHTML = `SYS <b>${pad(d.getHours())}<span class="blink">:</span>${pad(d.getMinutes())}<span class="blink">:</span>${pad(d.getSeconds())}</b> // NODE_${pad(d.getDate())}${pad(d.getMonth() + 1)}`;
    };
    tick();
    setInterval(tick, 1000);
  }

  /* ---------- texto que se "decodifica" ---------- */
  const SCRAMBLE = "!<>-_\\/[]{}=+*^?#01";
  function scramble(el, finalText, duration = 900) {
    if (!el) return Promise.resolve();
    if (reduceMotion) { el.textContent = finalText; return Promise.resolve(); }
    const chars = [...finalText];
    const start = performance.now();
    return new Promise((resolve) => {
      const frame = (now) => {
        const p = Math.min(1, (now - start) / duration);
        el.textContent = chars
          .map((c, i) => (c === " " || i / chars.length < p ? c : SCRAMBLE[(Math.random() * SCRAMBLE.length) | 0]))
          .join("");
        if (p < 1) requestAnimationFrame(frame);
        else { el.textContent = finalText; resolve(); }
      };
      requestAnimationFrame(frame);
    });
  }

  /* ---------- modal About (créditos e licença da BoxCodes) ---------- */
  const ABOUT_HTML = `
    <div class="panel" role="dialog" aria-modal="true" aria-labelledby="about-title">
      <div class="panel__bar">
        <span><b id="about-title">ABOUT.txt</b> — boxcodes/license</span>
        <button class="x-btn" data-close aria-label="Fechar"><i data-icon="x"></i></button>
      </div>
      <div class="panel__body">
        <p><strong>BoxCodes</strong> é uma marca fictícia desenvolvida para o site de biografia, criado por Felipe Schmitz. Este site é de uso livre e gratuito, sob as seguintes condições e licenças:</p>
        <ul>
          <li><strong>Crédito e uso obrigatório de logo e nome da BoxCodes:</strong> o logo e o nome <strong>"BoxCodes"</strong> devem ser visivelmente atribuídos à marca quando usados em qualquer conteúdo gerado ou exibido publicamente.</li>
          <li><strong>Crédito ao criador:</strong> sempre que o site ou qualquer conteúdo relacionado for utilizado, o criador Felipe Schmitz deve ser creditado claramente, com a menção ao seu nome ou perfil, conforme a legislação de direitos autorais.</li>
          <li><strong>Proibição de cópia de Badges:</strong> badges e ícones relacionados à BoxCodes são de propriedade exclusiva da marca e não devem ser copiados, alterados ou redistribuídos sem a devida autorização.</li>
          <li><strong>Licença de uso livre:</strong> o conteúdo pode ser acessado, visualizado e compartilhado sem custos, desde que as condições acima sejam atendidas. Leia e concorde: <a href="LICENSE.md" target="_blank" rel="noopener">ver licença CC BY-NC-SA</a> · <a href="LICENSE.md" download="LICENSE.md">baixar licença</a>. Qualquer uso comercial requer autorização prévia por escrito.</li>
          <li><strong>Distribuição e Modificação:</strong> permitidas, desde que as alterações não infrinjam as condições mencionadas e que a origem do conteúdo seja claramente identificada.</li>
          <li><strong>Responsabilidade do usuário:</strong> o usuário é responsável por garantir que o conteúdo seja utilizado de maneira ética e legal, respeitando as leis locais de propriedade intelectual e direitos autorais.</li>
        </ul>
        <p>Esta é a versão do <strong>Reki!</strong>, adaptada do <a href="https://github.com/BoxxCodes/Nohxx.Bio" target="_blank" rel="noopener">Nohxx.Bio</a> (BoxCodes). Fundo: o mesmo do perfil Steam do Reki!.</p>
        <p>Animações ASCII feitas com <a href="https://www.ascii-magic.com/ascii" target="_blank" rel="noopener">ascii-magic-art</a> (MIT). Ícones animados de <a href="https://lucide-animated.com/" target="_blank" rel="noopener">lucide-animated</a> (MIT).</p>
      </div>
    </div>`;

  function setupAbout() {
    const triggers = $$("[data-about]");
    if (!triggers.length) return;
    const modal = document.createElement("div");
    modal.className = "modal";
    modal.id = "about";
    modal.innerHTML = ABOUT_HTML;
    document.body.append(modal);
    window.Icons?.hydrate(modal);

    const open = () => { modal.classList.add("is-open"); $(".panel__body", modal).scrollTop = 0; $("[data-close]", modal).focus(); };
    const close = () => modal.classList.remove("is-open");
    triggers.forEach((t) => t.addEventListener("click", open));
    modal.addEventListener("click", (e) => { if (e.target === modal || e.target.closest("[data-close]")) close(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  }

  /* ---------- menu lateral (só existe na index) ---------- */
  function setupMenu() {
    const menu = $("#menu");
    if (!menu) return;
    const shade = $("#menu-shade");
    const set = (open) => {
      menu.classList.toggle("is-open", open);
      shade?.classList.toggle("is-open", open);
      menu.setAttribute("aria-hidden", String(!open));
      $$("[data-menu]").forEach((b) => b.setAttribute("aria-expanded", String(open)));
    };
    $$("[data-menu]").forEach((b) => b.addEventListener("click", () => set(!menu.classList.contains("is-open"))));
    shade?.addEventListener("click", () => set(false));
    // Esc só FECHA o menu (antes ele abria o menu se estivesse fechado)
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") set(false); });
  }

  /* ---------- chuva ASCII de fundo (via ascii-magic-art) ---------- */
  function setupRain() {
    const host = $(".bg .rain");
    if (!host) return;
    // o ponteiro empurra as gotas (posição em 0..1 do host; a peça suaviza o movimento)
    const state = { mx: 0.5, my: 0.5, active: 0 };
    if (!reduceMotion) {
      let idle = 0;
      window.addEventListener("pointermove", (e) => {
        const r = host.getBoundingClientRect();
        if (!r.width || !r.height) return;
        state.mx = (e.clientX - r.left) / r.width;
        state.my = (e.clientY - r.top) / r.height;
        state.active = 1;
        // no toque, o desvio some sozinho pouco depois de soltar o dedo
        clearTimeout(idle);
        if (e.pointerType !== "mouse") idle = setTimeout(() => (state.active = 0), 900);
      }, { passive: true });
      document.documentElement.addEventListener("mouseleave", () => (state.active = 0));
      window.addEventListener("blur", () => (state.active = 0));
    }
    const go = () => window.asciiFX.mount(host, "greyRain", { px: 15, state });
    if (window.asciiFX) go();
    else window.addEventListener("asciifx:ready", go, { once: true });
  }

  /* ---------- parallax 3D suave nos painéis [data-tilt] ----------
     O mouse é lido na janela inteira (sem "pulo" ao entrar/sair do painel) e a
     rotação persegue o alvo com interpolação a cada frame, como uma mola leve. */
  function setupTilt() {
    if (reduceMotion || matchMedia("(hover: none)").matches) return;
    const items = $$("[data-tilt]").map((el) => ({
      el, max: parseFloat(el.dataset.tilt) || 4,
      tx: 0, ty: 0, x: 0, y: 0,
    }));
    if (!items.length) return;

    let raf = 0;
    const SMOOTH = 0.075; // quanto menor, mais suave
    const tick = () => {
      let moving = false;
      for (const it of items) {
        it.x += (it.tx - it.x) * SMOOTH;
        it.y += (it.ty - it.y) * SMOOTH;
        if (Math.abs(it.tx - it.x) > 0.001 || Math.abs(it.ty - it.y) > 0.001) moving = true;
        it.el.style.transform =
          `perspective(1600px) rotateX(${(-it.y * it.max).toFixed(3)}deg) rotateY(${(it.x * it.max).toFixed(3)}deg)` +
          ` translate3d(${(it.x * 4).toFixed(2)}px, ${(it.y * 4).toFixed(2)}px, 0)`;
      }
      raf = moving ? requestAnimationFrame(tick) : 0;
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };

    window.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      for (const it of items) {
        const r = it.el.getBoundingClientRect();
        // posição relativa ao centro do painel, limitada a -1..1 e com curva suave
        const nx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2)));
        const ny = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2)));
        it.tx = Math.sin((nx * Math.PI) / 2);
        it.ty = Math.sin((ny * Math.PI) / 2);
      }
      kick();
    }, { passive: true });
    document.documentElement.addEventListener("mouseleave", () => { items.forEach((it) => (it.tx = it.ty = 0)); kick(); });
  }

  /* ---------- ano do rodapé ---------- */
  function setupYear() {
    $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
  }

  /* ---------- aberta dentro da camada da index (música continua tocando lá) ---------- */
  let embedded = false;
  try { embedded = window.parent !== window && window.parent.location.origin === location.origin && /[?&]embed=1/.test(location.search); } catch {}
  if (embedded) document.documentElement.classList.add("is-embedded");

  function setupEmbedded() {
    if (!embedded) return;
    const tell = (nx) => window.parent.postMessage({ nx }, location.origin);
    document.addEventListener("click", (e) => {
      const a = e.target.closest('a[href="index.html"]');
      if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      tell("home");
    });
    document.addEventListener("keydown", (e) => {
      if (e.target.closest?.("input, textarea, button, a, [contenteditable]") || document.querySelector(".modal.is-open")) return;
      if (e.code === "Space") { e.preventDefault(); tell("toggle-audio"); }
    });
  }

  window.Nohxx = { scramble, $, $$, reduceMotion, embedded };

  document.addEventListener("DOMContentLoaded", () => {
    animateTitle(document.body.dataset.title || "R e k i !");
    startClock();
    setupAbout();
    setupMenu();
    setupRain();
    setupTilt();
    setupYear();
    setupEmbedded();
  });
})();
