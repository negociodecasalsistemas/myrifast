// Site de apresentação + rifas abertas. O endereço fica sempre em "/" (os menus só rolam a página).
import { $, $$, el, ouvir, ouvirRifas, ler, caminho, capaDe, dinheiro, tema, corDoSite, semAcento } from "./base.js";
import { icone } from "./icones.js";
import { botaoPedido } from "./pedido.js";

const MENU = [["rifas", "Rifas"], ["demonstracao", "Por dentro"], ["como", "Como funciona"], ["recursos", "Recursos"], ["duvidas", "Dúvidas"]];
const irPara = (lista) => lista.map(([id, nome]) => `<button type="button" data-ir="${id}">${nome}</button>`).join("");
const pedir = (classe = "") => `<button type="button" class="ouro-btn pedir ${classe}">Pedir a minha rifa ${icone("diagonal")}</button>`;
const barraUrl = (url) => `<div class="barra-url"><i></i><i></i><i></i><span>${url}</span></div>`;
const fone = (img, alt, classe = "") => `<div class="fone ${classe}"><img src="/telas/${img}.webp" alt="${alt}" loading="lazy"></div>`;
const janela = (img, alt, url) => `<div class="janela">${barraUrl(url)}<img src="/telas/${img}.webp" alt="${alt}" loading="lazy"></div>`;

// prints tirados do próprio sistema, com dados de exemplo
const DEMOS = [
  ["A rifa", "Uma página que dá vontade de participar", ["Sua imagem, seus prêmios e o preço em destaque", "Todos os números numa tela só", "Link próprio para divulgar"], fone("rifa-celular", "Página da rifa no celular") + fone("escolha", "Cliente escolhendo três números", "menor")],
  ["Escolha", "O cliente toca e reserva", ["Pode escolher vários números de uma vez", "O total aparece na hora", "Número escolhido fica pintado para todos"], fone("escolha", "Três números selecionados")],
  ["Pagamento", "Pix e pedido em dois passos", ["Chave Pix pronta para copiar", "Botão que abre o WhatsApp", "Sem cadastro e sem senha"], fone("pix", "Tela do Pix")],
  ["Comanda", "O pedido chega organizado", ["Números, nome, WhatsApp e valor", "Link para confirmar o pagamento", "O organizador confere o Pix antes"], `<div class="comanda"><b>CESTA DE NATAL</b>\nNúmeros: 002, 018, 020\nNome: Cliente Exemplo\nWhatsApp: (11) 90000-0000\nValor total: R$ 30,00\nChave Pix: (sua chave)\nEnvie o comprovante nesta conversa.\n\nConfirmação (somente organizador):\nlink do pedido</div>`],
  ["Painel", "Quem pagou e quem falta", ["Totais recebidos e a confirmar", "Confirme, libere ou marque números", "Conversa no WhatsApp em um toque"], janela("painel-pc", "Painel do organizador no computador", "myrifast.vercel.app/sua-rifa/organizador")],
  ["Divulgação", "Imagem pronta para o grupo", ["Gerada com os números atualizados", "Com QR code e link da rifa", "Compartilhe ou baixe"], `<img src="/telas/divulgacao.webp" alt="Imagem de divulgação com QR code" loading="lazy">`],
  ["Sorteio", "A roleta que todo mundo quer ver", ["Só entram os números pagos", "Modo de teste antes de valer", "Imagem pronta do vencedor"], fone("sorteio", "Roleta do sorteio")]
];
const quadro = ([, titulo, itens, cena], i) => `<div class="quadro"><div><div class="numero-slide">0${i + 1}</div><h3>${titulo}</h3><ul>${itens.map((t) => `<li>${icone("certo")}<span>${t}</span></li>`).join("")}</ul><small>Tela do sistema com dados de exemplo</small></div><div class="cena">${cena}</div></div>`;

const PASSOS = [
  ["mensagem", "Peça a sua", "Chame no WhatsApp e conte o que vai sortear."],
  ["imagem", "Rifa no ar", "Ela ganha um link próprio, com a sua imagem e os prêmios."],
  ["pessoas", "Divulgue", "O cliente escolhe o número e envia o pedido pronto."],
  ["trofeu", "Sorteie", "A roleta escolhe entre os números pagos."]
];
const card = ([ico, titulo, texto]) => `<article class="bloco surge"><div class="selo-ico">${icone(ico)}</div><h3>${titulo}</h3><p>${texto}</p></article>`;
const PERGUNTAS = [
  ["O cliente precisa criar conta?", "Não. Ele escolhe o número, informa nome e WhatsApp e envia o pedido."],
  ["Para onde vai o dinheiro?", "Direto para a chave Pix cadastrada na rifa. O site não recebe nem guarda pagamentos."],
  ["Como o número fica reservado?", "Ele é marcado assim que o pedido é feito. O organizador confirma o pagamento ou libera o número."],
  ["Posso ter outra pessoa ajudando?", "Sim. Outros e-mails podem ser autorizados como organizadores."],
  ["Como peço a minha rifa?", "Toque no botão, preencha os dados e envie pelo WhatsApp. Os detalhes são combinados na conversa."]
];
const FAIXA = ["Link exclusivo", "Números em tempo real", "Pix direto para você", "Sorteio com roleta", "Feito para o celular", "Imagem com QR code"];

export function abrir() {
  const app = $("#app");
  document.body.classList.add("rolavel");
  app.innerHTML = `
  <header class="menu"><div class="largo">
    <div class="pilha"><button type="button" class="marca" data-ir="inicio">My Rifast<i></i></button><nav>${irPara(MENU)}</nav></div>
    <div class="acoes-menu"><a class="pilula escura" href="/gestor" aria-label="Painel">${icone("escudo")}<span>Painel</span></a>${pedir()}</div>
  </div></header>

  <section class="largo abre" id="inicio">
    <div>
      <span class="contagem"><i></i><span id="contagem">Rifas online com o seu link</span></span>
      <h1><span>My Rifast.</span>Nunca foi tão fácil <em>organizar uma rifa</em>.</h1>
      <p class="apoio">Uma página bonita para divulgar, números reservados na hora, pedido pronto no WhatsApp e sorteio com roleta.</p>
      <form class="procura" id="procura">${icone("busca")}<input id="buscaCidade" type="search" placeholder="Qual é a sua cidade?" aria-label="Pesquisar por cidade"><button class="pilula escura">Encontrar</button></form>
      <div class="cidades" id="cidades"></div>
      <div class="marcas"><span>${icone("certo")} Sem cadastro para comprar</span><span>${icone("certo")} Link exclusivo</span><span>${icone("certo")} Sorteio na tela</span></div>
    </div>
    <div class="palco">
      ${janela("rifa-pc", "Rifa de exemplo no computador", "myrifast.vercel.app/sua-rifa")}
      ${fone("rifa-celular", "Rifa no celular", "f1")}${fone("painel", "Painel do organizador", "f2")}
      <div class="alerta"><span>${icone("mensagem")}</span><div><b>Novo pedido no WhatsApp</b><small>Exemplo: números 002, 018 e 020</small></div></div>
    </div>
  </section>

  <div class="faixa-preta" aria-hidden="true"><div>${[...FAIXA, ...FAIXA, ...FAIXA, ...FAIXA].map((t) => `<span>${t}</span>`).join("")}</div></div>

  <section class="largo secao" id="rifas">
    <div class="cabeca">
      <div><span class="olho">Nossas rifas</span><h2>Escolha a sua e <em>concorra</em></h2><p class="apoio" id="resumoRifas"></p></div>
      <select id="ordem" aria-label="Ordenar"><option value="">Mais antigas</option><option value="novas">Mais novas</option><option value="preco">Menor preço</option></select>
    </div>
    <label class="procura na-lista">${icone("busca")}<input id="buscaRifa" type="search" placeholder="Pesquisar por cidade ou nome da rifa" aria-label="Pesquisar rifas"></label>
    <div class="filtros" id="filtros"></div>
    <div class="catalogo" id="vitrineRifas"></div>
  </section>

  <div class="palestra" id="demonstracao"><section class="largo secao">
    <div class="cabeca"><div><span class="olho">Por dentro</span><h2>Veja o sistema <em>funcionando</em></h2></div></div>
    <div class="janelao"><div class="trilho" id="trilho">${DEMOS.map(quadro).join("")}</div></div>
    <div class="abas-demo" id="abasDemo"></div>
  </section></div>

  <section class="largo secao lado" id="como">
    <div><span class="olho">Como funciona</span><h2>Do pedido ao sorteio em <em>4 passos</em></h2><p class="apoio">Simples para quem organiza e para quem compra.</p>${pedir("grande")}</div>
    <div class="passos-site">${PASSOS.map(([ico, t, x], i) => `<article class="bloco surge"><div class="linha-ico"><div class="selo-ico">${icone(ico)}</div><em>0${i + 1}</em></div><h3>${t}</h3><p>${x}</p></article>`).join("")}</div>
  </section>

  <section class="largo secao" id="recursos">
    <span class="olho">Recursos</span><h2>Tudo que a sua rifa <em>precisa</em></h2>
    <div class="mosaico">
      <article class="bloco grande surge"><div class="selo-ico">${icone("painel")}</div><h3>Painel do organizador</h3><p>Participantes, pagamentos pendentes e valores recebidos, sem planilha.</p>${janela("painel-pc", "Painel do organizador", "painel da sua rifa")}</article>
      ${card(["link", "Link personalizado", "Um endereço só da sua rifa, fácil de enviar no grupo."])}
      <article class="bloco alto surge"><div class="selo-ico">${icone("qr")}</div><h3>Imagem com QR code</h3><p>Para divulgar com os números atualizados.</p><img src="/telas/divulgacao.webp" alt="Imagem de divulgação" loading="lazy"></article>
      ${card(["celular", "Perfeito no celular", "Todos os números numa tela, sem precisar rolar."])}
      ${card(["mensagem", "Comanda no WhatsApp", "Nome, números, valor e chave Pix chegam prontos."])}
      ${card(["certo", "Confirmação em um toque", "Conferiu o Pix? Toque no link da comanda e confirme."])}
      ${card(["trofeu", "Roleta do sorteio", "Animação na tela e imagem pronta do vencedor."])}
      ${card(["escudo", "Acesso protegido", "Só e-mails autorizados entram no painel."])}
    </div>
  </section>

  <section class="largo secao lado" id="duvidas">
    <div><span class="olho">Dúvidas</span><h2>Perguntas <em>frequentes</em></h2><p class="apoio">Ficou outra dúvida? Chame no WhatsApp.</p></div>
    <div class="perguntas">${PERGUNTAS.map(([p, r]) => `<details><summary>${p}${icone("mais")}</summary><p>${r}</p></details>`).join("")}</div>
  </section>

  <section class="largo secao"><div class="final">
    <div><h2>Pronto para criar a <em>sua rifa</em>?</h2><p>Chame no WhatsApp e combine os detalhes.</p>${pedir("grande")}</div>
    ${fone("rifa-celular", "Rifa no celular")}
  </div></section>

  <footer class="rodape-site"><div class="largo">
    <div><span class="marca">My Rifast<i></i></span><p>Nunca foi tão fácil organizar uma rifa.</p></div>
    <div><b>Navegar</b>${irPara(MENU)}</div>
    <div><b>Contato</b><a href="https://wa.me/5511934664498" target="_blank" rel="noopener">WhatsApp (11) 93466-4498</a><a href="/gestor">Painel gerencial</a></div>
    <div><p>© ${new Date().getFullYear()} My Rifast</p></div>
  </div></footer>`;

  tema("site");
  botaoPedido();
  $$(".pedir").forEach((b) => (b.onclick = () => $("#pedido").showModal()));
  // rola até a seção sem mudar o endereço
  const rolar = (id) => window.scrollTo({ top: id === "inicio" ? 0 : $("#" + id).getBoundingClientRect().top + scrollY - 70, behavior: "smooth" });
  $$("[data-ir]").forEach((b) => (b.onclick = () => rolar(b.dataset.ir)));
  ler("capas/_site").then((v) => { corDoSite(v?.cor); tema("site"); }).catch((e) => console.error(e));

  const olhar = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add("visto"), olhar.unobserve(e.target))), { threshold: 0.1 });
  $$(".surge").forEach((e) => olhar.observe(e));

  // ---------- demonstração: passa para a esquerda a cada 3 segundos ----------
  const trilho = $("#trilho"), abas = $("#abasDemo");
  let nomes = DEMOS.map((d) => d[0]), atual = 0, relogio = null, toque = null;
  function ir(i) {
    atual = (i + nomes.length) % nomes.length;
    trilho.style.transform = `translateX(-${atual * 100}%)`;
    [...abas.children].forEach((b, k) => { b.classList.remove("atual"); if (k === atual) { void b.offsetWidth; b.classList.add("atual"); } });
    clearTimeout(relogio);
    relogio = setTimeout(() => ir(atual + 1), 3000);
  }
  function montar() {
    abas.style.setProperty("--n", nomes.length);
    abas.replaceChildren(...nomes.map((n, i) => { const b = el("button", { type: "button", "aria-label": n, onclick: () => ir(i) }, el("i"), el("span", {}, n)); return b; }));
    ir(0);
  }
  trilho.addEventListener("touchstart", (e) => (toque = e.touches[0].clientX), { passive: true });
  trilho.addEventListener("touchend", (e) => { const d = e.changedTouches[0].clientX - toque; if (Math.abs(d) > 50) ir(atual + (d < 0 ? 1 : -1)); });
  montar();
  // prints enviados pelo painel (aba Vitrine) entram na frente
  ler("capas/_vitrine").then((v) => {
    const prints = Object.entries(v || {}).sort(([a], [b]) => a.localeCompare(b)).map(([, s]) => s);
    if (!prints.length) return;
    trilho.prepend(...prints.map((s) => el("div", { class: "quadro" },
      el("div", {}, el("h3", {}, s.legenda || "My Rifast")), el("div", { class: "cena" }, el("img", { src: s.img, alt: s.legenda || "Tela do sistema" })))));
    nomes = [...prints.map((s) => s.legenda || "Destaque"), ...nomes];
    montar();
  }).catch((e) => console.error(e));

  // ---------- rifas abertas ----------
  const grade = $("#vitrineRifas"), busca = $("#buscaCidade"), vendidos = {}, sorteadas = {}, capas = {}, escutando = new Set();
  let abertas = [];
  function cartao(r) {
    const foto = el("div", { class: "foto" });
    // pausadas ficam em preto e branco, como portfólio
    const parada = r.status !== "aberta";
    const selo = parada
      ? el("span", { class: "preco-selo" }, sorteadas[r.slug] ? "Encerrada" : "Indisponível")
      : el("span", { class: "preco-selo" }, dinheiro(r.preco), el("small", {}, " / número"));
    const sobre = el("div", { class: "sobreposto" });
    sobre.innerHTML = `<b>Ver rifa</b><span>${icone("diagonal")}</span>`;
    sobre.hidden = parada;
    foto.append(el("span", { class: "sem" }, r.titulo), selo, sobre);
    (capas[r.slug + (r.capaEm || "")] ||= capaDe(r)).then((c) => c && foto.replaceChildren(el("img", { src: c, alt: "" }), selo, sobre));
    const usados = Math.min(r.total, Object.keys(vendidos[r.slug] || {}).length);
    const cidade = el("em", { class: "cidade" });
    if (r.cidade) { cidade.innerHTML = icone("local"); cidade.append(r.cidade); }
    const url = el("div", { class: "barra-url" });
    url.innerHTML = "<i></i><i></i><i></i><span></span>";
    url.lastChild.textContent = `${location.host}/${r.slug}`;
    // pausada: só aparece, não abre
    return el(parada ? "div" : "a", { class: "vitrine-card" + (parada ? " parada" : ""), href: parada ? null : "/" + r.slug }, url, foto,
      el("div", { class: "corpo" }, el("b", {}, r.titulo),
        parada ? null : el("div", { class: "progresso" }, el("i", { style: `width:${(usados / r.total) * 100}%` })),
        el("small", {}, parada ? "Essa rifa não está mais disponível" : `${r.total - usados} de ${r.total} números livres`), cidade));
  }
  // convite discreto, sempre abaixo das rifas
  function convite() {
    const c = el("div", { class: "convite" });
    c.innerHTML = `<span>Sua rifa pode estar aqui</span>${pedir()}`;
    $("button", c).onclick = () => $("#pedido").showModal();
    return c;
  }
  function desenhar() {
    const q = semAcento(busca.value), ordem = $("#ordem").value;
    const lista = abertas.filter((r) => semAcento(r.cidade).includes(q) || semAcento(r.titulo).includes(q));
    if (ordem === "preco") lista.sort((a, b) => a.preco - b.preco);
    if (ordem === "novas") lista.reverse();
    lista.sort((a, b) => (a.status !== "aberta") - (b.status !== "aberta")); // abertas sempre primeiro
    grade.replaceChildren(...lista.map(cartao));
    if (!lista.length && q) grade.append(el("p", { class: "vazio" }, "Nenhuma rifa encontrada."));
    grade.append(convite());
    $("#resumoRifas").textContent = `${lista.length} ${lista.length === 1 ? "rifa encontrada" : "rifas encontradas"}. Toque para ver os prêmios e escolher o número.`;
    $$("#filtros button").forEach((b) => b.classList.toggle("ativa", semAcento(b.dataset.cidade) === q));
  }
  function atalhos() {
    const cidades = [...new Set(abertas.map((r) => r.cidade).filter(Boolean))];
    const botao = (nome, cidade, ir) => el("button", { type: "button", "data-cidade": cidade, onclick: () => { busca.value = $("#buscaRifa").value = cidade; desenhar(); if (ir) rolar("rifas"); } }, nome);
    $("#filtros").replaceChildren(botao("Todas", ""), ...cidades.map((c) => botao(c, c)));
    $("#cidades").replaceChildren(...(cidades.length ? ["Cidades:", ...cidades.slice(0, 4).map((c) => botao(c, c, true))] : []));
  }
  // as duas barras de pesquisa (topo e lista) andam juntas
  busca.oninput = () => { $("#buscaRifa").value = busca.value; desenhar(); };
  $("#buscaRifa").oninput = (e) => { busca.value = e.target.value; desenhar(); };
  $("#ordem").onchange = desenhar;
  $("#procura").onsubmit = (e) => { e.preventDefault(); desenhar(); rolar("rifas"); };
  ouvirRifas((rifas) => {
    abertas = rifas.filter((r) => r.status === "aberta" || r.status === "pausada"); // arquivadas não aparecem
    const vendendo = abertas.filter((r) => r.status === "aberta").length;
    $("#contagem").textContent = vendendo ? `${vendendo} ${vendendo === 1 ? "rifa aberta" : "rifas abertas"} agora` : "Rifas online com o seu link";
    abertas.forEach((r) => {
      if (escutando.has(r.slug)) return;
      escutando.add(r.slug);
      ouvir(caminho(r) + "numeros", (v) => { vendidos[r.slug] = v || {}; desenhar(); });
      ouvir("resultados/" + r.slug, (v) => { sorteadas[r.slug] = !!v; desenhar(); });
    });
    atalhos();
    desenhar();
  });
}
