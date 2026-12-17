// Configuração pública do Firebase.
// Estes valores NÃO são segredos: todo app web do Firebase os expõe no navegador.
// Quem protege os dados são as regras em firestore.rules (cada conta só acessa
// os próprios documentos) e a criptografia feita no aparelho (sync.js) —
// o banco só guarda texto cifrado.
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyAAd-dw--nhzKLiOS1iQEErs0q1VGiuka8",
  authDomain: "organizador-cartao-448e.firebaseapp.com",
  projectId: "organizador-cartao-448e",
  storageBucket: "organizador-cartao-448e.firebasestorage.app",
  messagingSenderId: "256227968675",
  appId: "1:256227968675:web:2ca29dd72d68500139e116"
};
