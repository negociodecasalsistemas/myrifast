// Roleta do sorteio
const CORES = {
  brasa: ["#3a100c", "#f5c14d", "#8f1712", "#fbe4ae"],
  perfume: ["#2b211b", "#ecd193", "#4a3322", "#f7e8bf"],
  esmeralda: ["#0d2b20", "#dcc078", "#14533c", "#f0e2b6"],
  noite: ["#141833", "#d9c38a", "#333c80", "#efe3bd"]
};

// número aleatório sem viés
export function aleatorio(max) {
  const a = new Uint32Array(1), limite = Math.floor(2 ** 32 / max) * max;
  do crypto.getRandomValues(a); while (a[0] >= limite);
  return a[0] % max;
}

export function desenharRoleta(c, lista, nomeTema) {
  const g = c.getContext("2d"), R = c.width / 2, n = lista.length, a = (Math.PI * 2) / n;
  const cores = CORES[nomeTema] || CORES.brasa;
  const aro = R * 0.085, rf = R - aro, rc = R * 0.15;
  g.clearRect(0, 0, c.width, c.height);
  const ouro = g.createLinearGradient(0, 0, c.width, c.height);
  [[0, "#fff0bd"], [0.35, "#d9a441"], [0.6, "#8f5a14"], [1, "#f4cf7a"]].forEach(([p, v]) => ouro.addColorStop(p, v));
  g.beginPath(); g.arc(R, R, R - 2, 0, Math.PI * 2); g.fillStyle = ouro; g.fill();
  g.beginPath(); g.arc(R, R, rf + 3, 0, Math.PI * 2); g.fillStyle = "#1b1410"; g.fill();
  for (let i = 0; i < 48; i++) {
    const ang = (i / 48) * Math.PI * 2;
    g.beginPath(); g.arc(R + Math.cos(ang) * (R - aro / 2 - 1), R + Math.sin(ang) * (R - aro / 2 - 1), aro * 0.17, 0, Math.PI * 2);
    g.fillStyle = "#fff6d6"; g.fill();
  }
  const fonte = n > 150 ? 11 : n > 100 ? 14 : n > 70 ? 17 : n > 40 ? 22 : 30;
  lista.forEach((num, i) => {
    const ini = -Math.PI / 2 + i * a, cor = n % 4 === 1 && i === n - 1 ? cores[2] : cores[i % 4];
    g.beginPath(); g.moveTo(R, R); g.arc(R, R, rf, ini, ini + a); g.closePath();
    g.fillStyle = cor; g.fill();
    g.save(); g.translate(R, R); g.rotate(ini + a / 2);
    g.fillStyle = cor === cores[1] || cor === cores[3] ? "#2a1704" : "#fbeccb";
    g.font = `800 ${fonte}px system-ui, sans-serif`;
    g.textAlign = "right"; g.textBaseline = "middle";
    g.fillText(num, rf - 10, 0);
    g.restore();
  });
  g.beginPath(); g.arc(R, R, rc + 8, 0, Math.PI * 2); g.fillStyle = "#1b1410"; g.fill();
  const miolo = g.createRadialGradient(R - rc * 0.3, R - rc * 0.35, 2, R, R, rc);
  [[0, "#fff6d2"], [0.55, "#e1ad4a"], [1, "#8f5a14"]].forEach(([p, v]) => miolo.addColorStop(p, v));
  g.beginPath(); g.arc(R, R, rc, 0, Math.PI * 2); g.fillStyle = miolo; g.fill();
}

export async function girar(c, lista, i, nomeTema) {
  desenharRoleta(c, lista, nomeTema);
  c.getAnimations().forEach((x) => x.cancel());
  const angulo = 360 * 7 - (i + 0.5) * (360 / lista.length);
  await c.animate([{ transform: "rotate(0deg)" }, { transform: `rotate(${angulo}deg)` }],
    { duration: 7000, easing: "cubic-bezier(.12,.7,.1,1)", fill: "forwards" }).finished;
}
