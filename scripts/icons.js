/*
 * icons.js — ícones animados do lucide-animated (https://lucide-animated.com, MIT),
 * portados de React/Motion para SVG + CSS puro. Animações em css/icons.css.
 *
 * Uso no HTML:  <i data-icon="download"></i>
 * Uso no JS:    Icons.svg("download")
 * A animação roda no hover do link/botão que contém o ícone.
 */
(() => {
  "use strict";
  const PATHS = {
    "audio-lines": '<path pathLength="1" d="M2 10v3"/><path pathLength="1" d="M6 6v11" data-v="inline"/><path pathLength="1" d="M10 3v18" data-v="inline"/><path pathLength="1" d="M14 8v7" data-v="inline"/><path pathLength="1" d="M18 5v13" data-v="inline"/><path pathLength="1" d="M22 10v3"/>',
    "eye-off": '<path pathLength="1" d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path pathLength="1" d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path pathLength="1" d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path pathLength="1" d="m2 2 20 20" data-v="PATH_VARIANTS"/>',
    "file-text": '<path pathLength="1" d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path pathLength="1" d="M14 2v4a2 2 0 0 0 2 2h4"/><path pathLength="1" d="M10 9H8" data-v="inline"/><path pathLength="1" d="M16 13H8" data-v="inline"/><path pathLength="1" d="M16 17H8" data-v="inline"/>',
    "folder-open": '<path pathLength="1" d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2" data-v="VARIANTS"/>',
    "moon": '<path pathLength="1" d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    "gauge": '<path pathLength="1" d="m12 14 4-4" data-v="NEEDLE"/><path pathLength="1" d="M3.34 19a10 10 0 1 1 17.32 0"/>',
    "home": '<path pathLength="1" d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path pathLength="1" d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" data-v="PATH_VARIANTS"/>',
    "upload": '<path pathLength="1" d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><g data-v="ARROW_VARIANTS"><polyline pathLength="1" points="17 8 12 3 7 8"/><line pathLength="1" x1="12" x2="12" y1="3" y2="15"/></g>',
    "arrow-left": '<path pathLength="1" d="m12 19-7-7 7-7" data-v="PATH_VARIANTS"/><path pathLength="1" d="M19 12H5" data-v="SECOND_PATH_VARIANTS"/>',
    "arrow-right": '<path pathLength="1" d="M5 12h14" data-v="PATH_VARIANTS"/><path pathLength="1" d="m12 5 7 7-7 7" data-v="SECONDARY_PATH_VARIANTS"/>',
    "check": '<path pathLength="1" d="M4 12 9 17L20 6" data-v="PATH_VARIANTS"/>',
    "chrome": '<circle pathLength="1" cx="12" cy="12" r="10"/><circle pathLength="1" data-c="0" cx="12" cy="12" r="4" data-v="VARIANTS"/><line pathLength="1" data-c="3" data-v="VARIANTS" x1="21.17" x2="12" y1="8" y2="8"/><line pathLength="1" data-c="3" data-v="VARIANTS" x1="3.95" x2="8.54" y1="6.06" y2="14"/><line pathLength="1" data-c="3" data-v="VARIANTS" x1="10.88" x2="15.46" y1="21.94" y2="14"/>',
    "circle-help": '<circle pathLength="1" cx="12" cy="12" r="10"/><g data-v="VARIANTS"><path pathLength="1" d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path pathLength="1" d="M12 17h.01"/></g>',
    "copy": '<rect pathLength="1" height="14" rx="2" ry="2" data-v="front" width="14" x="8" y="8"/><path pathLength="1" d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" data-v="back"/>',
    "cpu": '<rect pathLength="1" height="16" rx="2" width="16" x="4" y="4"/><rect pathLength="1" height="6" rx="1" width="6" x="9" y="9"/><path pathLength="1" d="M15 2v2" data-v="Y_VARIANTS"/><path pathLength="1" d="M15 20v2" data-v="Y_VARIANTS"/><path pathLength="1" d="M2 15h2" data-v="X_VARIANTS"/><path pathLength="1" d="M2 9h2" data-v="X_VARIANTS"/><path pathLength="1" d="M20 15h2" data-v="X_VARIANTS"/><path pathLength="1" d="M20 9h2" data-v="X_VARIANTS"/><path pathLength="1" d="M9 2v2" data-v="Y_VARIANTS"/><path pathLength="1" d="M9 20v2" data-v="Y_VARIANTS"/>',
    "delete": '<g data-v="LID_VARIANTS"><path pathLength="1" d="M3 6h18"/><path pathLength="1" d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></g><path pathLength="1" d="M19 8v12c0 1-1 2-2 2H7c-1 0-2-1-2-2V8" data-v="inline"/><line pathLength="1" data-v="inline" x1="10" x2="10" y1="11" y2="17"/><line pathLength="1" data-v="inline" x1="14" x2="14" y1="11" y2="17"/>',
    "download": '<path pathLength="1" d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><g data-v="ARROW_VARIANTS"><polyline pathLength="1" points="7 10 12 15 17 10"/><line pathLength="1" x1="12" x2="12" y1="15" y2="3"/></g>',
    "external-link": '<path pathLength="1" d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><g data-v="ARROW_VARIANTS"><path pathLength="1" d="M15 3h6v6"/><path pathLength="1" d="M10 14 21 3"/></g>',
    "eye": '<path pathLength="1" d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" data-v="inline"/><circle pathLength="1" cx="12" cy="12" r="3" data-v="inline"/>',
    "github": '<path pathLength="1" d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" data-v="BODY_VARIANTS"/><path pathLength="1" d="M9 18c-4.51 2-5-2-7-2" data-v="TAIL_VARIANTS"/>',
    "hard-drive-download": '<rect pathLength="1" height="8" rx="2" width="20" x="2" y="14"/><path pathLength="1" d="M6 18h.01"/><path pathLength="1" d="M10 18h.01"/><g data-v="ARROW_VARIANTS"><path pathLength="1" d="M12 2v8"/><path pathLength="1" d="m16 6-4 4-4-4"/></g>',
    "key": '<path pathLength="1" d="m15.5 7.5 2.3 2.3a1 1 0 0 0 1.4 0l2.1-2.1a1 1 0 0 0 0-1.4L19 4"/><path pathLength="1" d="m21 2-9.6 9.6"/><circle pathLength="1" cx="7.5" cy="15.5" r="5.5"/>',
    "link": '<path pathLength="1" d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" data-v="PATH_VARIANTS"/><path pathLength="1" d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" data-v="PATH_VARIANTS"/>',
    "lock": '<rect pathLength="1" height="11" rx="2" ry="2" width="18" x="3" y="11"/><path pathLength="1" d="M7 11V7a5 5 0 0 1 10 0v4" data-v="inline"/>',
    "lock-open": '<rect pathLength="1" height="11" rx="2" ry="2" width="18" x="3" y="11"/><path pathLength="1" d="M7 11V7a5 5 0 0 1 10 0v4" data-v="inline"/>',
    "login": '<path pathLength="1" d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline pathLength="1" points="10 17 15 12 10 7" data-v="PATH_VARIANTS"/><line pathLength="1" data-v="PATH_VARIANTS" x1="3" x2="15" y1="12" y2="12"/>',
    "logout": '<path pathLength="1" d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline pathLength="1" points="16 17 21 12 16 7" data-v="PATH_VARIANTS"/><line pathLength="1" data-v="PATH_VARIANTS" x1="21" x2="9" y1="12" y2="12"/>',
    "menu": '<line pathLength="1" data-c="1" data-v="LINE_VARIANTS" x1="4" x2="20" y1="6" y2="6"/><line pathLength="1" data-c="2" data-v="LINE_VARIANTS" x1="4" x2="20" y1="12" y2="12"/><line pathLength="1" data-c="3" data-v="LINE_VARIANTS" x1="4" x2="20" y1="18" y2="18"/>',
    "pause": '<rect pathLength="1" height="16" rx="1" data-v="LEFT_RECT_VARIANTS" width="4" x="6" y="4"/><rect pathLength="1" height="16" rx="1" data-v="RIGHT_RECT_VARIANTS" width="4" x="14" y="4"/>',
    "play": '<polygon pathLength="1" points="6 3 20 12 6 21 6 3" data-v="PATH_VARIANTS"/>',
    "plus": '<path pathLength="1" d="M5 12h14"/><path pathLength="1" d="M12 5v14"/>',
    "refresh-cw": '<path pathLength="1" d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path pathLength="1" d="M21 3v5h-5"/><path pathLength="1" d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path pathLength="1" d="M8 16H3v5"/>',
    "settings": '<path pathLength="1" d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle pathLength="1" cx="12" cy="12" r="3"/>',
    "shield-check": '<path pathLength="1" d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path pathLength="1" d="m9 12 2 2 4-4" data-v="PATH_VARIANTS"/>',
    "terminal": '<polyline pathLength="1" points="4 17 10 11 4 5"/><line pathLength="1" data-v="LINE_VARIANTS" x1="12" x2="20" y1="19" y2="19"/>',
    "user": '<circle pathLength="1" cx="12" cy="8" r="5" data-v="CIRCLE_VARIANT"/><path pathLength="1" d="M20 21a8 8 0 0 0-16 0" data-v="PATH_VARIANT"/>',
    "volume": '<path pathLength="1" d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><path pathLength="1" data-v="wave" d="M16 9a5 5 0 0 1 0 6"/><path pathLength="1" data-v="wave" d="M19.364 18.364a9 9 0 0 0 0-12.728"/><line pathLength="1" data-v="mute" x1="22" x2="16" y1="9" y2="15"/><line pathLength="1" data-v="mute" x1="16" x2="22" y1="9" y2="15"/>',
    "x": '<path pathLength="1" d="M18 6 6 18" data-v="PATH_VARIANTS"/><path pathLength="1" d="m6 6 12 12" data-v="PATH_VARIANTS"/>',
  };

  const HOSTS = "a, button, label, summary, [data-ih]";

  function svg(name, cls = "") {
    const p = PATHS[name];
    if (!p) return "";
    return `<svg class="ic ic-${name} ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${p}</svg>`;
  }

  function hydrate(root = document) {
    root.querySelectorAll("i[data-icon]").forEach((el) => {
      const html = svg(el.dataset.icon, el.className);
      if (!html) return;
      el.insertAdjacentHTML("afterend", html);
      const node = el.nextElementSibling;
      el.remove();
      node.closest(HOSTS)?.classList.add("ih");
    });
  }

  window.Icons = { svg, hydrate, names: Object.keys(PATHS) };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => hydrate());
  else hydrate();
})();
