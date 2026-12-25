// Página pública da rifa
import { $, el, ouvir, ouvirRifas, ler, corDoSite, semAcento, gravar, caminho, numerosDe, capaDe, dinheiro, plural, fone, novoToken, aviso, tema, ajustarGrade, paginada } from "./base.js";

function claroEscuro(botao) {
  const aplicar = () => {
    const claro = document.body.classList.contains("claro");
    botao.textContent = claro ? "🌙" : "☀️";
    botao.setAttribute("aria-label", claro ? "Usar tema escuro" : "Usar tema claro");
  };
  botao.onclick = () => { document.body.classList.toggle("claro"); tema(document.body.dataset.tema); aplicar(); };
  aplicar();
}

// para onde vão os pedidos de "Criar minha rifa"
const ZAP_PEDIDOS = "5511934664498";

export function inicio() {
  $("#app").innerHTML = `
  <main class="tela inicio">
    <header class="barra">
      <button type="button" class="icone" id="tema"></button>
      <h1>Rifas</h1>
      <a class="icone" href="/gestor" title="Painel gerencial" aria-label="Painel gerencial">🔒</a>
    </header>
    <p class="chamada">Escolha a sua rifa e concorra</p>
    <input id="buscaCidade" type="search" placeholder="🔍 Pesquisar por cidade" aria-label="Pesquisar por cidade">
    <div id="vitrineRifas" class="pag"></div>
    <button type="button" class="btn" id="criarRifa">✨ Criar minha rifa</button>
  </main>
  <dialog id="pedido">
    <form id="formPedido">
      <h2>Criar minha rifa</h2>
      <p>Preencha e envie pelo WhatsApp. Acertamos os detalhes por lá.</p>
      <label>Seu nome<input name="nome" required minlength="2" maxlength="60" autocomplete="name"></label>
      <label>Sua cidade<input name="cidade" required maxlength="40" placeholder="Cidade - UF"></label>
      <label>O que vai ser sorteado?<input name="premio" required maxlength="100"></label>
      <div class="dois">
        <label>Quantos números<input name="total" type="number" min="10" max="300" required></label>
        <label>Valor de cada (R$)<input name="valor" type="number" min="1" step="0.01" required></label>
      </div>
      <button class="btn zap">Enviar no WhatsApp</button>
      <button type="button" class="link" id="fecharPedido">Cancelar</button>
    </form>
  </dialog>`;
  tema("site");
  claroEscuro($("#tema"));
  ler("capas/_site").then((v) => { corDoSite(v?.cor); tema("site"); }).catch((e) => console.error(e));

  let abertas = [];
  const busca = $("#buscaCidade");
  const mostrar = paginada($("#vitrineRifas"), 108, (r) => {
    const img = el("img", { alt: "" });
    capaDe(r).then((c) => (c ? (img.src = c) : img.replaceWith(el("span", { class: "sem-capa" }, "🎟️"))));
    return el("a", { class: "cartaz", href: "/" + r.slug }, img,
      el("span", { class: "texto-cartaz" }, el("b", {}, r.titulo), el("strong", {}, dinheiro(r.preco)), el("small", {}, r.sorteio)),
      r.cidade ? el("em", { class: "cidade" }, "📍 " + r.cidade) : null);
  }, () => (busca.value.trim() ? "Nenhuma rifa nessa cidade." : "Nenhuma rifa aberta no momento."));
  const filtrar = () => mostrar(abertas.filter((r) => semAcento(r.cidade).includes(semAcento(busca.value))));
  busca.oninput = filtrar;
  ouvirRifas((rifas) => { abertas = rifas.filter((r) => r.status === "aberta"); filtrar(); });

  $("#criarRifa").onclick = () => $("#pedido").showModal();
  $("#fecharPedido").onclick = () => $("#pedido").close();
  $("#formPedido").onsubmit = (e) => {
    e.preventDefault();
    const f = e.target.elements;
    const msg = ["✨ *QUERO CRIAR MINHA RIFA*", "━━━━━━━━━━━━━━",
      `👤 *Nome:* ${f.nome.value.trim()}`, `📍 *Cidade:* ${f.cidade.value.trim()}`, `🎁 *Sorteio de:* ${f.premio.value.trim()}`,
      `🔢 *Quantidade de números:* ${f.total.value}`, `💰 *Valor de cada:* ${dinheiro(Number(f.valor.value))}`].join("\n");
    window.open(`https://wa.me/${ZAP_PEDIDOS}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
    $("#pedido").close();
  };
}

export function abrir(slug) {
  let rifa = null, numeros = {}, todos = [], parar = null, medir = null, faltaEnviar = false, escolhidos = [];
  const selecionados = new Set();

  $("#app").innerHTML = `
  <main class="tela rifa">
    <section class="info">
      <div class="barra">
        <button type="button" class="icone" id="tema"></button>
        <h1 id="titulo"></h1>
        <a class="icone" id="org" title="Área do organizador" aria-label="Área do organizador">🔒</a>
      </div>
      <div class="vitrine">
        <button type="button" id="verCapa" aria-label="Ampliar a imagem"><img id="capa" alt="" hidden><span>ampliar</span></button>
        <div class="dados">
          <p class="preco"><b id="preco"></b><small>por número</small></p>
          <ul id="premios"></ul>
          <button type="button" class="link" id="verDetalhes">Ver detalhes</button>
        </div>
      </div>
      <p class="selo-data">📅 Sorteio: <b id="data"></b></p>
      <div id="resultado" hidden></div>
    </section>
    <section class="numeros">
      <div class="legenda"><span><i class="livre"></i>Livre</span><span><i class="reservado"></i>Reservado</span><span id="restam"></span></div>
      <div class="area"><div id="grade" class="grade"></div></div>
      <div class="rodape">
        <button type="button" class="btn sec" id="divulgar">Compartilhar rifa</button>
        <button type="button" class="btn" id="continuar" hidden></button>
      </div>
    </section>
  </main>

  <dialog id="modal">
    <form id="form">
      <h2>Número(s) <b class="num"></b></h2>
      <p class="valor" id="total"></p>
      <label>Seu nome<input id="nome" required minlength="2" maxlength="60" autocomplete="name"></label>
      <label>WhatsApp com DDD (é por ele que falamos com você)<input id="tel" type="tel" required maxlength="16" autocomplete="tel" placeholder="(15) 99999-9999"></label>
      <p id="erro" class="erro"></p>
      <button class="btn" id="reservar">Enviar pedido</button>
      <button type="button" class="link fechar">Cancelar</button>
      <p><small>⚠️ Após a confirmação do Pix, mediante o comprovante, seu número será marcado.</small></p>
    </form>
    <div id="sucesso" hidden>
      <h2>Quase lá! <b class="num"></b></h2>
      <p><strong>1.</strong> Pague no Pix<span id="valor"></span>:</p>
      <div class="pix" id="chave"></div>
      <button type="button" class="btn sec" id="copiar">Copiar chave Pix</button>
      <p><strong>2.</strong> Envie sua comanda (obrigatório):</p>
      <a class="btn zap" id="zap" target="_blank" rel="noopener">Enviar no WhatsApp</a>
      <button type="button" class="link fechar" id="concluir" hidden>Concluir</button>
    </div>
  </dialog>
  <dialog id="detalhes">
    <h2>Prêmios</h2><ul id="dPremios"></ul>
    <p id="dModo"></p><p id="dTexto"></p><p id="dRetirada"></p>
    <button type="button" class="btn sec" onclick="this.closest('dialog').close()">Fechar</button>
  </dialog>
  <dialog id="cartazGrande"><img alt="Imagem da rifa"><button type="button" class="btn sec" onclick="this.closest('dialog').close()">Fechar</button></dialog>`;

  claroEscuro($("#tema"));
  $("#org").href = `/${slug}/organizador`;
  const grade = $("#grade");
  medir = ajustarGrade(grade);

  const tomado = (n) => !!numeros["n" + n]?.status;
  const aberta = () => rifa.status === "aberta";

  function pintar() {
    [...grade.children].forEach((b) => {
      const n = b.textContent, r = tomado(n);
      if (r || !aberta()) selecionados.delete(n);
      b.className = "bola" + (r ? " reservado" : "") + (selecionados.has(n) ? " marcado" : "");
      b.disabled = r || !aberta();
      b.setAttribute("aria-pressed", selecionados.has(n));
      b.title = r ? "reservado" : "livre";
    });
    const q = selecionados.size, livres = todos.filter((n) => !tomado(n)).length;
    $("#restam").textContent = aberta() ? `${livres} livres` : rifa.status === "pausada" ? "Vendas em breve" : "Rifa encerrada";
    $("#continuar").hidden = !q;
    $("#divulgar").hidden = !!q;
    $("#continuar").textContent = `Continuar · ${plural(q)} · ${dinheiro(q * rifa.preco)} →`;
  }

  async function montar(r) {
    const antes = rifa;
    rifa = r;
    document.title = r.titulo;
    tema(r.tema);
    $("#titulo").textContent = r.titulo;
    $("#preco").textContent = dinheiro(r.preco);
    $("#premios").replaceChildren(...r.premios.slice(0, 3).map((p) => el("li", {}, p)),
      r.premios.length > 3 ? el("li", {}, `+ ${r.premios.length - 3} prêmio(s)`) : "");
    $("#data").textContent = r.sorteio;
    $("#chave").textContent = r.pix;
    $("#dPremios").replaceChildren(...r.premios.map((p) => el("li", {}, p)));
    $("#dModo").textContent = r.premios.length > 1 ? (r.modo === "porPremio" ? "Um número sorteado para cada prêmio." : "Um único ganhador leva todos os prêmios.") : "";
    $("#dTexto").textContent = [r.descricao, r.detalhes].filter(Boolean).join("\n");
    $("#dRetirada").textContent = r.retirada;
    const capa = await capaDe(r);
    $("#verCapa").hidden = !capa;
    if (capa) { $("#capa").src = capa; $("#capa").hidden = false; $("#cartazGrande img").src = capa; }
    if (!antes || antes.total !== r.total || antes.inicio !== r.inicio) {
      todos = numerosDe(r);
      grade.replaceChildren(...todos.map((n) => el("button", { type: "button", class: "bola", onclick: () => { selecionados.has(n) ? selecionados.delete(n) : selecionados.add(n); pintar(); } }, n)));
      medir();
    }
    if (!parar) {
      parar = ouvir(caminho(r) + "numeros", (v) => { numeros = v || {}; pintar(); });
      ouvir("resultados/" + slug, (v) => {
        const lista = v ? Object.values(v) : [];
        $("#resultado").hidden = !lista.length;
        $("#resultado").textContent = lista.length ? "🏆 " + lista.map((g) => `Nº ${g.n} · ${g.nome}`).join("  |  ") : "";
      });
    }
    pintar();
  }

  ouvirRifas((rifas) => {
    const r = rifas.find((x) => x.slug === slug);
    if (r) return montar(r);
    $("#app").replaceChildren(el("main", { class: "tela centro" }, el("h1", {}, "Rifa não encontrada"), el("a", { class: "btn", href: "/" }, "Ver rifas abertas")));
  });

  $("#verCapa").onclick = () => $("#cartazGrande").showModal();
  $("#verDetalhes").onclick = () => $("#detalhes").showModal();

  // depois do pedido, a janela só fecha quando a pessoa tocar em "Enviar no WhatsApp"
  $("#zap").onclick = () => { faltaEnviar = false; $("#concluir").hidden = false; };
  $("#modal").addEventListener("cancel", (e) => faltaEnviar && e.preventDefault());
  $("#modal").addEventListener("close", () => faltaEnviar && $("#modal").showModal());
  document.querySelectorAll("#modal .fechar").forEach((b) => (b.onclick = () => $("#modal").close()));

  $("#continuar").onclick = () => {
    escolhidos = [...selecionados].sort();
    const txt = escolhidos.length > 8 ? `${escolhidos.slice(0, 8).join(", ")} +${escolhidos.length - 8}` : escolhidos.join(", ");
    document.querySelectorAll(".num").forEach((e) => (e.textContent = txt));
    const total = dinheiro(escolhidos.length * rifa.preco);
    $("#total").textContent = "Total: " + total;
    $("#valor").textContent = ` (${total})`;
    $("#form").hidden = false;
    $("#sucesso").hidden = true;
    $("#erro").textContent = "";
    $("#copiar").textContent = "Copiar chave Pix";
    $("#modal").showModal();
  };

  $("#form").onsubmit = async (e) => {
    e.preventDefault();
    const nome = $("#nome").value.trim(), telefone = $("#tel").value.replace(/\D/g, "");
    if (nome.length < 2) return ($("#erro").textContent = "Digite seu nome.");
    if (telefone.length < 10 || telefone.length > 11) return ($("#erro").textContent = "Digite seu WhatsApp com DDD.");

    const nums = escolhidos, ts = Date.now(), token = novoToken(), base = caminho(rifa);
    $("#reservar").disabled = true;
    try {
      await gravar(Object.fromEntries(nums.flatMap((n) => [
        [`${base}pedidos/${token}_${n}`, { n, nome, telefone, token, ts }],
        [`${base}numeros/n${n}`, { status: "aguardando", ts, pedido: `${token}_${n}` }]])));
      const link = `${location.origin}/${slug}/organizador?confirmar=${nums.join("-")}&c=${token}`;
      const linha = "━━━━━━━━━━━━━━";
      const msg = [`🎟️ *${rifa.titulo.toUpperCase()}*`, linha,
        `🔢 *Números:* ${nums.join(", ")}`, `👤 *Nome:* ${nome}`, `📱 *WhatsApp:* ${fone(telefone)}`,
        `💰 *Valor total:* ${dinheiro(nums.length * rifa.preco)}`, `📅 *Sorteio:* ${rifa.sorteio}`, linha,
        `💳 *Chave Pix:* ${rifa.pix}`, `📎 _Envie o comprovante nesta conversa._`, ``,
        `⚠️ Após a confirmação do Pix, mediante o comprovante, seu(s) número(s) será(ão) marcado(s).`, linha,
        `🔒 *Confirmação (somente organizador):*`, link].join("\n");
      $("#zap").href = `https://wa.me/${rifa.whatsapp}?text=${encodeURIComponent(msg)}`;
      $("#form").hidden = true;
      $("#sucesso").hidden = false;
      $("#concluir").hidden = true;
      faltaEnviar = true;
      $("#form").reset();
      selecionados.clear();
      pintar();
    } catch (err) {
      console.error(err);
      const ocupados = nums.filter(tomado);
      $("#erro").textContent = ocupados.length ? `Acabou de ser reservado: ${ocupados.join(", ")}. Feche e escolha outro.` : "Não foi possível enviar. Tente novamente.";
    } finally {
      $("#reservar").disabled = false;
    }
  };

  $("#copiar").onclick = async () => {
    try { await navigator.clipboard.writeText(rifa.pix); $("#copiar").textContent = "Chave copiada ✓"; }
    catch { $("#copiar").textContent = "Segure sobre a chave para copiar"; }
  };

  $("#divulgar").onclick = async () => {
    const [{ imagemRifa }, { previa }] = await Promise.all([import("./imagens.js"), import("./previa.js")]);
    const link = `${location.origin}/${slug}`;
    previa(async () => imagemRifa({ rifa, numeros: todos, tomado, link, capa: await capaDe(rifa) }), slug + ".png", `${rifa.titulo} - escolha o seu número: ${link}`);
  };
}
