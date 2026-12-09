/* Simulador "Postman" da API da biblioteca — usado nas aulas 09 a 12.
   postman(idDoSlide, ["GET","POST"], {body: {...}, url: "/livros"}) */
const LIVROS_INI = [
  { id_livro: 1, titulo: "Jogador Número 1", autor: "Ernest Cline", ano_publicacao: 2011 },
  { id_livro: 2, titulo: "Divergente", autor: "Veronica Roth", ano_publicacao: 2011 },
  { id_livro: 3, titulo: "Aurora Rising", autor: "Amie Kaufman e Jay Kristoff", ano_publicacao: 2019 }
];

function postmanHTML() {
  return `<div class="pm" data-sem-clique>
    <div class="pm-top"><select class="pm-m"></select><input class="pm-url" spellcheck="false"><button class="pm-go">Send</button></div>
    <div class="pm-meio">
      <div class="pm-body"><div class="pm-lbl">Body · raw · JSON</div><textarea class="pm-ta" spellcheck="false"></textarea></div>
      <div class="pm-res"><div class="pm-lbl">Response <b class="pm-st"></b></div><pre class="pm-out"></pre></div>
    </div>
  </div>
  <div class="pm-banco"><div class="pm-lbl">🗄️ tabela LIVROS (Firebird)</div><table><thead><tr><th>ID_LIVRO</th><th>TITULO</th><th>AUTOR</th><th>ANO</th></tr></thead><tbody class="pm-tb"></tbody></table><div class="pm-sql"></div></div>`;
}

function postman(id, metodos, op = {}) {
  const sl = document.getElementById(id);
  sl.insertAdjacentHTML("beforeend", postmanHTML());
  const q = s => sl.querySelector(s);
  const M = q(".pm-m"), U = q(".pm-url"), T = q(".pm-ta"), O = q(".pm-out"), S = q(".pm-st"), TB = q(".pm-tb"), SQL = q(".pm-sql");
  M.innerHTML = metodos.map(m => `<option>${m}</option>`).join("");
  let banco, mexeu = null, tipo = "";
  const PADRAO = { GET: "/livro", POST: "/livros", PUT: "/livros/2", DELETE: "/livros/3" };
  const BODY = op.body || { POST: { titulo: "Duna", autor: "Frank Herbert", ano_publicacao: 1965 }, PUT: { titulo: "Divergente", autor: "Veronica Roth", ano_publicacao: 2012 } };
  const pinta = () => {
    TB.innerHTML = banco.length ? banco.map(l => `<tr class="${l.id_livro === mexeu ? tipo : ""}"><td>${l.id_livro}</td><td>${esc(l.titulo)}</td><td>${esc(l.autor || "")}</td><td>${l.ano_publicacao ?? ""}</td></tr>`).join("") : '<tr><td colspan="4">(vazia)</td></tr>';
  };
  const corM = () => { M.className = "pm-m m-" + M.value.toLowerCase(); };
  const troca = () => {
    corM(); U.value = PADRAO[M.value];
    const temBody = M.value === "POST" || M.value === "PUT";
    T.disabled = !temBody; T.value = temBody ? JSON.stringify(BODY[M.value], null, 2) : "(GET e DELETE não mandam body)";
    q(".pm-body").classList.toggle("off", !temBody);
  };
  const mostra = (st, corpo, sqls) => {
    const nome = { 200: "200 OK", 201: "201 CREATED", 400: "400 BAD REQUEST", 404: "404 NOT FOUND", 405: "405 METHOD NOT ALLOWED" }[st];
    S.textContent = nome; S.className = "pm-st " + (st < 300 ? "ok" : "er");
    O.innerHTML = esc(JSON.stringify(corpo, null, 2));
    SQL.innerHTML = sqls.map(s => `<div>${esc(s)}</div>`).join("");
    [O, SQL].forEach(x => x.animate([{ opacity: .2 }, { opacity: 1 }], { duration: 350 }));
    pinta();
  };
  const envia = () => {
    const m = M.value, url = U.value.trim(), mt = url.match(/^\/(livros?)(?:\/(\d+))?\/?$/);
    mexeu = null; tipo = "";
    if (!mt) return mostra(404, { error: "Rota não existe: " + url }, ["-- o Flask não achou essa rota"]);
    if ((m === "GET") !== (mt[1] === "livro")) return mostra(404, { error: "Rota não existe: " + m + " " + url }, [m === "GET" ? "-- dica: a lista de livros é GET /livro" : "-- dica: " + m + " é em /livros"]);
    const idU = mt[2] ? +mt[2] : null;
    let body = null;
    if (m === "POST" || m === "PUT") {
      try { body = JSON.parse(T.value); } catch (e) { return mostra(400, { error: "JSON inválido: confira aspas e vírgulas" }, ["-- request.get_json() não conseguiu ler"]); }
    }
    const achou = idU ? banco.find(l => l.id_livro === idU) : null;
    if (m === "GET") {
      if (idU) return mostra(405, { error: "O GET da lista é em /livro (sem id)" }, []);
      return mostra(200, { mensagem: "Lista de Livros", livros: banco }, ["SELECT id_livro, titulo, autor, ano_publicacao FROM livros", "fetchall() → " + banco.length + " linha(s)"]);
    }
    if (m === "POST") {
      if (idU) return mostra(405, { error: "POST é em /livros (sem id): o banco gera o id" }, []);
      const t = String(body.titulo || "").trim();
      if (banco.some(l => l.titulo.toLowerCase() === t.toLowerCase())) return mostra(400, { error: "Livro já cadastrado" }, [`SELECT 1 FROM livros WHERE TITULO = '${t}'`, "fetchone() → achou!"]);
      const novo = { id_livro: banco.reduce((a, l) => Math.max(a, l.id_livro), 0) + 1, titulo: t, autor: body.autor, ano_publicacao: body.ano_publicacao };
      banco.push(novo); mexeu = novo.id_livro; tipo = "nv";
      mostra(201, { message: "Livro cadastrado com sucesso!", livro: { titulo: body.titulo, autor: body.autor, ano_publicacao: body.ano_publicacao } }, [`SELECT 1 FROM livros WHERE TITULO = '${t}'  → None`, "INSERT INTO livros (TITULO, AUTOR, ANO_PUBLICACAO) VALUES (?, ?, ?)", "con.commit()  💾"]);
      return confete(...centro(q(".pm-banco")));
    }
    if (!idU) return mostra(405, { error: m + " precisa do id na URL: /livros/2" }, []);
    if (m === "PUT") {
      if (!achou) return mostra(404, { error: "Livro não encontrado" }, [`SELECT … FROM livros WHERE id_livro = ${idU}`, "fetchone() → None"]);
      Object.assign(achou, { titulo: body.titulo, autor: body.autor, ano_publicacao: body.ano_publicacao }); mexeu = idU; tipo = "nv";
      return mostra(200, { message: "Livro atualizado com sucesso!", livro: { id_livro: idU, titulo: body.titulo, autor: body.autor, ano_publicacao: body.ano_publicacao } }, [`SELECT … FROM livros WHERE id_livro = ${idU}  → achou`, `UPDATE livros SET titulo = ?, autor = ?, ano_publicacao = ? WHERE id_livro = ${idU}`, "con.commit()  💾"]);
    }
    if (m === "DELETE") {
      if (!achou) return mostra(404, { error: "Livro não encontrado" }, [`SELECT 1 FROM livros WHERE ID_LIVRO = ${idU}`, "fetchone() → None"]);
      mexeu = idU; tipo = "sai"; pinta();
      setTimeout(() => { banco = banco.filter(l => l !== achou); mexeu = null; mostra(200, { message: "Livro excluído com sucesso!", id_livro: idU }, [`SELECT 1 FROM livros WHERE ID_LIVRO = ${idU}  → achou`, `DELETE FROM livros WHERE ID_LIVRO = ${idU}`, "con.commit()  💾"]); }, 500);
    }
  };
  M.onchange = troca;
  q(".pm-go").onclick = e => { e.stopPropagation(); envia(); };
  [U, T, M].forEach(x => x.addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Enter" && x === U) envia(); }));
  sl.querySelectorAll(".pm, .pm-banco").forEach(x => x.addEventListener("click", e => e.stopPropagation()));
  Deck.on(id, { entra() { banco = LIVROS_INI.map(l => ({ ...l })); mexeu = null; M.value = metodos[op.inicio || 0]; troca(); S.textContent = ""; O.textContent = "// escolha o método, confira a URL e clique em Send"; SQL.innerHTML = ""; pinta(); } });
}
