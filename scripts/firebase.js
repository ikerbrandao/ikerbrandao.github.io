/*
 * firebase.js — versão local (sem Firebase).
 * O site do Reki! lê tudo dos arquivos em data/*.json. As funções mantêm os
 * mesmos nomes da versão com Firebase, então dá para ligar um projeto
 * Firebase próprio depois sem mexer no resto do código.
 */

export const enabled = false;

export async function loadDefault(name) {
  const r = await fetch(`data/${name}.json`, { cache: "no-cache" });
  if (!r.ok) throw new Error(`data/${name}.json: ${r.status}`);
  return r.json();
}

/** Conteúdo de uma página (ex.: specs) a partir de data/{name}.json. */
export async function loadSite(name) {
  return { ...(await loadDefault(name)), source: "default" };
}

/** Descrição + música: data/profile.json. */
export async function loadProfile() {
  return { ...(await loadDefault("profile")), source: "default" };
}

/* Contador de visitas: precisa de um backend; sem Firebase fica desligado. */
export async function readViews() { throw new Error("contador de visitas desligado"); }
export async function bumpViews() { throw new Error("contador de visitas desligado"); }
