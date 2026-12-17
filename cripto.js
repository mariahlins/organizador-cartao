// Criptografia de ponta a ponta — roda só no aparelho.
// Senha → PBKDF2-SHA256 (600 mil iterações, sal aleatório) → chave AES-GCM de 256 bits.
// Os dados são compactados (gzip) e cifrados antes de sair do aparelho;
// a nuvem só recebe sal, IV e texto cifrado. Sem a senha, ninguém lê.

const enc = new TextEncoder();
const dec = new TextDecoder();
export const ITERACOES = 600000;

export function b64(buf) {
  const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return btoa(s);
}
export function unb64(s) {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function novoSal() { return b64(crypto.getRandomValues(new Uint8Array(16))); }

export async function derivarChave(senha, salB64, iter = ITERACOES) {
  const base = await crypto.subtle.importKey('raw', enc.encode(senha.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: unb64(salB64), iterations: iter, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
}

export async function exportarChave(chave) { return crypto.subtle.exportKey('jwk', chave); }
export async function importarChave(jwk) {
  return crypto.subtle.importKey('jwk', jwk, { name: 'AES-GCM' }, true, ['encrypt', 'decrypt']);
}

async function passarPor(bytes, stream) {
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
}

// aad = dado associado (ex.: uid). Amarra o texto cifrado à conta: não dá para
// copiar o blob de uma conta para outra e ele ser aceito.
export async function cifrar(chave, obj, aad) {
  let bytes = enc.encode(JSON.stringify(obj));
  const z = typeof CompressionStream !== 'undefined';
  if (z) bytes = await passarPor(bytes, new CompressionStream('gzip'));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(aad) }, chave, bytes);
  return { iv: b64(iv), ct: b64(ct), z };
}

// Lança erro se a senha/chave estiver errada (a tag do GCM não confere).
export async function decifrar(chave, { iv, ct, z }, aad) {
  let bytes = new Uint8Array(await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: unb64(iv), additionalData: enc.encode(aad) }, chave, unb64(ct)));
  if (z) bytes = await passarPor(bytes, new DecompressionStream('gzip'));
  return JSON.parse(dec.decode(bytes));
}
