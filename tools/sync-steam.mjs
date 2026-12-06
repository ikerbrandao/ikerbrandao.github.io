// Sincroniza nome, avatar e status do perfil Steam em data/steam.json.
// Uso: node tools/sync-steam.mjs [customURL]   (padrão: 76561199102987890)
// Roda sozinho pela GitHub Action .github/workflows/steam-sync.yml (a cada 5 min).
//
// Status: o XML público só diz online / in-game / offline. O estado real
// (ausente, ocupado...) vem do campo persona_state do endpoint público
// ajaxresolveusers, que não precisa de chave da API.

import { readFile, writeFile, mkdir } from "node:fs/promises";

const ID = process.argv[2] || process.env.STEAM_ID || "76561199102987890";
const OUT = new URL("../data/steam.json", import.meta.url);
const isNumeric = /^\d{17}$/.test(ID);
const UA = { "User-Agent": "profile-sync/1.1" };
const url = `https://steamcommunity.com/${isNumeric ? "profiles" : "id"}/${ID}/?xml=1`;

const res = await fetch(url, { headers: UA });
if (!res.ok) throw new Error(`Steam respondeu ${res.status}`);
const xml = await res.text();

const tag = (name) => {
  const m = xml.match(new RegExp(`<${name}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${name}>`));
  return m ? m[1].trim() : "";
};

const steamID64 = tag("steamID64");
if (!steamID64) throw new Error("Perfil não encontrado ou privado");

// 0 offline · 1 online · 2 ocupado · 3 ausente · 4 soneca · 5 quer trocar · 6 quer jogar
const PERSONA = { 0: "offline", 1: "online", 2: "busy", 3: "away", 4: "away", 5: "online", 6: "online" };
let persona = null;
try {
  const r = await fetch(`https://steamcommunity.com/actions/ajaxresolveusers?steamids=${steamID64}`, { headers: UA });
  if (r.ok) persona = (await r.json())?.[0]?.persona_state ?? null;
} catch (err) {
  console.warn("persona_state indisponível:", err.message);
}

const xmlState = tag("onlineState"); // online | in-game | offline
const stateMessage = tag("stateMessage").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const game = xmlState === "in-game" ? stateMessage.replace(/^In-Game\s*/i, "").trim() : "";

// jogando tem prioridade; senão vale o persona_state (que sabe de "ausente")
let status = xmlState === "in-game" ? "in-game" : PERSONA[persona] ?? (xmlState || "offline");
// o XML às vezes chega atrasado: se o persona_state diz offline, é offline
if (persona === 0) status = "offline";

const data = {
  steamID64,
  customURL: tag("customURL"),
  name: tag("steamID"),
  status,
  game: status === "in-game" ? game : "",
  avatar: tag("avatarFull"),
  avatarMedium: tag("avatarMedium"),
  memberSince: tag("memberSince"),
  profileUrl: `https://steamcommunity.com/${isNumeric ? "profiles" : "id"}/${ID}/`,
};

// Só grava (e muda o "updated") se algo mudou de verdade, para não gerar commits vazios.
let previous = null;
try { previous = JSON.parse(await readFile(OUT, "utf8")); } catch {}
const changed = !previous || Object.keys(data).some((k) => previous[k] !== data[k]);

if (changed) {
  await mkdir(new URL("../data/", import.meta.url), { recursive: true });
  await writeFile(OUT, JSON.stringify({ ...data, updated: new Date().toISOString() }, null, 2) + "\n");
  console.log(`steam.json atualizado: ${data.name} (${data.status}${data.game ? " · " + data.game : ""})`);
} else {
  console.log(`Nada mudou no perfil Steam (${data.status}).`);
}
