// Apresentação do sistema, em telas que se passam para o lado (sem rolagem)
import { $, $$, ler, tema, corDoSite } from "./base.js";
import { icone } from "./icones.js";
import { botaoPedido } from "./pedido.js";

const item = (ico, titulo, texto) => `<li>${icone(ico)}<div><b>${titulo}</b><span>${texto}</span></div></li>`;
const TELAS = [
  ["Sua rifa com cara profissional", "Uma página própria, com o seu link, para divulgar onde quiser.", [
    item("link", "Link personalizado", "Cada rifa tem o seu endereço, fácil de mandar no grupo."),
    item("celular", "Feito para o celular", "Os números aparecem numa tela só, para escolher e reservar."),
    item("imagem", "Imagem para divulgar", "Gerada com os números atualizados e QR code.")]],
  ["Como o cliente compra", "Poucos toques, sem criar conta.", [
    item("bilhete", "Escolhe os números", "Os já escolhidos ficam marcados para todos."),
    item("mensagem", "Envia pelo WhatsApp", "O pedido chega pronto, com nome, números e valor."),
    item("certo", "Paga no Pix", "O organizador confere o comprovante e confirma.")]],
  ["Controle do organizador", "Tudo em um painel com acesso protegido.", [
    item("painel", "Participantes e valores", "Quem pagou, quem falta e quanto já entrou."),
    item("trofeu", "Sorteio com roleta", "Só entram os números confirmados como pagos."),
    item("data", "Relatório em imagem", "A lista completa para guardar ou compartilhar.")]]
];

export function abrir() {
  $("#app").innerHTML = `
  <main class="tela inicio sobre">
    <header class="topo-site">
      <a class="discreto" href="/" aria-label="Voltar para as rifas">${icone("voltar")}</a>
      <a class="marca" href="/">${icone("bilhete")}<span>My<b>Rifast</b></span></a>
      <span class="discreto vago"></span>
    </header>
    <div id="slides">${TELAS.map(([t, s, itens]) => `<section class="slide"><h1>${t}</h1><p>${s}</p><ul>${itens.join("")}</ul></section>`).join("")}</div>
    <nav class="paginas"><button type="button" id="antes" aria-label="Anterior">${icone("voltar")}</button><span id="pontos">${TELAS.map(() => "<i></i>").join("")}</span><button type="button" id="depois" aria-label="Próximo">${icone("avancar")}</button></nav>
    <footer class="pe-site"><a class="btn contorno" href="/">Ver as rifas</a></footer>
  </main>`;
  tema("site");
  botaoPedido();
  ler("capas/_site").then((v) => corDoSite(v?.cor)).catch((e) => console.error(e));
  let n = 0, toque = null;
  const mostrar = (i) => {
    n = Math.max(0, Math.min(i, TELAS.length - 1));
    $$(".slide").forEach((s, k) => s.classList.toggle("atual", k === n));
    $$("#pontos i").forEach((p, k) => p.classList.toggle("atual", k === n));
    $("#antes").disabled = !n;
    $("#depois").disabled = n === TELAS.length - 1;
  };
  $("#antes").onclick = () => mostrar(n - 1);
  $("#depois").onclick = () => mostrar(n + 1);
  $("#slides").addEventListener("touchstart", (e) => (toque = e.touches[0].clientX), { passive: true });
  $("#slides").addEventListener("touchend", (e) => { const d = e.changedTouches[0].clientX - toque; if (Math.abs(d) > 50) mostrar(n + (d < 0 ? 1 : -1)); });
  mostrar(0);
}
