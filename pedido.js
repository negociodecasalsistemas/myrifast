// Botão flutuante do WhatsApp e formulário "Pedir a minha rifa"
import { $, el, dinheiro } from "./base.js";
import { icone, WHATSAPP } from "./icones.js";

const ZAP_PEDIDOS = "5511934664498"; // quem recebe os pedidos

export function botaoPedido() {
  const janela = el("dialog", { id: "pedido" });
  janela.innerHTML = `
    <form id="formPedido">
      <h2>Pedir a minha rifa</h2>
      <p>Preencha e envie. Acertamos os detalhes pelo WhatsApp.</p>
      <label>Seu nome<input name="nome" required minlength="2" maxlength="60" autocomplete="name"></label>
      <label>Sua cidade<input name="cidade" required maxlength="40" placeholder="Cidade - UF"></label>
      <label>O que vai ser sorteado?<input name="premio" required maxlength="100"></label>
      <div class="dois">
        <label>Quantos números<input name="total" type="number" min="10" max="300" required></label>
        <label>Valor de cada (R$)<input name="valor" type="number" min="1" step="0.01" required></label>
      </div>
      <button class="btn zap">Enviar no WhatsApp</button>
      <button type="button" class="link">Cancelar</button>
    </form>`;
  const botao = el("button", { type: "button", id: "criarRifa", class: "flutua-zap", "aria-label": "Pedir a minha rifa" });
  botao.innerHTML = `<span class="balao">Pedir a minha rifa</span>${WHATSAPP}`;
  $("#app").append(botao, janela);
  botao.onclick = () => janela.showModal();
  // no celular não existe "passar o mouse": o balão aparece sozinho por alguns segundos
  if (matchMedia("(hover: none)").matches) {
    setTimeout(() => botao.classList.add("aberto"), 1200);
    setTimeout(() => botao.classList.remove("aberto"), 5500);
  }
  $(".link", janela).onclick = () => janela.close();
  $("form", janela).onsubmit = (e) => {
    e.preventDefault();
    const f = e.target.elements;
    const msg = ["✨ *QUERO CRIAR MINHA RIFA*", "━━━━━━━━━━━━━━",
      `👤 *Nome:* ${f.nome.value.trim()}`, `📍 *Cidade:* ${f.cidade.value.trim()}`, `🎁 *Sorteio de:* ${f.premio.value.trim()}`,
      `🔢 *Quantidade de números:* ${f.total.value}`, `💰 *Valor de cada:* ${dinheiro(Number(f.valor.value))}`].join("\n");
    window.open(`https://wa.me/${ZAP_PEDIDOS}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
    janela.close();
  };
}
