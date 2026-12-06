/*
 * Ponte entre a biblioteca ascii-magic-art e o site.
 * - registra o elemento <ascii-art> (peças prontas da biblioteca)
 * - expõe window.asciiFX.mount(...) para as peças próprias em tela cheia
 * Os scripts comuns (não-módulo) escutam o evento "asciifx:ready".
 */
import "../../vendor/ascii-magic-art/runtime/ascii.js";
import { play } from "../../vendor/ascii-magic-art/runtime/player.js";
import { CELL_W } from "../../vendor/ascii-magic-art/runtime/canvas.js";
import { pulseRings, greyRain } from "./pieces.js";

const PIECES = { pulseRings, greyRain };

/**
 * Toca uma peça dimensionada ao tamanho do host, refazendo ao redimensionar.
 * mount(host, "pulseRings", { px: 14, state })  ->  { stop() }
 */
function mount(host, name, { px = 14, still = false, ...opts } = {}) {
  const factory = PIECES[name];
  if (!host || !factory) return { stop() {} };

  const pre = document.createElement("pre");
  pre.className = "ascii-layer";
  pre.style.fontSize = px + "px";
  host.append(pre);

  let stopPiece = null, timer = 0, last = "";
  const start = () => {
    const { width, height } = host.getBoundingClientRect();
    const cols = Math.max(10, Math.ceil(width / (px * CELL_W)));
    const rows = Math.max(6, Math.ceil(height / px));
    if (`${cols}x${rows}` === last) return;
    last = `${cols}x${rows}`;
    stopPiece?.();
    const opt = name === "pulseRings" ? opts.state : opts;
    stopPiece = play(pre, factory(cols, rows, opt), { still: still || undefined, look: { lift: false } });
  };
  start();

  const ro = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(start, 150); });
  ro.observe(host);

  return {
    stop() {
      ro.disconnect();
      clearTimeout(timer);
      stopPiece?.();
      pre._canvas?.remove();
      pre.remove();
    },
  };
}

window.asciiFX = { mount };
window.dispatchEvent(new Event("asciifx:ready"));
