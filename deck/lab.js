/* ===== Laboratório: depurador linha a linha, erro de propósito e complete o código ===== */

/* depura(id, codigo, cenarios)
   cenario = { nome, pedido, passos: [{ l: "trecho da linha", t: "explicação", v: {var: valor}, db: {op, ...}, sql: "…", fim: {st, json} }] } */
function depura(id, codigo, cenarios) {
  const sl = $(id), L = codigo.replace(/\n+$/, "").split("\n");
  sl.insertAdjacentHTML("beforeend", `
  <div class="dp-cen" data-sem-clique>${cenarios.map((c, k) => `<button class="btn sec" data-c="${k}">${c.nome}</button>`).join("")}</div>
  <div class="dp" data-sem-clique>
    <div class="dp-cod"><div class="dp-ped"></div><div class="dp-lin">${L.map((x, k) => `<div class="dp-l"><i>${k + 1}</i><span>${realca(x, "py") || " "}</span></div>`).join("")}</div></div>
    <div class="dp-dir">
      <div class="dp-box"><b>🧠 variáveis</b><div class="dp-var"></div></div>
      <div class="dp-box"><b>🗄️ tabela LIVROS</b><table class="dp-tab"></table><div class="dp-sql"></div></div>
      <div class="dp-exp"></div>
    </div>
  </div>
  <div class="dp-nav" data-sem-clique><button class="btn sec dp-a">◀</button><button class="btn dp-p">▶ próxima linha</button><span class="dp-n"></span></div>`);
  const q = s => sl.querySelector(s), linhas = [...sl.querySelectorAll(".dp-l")];
  let c = 0, i = -1;
  const acha = t => { if (typeof t === "number") return t - 1; const k = L.findIndex(x => x.includes(t)); return k < 0 ? 0 : k; };
  const pinta = () => {
    const C = cenarios[c], P = C.passos;
    sl.querySelectorAll(".dp-cen .btn").forEach((b, k) => b.className = "btn" + (k === c ? "" : " sec"));
    q(".dp-ped").innerHTML = "📮 " + C.pedido;
    let vars = {}, banco = LIVROS_INI.map(x => ({ ...x })), mexeu = null, sql = "", fim = null;
    for (let k = 0; k <= i; k++) {
      const p = P[k]; Object.assign(vars, p.v || {}); mexeu = null;
      if (p.sql) sql = p.sql;
      if (p.db) {
        if (p.db.op === "ins") { const n = { id_livro: Math.max(...banco.map(x => x.id_livro)) + 1, ...p.db.l }; banco.push(n); mexeu = n.id_livro; }
        if (p.db.op === "upd") { Object.assign(banco.find(x => x.id_livro === p.db.id), p.db.l); mexeu = p.db.id; }
        if (p.db.op === "del") { banco = banco.filter(x => x.id_livro !== p.db.id); }
        if (p.db.op === "ver") mexeu = p.db.id;
      }
      if (p.fim) fim = p.fim;
    }
    const at = i >= 0 ? acha(P[i].l) : -1;
    linhas.forEach((x, k) => x.classList.toggle("on", k === at));
    if (at >= 0) linhas[at].scrollIntoView({ block: "nearest", behavior: "smooth" });
    const vs = Object.entries(vars);
    q(".dp-var").innerHTML = vs.length ? vs.map(([k, v]) => `<div><code>${esc(k)}</code> = <span>${esc(typeof v === "string" ? v : JSON.stringify(v))}</span></div>`).join("") : "<small>(nenhuma ainda)</small>";
    q(".dp-tab").innerHTML = "<tr><th>ID</th><th>TÍTULO</th><th>AUTOR</th><th>ANO</th></tr>" + banco.map(x => `<tr class="${x.id_livro === mexeu ? "mx" : ""}"><td>${x.id_livro}</td><td>${esc(x.titulo)}</td><td>${esc(x.autor)}</td><td>${x.ano_publicacao}</td></tr>`).join("");
    q(".dp-sql").textContent = sql ? "SQL › " + sql : "";
    q(".dp-exp").innerHTML = i < 0 ? "Clique em <b>▶ próxima linha</b>: o Flask vai rodar a rota <b>uma linha por vez</b>, e você vê tudo mudando. 🔍"
      : `<b>Linha ${at + 1}.</b> ${P[i].t}` + (fim ? `<div class="dp-fim s${fim.st[0]}">${fim.st}${fim.html ? `<div class="dp-pg">${fim.html}</div>` : `<pre>${esc(JSON.stringify(fim.json, null, 2))}</pre>`}</div>` : "");
    q(".dp-n").textContent = `${i + 1}/${P.length}`;
    q(".dp-p").textContent = i >= P.length - 1 ? "↺ de novo" : "▶ próxima linha";
    if (fim && i === P.length - 1 && fim.st[0] === "2") confete(...centro(q(".dp-exp")));
  };
  sl.querySelectorAll(".dp-cen .btn").forEach(b => b.onclick = e => { e.stopPropagation(); c = +b.dataset.c; i = -1; pinta(); });
  q(".dp-p").onclick = e => { e.stopPropagation(); i = i >= cenarios[c].passos.length - 1 ? -1 : i + 1; pinta(); };
  q(".dp-a").onclick = e => { e.stopPropagation(); if (i > -1) { i--; pinta(); } };
  Deck.on(id, { entra() { c = 0; i = -1; pinta(); } });
}

/* erros(id, lista) — lista = [[rótulo, código com o erro, o que aparece, a lição]] */
function erros(id, lista) {
  const sl = $(id);
  sl.insertAdjacentHTML("beforeend", `<div class="er-l" data-sem-clique>${lista.map((x, k) => `<button class="btn sec" data-k="${k}">💥 ${x[0]}</button>`).join("")}</div>
  <div class="er-r"><pre class="er-c"></pre><pre class="er-o"></pre><div class="er-li"></div></div>`);
  const q = s => sl.querySelector(s);
  const mostra = k => {
    sl.querySelectorAll(".er-l .btn").forEach((b, j) => b.className = "btn" + (j === k ? "" : " sec"));
    if (k < 0) { q(".er-c").innerHTML = "<span class='c'># escolha um erro aqui ao lado 👈</span>"; q(".er-o").innerHTML = ""; q(".er-li").innerHTML = "Errar faz parte! Aqui você erra <b>de propósito</b> para reconhecer o erro quando ele aparecer de verdade. 🕵️"; return; }
    const x = lista[k];
    q(".er-c").innerHTML = x[1].split("\n").map(l => l.includes("⟵") ? `<span class="ruim">${realca(l.replace("⟵", "").trimEnd(), "py")}   ⟵ aqui!</span>` : realca(l, "py")).join("\n");
    q(".er-o").innerHTML = x[2];
    q(".er-li").innerHTML = "💡 " + x[3];
    q(".er-o").animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 350 });
  };
  sl.querySelectorAll(".er-l .btn").forEach(b => b.onclick = e => { e.stopPropagation(); mostra(+b.dataset.k); });
  Deck.on(id, { entra() { mostra(-1); } });
}

/* completa(id, codigo, lacunas) — no código, ⟦0⟧ ⟦1⟧ … marcam as lacunas; lacuna = [[opções], índice certo] */
function completa(id, codigo, lacunas) {
  const sl = $(id);
  sl.insertAdjacentHTML("beforeend", `<div class="cp-w" data-sem-clique><pre class="cp-c"></pre>
  <div class="cp-lin"><div class="cp-op"></div><div class="cp-b"><button class="btn cp-v">✔ conferir</button><button class="btn sec cp-z">↺ limpar</button></div></div>
  <div class="cp-m"></div></div>`);
  const q = s => sl.querySelector(s);
  let esc2 = [], foco = 0;
  const pinta = (conf) => {
    const partes = codigo.split(/⟦(\d+)⟧/);
    q(".cp-c").innerHTML = partes.map((p, k) => k % 2 ? `<button class="cp-g ${+p === foco ? "f" : ""} ${conf ? (esc2[+p] === lacunas[+p][1] ? "ok" : "x") : ""}" data-g="${p}">${esc2[+p] == null ? "＿＿＿" : esc(lacunas[+p][0][esc2[+p]])}</button>` : realca(p, "py")).join("");
    q(".cp-op").innerHTML = `<small>lacuna ${foco + 1}:</small> ` + lacunas[foco][0].map((o, k) => `<button class="btn sec" data-o="${k}">${esc(o)}</button>`).join("");
    sl.querySelectorAll(".cp-g").forEach(b => b.onclick = e => { e.stopPropagation(); foco = +b.dataset.g; pinta(); });
    sl.querySelectorAll(".cp-op .btn").forEach(b => b.onclick = e => { e.stopPropagation(); esc2[foco] = +b.dataset.o; const prox = lacunas.findIndex((_, k) => esc2[k] == null); if (prox >= 0) foco = prox; q(".cp-m").innerHTML = ""; pinta(); });
  };
  q(".cp-v").onclick = e => {
    e.stopPropagation(); pinta(true);
    const ok = lacunas.filter((l, k) => esc2[k] === l[1]).length;
    q(".cp-m").innerHTML = ok === lacunas.length ? "🏆 Tudo certo! Você montou a rota." : `${ok}/${lacunas.length} certas. As vermelhas: clique e troque!`;
    if (ok === lacunas.length) confete(...centro(q(".cp-c")));
  };
  q(".cp-z").onclick = e => { e.stopPropagation(); esc2 = []; foco = 0; q(".cp-m").innerHTML = ""; pinta(); };
  Deck.on(id, { entra() { esc2 = []; foco = 0; q(".cp-m").innerHTML = ""; pinta(); } });
}
