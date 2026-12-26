import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getDatabase, ref, onValue, update, get } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-database.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { firebaseConfig, SEMENTES } from "./config.js";
import { icone } from "./icones.js";

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
export const auth = getAuth(app);

export const ouvir = (c, fn, erro) => onValue(ref(db, c), (s) => fn(s.val()), erro || ((e) => console.error(c, e)));
export const ler = async (c) => (await get(ref(db, c))).val();
export const gravar = (mudancas) => update(ref(db), mudancas);

export const $ = (s, raiz = document) => raiz.querySelector(s);
export const $$ = (s, raiz = document) => [...raiz.querySelectorAll(s)];
export function el(tag, atrib = {}, ...filhos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(atrib)) {
    if (k.startsWith("on")) e[k] = v;
    else if (k === "class") e.className = v;
    else if (v !== false && v != null) e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...filhos.filter((f) => f !== null && f !== undefined && f !== false));
  return e;
}

// ---------- rifas ----------
export const RESERVADOS = ["gestor", "organizador", "sobre", "capas", "api"];
export const completar = (slug, r) => ({ premios: [], detalhes: "", retirada: "", descricao: "", cidade: "", modo: "tudo", inicio: 1, tema: "brasa", ...r, slug });
export function ouvirRifas(fn) {
  let banco = {};
  const juntar = () => Object.entries({ ...SEMENTES, ...banco })
    .map(([s, r]) => completar(s, r)).sort((a, b) => (a.ordem || 0) - (b.ordem || 0));
  return ouvir("rifas", (v) => { banco = v || {}; fn(juntar()); }, (e) => { console.error(e); fn(juntar()); });
}
// a rifa do perfume fica onde sempre esteve, para não perder quem já comprou
export const caminho = (r) => (r.slug === "perfume" ? "" : `dados/${r.slug}/`);
export const largura = (r) => (r.inicio === 0 ? Math.max(2, String(r.total - 1).length) : Math.max(3, String(r.total).length));
export const numerosDe = (r) => Array.from({ length: r.total }, (_, i) => String(i + r.inicio).padStart(largura(r), "0"));
export const capaDe = async (r) => r.capa === "banco" ? (await ler("capas/" + r.slug)) || "" : r.capa || "";

export const dinheiro = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const plural = (q) => `${q} ${q === 1 ? "número" : "números"}`;
export const fone = (t) => t.replace(/^(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");
export const novoToken = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) => x.toString(16).padStart(2, "0")).join("");

export function aviso(texto, tempo = 6000) {
  const a = $("#aviso");
  a.textContent = texto;
  a.hidden = !texto;
  clearTimeout(a._t);
  if (texto && tempo) a._t = setTimeout(() => (a.hidden = true), tempo);
}
// cor dos detalhes da tela inicial (escurecida se for clara demais, para aparecer no branco)
export function corDoSite(cor) {
  document.body.classList.toggle("tingido", /^#[0-9a-f]{6}$/i.test(cor || ""));
  if (!/^#[0-9a-f]{6}$/i.test(cor || "")) return document.body.style.removeProperty("--cor-site");
  const rgb = [1, 3, 5].map((i) => parseInt(cor.slice(i, i + 2), 16));
  const luz = (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255;
  const f = Math.min(1, 0.45 / (luz || 1));
  document.body.style.setProperty("--cor-site", `rgb(${rgb.map((v) => Math.round(v * f)).join(",")})`);
}
export const semAcento = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
export function tema(nome) {
  document.body.dataset.tema = nome;
  $('meta[name="theme-color"]').content = getComputedStyle(document.body).getPropertyValue("--fundo").trim();
}

// escolhe colunas e linhas para as bolinhas caberem todas no espaço, o maior possível
export function ajustarGrade(grade) {
  const medir = () => {
    const caixa = grade.parentElement, W = caixa.clientWidth, H = caixa.clientHeight, n = grade.children.length;
    if (!W || !H || !n) return;
    let melhor = 0, colunas = 10;
    for (let c = 5; c <= 40; c++) {
      const lado = Math.min(W / c, H / Math.ceil(n / c));
      // empate: prefere dezenas certinhas (10 ou 20 por linha)
      if (lado * (c === 10 || c === 20 ? 1.06 : 1) > melhor) { melhor = lado * (c === 10 || c === 20 ? 1.06 : 1); colunas = c; }
    }
    const lado = Math.floor(Math.min(W / colunas, H / Math.ceil(n / colunas), 58) * 10) / 10;
    const vao = Math.max(2, lado * 0.12);
    grade.style.cssText = `--d:${lado - vao}px;gap:${vao}px;grid-template-columns:repeat(${colunas},${lado - vao}px)`;
  };
  new ResizeObserver(medir).observe(grade.parentElement);
  return medir;
}

// lista em páginas: mostra só o que cabe, sem rolagem
export function paginada(caixa, altura, desenharItem, vazio) {
  let itens = [], pagina = 0;
  const lista = el("div", { class: "pag-itens" }), info = el("span");
  const voltar = el("button", { type: "button", "aria-label": "Página anterior", onclick: () => { pagina--; desenhar(); } });
  const avancar = el("button", { type: "button", "aria-label": "Próxima página", onclick: () => { pagina++; desenhar(); } });
  voltar.innerHTML = icone("voltar");
  avancar.innerHTML = icone("avancar");
  const nav = el("div", { class: "pag-nav" }, voltar, info, avancar);
  caixa.replaceChildren(lista, nav);
  function desenhar() {
    const disponivel = lista.clientHeight;
    if (!disponivel) return;
    const colunas = caixa.clientWidth >= 720 ? 2 : 1;
    const linhas = Math.max(1, Math.floor((disponivel + 6) / (altura + 6)));
    const por = linhas * colunas, paginas = Math.max(1, Math.ceil(itens.length / por));
    pagina = Math.max(0, Math.min(pagina, paginas - 1));
    lista.style.cssText = `grid-template-columns:repeat(${colunas},minmax(0,1fr));grid-auto-rows:${altura}px`;
    lista.replaceChildren(...(itens.length ? itens.slice(pagina * por, (pagina + 1) * por).map(desenharItem) : [el("p", { class: "vazio" }, typeof vazio === "function" ? vazio() : vazio)]));
    info.textContent = `${pagina + 1} de ${paginas}`;
    voltar.disabled = !pagina;
    avancar.disabled = pagina >= paginas - 1;
    nav.style.visibility = paginas > 1 ? "" : "hidden";
  }
  new ResizeObserver(desenhar).observe(lista);
  return (novos) => { if (novos) itens = novos; desenhar(); };
}
