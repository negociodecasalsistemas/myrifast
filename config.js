// E-mail que manda em tudo (painel gerencial). Se mudar, mude também em database.rules.json.
export const GESTOR = "excellentservices.excel@gmail.com";

export const firebaseConfig = {
  apiKey: "AIzaSyDIG3nrjrGKWqr3CBISY4WwIK5tpvGCpAY",
  authDomain: "myrifast.firebaseapp.com",
  databaseURL: "https://myrifast-default-rtdb.firebaseio.com",
  projectId: "myrifast",
  storageBucket: "myrifast.firebasestorage.app",
  messagingSenderId: "506543548556",
  appId: "1:506543548556:web:2ad1eb6c7c187fc3cdf3a9"
};

// Rifas que já nascem criadas. Depois do primeiro login do gestor elas são salvas no banco
// e tudo passa a ser editado pelo painel (mudar aqui não muda mais nada).
export const SEMENTES = {
  perfume: {
    titulo: "Sorteio Perfume", descricao: "Escolha seu número da sorte!",
    preco: 10, total: 100, inicio: 0, tema: "perfume", status: "aberta",
    regra: "data", data: "2026-12-19", sorteio: "19 de dezembro",
    whatsapp: "5515997083366", pix: "15997083366",
    premios: ["Perfume"], modo: "tudo", detalhes: "", retirada: "",
    capa: "", ordem: 1
  },
  batata: {
    titulo: "Rifa do Trailer do Batata", descricao: "Vem participar e garantir o seu número!",
    preco: 10, total: 200, inicio: 1, tema: "brasa", status: "pausada",
    regra: "vendido", data: "", sorteio: "Após a venda de toda a rifa",
    whatsapp: "5515997083366", pix: "15997083366",
    premios: ["1 fardo de Heineken 350 ml", "3 fardos de refrigerante 350 ml à escolha", "10 espetinhos à escolha"],
    modo: "tudo",
    detalhes: "Sabores: Fraldinha • Costela • Linguiça • Coração de galinha • Panceta suína\nPode ser de um sabor só ou variado.\nEspetinho ao gosto do cliente: assado ou cru.",
    retirada: "Retirada do prêmio no Trailer do Batata",
    capa: "", ordem: 2
  }
};
