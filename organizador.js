// Área do organizador de uma rifa
import { $, el, ouvir, ouvirRifas, ler, gravar, caminho, numerosDe, capaDe, dinheiro, plural, fone, novoToken, aviso, tema, ajustarGrade, paginada } from "./base.js";
import { GESTOR } from "./config.js";
import { exigirLogin, sair } from "./login.js";
import { previa } from "./previa.js";
import { imagemRelatorio, imagemRifa, imagemVitoria } from "./imagens.js";
import { desenharRoleta, girar, aleatorio } from "./sorteio.js";

// quais rifas esta conta pode administrar (null = todas)
async function permissao(user) {
  if (user.email === GESTOR) return null;
  const p = await ler("organizadores/" + user.email.replace(/\./g, ","));
  if (!p) return [];
  return p.todas ? null : Object.keys(p.rifas || {});
}

const ZAP = '<svg viewBox="0 0 24 24" width="20" height="20" fill="#fff" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15l-1.3 4.8 5-1.3A10 10 0 1 0 12 2Zm5.8 14.1c-.2.7-1.4 1.3-2 1.4-.5.1-1.2.1-1.9-.1a17 17 0 0 1-1.7-.7 13 13 0 0 1-5-4.4c-.4-.5-1-1.5-1-2.8 0-1.3.7-2 1-2.2.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.7-.1l2 1c.3.1.5.2.5.3.1.1.1.7-.1 1.4Z"/></svg>';

export function abrir(slug) {
  exigirLogin({
    titulo: "Área do organizador",
    voltar: "/" + slug,
    permitido: async (u) => { const p = await permissao(u); return !p || p.length > 0; },
    dentro: async (u) => painel(slug, u, await permissao(u))
  });
}

function painel(slug, user, minhas) {
  const params = new URLSearchParams(location.search);
  if (minhas && !minhas.includes(slug)) {
    if (params.has("c")) return $("#app").replaceChildren(el("main", { class: "tela centro" }, el("h1", {}, "Sem permissão nesta rifa"), el("button", { class: "btn", onclick: sair }, "Sair")));
    return location.replace(`/${minhas[0]}/organizador`);
  }
  let rifa = null, numeros = {}, pedidos = {}, todos = [], resultados = {}, editando = false, girando = false, pronto = false;
  const manuais = new Set();

  $("#app").innerHTML = `
  <main class="tela painel">
    <header class="barra">
      <a class="icone" id="ver" title="Ver a rifa" aria-label="Ver a rifa">‹</a>
      <select id="qual" aria-label="Rifa"></select>
      <button type="button" class="icone" id="sair" title="Sair da conta" aria-label="Sair da conta">⏻</button>
    </header>
    <nav class="abas">
      <button type="button" data-aba="lista" class="ativa">Participantes</button>
      <button type="button" data-aba="marcar">Marcar</button>
      <button type="button" data-aba="sorteio">Sorteio</button>
    </nav>
    <section data-tela="lista">
      <div id="resumo" class="resumo"></div>
      <div class="tres">
        <button type="button" class="btn" id="relatorio">Relatório</button>
        <button type="button" class="btn sec" id="compartilhar">Divulgar</button>
        <button type="button" class="btn sec" id="editar">Editar nomes</button>
      </div>
      <input id="busca" type="search" placeholder="Buscar nome, número ou telefone" aria-label="Buscar">
      <div id="lista" class="pag"></div>
    </section>
    <form data-tela="marcar" id="marcar" hidden>
      <div class="dois">
        <label>Nome<input id="mNome" required minlength="2" maxlength="60"></label>
        <label>WhatsApp com DDD<input id="mTel" type="tel" required maxlength="16" placeholder="(15) 99999-9999"></label>
      </div>
      <div class="area"><div id="mGrade" class="grade"></div></div>
      <button class="btn" id="mSalvar" disabled>Escolha os números</button>
    </form>
    <section data-tela="sorteio" hidden>
      <p id="situacao"></p>
      <div class="area"><div class="roda"><span class="seta"></span><canvas id="roleta" width="800" height="800"></canvas></div></div>
      <button type="button" id="sortear" class="btn" disabled>Sortear</button>
      <div class="linha-links">
        <button type="button" id="testar" class="link">Testar a roleta (não vale)</button>
        <button type="button" id="refazer" class="link" hidden>Apagar resultado</button>
      </div>
    </section>
    ${user.email === GESTOR ? '<a class="link gerencial" href="/gestor">Painel gerencial · rifas e equipe</a>' : ""}
  </main>
  <dialog id="ganhador">
    <div id="confetes" aria-hidden="true"></div>
    <small id="ganhoTitulo"></small><div id="ganhoNumero"></div><h2 id="ganhoNome"></h2>
    <button type="button" class="btn" id="imgVitoria">Imagem do vencedor</button>
    <a class="btn zap" id="zapGanhador" target="_blank" rel="noopener">Falar com o ganhador</a>
    <button type="button" class="link" onclick="this.closest('dialog').close()">Fechar</button>
  </dialog>`;

  $("#ver").href = "/" + slug;
  $("#sair").onclick = sair;
  $("#qual").onchange = () => location.assign(`/${$("#qual").value}/organizador`);
  const medirMarcar = ajustarGrade($("#mGrade"));
  const mostrarLista = paginada($("#lista"), 64, item, "Nenhum participante ainda.");

  const tomado = (n) => !!numeros["n" + n]?.status;
  const pago = (n) => numeros["n" + n]?.status === "pago";

  function dados() {
    const linhas = Object.entries(pedidos).filter(([, p]) => p.n && todos.includes(p.n)).map(([id, p]) => ({
      id, n: p.n, nome: p.nome, telefone: fone(p.telefone), pago: pago(p.n) && numeros["n" + p.n].pedido === id
    })).sort((a, b) => a.n.localeCompare(b.n) || b.pago - a.pago);
    const pagos = todos.filter(pago).length, ocupados = todos.filter(tomado).length;
    return { linhas, resumo: [
      ["Reservados", pagos], ["Aguardando", ocupados - pagos], ["Livres", todos.length - ocupados],
      ["Recebido", dinheiro(pagos * rifa.preco)], ["A confirmar", dinheiro((ocupados - pagos) * rifa.preco)], ["Meta total", dinheiro(todos.length * rifa.preco)]
    ] };
  }

  // marca o número para o dono do pedido
  async function marcar(id, p) {
    const base = caminho(rifa), atual = await ler(`${base}numeros/n${p.n}`);
    if (atual?.status === "pago" && atual.pedido !== id) { aviso(`O número ${p.n} já está reservado para outra pessoa.`); return false; }
    await gravar({ [`${base}numeros/n${p.n}`]: { status: "pago", ts: Date.now(), pedido: id } });
    return true;
  }
  const tentar = (fn) => async () => { try { await fn(); } catch (e) { console.error(e); aviso("Não foi possível salvar."); } };

  function item({ id, n, nome, telefone, pago: quitado }) {
    const ocupado = !quitado && pago(n);
    const zap = el("a", { class: "zapLink", href: "https://wa.me/55" + telefone.replace(/\D/g, ""), target: "_blank", rel: "noopener", "aria-label": "WhatsApp de " + nome });
    zap.innerHTML = ZAP;
    const quem = editando
      ? el("input", { class: "ed", value: nome, maxlength: 60, "aria-label": "Nome", onchange: tentarNome })
      : el("b", {}, nome);
    function tentarNome(e) {
      const novo = e.target.value.trim();
      if (novo.length < 2) return aviso("O nome precisa ter pelo menos 2 letras.");
      tentar(() => gravar({ [`${caminho(rifa)}pedidos/${id}/nome`]: novo }))();
    }
    return el("div", { class: "item" + (quitado ? " quitado" : "") },
      el("span", { class: "numero" }, n),
      el("div", { class: "quem" }, quem, el("small", {}, `${telefone} · ${quitado ? "Pago" : ocupado ? "Número já ocupado" : "Não pagou"}`)),
      !quitado && !ocupado ? el("button", { type: "button", class: "acao ok", title: "Confirmar pagamento", "aria-label": "Confirmar pagamento", onclick: tentar(() => marcar(id, { n })) }, "✓") : null,
      el("button", { type: "button", class: "acao", title: "Liberar número", "aria-label": "Liberar número", onclick: tentar(async () => {
        if (!confirm(`Liberar o número ${n} de ${nome}?`)) return;
        const base = caminho(rifa);
        await gravar({ [`${base}pedidos/${id}`]: null, ...(numeros["n" + n]?.pedido === id && { [`${base}numeros/n${n}`]: null }) });
      }) }, "✕"),
      zap);
  }

  function desenhar(forcar) {
    if (!rifa) return;
    const { linhas, resumo } = dados();
    $("#resumo").replaceChildren(...resumo.map(([r, v]) => el("div", {}, el("small", {}, r), el("b", {}, String(v)))));
    const q = $("#busca").value.trim().toLowerCase(), qn = q.replace(/\D/g, "");
    // não apaga o que está sendo digitado
    if (forcar || !document.activeElement?.classList.contains("ed"))
      mostrarLista(q ? linhas.filter((l) => l.nome.toLowerCase().includes(q) || l.n.includes(q) || (qn.length > 2 && l.telefone.replace(/\D/g, "").includes(qn))) : linhas);
    [...$("#mGrade").children].forEach((b) => {
      const n = b.textContent;
      if (tomado(n)) manuais.delete(n);
      b.disabled = tomado(n);
      b.className = "bola" + (tomado(n) ? " reservado" : "") + (manuais.has(n) ? " marcado" : "");
    });
    $("#mSalvar").disabled = !manuais.size;
    $("#mSalvar").textContent = manuais.size ? `Reservar ${plural(manuais.size)} · ${dinheiro(manuais.size * rifa.preco)}` : "Escolha os números";
    atualizarSorteio();
  }

  // ---------- Sorteio ----------
  const reservados = () => todos.filter(pago);
  const premiosASortear = () => rifa.modo === "porPremio" && rifa.premios.length ? rifa.premios : [rifa.premios.join(" + ") || rifa.titulo];
  const sorteados = () => Object.values(resultados);
  function atualizarSorteio() {
    if (girando) return;
    const lista = reservados(), premios = premiosASortear(), feitos = sorteados().length;
    const cheia = lista.length === todos.length;
    pronto = cheia || (rifa.regra === "data" && !!rifa.data && lista.length > 0 && new Date().toLocaleDateString("sv") >= rifa.data);
    const fim = feitos >= premios.length;
    $("#sortear").disabled = !pronto || fim;
    $("#sortear").textContent = fim ? "Sorteio concluído" : premios.length > 1 ? `Sortear: ${premios[feitos]}` : "Sortear";
    $("#situacao").textContent = fim ? "🏆 " + sorteados().map((g) => `Nº ${g.n} · ${g.nome}`).join("  |  ")
      : pronto ? `Tudo pronto! ${lista.length} números pagos na roleta.`
      : `Sorteio: ${rifa.sorteio}. Pagos até agora: ${lista.length} de ${todos.length}.`;
    $("#refazer").hidden = !feitos;
    desenharRoleta($("#roleta"), pronto ? lista : todos, rifa.tema);
  }
  function confetes() {
    $("#confetes").replaceChildren(...Array.from({ length: 36 }, (_, i) => el("i", { style: `left:${Math.random() * 100}%;background:${["#f5bd3f", "#fff3d6", "#2f9467", "#e0392b"][i % 4]};animation-delay:${Math.random()}s` })));
  }
  async function rodar(teste) {
    if (girando) return;
    // cada número só pode ganhar uma vez
    const usados = new Set(sorteados().map((g) => g.n));
    const lista = teste ? todos : reservados().filter((n) => !usados.has(n));
    if (!lista.length) return;
    const i = aleatorio(lista.length), n = lista[i], ordem = sorteados().length, premio = premiosASortear()[ordem];
    const dono = pedidos[numeros["n" + n]?.pedido];
    girando = true;
    $("#sortear").disabled = $("#testar").disabled = true;
    try {
      // grava antes de girar: se a tela fechar, o resultado não se perde
      if (!teste) await gravar({ [`resultados/${slug}/p${ordem}`]: { n, nome: dono?.nome || "—", premio, ts: Date.now() } });
      await girar($("#roleta"), lista, i, rifa.tema);
    } catch (e) {
      console.error(e); girando = false; $("#testar").disabled = false; atualizarSorteio();
      return aviso("Não foi possível salvar o sorteio.");
    }
    girando = false;
    $("#testar").disabled = false;
    $("#ganhoTitulo").textContent = teste ? "teste · não vale" : premio;
    $("#ganhoNumero").textContent = n;
    $("#ganhoNome").textContent = teste ? "" : dono?.nome || "";
    $("#imgVitoria").hidden = $("#zapGanhador").hidden = teste || !dono;
    if (!teste && dono) {
      $("#zapGanhador").href = `https://wa.me/55${dono.telefone}?text=${encodeURIComponent(`Parabéns, ${dono.nome}! O número ${n} foi sorteado em ${rifa.titulo}: ${premio}. ${rifa.retirada}`)}`;
      $("#imgVitoria").onclick = () => { $("#ganhador").close(); previa(() => imagemVitoria({ rifa, numero: n, nome: dono.nome, premio }), "vencedor.png"); };
    }
    teste ? $("#confetes").replaceChildren() : confetes();
    $("#ganhador").showModal();
  }
  $("#sortear").onclick = () => rodar(false);
  $("#testar").onclick = () => rodar(true);
  $("#refazer").onclick = tentar(async () => {
    if (confirm("Apagar o resultado do sorteio? Ele some também da página pública.")) await gravar({ [`resultados/${slug}`]: null });
  });

  // ---------- Botões ----------
  document.querySelectorAll(".abas button").forEach((b) => (b.onclick = () => {
    document.querySelectorAll(".abas button").forEach((x) => x.classList.toggle("ativa", x === b));
    document.querySelectorAll("[data-tela]").forEach((t) => (t.hidden = t.dataset.tela !== b.dataset.aba));
    medirMarcar();
    desenhar();
  }));
  $("#editar").onclick = () => { editando = !editando; $("#editar").textContent = editando ? "Concluir" : "Editar nomes"; desenhar(true); };
  $("#busca").oninput = () => desenhar(true);
  $("#relatorio").onclick = () => previa(() => imagemRelatorio({ titulo: rifa.titulo, linhas: dados().linhas }), "relatorio.png");
  $("#compartilhar").onclick = () => {
    const link = `${location.origin}/${slug}`;
    previa(async () => imagemRifa({ rifa, numeros: todos, tomado, link, capa: await capaDe(rifa) }), slug + ".png", `${rifa.titulo} - escolha o seu número: ${link}`);
  };
  $("#marcar").onsubmit = async (e) => {
    e.preventDefault();
    const nome = $("#mNome").value.trim(), telefone = $("#mTel").value.replace(/\D/g, "");
    if (nome.length < 2 || telefone.length < 10 || telefone.length > 11) return aviso("Preencha o nome e o WhatsApp com DDD.");
    const nums = [...manuais].sort(), ts = Date.now(), token = novoToken(), base = caminho(rifa), novo = {};
    for (const n of nums) {
      novo[`${base}pedidos/${token}_${n}`] = { n, nome, telefone, token, ts };
      novo[`${base}numeros/n${n}`] = { status: "pago", ts, pedido: `${token}_${n}` };
    }
    try {
      await gravar(novo);
      manuais.clear();
      $("#marcar").reset();
      desenhar();
      aviso(`Reservado para ${nome}: ${nums.join(", ")}`);
    } catch (err) { console.error(err); aviso("Não foi possível salvar."); }
  };

  // link da comanda: confirma o pagamento
  async function confirmarPeloLink() {
    const token = params.get("c");
    if (!token) return;
    try {
      if (!/^[0-9a-f]{32}$/.test(token)) return aviso("Link inválido.");
      const meus = Object.entries((await ler(caminho(rifa) + "pedidos")) || {}).filter(([, p]) => p.token === token && p.n);
      if (!meus.length) return aviso("Esse pedido não existe mais.", 0);
      const nums = meus.map(([, p]) => p.n).sort();
      if (!confirm(`Conferiu o Pix no banco?\n\nConfirmar ${nums.join(", ")} para ${meus[0][1].nome} (${dinheiro(nums.length * rifa.preco)}).`)) return;
      const ok = [], ocupados = [];
      for (const [id, p] of meus) ((await marcar(id, p)) ? ok : ocupados).push(p.n);
      history.replaceState(null, "", location.pathname);
      aviso([ok.length ? `✅ Reservado para ${meus[0][1].nome}: ${ok.sort().join(", ")}.` : "",
        ocupados.length ? `⚠️ Já ocupado: ${ocupados.sort().join(", ")}. Combine outro número ou devolva o Pix.` : ""].join(" ").trim(), 0);
    } catch (e) { console.error(e); aviso("Erro ao confirmar. Recarregue e tente de novo."); }
  }

  // ---------- Dados ----------
  let ligado = false;
  ouvirRifas((rifas) => {
    const r = rifas.find((x) => x.slug === slug);
    if (!r) return location.replace("/");
    rifa = r;
    tema(r.tema);
    document.title = "Organizador · " + r.titulo;
    $("#qual").replaceChildren(...rifas.filter((x) => !minhas || minhas.includes(x.slug)).map((x) => el("option", { value: x.slug, selected: x.slug === slug }, x.titulo)));
    const novos = numerosDe(r);
    if (novos.join() !== todos.join()) {
      todos = novos;
      $("#mGrade").replaceChildren(...todos.map((n) => el("button", { type: "button", class: "bola", onclick: () => { manuais.has(n) ? manuais.delete(n) : manuais.add(n); desenhar(); } }, n)));
      medirMarcar();
    }
    desenhar();
    if (ligado) return;
    ligado = true;
    const base = caminho(r);
    ouvir(base + "numeros", (v) => { numeros = v || {}; desenhar(); });
    ouvir(base + "pedidos", (v) => { pedidos = v || {}; desenhar(); });
    ouvir("resultados/" + slug, (v) => { resultados = v || {}; desenhar(); });
    confirmarPeloLink();
  });
}
