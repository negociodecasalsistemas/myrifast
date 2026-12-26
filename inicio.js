// Site de apresentação + rifas abertas
import { $, $$, el, ouvir, ouvirRifas, ler, caminho, capaDe, dinheiro, tema, corDoSite, semAcento } from "./base.js";
import { icone } from "./icones.js";
import { botaoPedido } from "./pedido.js";

const bloco = ([ico, titulo, texto], passo) => `<article class="bloco"><div class="selo-ico">${icone(ico)}</div>${passo ? `<em>PASSO ${passo}</em>` : ""}<h3>${titulo}</h3><p>${texto}</p></article>`;
const titulo = (mini, grande, texto) => `<div class="titulo-secao"><span>${mini}</span><h2>${grande}</h2><p>${texto}</p></div>`;

const PASSOS = [
  ["mensagem", "Peça a sua rifa", "Chame no WhatsApp e conte o que vai sortear."],
  ["imagem", "Rifa no ar", "Ela ganha um link próprio, com a sua imagem, cores e prêmios."],
  ["pessoas", "Divulgue e venda", "O cliente escolhe o número e envia o pedido pronto."],
  ["trofeu", "Sorteie", "A roleta escolhe entre os números confirmados como pagos."]
];
const RECURSOS = [
  ["link", "Link personalizado", "Um endereço só da sua rifa, fácil de enviar no grupo."],
  ["celular", "Perfeito no celular", "Todos os números numa tela, sem precisar rolar."],
  ["mensagem", "Comanda no WhatsApp", "Nome, números, valor e chave Pix chegam prontos."],
  ["certo", "Confirmação em um toque", "Conferiu o Pix? Toque no link da comanda e confirme."],
  ["painel", "Painel do organizador", "Participantes, pagamentos pendentes e valores recebidos."],
  ["qr", "Imagem com QR code", "Divulgue a rifa com os números sempre atualizados."],
  ["trofeu", "Roleta do sorteio", "Animação na tela e imagem pronta do vencedor."],
  ["escudo", "Acesso protegido", "Só e-mails autorizados entram no painel."]
];
const PERGUNTAS = [
  ["O cliente precisa criar conta?", "Não. Ele escolhe o número, informa nome e WhatsApp e envia o pedido."],
  ["Para onde vai o dinheiro?", "Direto para a chave Pix cadastrada na rifa. O site não recebe nem guarda pagamentos."],
  ["Como o número fica reservado?", "Ele é marcado assim que o pedido é feito. O organizador confirma o pagamento ou libera o número."],
  ["Posso ter outra pessoa ajudando?", "Sim. Outros e-mails podem ser autorizados como organizadores."],
  ["Como peço a minha rifa?", "Toque no botão do WhatsApp, preencha os dados e envie. Os detalhes são combinados na conversa."]
];

// demonstração usada enquanto não houver prints enviados pelo painel (dados de exemplo)
const bolas = (total, pintadas) => Array.from({ length: total }, (_, i) => `<i class="${pintadas.includes(i + 1) ? "pintada" : ""}">${String(i + 1).padStart(2, "0")}</i>`).join("");
const quadro = (t, p, demo, nota) => `<div class="quadro"><div class="texto"><h3>${t}</h3><p>${p}</p>${nota ? `<small>${nota}</small>` : ""}</div>${demo}</div>`;
const EXEMPLOS = [
  quadro("Números que se pintam", "Cada número escolhido é marcado na hora, para ninguém comprar repetido.",
    `<div class="tela-demo"><div class="bolas-demo">${bolas(64, [3, 7, 8, 12, 19, 21, 26, 33, 34, 40, 47, 52, 55, 61])}</div></div>`, "Exemplo ilustrativo"),
  quadro("Pedido pronto na conversa", "O organizador recebe tudo organizado, com o link para confirmar o pagamento.",
    `<div class="tela-demo comanda"><b>RIFA DE EXEMPLO</b>\nNúmeros: 07, 12\nNome: Cliente Exemplo\nValor total: R$ 20,00\nSorteio: após vender tudo\nChave Pix: (sua chave)\nEnvie o comprovante nesta conversa.</div>`, "Exemplo de comanda"),
  quadro("Tudo sob controle", "Veja o que já foi pago e o que falta confirmar.",
    `<div class="tela-demo mini-painel"><div><small>Pagos</small><b>64</b></div><div><small>Aguardando</small><b>8</b></div><div><small>Livres</small><b>28</b></div><div><small>Recebido</small><b>R$ 640</b></div></div>`, "Valores de exemplo")
];

export function abrir(ancora) {
  const app = $("#app");
  document.body.classList.add("rolavel");
  app.innerHTML = `
  <header class="menu"><div>
    <a class="marca" href="/">${icone("bilhete")}<span>My <b>Rifast</b></span></a>
    <nav><a href="#rifas">Rifas</a><a href="#como">Como funciona</a><a href="#demonstracao">Demonstração</a><a href="#recursos">Recursos</a><a href="#duvidas">Dúvidas</a></nav>
    <button type="button" class="ouro-btn pedir">Pedir a minha rifa</button>
    <a class="discreto" href="/gestor" title="Painel gerencial" aria-label="Painel gerencial">${icone("cadeado")}</a>
  </div></header>

  <div class="topo-heroi"><section class="faixa heroi">
    <div>
      <span class="etiqueta">${icone("bilhete")} Rifas online com o seu link</span>
      <h1>My <em>Rifast</em></h1>
      <h2>Nunca foi tão fácil organizar uma rifa.</h2>
      <p>Uma página bonita para divulgar, números reservados na hora, pedido pronto no WhatsApp e sorteio com roleta.</p>
      <div class="botoes"><button type="button" class="ouro-btn pedir">Pedir a minha rifa ${icone("avancar")}</button><a class="claro-btn" href="#rifas">Ver rifas abertas</a></div>
      <div class="selos"><span>${icone("celular")} Funciona no celular</span><span>${icone("escudo")} Painel protegido</span><span>${icone("relogio")} Números em tempo real</span></div>
    </div>
    <div class="aparelho" aria-hidden="true"><b>Sua rifa aqui</b><small>demonstração</small><div class="bolas-demo" id="demoHeroi">${bolas(80, [])}</div></div>
  </section></div>

  <section class="faixa" id="rifas">
    ${titulo("Rifas abertas", "Escolha a sua e concorra", "Toque em uma rifa para ver os prêmios e escolher o seu número.")}
    <label class="busca">${icone("busca")}<input id="buscaCidade" type="search" placeholder="Pesquisar por cidade" aria-label="Pesquisar por cidade"></label>
    <div class="grade-rifas" id="vitrineRifas"></div>
  </section>

  <div class="alternada"><section class="faixa" id="como">
    ${titulo("Como funciona", "Do pedido ao sorteio em 4 passos", "Simples para quem organiza e para quem compra.")}
    <div class="passos-site">${PASSOS.map((p, i) => bloco(p, i + 1)).join("")}</div>
  </section></div>

  <section class="faixa" id="demonstracao">
    ${titulo("Demonstração", "Veja na prática", "Conheça o sistema por dentro.")}
    <div class="carrossel"><div class="trilho" id="trilho">${EXEMPLOS.join("")}</div></div>
    <div class="controles"><button type="button" id="antes" aria-label="Anterior">${icone("voltar")}</button><span id="pontos"></span><button type="button" id="depois" aria-label="Próximo">${icone("avancar")}</button></div>
  </section>

  <div class="alternada"><section class="faixa" id="recursos">
    ${titulo("Recursos", "Tudo que a sua rifa precisa", "Sem planilha e sem anotar número em papel.")}
    <div class="recursos">${RECURSOS.map((r) => bloco(r)).join("")}</div>
  </section></div>

  <section class="faixa" id="duvidas">
    ${titulo("Dúvidas", "Perguntas frequentes", "")}
    <div class="perguntas">${PERGUNTAS.map(([p, r]) => `<details><summary>${p}</summary><p>${r}</p></details>`).join("")}</div>
  </section>

  <section class="faixa"><div class="chamada-final">
    <h2>Pronto para criar a sua rifa?</h2><p>Chame no WhatsApp e combine os detalhes.</p>
    <button type="button" class="ouro-btn pedir">Pedir a minha rifa ${icone("avancar")}</button>
  </div></section>
  <footer class="rodape-site">
    <span class="marca">${icone("bilhete")}<span>My <b>Rifast</b></span></span>
    <span>WhatsApp: <a href="https://wa.me/5511934664498" target="_blank" rel="noopener">(11) 93466-4498</a></span>
    <span>© ${new Date().getFullYear()} My Rifast</span>
  </footer>`;
  tema("site");
  botaoPedido();
  $$(".pedir").forEach((b) => (b.onclick = () => $("#pedido").showModal()));
  ler("capas/_site").then((v) => { corDoSite(v?.cor); tema("site"); }).catch((e) => console.error(e));

  // números se pintando no aparelho do topo
  const demo = $$("#demoHeroi i");
  setInterval(() => {
    const livres = demo.filter((b) => !b.classList.contains("pintada"));
    if (livres.length < 35) demo.forEach((b) => b.classList.remove("pintada"));
    else livres[Math.floor(Math.random() * livres.length)].classList.add("pintada");
  }, 450);

  // demonstração: passa para a esquerda a cada 5 segundos
  const trilho = $("#trilho"), carrossel = trilho.parentElement;
  let atual = 0, relogio = null, toque = null;
  function ir(i) {
    const n = trilho.children.length;
    atual = (i + n) % n;
    trilho.style.transform = `translateX(-${atual * 100}%)`;
    $$("#pontos i").forEach((p, k) => p.classList.toggle("atual", k === atual));
  }
  const rodar = () => { clearInterval(relogio); relogio = setInterval(() => ir(atual + 1), 5000); };
  const montar = () => { $("#pontos").replaceChildren(...[...trilho.children].map(() => el("i"))); ir(0); rodar(); };
  $("#antes").onclick = () => { ir(atual - 1); rodar(); };
  $("#depois").onclick = () => { ir(atual + 1); rodar(); };
  carrossel.addEventListener("mouseenter", () => clearInterval(relogio));
  carrossel.addEventListener("mouseleave", rodar);
  carrossel.addEventListener("touchstart", (e) => (toque = e.touches[0].clientX), { passive: true });
  carrossel.addEventListener("touchend", (e) => { const d = e.changedTouches[0].clientX - toque; if (Math.abs(d) > 50) { ir(atual + (d < 0 ? 1 : -1)); rodar(); } });
  montar();
  // prints enviados pelo painel substituem os exemplos
  ler("capas/_vitrine").then((v) => {
    const prints = Object.entries(v || {}).sort(([a], [b]) => a.localeCompare(b)).map(([, s]) => s);
    if (!prints.length) return;
    trilho.replaceChildren(...prints.map((s) => el("div", { class: "quadro" },
      el("div", { class: "texto" }, el("h3", {}, s.legenda || "My Rifast")), el("img", { src: s.img, alt: s.legenda || "Tela do sistema" }))));
    montar();
  }).catch((e) => console.error(e));

  // rifas abertas
  const grade = $("#vitrineRifas"), busca = $("#buscaCidade"), vendidos = {}, capas = {}, escutando = new Set();
  let abertas = [];
  function cartao(r) {
    const foto = el("div", { class: "foto" });
    foto.innerHTML = icone("bilhete");
    (capas[r.slug + (r.capaEm || "")] ||= capaDe(r)).then((c) => c && foto.replaceChildren(el("img", { src: c, alt: "" })));
    const usados = Math.min(r.total, Object.keys(vendidos[r.slug] || {}).length);
    const cidade = el("em", { class: "cidade" });
    if (r.cidade) { cidade.innerHTML = icone("local"); cidade.append(r.cidade); }
    return el("a", { class: "vitrine-card", href: "/" + r.slug }, foto,
      el("div", { class: "corpo" }, el("b", {}, r.titulo), el("strong", {}, dinheiro(r.preco)),
        el("div", { class: "progresso" }, el("i", { style: `width:${(usados / r.total) * 100}%` })),
        el("small", {}, `${r.total - usados} números livres`), cidade));
  }
  function desenhar() {
    const lista = abertas.filter((r) => semAcento(r.cidade).includes(semAcento(busca.value)));
    grade.replaceChildren(...(lista.length ? lista.map(cartao)
      : [el("p", { class: "vazio" }, busca.value.trim() ? "Nenhuma rifa nessa cidade." : "Em breve, novas rifas por aqui.")]));
  }
  busca.oninput = desenhar;
  ouvirRifas((rifas) => {
    abertas = rifas.filter((r) => r.status === "aberta");
    abertas.forEach((r) => {
      if (escutando.has(r.slug)) return;
      escutando.add(r.slug);
      ouvir(caminho(r) + "numeros", (v) => { vendidos[r.slug] = v || {}; desenhar(); });
    });
    desenhar();
  });
  if (ancora) $("#" + ancora).scrollIntoView();
}
