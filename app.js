// Decide qual tela abrir pelo endereço:
//   /                      lista das rifas abertas
//   /batata                rifa
//   /batata/organizador    área do organizador daquela rifa
//   /gestor                painel gerencial
if (location.pathname === "/sobre" || location.pathname === "/index.html" || (location.pathname === "/" && location.hash)) history.replaceState(null, "", "/");
const partes = location.pathname.split("/").filter(Boolean).map((p) => decodeURIComponent(p).toLowerCase());

if (partes[0] === "gestor") (await import("./gestor.js")).abrir();
else if (partes[0] === "organizador") (await import("./organizador.js")).abrir("perfume"); // links antigos
else if (partes[1] === "organizador") (await import("./organizador.js")).abrir(partes[0]);
else if (partes[0] && partes[0] !== "index.html") (await import("./rifa.js")).abrir(partes[0]);
else (await import("./inicio.js")).abrir();
