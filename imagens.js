// Gera as imagens (rifa, relatório e vencedor) em canvas
import { dinheiro } from "./base.js";

const TEMAS = {
  brasa: { fundo: "#1b0b09", alto: "#5c120d", ouro: "#f5bd3f", texto: "#fbf1dc", cheio: ["#e0392b", "#8f130f"] },
  perfume: { fundo: "#1e1916", alto: "#4a3d34", ouro: "#e8b24a", texto: "#f7ead0", cheio: ["#f0ad3a", "#9a560f"] },
  esmeralda: { fundo: "#07140f", alto: "#124232", ouro: "#dcc078", texto: "#eef6ee", cheio: ["#2fa877", "#12593d"] },
  noite: { fundo: "#0b0d18", alto: "#222a55", ouro: "#d9c38a", texto: "#eef0fa", cheio: ["#6f7ee0", "#343d94"] }
};
const SERIFA = '"Playfair Display", Georgia, serif', SANS = "Manrope, system-ui, sans-serif";

function tela(L, A, t) {
  const c = document.createElement("canvas");
  c.width = L * 2; c.height = A * 2;
  const g = c.getContext("2d");
  g.scale(2, 2);
  const f = g.createRadialGradient(L / 2, 0, 0, L / 2, 0, A);
  f.addColorStop(0, t.alto); f.addColorStop(0.7, t.fundo);
  g.fillStyle = f; g.fillRect(0, 0, L, A);
  g.textBaseline = "middle";
  return [c, g];
}
function texto(g, s, x, y, tam, cor, alinhar = "center", peso = 400, max = 1000, fam = SANS) {
  s = String(s);
  do g.font = `${peso} ${tam}px ${fam}`; while (g.measureText(s).width > max && (tam -= 1) > 14);
  g.fillStyle = cor; g.textAlign = alinhar; g.fillText(s, x, y, max);
}
function caixa(g, x, y, w, h, cor, r = 14) { g.fillStyle = cor; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }
const png = (c) => new Promise((ok, erro) => c.toBlob((b) => (b ? ok(b) : erro(new Error("imagem"))), "image/png"));
const agora = () => new Date().toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
const carregar = (src) => new Promise((ok) => { if (!src) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

async function qrcode(g, link, x, y, lado) {
  try {
    const { default: criar } = await import("https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/+esm");
    const qr = criar(0, "M");
    qr.addData(link); qr.make();
    const n = qr.getModuleCount(), m = lado / (n + 4);
    caixa(g, x, y, lado, lado, "#fff", 14);
    g.fillStyle = "#1c0f02";
    for (let l = 0; l < n; l++) for (let k = 0; k < n; k++) if (qr.isDark(l, k)) g.fillRect(x + (k + 2) * m, y + (l + 2) * m, m + 0.3, m + 0.3);
  } catch (e) { console.error(e); }
}

export async function imagemRifa({ rifa, numeros, tomado, link, capa }) {
  await document.fonts?.ready;
  const t = TEMAS[rifa.tema] || TEMAS.brasa, L = 1080, A = 1350;
  const [c, g] = tela(L, A, t);
  texto(g, rifa.titulo, L / 2, 62, 54, t.ouro, "center", 700, 1000, SERIFA);
  const img = await carregar(capa);
  if (img) {
    const e = Math.min(230 / img.width, 270 / img.height), w = img.width * e, h = img.height * e;
    g.drawImage(img, 40 + (230 - w) / 2, 115 + (270 - h) / 2, w, h);
  }
  const x = img ? 540 : L / 2, max = img ? 500 : 700;
  texto(g, `${dinheiro(rifa.preco)} por número`, x, 140, 42, t.texto, "center", 800, max);
  rifa.premios.slice(0, 5).forEach((p, i) => texto(g, "★ " + p, x, 198 + i * 38, 26, t.texto, "center", 400, max));
  texto(g, "Sorteio: " + rifa.sorteio, x, 385, 25, t.ouro, "center", 600, max);
  await qrcode(g, link, 850, 150, 190);
  texto(g, "Acesse", 945, 128, 22, t.texto, "center", 800);

  const n = numeros.length, col = n > 100 ? (n > 200 ? 20 : 14) : 10, lin = Math.ceil(n / col);
  const passo = Math.min(1020 / col, 840 / lin), x0 = (L - passo * col) / 2;
  numeros.forEach((num, i) => {
    const cx = x0 + (i % col) * passo + passo / 2, cy = 420 + Math.floor(i / col) * passo + passo / 2, r = passo * 0.43;
    const cheio = tomado(num);
    const cor = g.createRadialGradient(cx, cy + r * 0.6, 0, cx, cy, r * 1.3);
    cor.addColorStop(0, cheio ? t.cheio[0] : "#ffffff"); cor.addColorStop(1, cheio ? t.cheio[1] : "#e8dfcf");
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fillStyle = cor; g.fill();
    texto(g, num, cx, cy + 1, Math.round(r * 0.8), cheio ? "#fff" : "#2a1704", "center", 800, r * 1.8);
  });
  texto(g, "Escolha o seu: " + link.replace(/^https?:\/\//, ""), L / 2, 1295, 30, t.ouro, "center", 800);
  texto(g, "Atualizada em " + agora(), L / 2, 1330, 18, t.texto);
  return png(c);
}

export async function imagemRelatorio({ titulo, linhas }) {
  await document.fonts?.ready;
  const colunas = linhas.length > 80 ? 3 : linhas.length > 25 ? 2 : 1;
  const por = Math.ceil(linhas.length / colunas) || 1;
  const L = 1080, A = Math.max(1080, 130 + por * 34);
  const claro = { fundo: "#f6f0e4", alto: "#fffaf0" };
  const [c, g] = tela(L, A, claro);
  texto(g, titulo, L / 2, 46, 36, "#2a1d12", "center", 700, 1000, SERIFA);
  texto(g, "Relatório · " + agora(), L / 2, 84, 18, "#66584a");
  if (!linhas.length) texto(g, "Nenhum número escolhido ainda.", L / 2, 540, 30, "#66584a");
  const w = (1040 - (colunas - 1) * 12) / colunas;
  linhas.forEach((l, i) => {
    const x = 20 + Math.floor(i / por) * (w + 12), y = 110 + (i % por) * 34, m = y + 17;
    caixa(g, x, y + 1, w, 32, l.pago ? "#fff" : "#f5dfd2", 8);
    texto(g, l.n, x + 10, m, 17, "#8a5708", "left", 800, 50);
    texto(g, l.nome, x + 56, m, 17, "#2a1d12", "left", 600, colunas === 3 ? w - 195 : w * 0.45);
    texto(g, l.telefone, x + w - 10, m, colunas === 3 ? 14 : 17, "#2a1d12", "right", 400, 130);
  });
  if (linhas.some((l) => !l.pago)) texto(g, "Fundo rosado = ainda não pagou", L / 2, A - 14, 16, "#a0432c");
  return png(c);
}

// vencedor: só nome, número e prêmio (nunca o telefone)
export async function imagemVitoria({ rifa, numero, nome, premio }) {
  await document.fonts?.ready;
  const t = TEMAS[rifa.tema] || TEMAS.brasa;
  const [c, g] = tela(1080, 1080, t);
  g.strokeStyle = t.ouro; g.lineWidth = 2; g.strokeRect(40, 40, 1000, 1000);
  texto(g, rifa.titulo, 540, 130, 36, t.ouro, "center", 600, 900, SERIFA);
  texto(g, "Parabéns", 540, 280, 130, t.texto, "center", 700, 900, SERIFA);
  texto(g, nome, 540, 480, 72, "#fff", "center", 800, 900);
  texto(g, "Número sorteado", 540, 620, 34, t.ouro);
  texto(g, numero, 540, 760, 180, t.ouro, "center", 700, 900, SERIFA);
  texto(g, premio, 540, 940, 34, t.texto, "center", 600, 900);
  return png(c);
}
