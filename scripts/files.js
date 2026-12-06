/*
 * files.js — versão local. Na base original, arquivos "fs:{id}" ficavam no
 * Firestore; aqui todos os arquivos são caminhos normais do próprio site.
 */
export const isFs = (u) => typeof u === "string" && u.startsWith("fs:");
export const fsId = (u) => (isFs(u) ? u.slice(3) : null);

export async function fetchFile() { throw new Error("arquivos fs: não estão disponíveis nesta versão"); }
export async function downloadFs() { throw new Error("arquivos fs: não estão disponíveis nesta versão"); }

/** URL utilizável em <img>/<audio>/<a>. */
export async function resolveUrl(ref) {
  if (isFs(ref)) throw new Error("arquivos fs: não estão disponíveis nesta versão");
  return ref;
}
