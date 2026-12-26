// Tela de login (organizador e gestor)
import { GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { $, auth, aviso, ler, tema, corDoSite } from "./base.js";

const ERROS = {
  "auth/invalid-credential": "E-mail ou senha incorretos.",
  "auth/wrong-password": "E-mail ou senha incorretos.",
  "auth/user-not-found": "E-mail ou senha incorretos.",
  "auth/invalid-email": "E-mail inválido.",
  "auth/email-already-in-use": "Esse e-mail já tem conta. Use \"Esqueci minha senha\".",
  "auth/weak-password": "A senha precisa ter pelo menos 6 caracteres.",
  "auth/too-many-requests": "Muitas tentativas. Aguarde alguns minutos.",
  "auth/operation-not-allowed": "O login por e-mail e senha não está ativado no Firebase."
};
const falha = (e) => aviso(ERROS[e.code] || "Falha no login: " + e.code + ". Abra o link no Chrome ou Safari.");
const VERIFIQUE = "Enviamos um link de confirmação para o seu e-mail (olhe o lixo eletrônico). Toque no link e depois entre novamente.";
export const sair = () => signOut(auth).then(() => location.reload());

// permitido(user) diz se a conta pode entrar; dentro(user) monta o painel
export function exigirLogin({ titulo, voltar, permitido, dentro }) {
  const app = $("#app");
  // login e painéis usam o mesmo tema do site
  tema("painel");
  ler("capas/_site").then((v) => { corDoSite(v?.cor); tema("painel"); }).catch((e) => console.error(e));
  function formulario() {
    app.innerHTML = `
    <main class="tela centro">
      <form id="formLogin" class="cartao-login">
        <span class="logo">My Rifast<i></i></span>
        <h1></h1>
        <label>E-mail<input id="email" type="email" required autocomplete="username" autocapitalize="none" placeholder="seu@email.com"></label>
        <label>Senha<input id="senha" type="password" required minlength="6" autocomplete="current-password" placeholder="mínimo 6 caracteres"></label>
        <button type="button" class="link" id="verSenha">Mostrar senha</button>
        <button class="btn">Entrar</button>
        <button type="button" class="btn sec" id="google">Entrar com Google</button>
        <div class="linha-links">
          <button type="button" class="link" id="criarSenha">Primeiro acesso: criar senha</button>
          <button type="button" class="link" id="esqueci">Esqueci minha senha</button>
        </div>
        <a class="link" id="volta">Ver a rifa</a>
      </form>
    </main>`;
    $("#formLogin h1").textContent = titulo;
    $("#volta").href = voltar;
    if (voltar === "/") $("#volta").textContent = "Voltar ao site";
    const email = () => $("#email").value.trim().toLowerCase();
    $("#google").onclick = () => signInWithPopup(auth, new GoogleAuthProvider()).catch(falha);
    $("#formLogin").onsubmit = async (e) => {
      e.preventDefault();
      aviso("Entrando…", 0);
      try {
        const { user } = await signInWithEmailAndPassword(auth, email(), $("#senha").value);
        if (!user.emailVerified) { await sendEmailVerification(user); await signOut(auth); aviso(VERIFIQUE, 0); }
        else aviso("");
      } catch (err) { falha(err); }
    };
    $("#criarSenha").onclick = async () => {
      if (!email() || $("#senha").value.length < 6) return aviso("Preencha o e-mail e a senha que deseja criar (mínimo 6).");
      try {
        const { user } = await createUserWithEmailAndPassword(auth, email(), $("#senha").value);
        await sendEmailVerification(user);
        await signOut(auth);
        aviso(VERIFIQUE, 0);
      } catch (err) { falha(err); }
    };
    $("#esqueci").onclick = async () => {
      if (!email()) return aviso("Digite o seu e-mail.");
      try { await sendPasswordResetEmail(auth, email()); aviso("Se essa conta existir, você receberá um e-mail para criar nova senha."); }
      catch (err) { falha(err); }
    };
    $("#verSenha").onclick = () => {
      const oculta = $("#senha").type === "password";
      $("#senha").type = oculta ? "text" : "password";
      $("#verSenha").textContent = oculta ? "Ocultar senha" : "Mostrar senha";
    };
  }
  let montado = false;
  onAuthStateChanged(auth, async (user) => {
    if (montado) { if (!user) location.reload(); return; }
    if (user?.emailVerified && (await permitido(user).catch(() => false))) { montado = true; aviso(""); return dentro(user); }
    if (!$("#formLogin")) formulario();
    if (user?.emailVerified) { await signOut(auth); aviso("Essa conta não tem permissão.", 0); }
  });
}
