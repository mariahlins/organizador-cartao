// Sincronização entre aparelhos: login com Google + Firestore, com criptografia
// de ponta a ponta (cripto.js). O Firebase só é carregado se você ativar o sync.
//
// Estrutura no Firestore (só a própria conta lê/escreve — ver firestore.rules):
//   users/{uid}              { v, salt, iv, z, parts, rev, at, dev }
//   users/{uid}/parts/{0..n} { d }   ← pedaços do texto cifrado (base64)

import { novoSal, derivarChave, exportarChave, importarChave, cifrar, decifrar } from './cripto.js';

const VER = '10.12.2';
const SDK = `https://www.gstatic.com/firebasejs/${VER}/`;
const LS = 'orgcartao-sync';
const PEDACO = 900000;

const el = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let st = lerEstado();           // { uid, email, rev, dirty, jwk, salt, dev }
let fb = null;                  // módulos do Firebase
let auth, db, user = null, chave = null, unsub = null;
let logando = false, timer = null, enviando = false, ultimoSync = null, fase = 'off', erro = '';

function lerEstado() {
  try { return Object.assign({ rev: 0, dirty: false }, JSON.parse(localStorage.getItem(LS)) || {}); } catch (e) { return { rev: 0, dirty: false }; }
}
function salvarEstado() { try { localStorage.setItem(LS, JSON.stringify(st)); } catch (e) {} }
if (!st.dev) { st.dev = Math.random().toString(36).slice(2, 10); salvarEstado(); }

/* ---------- carregar Firebase sob demanda ---------- */
async function carregar() {
  if (fb) return fb;
  if (!window.FIREBASE_CONFIG || !window.FIREBASE_CONFIG.apiKey) throw new Error('Firebase não configurado');
  const [app, a, f] = await Promise.all([
    import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore.js')]);
  const inst = app.initializeApp(window.FIREBASE_CONFIG);
  auth = a.getAuth(inst); auth.languageCode = 'pt';
  db = f.getFirestore(inst);
  fb = { ...a, ...f };
  fb.onAuthStateChanged(auth, u => { user = u; aoMudarUsuario(); });
  try { await fb.getRedirectResult(auth); } catch (e) { mostrarErro(e); }
  return fb;
}

const hdrRef = () => fb.doc(db, 'users', user.uid);
const partRef = i => fb.doc(db, 'users', user.uid, 'parts', String(i));

/* ---------- login ---------- */
async function entrar() {
  setFase('carregando'); logando = true;
  try {
    await carregar();
    const prov = new fb.GoogleAuthProvider();
    prov.setCustomParameters({ prompt: 'select_account' });
    try { await fb.signInWithPopup(auth, prov); }
    catch (e) {
      if (/popup-blocked|operation-not-supported|popup-closed-by-browser/.test(e.code || '')) await fb.signInWithRedirect(auth, prov);
      else throw e;
    }
  } catch (e) { mostrarErro(e); setFase('off'); }
  finally { logando = false; }
}

async function sair() {
  if (unsub) { unsub(); unsub = null; }
  chave = null; st = { rev: 0, dirty: false, dev: st.dev }; salvarEstado();
  if (fb && auth) await fb.signOut(auth);
  setFase('off');
}

async function aoMudarUsuario() {
  if (!user) { if (!logando) setFase('off'); return; }
  if (st.uid && st.uid !== user.uid) { st = { rev: 0, dirty: false, dev: st.dev }; } // trocou de conta
  st.uid = user.uid; st.email = user.email; salvarEstado();
  if (st.jwk) {
    try { chave = await importarChave(st.jwk); } catch (e) { chave = null; }
  }
  if (chave) { iniciarEscuta(); return; }
  // sem chave neste aparelho: ver se já existe cofre na nuvem
  setFase('carregando');
  try {
    const h = await fb.getDoc(hdrRef());
    if (h.exists()) { st.salt = h.data().salt; salvarEstado(); setFase('senha-existente'); }
    else setFase('senha-nova');
  } catch (e) { mostrarErro(e); setFase('erro'); }
}

/* ---------- senha ---------- */
async function criarSenha(s1, s2) {
  if (s1.length < 8) return msg('Use pelo menos 8 caracteres (uma frase é ótimo).', true);
  if (s1 !== s2) return msg('As senhas não são iguais.', true);
  setFase('carregando');
  st.salt = novoSal();
  chave = await derivarChave(s1, st.salt);
  st.jwk = await exportarChave(chave); st.rev = 0; st.dirty = true; salvarEstado();
  await enviar(true);
  iniciarEscuta();
}

async function desbloquear(senha) {
  setFase('carregando');
  try {
    const k = await derivarChave(senha, st.salt);
    const remoto = await baixar(k);           // lança se a senha estiver errada
    chave = k; st.jwk = await exportarChave(k); salvarEstado();
    const local = window.App.get();
    const temLocal = local.txs.length || local.arquivo.length;
    if (temLocal && JSON.stringify(local) !== JSON.stringify(remoto.dados)) {
      const usarNuvem = confirm('Este aparelho já tem dados e a nuvem também.\n\nOK = usar os dados da NUVEM (os deste aparelho ficam guardados como cópia de segurança).\nCancelar = usar os dados DESTE aparelho (eles substituem os da nuvem).');
      if (usarNuvem) aplicar(remoto, true);
      else { st.rev = remoto.rev; st.dirty = true; salvarEstado(); await enviar(true); }
    } else aplicar(remoto, false);
    iniciarEscuta();
  } catch (e) {
    if (e && (e.name === 'OperationError' || /decrypt/i.test(e.message))) { msg('Senha incorreta.', true); setFase('senha-existente'); }
    else { mostrarErro(e); setFase('senha-existente'); }
  }
}

async function trocarSenha(s1, s2) {
  if (s1.length < 8) return msg('Use pelo menos 8 caracteres (uma frase é ótimo).', true);
  if (s1 !== s2) return msg('As senhas não são iguais.', true);
  setFase('carregando');
  try {
    const sal = novoSal();
    const k = await derivarChave(s1, sal);
    const antigo = { chave, salt: st.salt, jwk: st.jwk };
    chave = k; st.salt = sal; st.jwk = await exportarChave(k); st.dirty = true; salvarEstado();
    await enviar(true);
    if (st.dirty) { chave = antigo.chave; st.salt = antigo.salt; st.jwk = antigo.jwk; salvarEstado(); msg('Não foi possível trocar agora. Tente de novo com internet.', true); setFase('on'); return; }
    msg('Senha trocada. Nos outros aparelhos, digite a senha nova.');
  } catch (e) { mostrarErro(e); setFase('on'); }
}

// A senha não pode ser recuperada (é o que garante a segurança). O que dá para
// fazer é recomeçar: apagar o cofre da nuvem e criar outro com os dados deste aparelho.
async function esqueciSenha() {
  const local = window.App.get();
  const temLocal = local.txs.length || local.arquivo.length;
  const ok = confirm('A senha de criptografia não pode ser recuperada, nem por você, nem por ninguém. É isso que mantém seus dados protegidos.\n\n'
    + 'Dica: se outro aparelho ainda estiver desbloqueado, use "Trocar senha" nele. Assim nada se perde.\n\n'
    + 'Ou recomece com uma senha nova usando os dados DESTE aparelho. O que estiver só na nuvem será apagado.'
    + (temLocal ? '' : '\n\nAtenção: este aparelho não tem compras salvas. Você começaria do zero.')
    + '\n\nRecomeçar com uma senha nova?');
  if (!ok) return;
  setFase('carregando');
  try {
    if (unsub) { unsub(); unsub = null; }
    const h = await fb.getDoc(hdrRef());
    const n = h.exists() ? h.data().parts : 0;
    const b = fb.writeBatch(db);
    for (let i = 0; i < n; i++) b.delete(partRef(i));
    if (h.exists()) b.delete(hdrRef());
    await b.commit();
    chave = null; delete st.jwk; delete st.salt; st.rev = 0; st.dirty = true; salvarEstado();
    setFase('senha-nova'); msg('Cofre antigo apagado. Crie a nova senha.');
  } catch (e) { mostrarErro(e); setFase('senha-existente'); }
}

/* ---------- baixar / enviar ---------- */
async function baixar(k = chave) {
  const r = await fb.runTransaction(db, async tx => {
    const h = await tx.get(hdrRef());
    if (!h.exists()) return null;
    const d = h.data(); const ps = [];
    for (let i = 0; i < d.parts; i++) { const p = await tx.get(partRef(i)); ps.push(p.exists() ? p.data().d : ''); }
    return { d, ct: ps.join('') };
  });
  if (!r) return null;
  const dados = await decifrar(k, { iv: r.d.iv, ct: r.ct, z: r.d.z }, user.uid);
  return { dados, rev: r.d.rev, dev: r.d.dev };
}

function aplicar(remoto, guardarLocal) {
  if (guardarLocal) { try { localStorage.setItem('orgcartao-copia-local', JSON.stringify({ em: new Date().toISOString(), dados: window.App.get() })); } catch (e) {} }
  window.App.set(remoto.dados);
  st.rev = remoto.rev; st.dirty = false; salvarEstado();
  ultimoSync = new Date(); setFase('on');
}

async function enviar(forcar = false) {
  if (!chave || !user || enviando) return;
  if (!st.dirty && !forcar) return;
  enviando = true; setFase('enviando');
  try {
    const dados = window.App.get();
    const c = await cifrar(chave, dados, user.uid);
    const partes = [];
    for (let i = 0; i < c.ct.length; i += PEDACO) partes.push(c.ct.slice(i, i + PEDACO));
    if (!partes.length) partes.push('');
    if (partes.length > 20) throw new Error('Dados grandes demais para sincronizar (limite ~18 MB).');
    const base = st.rev;
    await fb.runTransaction(db, async tx => {
      const h = await tx.get(hdrRef());
      const remRev = h.exists() ? h.data().rev : 0;
      if (remRev !== base) { const e = new Error('conflito'); e.conflito = true; throw e; }
      const antes = h.exists() ? h.data().parts : 0;
      partes.forEach((d, i) => tx.set(partRef(i), { d }));
      for (let i = partes.length; i < antes; i++) tx.delete(partRef(i));
      tx.set(hdrRef(), { v: 1, salt: st.salt, iv: c.iv, z: c.z, parts: partes.length, rev: base + 1, at: fb.serverTimestamp(), dev: st.dev });
    });
    st.rev = base + 1; st.dirty = false; salvarEstado();
    ultimoSync = new Date(); setFase('on');
  } catch (e) {
    if (e.conflito) await resolverConflito();
    else if (/offline|unavailable|network/i.test((e.code || '') + e.message)) setFase('offline');
    else { mostrarErro(e); setFase('erro'); }
  } finally { enviando = false; }
}

async function resolverConflito() {
  const remoto = await baixar();
  if (!remoto) { st.rev = 0; salvarEstado(); return enviar(true); }
  const usarNuvem = confirm('Os dados foram alterados em outro aparelho enquanto este também tinha mudanças.\n\nOK = usar a versão da NUVEM (a deste aparelho fica guardada como cópia de segurança).\nCancelar = manter a versão DESTE aparelho (substitui a da nuvem).');
  if (usarNuvem) aplicar(remoto, true);
  else { st.rev = remoto.rev; st.dirty = true; salvarEstado(); await enviar(true); }
}

/* ---------- tempo real ---------- */
function iniciarEscuta() {
  if (unsub) unsub();
  setFase('on');
  unsub = fb.onSnapshot(hdrRef(), async snap => {
    if (!snap.exists() || snap.metadata.hasPendingWrites) return;
    const d = snap.data();
    if (d.rev <= st.rev) { if (st.dirty) agendar(); return; }
    if (st.dirty) return resolverConflito();
    try { const r = await baixar(); if (r && r.rev > st.rev) aplicar(r, false); }
    catch (e) {
      if (e && e.name === 'OperationError') { // a senha foi trocada em outro aparelho
        chave = null; delete st.jwk; st.salt = d.salt; salvarEstado(); setFase('senha-existente');
        msg('A senha foi alterada em outro aparelho. Digite a nova senha.', true);
      } else mostrarErro(e);
    }
  }, e => { mostrarErro(e); setFase('erro'); });
  if (st.dirty) agendar();
}

function agendar() { clearTimeout(timer); timer = setTimeout(() => enviar(), 2500); }

async function apagarNuvem() {
  if (!confirm('Apagar seus dados da nuvem? Os dados DESTE aparelho continuam. Os outros aparelhos deixam de sincronizar.')) return;
  setFase('carregando');
  try {
    if (unsub) { unsub(); unsub = null; }
    const h = await fb.getDoc(hdrRef());
    const n = h.exists() ? h.data().parts : 0;
    const b = fb.writeBatch(db);
    for (let i = 0; i < n; i++) b.delete(partRef(i));
    b.delete(hdrRef()); await b.commit();
    await sair(); msg('Dados apagados da nuvem.');
  } catch (e) { mostrarErro(e); setFase('erro'); }
}

/* ---------- API para o app ---------- */
window.Sync = {
  alterado() {
    if (!st.uid) return;
    st.dirty = true; salvarEstado();
    if (chave && user) agendar(); else atualizarPonto();
  }
};
window.addEventListener('online', () => { if (chave && user) enviar(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && st.dirty && chave && user) enviar(); });

/* ---------- interface ---------- */
function msg(t, ruim) { const m = el('syncMsg'); if (m) { m.textContent = t || ''; m.style.color = ruim ? 'var(--warn)' : ''; } }
function mostrarErro(e) {
  const c = e && e.code || '';
  const txt = /popup-closed-by-user|cancelled-popup-request/.test(c) ? 'Login cancelado.'
    : /unauthorized-domain/.test(c) ? 'Este endereço ainda não foi autorizado no Firebase (Authentication → Settings → Authorized domains).'
    : /operation-not-allowed/.test(c) ? 'O login com Google ainda não foi ativado no Firebase.'
    : /permission-denied/.test(c) ? 'Sem permissão no banco (regras do Firestore).'
    : /Failed to fetch|import|dynamically/i.test(e && e.message) ? 'Sem conexão para carregar o Firebase.'
    : (e && e.message) || String(e);
  erro = txt; msg(txt, true); console.warn('[sync]', e);
}
function setFase(f) { fase = f; if (f !== 'erro') erro = ''; desenhar(); }
function atualizarPonto() {
  const p = el('syncDot'); if (!p) return;
  const m = {
    carregando: ['pend', 'Conectando…'], enviando: ['pend', 'Sincronizando…'],
    on: st.dirty ? ['pend', 'Enviando…'] : ['ok', 'Sincronizado'],
    offline: ['warn', 'Offline'], erro: ['warn', 'Erro no sync'],
    'senha-nova': ['lock', 'Crie a senha'], 'senha-existente': ['lock', 'Digite a senha'], 'senha-trocar': ['ok', 'Sincronizado']
  }[fase];
  if (!m) { p.hidden = true; return; }
  p.hidden = false; p.className = 'sdot ' + m[0]; p.title = m[1];
  p.innerHTML = `<i></i><span>${m[1]}</span>`;
}
function desenhar() {
  atualizarPonto();
  const ui = el('syncUI'); if (!ui) return;
  const conta = st.email ? `<p class="hint">Conta: <b>${esc(st.email)}</b></p>` : '';
  if (fase === 'off') {
    ui.innerHTML = `<button class="btn pri" id="sEntrar">Entrar com Google</button>`;
    el('sEntrar').onclick = entrar;
  } else if (fase === 'carregando') {
    ui.innerHTML = conta + '<p class="hint">⟳ Um momento…</p>';
  } else if (fase === 'senha-nova') {
    ui.innerHTML = conta + `<p class="hint">Crie a <b>senha de criptografia</b>. Ela é diferente da senha do Google e <b>nunca sai deste aparelho</b>. Anote em lugar seguro: sem ela os dados da nuvem não podem ser recuperados.</p>
      <div class="cfg"><label>Senha<input type="password" id="sP1" autocomplete="new-password"></label><label>Repita a senha<input type="password" id="sP2" autocomplete="new-password"></label></div>
      <div class="row" style="margin-top:10px"><button class="btn pri" id="sCriar">Criar senha e ativar</button><button class="btn ghost" id="sSair">Cancelar</button></div>`;
    el('sCriar').onclick = () => criarSenha(el('sP1').value, el('sP2').value).catch(e => { mostrarErro(e); setFase('senha-nova'); });
    el('sSair').onclick = sair;
  } else if (fase === 'senha-trocar') {
    ui.innerHTML = conta + `<p class="hint">Escolha a nova senha de criptografia. Os outros aparelhos vão pedir a senha nova na próxima vez que sincronizarem.</p>
      <div class="cfg"><label>Nova senha<input type="password" id="sP1" autocomplete="new-password"></label><label>Repita a nova senha<input type="password" id="sP2" autocomplete="new-password"></label></div>
      <div class="row" style="margin-top:10px"><button class="btn pri" id="sSalvar">Salvar nova senha</button><button class="btn ghost" id="sCanc">Cancelar</button></div>`;
    el('sSalvar').onclick = () => trocarSenha(el('sP1').value, el('sP2').value);
    el('sCanc').onclick = () => setFase('on');
  } else if (fase === 'senha-existente') {
    ui.innerHTML = conta + `<p class="hint">Você já tem dados na nuvem. Digite sua <b>senha de criptografia</b> para desbloquear neste aparelho.</p>
      <div class="cfg"><label>Senha<input type="password" id="sP" autocomplete="current-password"></label></div>
      <div class="row" style="margin-top:10px"><button class="btn pri" id="sDesb">Desbloquear</button><button class="btn ghost" id="sSair">Sair</button></div>
      <p style="margin-top:12px"><button class="link" id="sEsqueci">Esqueceu a senha?</button></p>`;
    el('sEsqueci').onclick = esqueciSenha;
    el('sDesb').onclick = () => desbloquear(el('sP').value);
    el('sP').onkeydown = e => { if (e.key === 'Enter') desbloquear(el('sP').value); };
    el('sSair').onclick = sair;
  } else {
    const status = fase === 'enviando' ? 'Sincronizando…' : fase === 'offline' ? 'Sem internet. As mudanças são enviadas quando a conexão voltar.'
      : fase === 'erro' ? esc(erro) : st.dirty ? 'Alterações aguardando envio' : 'Sincronizado' + (ultimoSync ? ' às ' + ultimoSync.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '');
    ui.innerHTML = conta + `<p>${status}</p><p class="hint">Criptografado de ponta a ponta neste aparelho.</p>
      <div class="row"><button class="btn" id="sAgora">Sincronizar agora</button><button class="btn" id="sTrocar">Trocar senha</button><button class="btn ghost" id="sSair">Sair</button><button class="btn ghost danger" id="sApagar">Apagar dados da nuvem</button></div>`;
    el('sTrocar').onclick = () => setFase('senha-trocar');
    el('sAgora').onclick = async () => { try { const r = await baixar(); if (r && r.rev > st.rev && !st.dirty) aplicar(r, false); else await enviar(true); } catch (e) { mostrarErro(e); } };
    el('sSair').onclick = sair;
    el('sApagar').onclick = apagarNuvem;
  }
}

/* ---------- início ---------- */
desenhar();
if (st.uid) { setFase('carregando'); carregar().catch(e => { mostrarErro(e); setFase(navigator.onLine ? 'erro' : 'offline'); }); }
