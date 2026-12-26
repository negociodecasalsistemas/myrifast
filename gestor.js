// Painel gerencial: rifas e equipe (só o e-mail gestor)
import { $, $$, el, ouvir, ouvirRifas, ler, gravar, caminho, capaDe, dinheiro, aviso, tema, corDoSite, paginada, RESERVADOS } from "./base.js";
import { GESTOR, SEMENTES } from "./config.js";
import { exigirLogin, sair } from "./login.js";
import { icone } from "./icones.js";

const STATUS = { aberta: "Aberta", pausada: "Pausada", arquivada: "Arquivada" };
const limpar = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30);

// reduz a imagem antes de salvar no banco
async function reduzir(arq) {
  if (!arq) return "";
  try {
    const img = await createImageBitmap(arq), e = Math.min(1, 900 / Math.max(img.width, img.height));
    const c = el("canvas", { width: Math.round(img.width * e), height: Math.round(img.height * e) });
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.8);
  } catch { aviso("Não consegui ler essa imagem."); return ""; }
}

export function abrir() {
  exigirLogin({ titulo: "Painel gerencial", voltar: "/", permitido: async (u) => u.email === GESTOR, dentro: painel });
}

async function painel() {
  // na primeira vez, salva no banco as rifas que já vêm criadas
  try {
    const existentes = (await ler("rifas")) || {};
    const faltam = Object.entries(SEMENTES).filter(([s]) => !existentes[s]);
    if (faltam.length) await gravar(Object.fromEntries(faltam.map(([s, r]) => ["rifas/" + s, r])));
  } catch (e) { console.error(e); aviso("O banco recusou a gravação. Publique as novas regras no Firebase.", 0); }

  let rifas = [], pagos = {}, equipe = {};
  const escutando = new Set();
  $("#app").innerHTML = `
  <main class="tela painel">
    <header class="barra">
      <a class="icone" href="/" title="Início" aria-label="Início">${icone("voltar")}</a>
      <h1>Painel <em>gerencial</em></h1>
      <button type="button" class="icone" id="sair" title="Sair" aria-label="Sair">${icone("sair")}</button>
    </header>
    <div id="totais" class="resumo"></div>
    <nav class="abas">
      <button type="button" data-aba="rifas" class="ativa">Rifas</button>
      <button type="button" data-aba="equipe">Equipe</button>
      <button type="button" data-aba="imagens">Imagens</button>
      <button type="button" data-aba="vitrine">Vitrine</button>
      <button type="button" data-aba="cor">Cor</button>
    </nav>
    <section data-tela="rifas">
      <div id="listaRifas" class="pag"></div>
      <button type="button" class="btn" id="nova">+ Nova rifa</button>
    </section>
    <section data-tela="equipe" hidden>
      <form id="formEquipe">
        <div class="linha-campo"><input id="eEmail" type="email" required placeholder="e-mail do novo organizador" aria-label="E-mail do organizador" autocapitalize="none"><button class="btn">Autorizar</button></div>
        <select id="eRifa" aria-label="Acesso a qual rifa"></select>
      </form>
      <div id="listaEquipe" class="pag"></div>
    </section>
    <section data-tela="imagens" hidden>
      <div id="listaImagens" class="pag"></div>
    </section>
    <section data-tela="vitrine" hidden>
      <form id="formVitrine">
        <input id="vLegenda" maxlength="80" placeholder="Legenda (ex.: comanda no WhatsApp)" aria-label="Legenda">
        <label class="btn">Escolher print e adicionar<input id="vArquivo" type="file" accept="image/*" hidden></label>
      </form>
      <div id="listaVitrine" class="pag"></div>
    </section>
    <section data-tela="cor" hidden>
      <p class="vazio">Cor dos detalhes do site e do painel (o fundo é branco)</p>
      <div id="cores" class="cores"></div>
      <label>Outra cor<input id="corLivre" type="color" value="#a67c1e"></label>
    </section>
  </main>
  <dialog id="editor"><form id="formRifa">
    <h2 id="edTitulo"></h2>
    <nav class="abas passos">
      <button type="button" data-p="0">Básico</button><button type="button" data-p="1">Prêmios</button>
      <button type="button" data-p="2">Pagamento</button><button type="button" data-p="3">Visual</button>
    </nav>
    <div class="passo" data-passo="0">
      <label>Nome da rifa<input name="titulo" maxlength="60" required></label>
      <label>Imagem da rifa<input name="arquivo" type="file" accept="image/*"></label>
      <img id="edCapa" alt="">
      <label>Link personalizado<input name="slug" maxlength="30" required autocapitalize="none"><small id="previaLink"></small></label>
      <div class="dois">
        <label>Quantidade de números<input name="total" type="number" min="10" max="300" required></label>
        <label>Valor de cada (R$)<input name="preco" type="number" min="1" step="0.01" required></label>
      </div>
      <div class="dois">
        <label>Cidade<input name="cidade" maxlength="40" placeholder="Cidade - UF"></label>
        <label>Situação<select name="status"><option value="pausada">Pausada</option><option value="aberta">Aberta</option><option value="arquivada">Arquivada</option></select></label>
      </div>
    </div>
    <div class="passo" data-passo="1">
      <label>Prêmios (um por linha)<textarea name="premios" rows="3" maxlength="400" required></textarea></label>
      <label>Quem ganha<select name="modo"><option value="tudo">1 ganhador leva tudo</option><option value="porPremio">1 sorteio para cada prêmio</option></select></label>
      <label>Detalhes (sabores, regras…)<textarea name="detalhes" rows="3" maxlength="500"></textarea></label>
      <label>Retirada<input name="retirada" maxlength="100"></label>
    </div>
    <div class="passo" data-passo="2">
      <label>Chave Pix<input name="pix" maxlength="80" required></label>
      <label>WhatsApp que recebe os pedidos (com DDD)<input name="whatsapp" type="tel" maxlength="20" required></label>
      <label>Quando sortear<select name="regra"><option value="vendido">Só quando vender tudo</option><option value="data">A partir de uma data (ou vendendo tudo)</option></select></label>
      <label id="campoData">Data<input name="data" type="date"></label>
    </div>
    <div class="passo" data-passo="3">
      <label>Cores<select name="tema"><option value="brasa">Brasa (vermelho e ouro)</option><option value="perfume">Bronze e ouro</option><option value="esmeralda">Esmeralda</option><option value="noite">Azul noite</option></select></label>
      <label>Frase de chamada<input name="descricao" maxlength="120"></label>
    </div>
    <div class="dois"><button type="button" class="btn sec" id="cancelar">Cancelar</button><button class="btn">Salvar</button></div>
    <button type="button" class="link perigo" id="excluir">Excluir esta rifa</button>
  </form></dialog>`;
  tema("painel");
  $("#sair").onclick = sair;
  const mostrarRifas = paginada($("#listaRifas"), 108, cartao, "Nenhuma rifa criada.");
  const mostrarEquipe = paginada($("#listaEquipe"), 56, pessoa, "Só você tem acesso por enquanto.");

  const mostrarImagens = paginada($("#listaImagens"), 76, imagemItem, "Crie uma rifa primeiro.");

  $$("main .abas button").forEach((b) => (b.onclick = () => {
    $$("main .abas button").forEach((x) => x.classList.toggle("ativa", x === b));
    $$("main [data-tela]").forEach((t) => (t.hidden = t.dataset.tela !== b.dataset.aba));
  }));

  const vendidos = (r) => Object.values(pagos[r.slug] || {}).filter((x) => x.status === "pago").length;
  const esperando = (r) => Object.values(pagos[r.slug] || {}).filter((x) => x.status === "aguardando").length;
  const tentar = async (fn) => { try { await fn(); } catch (e) { console.error(e); aviso("Não foi possível salvar. Confira as regras do Firebase."); } };
  const link = (r) => `${location.origin}/${r.slug}`;

  function cartao(r) {
    const v = vendidos(r), a = esperando(r);
    return el("article", { class: "rifa-card" },
      el("div", { class: "topo" }, el("b", {}, r.titulo), el("span", { class: "tag " + r.status }, STATUS[r.status])),
      el("small", {}, `/${r.slug} · ${v} de ${r.total} pagos${a ? ` · ${a} aguardando` : ""} · ${dinheiro(v * r.preco)}`),
      el("div", { class: "progresso" }, el("i", { style: `width:${(v / r.total) * 100}%` })),
      el("div", { class: "acoes" },
        el("a", { href: `/${r.slug}/organizador` }, "Participantes"),
        el("button", { type: "button", onclick: () => editar(r) }, "Editar"),
        el("button", { type: "button", onclick: async () => {
          try { await navigator.clipboard.writeText(link(r)); aviso("Link copiado: " + link(r)); } catch { aviso(link(r), 0); }
        } }, "Copiar link"),
        el("button", { type: "button", class: "forte", onclick: () => tentar(async () => {
          if (r.status !== "aberta" && !confirm(`Abrir as vendas de "${r.titulo}"?\n\nConfira:\nPix: ${r.pix}\nWhatsApp: ${r.whatsapp}\n${r.total} números de ${dinheiro(r.preco)}`)) return;
          await gravar({ [`rifas/${r.slug}/status`]: r.status === "aberta" ? "pausada" : "aberta" });
        }) }, r.status === "aberta" ? "Pausar" : "Abrir vendas")));
  }

  function imagemItem(r) {
    const mini = el("img", { class: "mini-capa", alt: "" });
    capaDe(r).then((c) => c && (mini.src = c));
    const arquivo = el("input", { type: "file", accept: "image/*", hidden: true, onchange: () => tentar(async () => {
      const dados = await reduzir(arquivo.files[0]);
      if (!dados) return;
      await gravar({ ["capas/" + r.slug]: dados, [`rifas/${r.slug}/capa`]: "banco", [`rifas/${r.slug}/capaEm`]: Date.now() });
      aviso("Imagem salva em " + r.titulo);
    }) });
    return el("div", { class: "item" }, mini,
      el("div", { class: "quem" }, el("b", {}, r.titulo), el("small", {}, r.capa ? "Com imagem" : "Sem imagem")),
      arquivo,
      el("button", { type: "button", class: "acao texto", onclick: () => arquivo.click() }, r.capa ? "Trocar" : "Enviar"),
      r.capa ? el("button", { type: "button", class: "acao", "aria-label": "Remover imagem de " + r.titulo, onclick: () => tentar(async () => {
        if (confirm(`Remover a imagem de "${r.titulo}"?`)) await gravar({ ["capas/" + r.slug]: null, [`rifas/${r.slug}/capa`]: "", [`rifas/${r.slug}/capaEm`]: Date.now() });
      }) }, "×") : null);
  }

  function pessoa([chave, p]) {
    const onde = p.todas ? "Todas as rifas" : Object.keys(p.rifas || {}).map((s) => rifas.find((r) => r.slug === s)?.titulo || s).join(", ");
    return el("div", { class: "item" }, el("div", { class: "quem" }, el("b", {}, p.email), el("small", {}, onde)),
      el("button", { type: "button", class: "acao", "aria-label": "Remover " + p.email, onclick: () => tentar(async () => {
        if (confirm(`Retirar o acesso de ${p.email}?`)) await gravar({ ["organizadores/" + chave]: null });
      }) }, "×"));
  }

  $("#formEquipe").onsubmit = (e) => {
    e.preventDefault();
    const email = $("#eEmail").value.trim().toLowerCase(), alvo = $("#eRifa").value;
    if (!/^[^\s@#$\[\]\/]+@[^\s@#$\[\]\/]+\.[a-z]{2,}$/.test(email)) return aviso("E-mail inválido.");
    if (email === GESTOR) return aviso("Você já tem acesso a tudo.");
    const chave = email.replace(/\./g, ",");
    const atual = equipe[chave];
    const novo = alvo === "*" ? { email, todas: true } : { email, rifas: { ...(atual && !atual.todas ? atual.rifas : {}), [alvo]: true } };
    tentar(async () => { await gravar({ ["organizadores/" + chave]: novo }); $("#formEquipe").reset(); aviso(`${email} autorizado.`); });
  };

  // ---------- Vitrine do site (prints que passam na página inicial) ----------
  const mostrarVitrine = paginada($("#listaVitrine"), 76, (s) => el("div", { class: "item" },
    el("img", { class: "mini-capa", src: s.img, alt: "" }),
    el("div", { class: "quem" }, el("b", {}, s.legenda || "Sem legenda")),
    el("button", { type: "button", class: "acao", "aria-label": "Remover print", onclick: () => tentar(async () => {
      if (!confirm("Remover este print do site?")) return;
      await gravar({ ["capas/_vitrine/" + s.id]: null });
      await lerVitrine();
    }) }, "×")), "Sem prints: o site mostra exemplos automáticos.");
  const lerVitrine = async () => mostrarVitrine(Object.entries((await ler("capas/_vitrine")) || {}).map(([id, s]) => ({ id, ...s })).sort((a, b) => a.id.localeCompare(b.id)));
  $("#formVitrine").onsubmit = (e) => e.preventDefault();
  $("#vArquivo").onchange = () => tentar(async () => {
    const img = await reduzir($("#vArquivo").files[0]);
    if (!img) return;
    await gravar({ ["capas/_vitrine/s" + Date.now()]: { img, legenda: $("#vLegenda").value.trim() } });
    $("#formVitrine").reset();
    await lerVitrine();
    aviso("Print adicionado ao site.");
  });
  lerVitrine().catch((e) => console.error(e));

  // ---------- Cor da tela inicial ----------
  const CORES = [["Dourado", ""], ["Preto", "#1c1c1c"], ["Vinho", "#5c120d"], ["Azul", "#14285a"], ["Verde", "#0f4a35"], ["Roxo", "#3b1a5c"]];
  const salvarCor = (cor) => tentar(async () => { await gravar({ "capas/_site": { cor } }); marcarCor(cor); corDoSite(cor); aviso("Cor salva."); });
  function marcarCor(cor) {
    $("#corLivre").value = cor || "#a67c1e";
    $$("#cores button").forEach((b) => b.classList.toggle("ativa", b.dataset.cor === cor));
  }
  $("#cores").replaceChildren(...CORES.map(([nome, cor]) =>
    el("button", { type: "button", "data-cor": cor, style: `background:${cor || "#a67c1e"}`, onclick: () => salvarCor(cor) }, nome)));
  $("#corLivre").onchange = () => salvarCor($("#corLivre").value);
  ler("capas/_site").then((v) => marcarCor(v?.cor || "")).catch((e) => console.error(e));

  // ---------- Editor ----------
  const f = $("#formRifa");
  let atual = null, capaNova = "";
  const passo = (n) => {
    $$(".passos button").forEach((b) => b.classList.toggle("ativa", +b.dataset.p === n));
    $$(".passo").forEach((p) => p.classList.toggle("oculto", +p.dataset.passo !== n));
  };
  $$(".passos button").forEach((b) => (b.onclick = () => passo(+b.dataset.p)));
  const previaLink = () => ($("#previaLink").textContent = `${location.host}/${limpar(f.slug.value) || "nome"}`);
  f.slug.oninput = previaLink;
  f.titulo.oninput = () => { if (!atual) { f.slug.value = limpar(f.titulo.value); previaLink(); } };
  f.regra.onchange = () => ($("#campoData").hidden = f.regra.value !== "data");
  $("#cancelar").onclick = () => $("#editor").close();

  async function editar(r) {
    atual = r; capaNova = "";
    f.reset();
    const v = r || { total: 100, preco: 10, status: "pausada", tema: "brasa", regra: "vendido", modo: "tudo", premios: [], pix: "", whatsapp: "" };
    for (const k of ["titulo", "slug", "total", "preco", "status", "modo", "detalhes", "retirada", "pix", "whatsapp", "regra", "data", "tema", "descricao", "cidade"]) f[k].value = v[k] ?? "";
    f.premios.value = v.premios.join("\n");
    // com pedidos feitos, link e quantidade não mudam (os números já vendidos dependem deles)
    const usada = !!r && Object.keys(pagos[r.slug] || {}).length > 0;
    f.slug.readOnly = !!r;
    f.total.readOnly = usada;
    $("#edTitulo").textContent = r ? "Editar rifa" : "Nova rifa";
    $("#excluir").hidden = !r || usada || r.slug in SEMENTES;
    const capa = r ? await capaDe(r) : "";
    $("#edCapa").src = capa; $("#edCapa").hidden = !capa;
    previaLink(); f.regra.onchange(); passo(0);
    $("#editor").showModal();
  }
  $("#nova").onclick = () => editar(null);

  f.arquivo.onchange = async () => {
    const dados = await reduzir(f.arquivo.files[0]);
    if (!dados) return;
    capaNova = dados;
    $("#edCapa").src = dados; $("#edCapa").hidden = false;
  };

  // campo obrigatório vazio em outra aba: mostra a aba dele
  f.addEventListener("invalid", (e) => passo(+e.target.closest(".passo").dataset.passo), true);

  f.onsubmit = (ev) => {
    ev.preventDefault();
    const slug = atual ? atual.slug : limpar(f.slug.value);
    if (!slug || RESERVADOS.includes(slug)) return aviso("Escolha outro link.");
    if (!atual && rifas.some((r) => r.slug === slug)) return aviso("Já existe uma rifa com esse link.");
    let zap = f.whatsapp.value.replace(/\D/g, "");
    if (zap.length === 10 || zap.length === 11) zap = "55" + zap;
    if (zap.length < 12) return (passo(2), aviso("WhatsApp incompleto: coloque o DDD."));
    if (f.regra.value === "data" && !f.data.value) return (passo(2), aviso("Escolha a data do sorteio."));
    const nova = {
      titulo: f.titulo.value.trim(), cidade: f.cidade.value.trim(), descricao: f.descricao.value.trim(), preco: Number(f.preco.value), total: Math.round(Number(f.total.value)),
      inicio: atual ? atual.inicio : 1, tema: f.tema.value, status: f.status.value, regra: f.regra.value,
      data: f.regra.value === "data" ? f.data.value : "",
      sorteio: f.regra.value === "data" ? new Date(f.data.value + "T12:00").toLocaleDateString("pt-BR", { day: "numeric", month: "long" }) : "Após a venda de toda a rifa",
      whatsapp: zap, pix: f.pix.value.trim(), premios: f.premios.value.split("\n").map((p) => p.trim()).filter(Boolean),
      modo: f.modo.value, detalhes: f.detalhes.value.trim(), retirada: f.retirada.value.trim(),
      capa: capaNova ? "banco" : atual?.capa || "", capaEm: capaNova ? Date.now() : atual?.capaEm || 0, ordem: atual ? atual.ordem || 0 : Date.now()
    };
    tentar(async () => {
      await gravar({ ["rifas/" + slug]: nova, ...(capaNova && { ["capas/" + slug]: capaNova }) });
      $("#editor").close();
      aviso(atual ? "Rifa salva." : `Rifa criada: ${location.host}/${slug}`);
    });
  };

  $("#excluir").onclick = () => tentar(async () => {
    if (!confirm(`Excluir a rifa "${atual.titulo}"? Não dá para desfazer.`)) return;
    await gravar({ ["rifas/" + atual.slug]: null, ["capas/" + atual.slug]: null, ["resultados/" + atual.slug]: null });
    $("#editor").close();
  });

  // ---------- Dados ----------
  function desenhar() {
    mostrarRifas(rifas);
    mostrarImagens(rifas);
    const vivas = rifas.filter((r) => r.status !== "arquivada");
    $("#totais").replaceChildren(...[
      ["Rifas abertas", rifas.filter((r) => r.status === "aberta").length],
      ["Recebido", dinheiro(vivas.reduce((s, r) => s + vendidos(r) * r.preco, 0))],
      ["A confirmar", dinheiro(vivas.reduce((s, r) => s + esperando(r) * r.preco, 0))]
    ].map(([r, v]) => el("div", {}, el("small", {}, r), el("b", {}, String(v)))));
  }
  ouvirRifas((l) => {
    rifas = l;
    const escolha = $("#eRifa").value;
    $("#eRifa").replaceChildren(el("option", { value: "*" }, "Acesso a todas as rifas"), ...rifas.map((r) => el("option", { value: r.slug }, "Somente: " + r.titulo)));
    if (escolha) $("#eRifa").value = escolha;
    rifas.forEach((r) => {
      if (escutando.has(r.slug)) return;
      escutando.add(r.slug);
      ouvir(caminho(r) + "numeros", (v) => { pagos[r.slug] = v || {}; desenhar(); });
    });
    desenhar();
  });
  ouvir("organizadores", (v) => { equipe = v || {}; mostrarEquipe(Object.entries(equipe)); });
}
