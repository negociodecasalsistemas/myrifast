// Janela de pré-visualização: compartilhar ou baixar uma imagem gerada
import { el, aviso } from "./base.js";

export async function previa(gerar, nome, legenda = "") {
  try {
    const arquivo = new File([await gerar()], nome, { type: "image/png" });
    const url = URL.createObjectURL(arquivo);
    const baixar = () => { const a = el("a", { href: url, download: nome }); document.body.append(a); a.click(); a.remove(); };
    const d = el("dialog", { class: "previa" },
      el("img", { src: url, alt: "Pré-visualização" }),
      el("button", { class: "btn", onclick: async () => {
        if (navigator.canShare?.({ files: [arquivo] })) {
          try { await navigator.share({ files: [arquivo], ...(legenda && { text: legenda }) }); return; }
          catch (e) { if (e.name === "AbortError") return; }
        }
        baixar();
      } }, "Compartilhar"),
      el("button", { class: "btn sec", onclick: baixar }, "Baixar imagem"),
      el("button", { class: "link", onclick: () => d.close() }, "Fechar"));
    d.onclose = () => { URL.revokeObjectURL(url); d.remove(); };
    document.body.append(d);
    d.showModal();
  } catch (e) {
    console.error(e);
    aviso("Não foi possível gerar a imagem.");
  }
}
