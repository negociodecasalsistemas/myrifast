// Tela inicial: vitrine das rifas abertas
import { $, el, ouvir, ouvirRifas, ler, caminho, capaDe, dinheiro, tema, corDoSite, semAcento } from "./base.js";
import { icone } from "./icones.js";
import { botaoPedido } from "./pedido.js";

export function abrir() {
  $("#app").innerHTML = `
  <main class="tela inicio">
    <header class="topo-site">
      <a class="marca" href="/">${icone("bilhete")}<span>My<b>Rifast</b></span></a>
      <a class="discreto" href="/gestor" title="Painel gerencial" aria-label="Painel gerencial">${icone("cadeado")}</a>
    </header>
    <div class="heroi">
      <h1>Sua sorte começa <em>aqui</em></h1>
      <p>Escolha a rifa, garanta o seu número e concorra.</p>
    </div>
    <label class="busca">${icone("busca")}<input id="buscaCidade" type="search" placeholder="Pesquisar por cidade" aria-label="Pesquisar por cidade"></label>
    <div id="vitrineRifas"></div>
    <nav class="paginas"><button type="button" id="antes" aria-label="Página anterior">${icone("voltar")}</button><span id="pontos"></span><button type="button" id="depois" aria-label="Próxima página">${icone("avancar")}</button></nav>
    <footer class="pe-site"><a class="btn contorno" href="/sobre">Conheça o sistema ${icone("avancar")}</a></footer>
  </main>`;
  tema("site");
  botaoPedido();
  ler("capas/_site").then((v) => corDoSite(v?.cor)).catch((e) => console.error(e));

  const grade = $("#vitrineRifas"), busca = $("#buscaCidade");
  let abertas = [], pagina = 0, paginas = 1;
  const vendidos = {}, escutando = new Set(), capas = {};

  function cartao(r, i) {
    const quadro = el("div", { class: "foto" });
    quadro.innerHTML = icone("bilhete");
    const chave = r.slug + (r.capaEm || "");
    (capas[chave] ||= capaDe(r)).then((c) => { if (c) quadro.replaceChildren(el("img", { src: c, alt: "" })); });
    const livres = r.total - Object.keys(vendidos[r.slug] || {}).length;
    const cidade = el("em", { class: "cidade" });
    cidade.innerHTML = r.cidade ? icone("local") : "";
    cidade.append(r.cidade);
    return el("a", { class: "vitrine-card", href: "/" + r.slug, style: `animation-delay:${i * 70}ms` },
      quadro,
      el("div", { class: "corpo" },
        el("b", {}, r.titulo),
        el("strong", {}, dinheiro(r.preco)),
        el("div", { class: "progresso" }, el("i", { style: `width:${Math.max(0, 100 - (livres / r.total) * 100)}%` })),
        el("small", {}, `${Math.max(0, livres)} números livres`),
        cidade));
  }

  function desenhar() {
    const lista = abertas.filter((r) => semAcento(r.cidade).includes(semAcento(busca.value)));
    const W = grade.clientWidth, H = grade.clientHeight;
    if (!W || !H) return;
    const vao = 12;
    const colunas = Math.max(1, Math.min(4, Math.floor((W + vao) / (W < 520 ? 150 : 230))));
    const linhas = Math.max(1, Math.floor((H + vao) / 250));
    const por = colunas * linhas;
    paginas = Math.max(1, Math.ceil(lista.length / por));
    pagina = Math.max(0, Math.min(pagina, paginas - 1));
    const visiveis = lista.slice(pagina * por, (pagina + 1) * por);
    const usadas = Math.max(1, Math.min(colunas, visiveis.length));
    const altura = Math.floor(Math.min(390, (H - (linhas - 1) * vao) / linhas));
    const larguraCartao = Math.min(280, (W - (colunas - 1) * vao) / colunas);
    grade.style.cssText = `grid-template-columns:repeat(${usadas},${larguraCartao}px);grid-auto-rows:${altura}px`;
    grade.replaceChildren(...(visiveis.length ? visiveis.map(cartao)
      : [el("p", { class: "vazio" }, busca.value.trim() ? "Nenhuma rifa nessa cidade." : "Em breve, novas rifas por aqui.")]));
    if (!visiveis.length) grade.style.gridTemplateColumns = "1fr";
    $(".paginas").style.visibility = paginas > 1 ? "" : "hidden";
    $("#pontos").textContent = `${pagina + 1} de ${paginas}`;
    $("#antes").disabled = !pagina;
    $("#depois").disabled = pagina >= paginas - 1;
  }
  const virar = (d) => { pagina += d; desenhar(); };
  $("#antes").onclick = () => virar(-1);
  $("#depois").onclick = () => virar(1);
  let toque = null;
  grade.addEventListener("touchstart", (e) => (toque = e.touches[0].clientX), { passive: true });
  grade.addEventListener("touchend", (e) => { const d = e.changedTouches[0].clientX - toque; if (Math.abs(d) > 50) virar(d < 0 ? 1 : -1); });
  busca.oninput = () => { pagina = 0; desenhar(); };
  new ResizeObserver(desenhar).observe(grade);
  ouvirRifas((rifas) => {
    abertas = rifas.filter((r) => r.status === "aberta");
    abertas.forEach((r) => {
      if (escutando.has(r.slug)) return;
      escutando.add(r.slug);
      ouvir(caminho(r) + "numeros", (v) => { vendidos[r.slug] = v || {}; desenhar(); });
    });
    desenhar();
  });
}
