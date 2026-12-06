/* ==========================================================================
   index.js — perfil: status da Steam, tela de revelação com pulso ASCII,
   player de música e botão de copiar o Discord
   ========================================================================== */

(() => {
  "use strict";

  // Nome e avatar são os do Discord (fixos no HTML); da Steam vêm só o status e o "desde".
  const STEAM_FALLBACK = { name: "Rek1!", status: "away", memberSince: "November 1, 2020" };
  const MIN_LOADING_MS = 2600;
  const DEFAULT_VOLUME = 0.35;

  const $ = (s) => document.querySelector(s);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ======================================================================
     Steam: o status vem de data/steam.json, que a GitHub Action
     (.github/workflows/steam-sync.yml) atualiza a cada 5 minutos.
     ====================================================================== */
  function loadSteam() {
    return fetch("data/steam.json", { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
      .then((data) => (data && data.name ? { ...data, ok: true } : Promise.reject(new Error("vazio"))))
      .catch(() => ({ ...STEAM_FALLBACK, ok: false }));
  }

  const STATUS_LABEL = { online: "online", away: "ausente", busy: "ocupado", "in-game": "jogando", offline: "offline" };

  /** Atualiza só o que muda com o tempo (status, nome, selo de sync). */
  function applyStatus(steam) {
    const sync = $("#sync");
    sync.classList.toggle("is-ok", !!steam.ok);
    sync.classList.toggle("is-fail", !steam.ok);
    sync.dataset.tip = steam.ok
      ? `Status da Steam${steam.updated ? " · mudou " + timeAgo(steam.updated) : ""}`
      : "Steam indisponível — usando dados locais";

    const status = STATUS_LABEL[(steam.status || "").toLowerCase()] ? steam.status.toLowerCase() : "offline";
    const link = $("#avatar-link");
    link.dataset.status = status;
    link.dataset.label = STATUS_LABEL[status];
    if (steam.profileUrl) link.href = steam.profileUrl;
    $("#status").textContent = status === "in-game" && steam.game ? `jogando ${steam.game}` : STATUS_LABEL[status];
  }

  function applySteam(steam) {
    applyStatus(steam);
    const year = (steam.memberSince || "").match(/\d{4}/);
    $("#since").textContent = year ? `steam since ${year[0]}` : "steam";
  }

  /* A GitHub Action confere a Steam a cada ~5 min; a página relê o JSON a cada minuto. */
  function watchSteam() {
    setInterval(async () => {
      if (document.hidden) return;
      const steam = await loadSteam();
      if (steam.ok) applyStatus(steam);
    }, 60000);
  }

  function timeAgo(iso) {
    const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (!Number.isFinite(m) || m < 1) return "agora";
    if (m < 60) return `há ${m} min`;
    const h = Math.round(m / 60);
    return h < 24 ? `há ${h} h` : `em ${new Date(iso).toLocaleDateString("pt-BR")}`;
  }

  /* ======================================================================
     Player
     ====================================================================== */
  function setupPlayer(audio) {
    const btn = $("#play-btn");
    const player = $(".player");
    const progress = $("#progress");
    const volume = $("#volume");
    const cur = $("#current-time");
    const total = $("#total-time");
    // o equalizador é só CSS (barras com largura fixa, animadas enquanto toca)
    let seeking = false;

    const fmt = (s) => {
      s = Number.isFinite(s) ? s : 0;
      return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
    };
    const paint = (el) => el.style.setProperty("--p", `${((el.value - el.min) / (el.max - el.min)) * 100}%`);

    // volume salvo
    const saved = parseFloat(localStorage.getItem("audioVolume"));
    audio.volume = Number.isFinite(saved) ? Math.min(1, Math.max(0, saved)) : DEFAULT_VOLUME;
    volume.value = Math.round(audio.volume * 100);
    paint(volume);
    const muteBtn = $("#mute-btn");
    const muted = () => {
      const off = audio.muted || audio.volume === 0;
      $("#vol").classList.toggle("is-muted", off);
      muteBtn.setAttribute("aria-pressed", String(off));
      muteBtn.setAttribute("aria-label", off ? "Desmutar" : "Mutar");
    };
    audio.muted = localStorage.getItem("audioMuted") === "1";
    muted();
    muteBtn.addEventListener("click", () => {
      // volume em 0 + clique: volta para o volume padrão em vez de só alternar
      if (audio.volume === 0) {
        audio.volume = DEFAULT_VOLUME;
        volume.value = Math.round(DEFAULT_VOLUME * 100);
        paint(volume);
        localStorage.setItem("audioVolume", audio.volume);
        audio.muted = false;
      } else {
        audio.muted = !audio.muted;
      }
      localStorage.setItem("audioMuted", audio.muted ? "1" : "0");
      muted();
    });

    const setUI = (playing) => {
      btn.classList.toggle("is-playing", playing);
      player.classList.toggle("is-playing", playing);
      btn.setAttribute("aria-label", playing ? "Pausar" : "Tocar");
    };

    // vídeo indisponível no YouTube: o player avisa em vez de quebrar
    audio.addEventListener("error", () => player.classList.add("no-audio"));
    audio.addEventListener("loadedmetadata", () => player.classList.remove("no-audio"));

    audio.addEventListener("play", () => setUI(true));
    audio.addEventListener("pause", () => setUI(false));
    // o metadata pode chegar antes deste script (cache), então confere o estado atual também
    const showTotal = () => { if (Number.isFinite(audio.duration)) total.textContent = fmt(audio.duration); };
    audio.addEventListener("loadedmetadata", showTotal);
    audio.addEventListener("durationchange", showTotal);
    showTotal();
    audio.addEventListener("timeupdate", () => {
      if (seeking || !Number.isFinite(audio.duration)) return;
      if (total.textContent === "00:00") showTotal();
      progress.value = (audio.currentTime / audio.duration) * 100;
      cur.textContent = fmt(audio.currentTime);
      paint(progress);
    });

    progress.addEventListener("input", () => {
      seeking = true;
      paint(progress);
      if (audio.duration) cur.textContent = fmt((progress.value / 100) * audio.duration);
    });
    progress.addEventListener("change", () => {
      if (audio.duration) audio.currentTime = (progress.value / 100) * audio.duration;
      seeking = false;
    });

    volume.addEventListener("input", () => {
      audio.volume = volume.value / 100;
      localStorage.setItem("audioVolume", audio.volume);
      if (audio.muted && audio.volume > 0) { audio.muted = false; localStorage.setItem("audioMuted", "0"); }
      paint(volume);
      muted();
    });

    const play = () => audio.play().catch((err) => console.warn("Não foi possível tocar o áudio:", err));
    const toggle = () => (audio.paused ? play() : audio.pause());
    btn.addEventListener("click", toggle);

    document.addEventListener("keydown", (e) => {
      if (!document.body.classList.contains("is-revealed")) return;
      if (e.target.closest("input, textarea, button, a, [contenteditable]")) return;
      if (e.code === "Space") { e.preventDefault(); toggle(); }
      else if (e.code === "ArrowRight" && audio.duration) audio.currentTime = Math.min(audio.duration, audio.currentTime + 5);
      else if (e.code === "ArrowLeft") audio.currentTime = Math.max(0, audio.currentTime - 5);
    });

    return { play };
  }

  /* ======================================================================
     Tela de revelação: clique -> pulso de círculos ASCII + log de "boot"
     ====================================================================== */
  function setupGate(steamPromise, player) {
    const gate = $("#gate");
    const log = $("#gate-log");
    const bar = $("#gate-bar");
    let started = false;

    const line = (html) => {
      const li = document.createElement("li");
      li.innerHTML = html;
      log.append(li);
      while (log.children.length > 5) log.firstElementChild.remove();
    };

    async function reveal() {
      if (started) return;
      started = true;

      // o áudio precisa começar dentro do gesto do usuário (clique/tecla)
      player.play();

      gate.classList.add("is-loading");
      const state = { energy: 0, flash: 0 };
      let pulse = null;
      const mountPulse = () => (pulse = window.asciiFX.mount($("#gate-pulse"), "pulseRings", { px: 13, state }));
      if (window.asciiFX) mountPulse();
      else window.addEventListener("asciifx:ready", mountPulse, { once: true });

      // energia sobe suavemente durante o carregamento
      const t0 = performance.now();
      let raf = 0;
      const ramp = (now) => {
        const p = Math.min(1, (now - t0) / MIN_LOADING_MS);
        state.energy = p * p;
        bar.style.width = `${Math.round(p * 100)}%`;
        if (p < 1) raf = requestAnimationFrame(ramp);
      };
      raf = requestAnimationFrame(ramp);

      line("iniciando kernel ascii ......... <b>OK</b>");
      await wait(450);
      line("abrindo túnel para steamcommunity ...");
      const [steam] = await Promise.all([steamPromise, wait(550)]);
      line(steam.ok ? "perfil sincronizado ........... <b>OK</b>" : "steam offline — usando <b>cache local</b>");
      await wait(450);
      line(`identidade: <b>${escapeHTML($("#name").dataset.text)}</b> · steam <b>${escapeHTML(steam.name)}</b>`);
      await wait(400);
      line("descriptografando payload ......... <b>OK</b>");

      await wait(Math.max(0, MIN_LOADING_MS - (performance.now() - t0)));
      cancelAnimationFrame(raf);
      bar.style.width = "100%";
      line("acesso <b>LIBERADO</b>");

      // flash final dos anéis
      const f0 = performance.now();
      await new Promise((res) => {
        const fl = (now) => {
          state.flash = Math.min(1, (now - f0) / 280);
          state.flash < 1 ? requestAnimationFrame(fl) : res();
        };
        requestAnimationFrame(fl);
      });

      gate.classList.add("is-leaving");
      document.body.classList.add("is-revealed");
      window.dispatchEvent(new Event("reki:revealed"));

      window.Nohxx.scramble($("#name"), $("#name").dataset.text, 900);

      await wait(750);
      pulse?.stop();
      gate.remove();
    }

    gate.addEventListener("click", reveal);
    gate.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); reveal(); }
    });
    gate.focus({ preventScroll: true });
  }

  /* Soma das horas jogadas na Steam: data/steam-hours.json, gerado pelo
     tools\specs.bat a partir do arquivo local da Steam (a lista de jogos do
     perfil só abre com login, então não dá para ler de fora). */
  function setupHours() {
    fetch("data/steam-hours.json", { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((h) => {
        if (!Number.isFinite(h.totalHours)) return;
        $("#steam-hours").textContent = Math.round(h.totalHours).toLocaleString("pt-BR") + " h";
        const box = $(".stats__hours");
        if (box && h.games) box.dataset.tip = `Soma de ${h.games} jogos da Steam`;
      })
      .catch(() => {});
  }

  /* Discord não tem link público por nome de usuário: o botão copia o nome. */
  function setupCopy() {
    document.querySelectorAll("[data-copy]").forEach((el) => {
      el.addEventListener("click", (e) => {
        if (!navigator.clipboard) return; // sem clipboard: segue o link normalmente
        e.preventDefault();
        navigator.clipboard.writeText(el.dataset.copy).then(() => {
          el.classList.add("is-copied");
          setTimeout(() => el.classList.remove("is-copied"), 1600);
        }).catch(() => window.open(el.href, "_blank", "noopener"));
      });
    });
  }

  /* ======================================================================
     Specs / Storage sem parar a música: as páginas abrem numa camada
     (iframe) por cima do perfil, então o player desta página continua vivo.
     A URL muda (history) e o botão voltar do navegador fecha a camada.
     ====================================================================== */
  const SUBPAGES = ["configs.html"];

  function setupSubpages(audio) {
    const icon = (n, c = "") => window.Icons?.svg(n, c) || "";
    let layer = null, frame = null, mini = null, current = "";

    function build() {
      layer = document.createElement("div");
      layer.className = "sub";

      mini = document.createElement("div");
      mini.className = "mini";
      mini.setAttribute("role", "group");
      mini.setAttribute("aria-label", "Música tocando");
      mini.innerHTML = `
        <button class="ctrl ctrl--sm ih mini__play" type="button" aria-label="Pausar">${icon("play", "ctrl__play")}${icon("pause", "ctrl__pause")}</button>
        <span class="mini__txt"><b class="mini__title"></b><span class="mini__eq player__eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span></span>
        <button class="ctrl ctrl--sm ih mini__mute" type="button" aria-label="Mutar">${icon("volume")}</button>`;
      const playBtn = mini.querySelector(".mini__play"), muteBtn = mini.querySelector(".mini__mute");
      playBtn.addEventListener("click", () => (audio.paused ? audio.play().catch(() => {}) : audio.pause()));
      // o botão de mute do player principal já cuida de volume 0, preferências etc.
      muteBtn.addEventListener("click", () => $("#mute-btn").click());
      const sync = () => {
        const playing = !audio.paused;
        playBtn.classList.toggle("is-playing", playing);
        playBtn.setAttribute("aria-label", playing ? "Pausar" : "Tocar");
        mini.classList.toggle("is-playing", playing);
        mini.classList.toggle("is-muted", audio.muted || audio.volume === 0);
        mini.querySelector(".mini__title").textContent = $("#song-name")?.textContent || "";
      };
      ["play", "pause", "volumechange", "timeupdate"].forEach((ev) => audio.addEventListener(ev, sync));
      mini.sync = sync;
      document.body.append(layer, mini);
    }

    function open(href, push) {
      if (!layer) build();
      if (push) history.pushState({ sub: href }, "", href);
      // sempre recarrega: specs/storage podem ter mudado no painel desde a última vez
      {
        current = href;
        layer.classList.remove("is-ready");
        // iframe novo a cada página: trocar o src de um iframe existente criaria
        // entradas extras no histórico e o "voltar" do navegador não fecharia a camada
        frame?.remove();
        frame = document.createElement("iframe");
        frame.className = "sub__frame";
        frame.title = "My Specs";
        frame.allow = "autoplay; fullscreen";
        frame.addEventListener("load", () => {
          layer.classList.add("is-ready");
          try { frame.contentWindow.focus(); } catch {}
        });
        frame.src = `${href}?embed=1`;
        layer.append(frame);
      }
      // fecha menu/about que estiverem abertos
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      document.documentElement.classList.add("has-sub");
      layer.classList.add("is-open");
      mini.sync();
      mini.classList.toggle("is-open", !audio.paused || audio.currentTime > 0);
      $(".bg video")?.pause();
    }

    function close() {
      if (!layer?.classList.contains("is-open")) return;
      layer.classList.remove("is-open");
      mini.classList.remove("is-open");
      // descarrega a página da camada (para de animar e não guarda dados velhos)
      frame?.remove();
      frame = null;
      current = "";
      document.documentElement.classList.remove("has-sub");
      $(".bg video")?.play().catch(() => {});
      $("#card")?.focus?.({ preventScroll: true });
    }

    document.addEventListener("click", (e) => {
      const a = e.target.closest("a[href]");
      if (!a || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || a.target === "_blank") return;
      const href = a.getAttribute("href");
      if (!SUBPAGES.includes(href)) return;
      e.preventDefault();
      open(href, true);
    });

    window.addEventListener("popstate", (e) => {
      const href = e.state?.sub;
      if (href && SUBPAGES.includes(href)) open(href, false);
      else close();
    });

    // a página dentro da camada pede para voltar (botão Back / logo)
    window.addEventListener("message", (e) => {
      if (e.origin !== location.origin || e.source !== frame?.contentWindow) return;
      if (e.data?.nx === "home") history.state?.sub ? history.back() : close();
      else if (e.data?.nx === "toggle-audio") audio.paused ? audio.play().catch(() => {}) : audio.pause();
    });
  }

  function escapeHTML(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  /* ======================================================================
     Início
     ====================================================================== */
  document.addEventListener("DOMContentLoaded", () => {
    const card = $("#card");
    card.addEventListener("animationend", (e) => { if (e.target === card) card.classList.add("is-in"); });

    const steamPromise = loadSteam();
    steamPromise.then((st) => { applySteam(st); watchSteam(); });

    // a música vem do player oficial do YouTube (scripts/yt-audio.js) e começa
    // a tocar assim que o navegador deixar: na hora, ou no primeiro clique/tecla
    const audio = new window.YTAudio($("#yt-player"));
    const player = setupPlayer(audio);
    const kick = () => { if (audio.paused) player.play(); };
    ["pointerdown", "keydown", "touchstart"].forEach((ev) => document.addEventListener(ev, kick, { once: true, capture: true }));

    setupGate(steamPromise, player);
    setupCopy();
    setupSubpages(audio);
    setupHours();
  });
})();
