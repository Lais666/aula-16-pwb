/* ===== Aulas de segurança (14–16): JWT de verdade no navegador + Postman com login ===== */
var SEG_SECRET = "your_secret_key";
var b64u = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
var b64uBytes = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
var unb64u = s => { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return decodeURIComponent(escape(atob(s))); };
async function hs256(dados, chave) {
  if (window.crypto && crypto.subtle) {
    const enc = new TextEncoder();
    const k = await crypto.subtle.importKey("raw", enc.encode(chave), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    return b64uBytes(await crypto.subtle.sign("HMAC", k, enc.encode(dados)));
  }
  let h = 0; const s = chave + "|" + dados; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return b64u("sig" + h).slice(0, 43);
}
async function jwtEncode(payload, chave = SEG_SECRET) {
  const cab = b64u(JSON.stringify({ alg: "HS256", typ: "JWT" })), carga = b64u(JSON.stringify(payload));
  return `${cab}.${carga}.${await hs256(cab + "." + carga, chave)}`;
}
/* devolve {ok, payload, erro} igual ao jwt.decode do PyJWT */
async function jwtDecode(token, agora, chave = SEG_SECRET) {
  const p = (token || "").split(".");
  if (p.length !== 3) return { ok: false, erro: "Token inválido" };
  let payload; try { payload = JSON.parse(unb64u(p[1])); } catch (e) { return { ok: false, erro: "Token inválido" }; }
  if (await hs256(p[0] + "." + p[1], chave) !== p[2]) return { ok: false, erro: "Token inválido", payload };
  if (payload.exp && payload.exp < agora) return { ok: false, erro: "Token expirado", payload };
  return { ok: true, payload };
}
var tokHTML = t => { const p = (t || "").split("."); return p.length === 3 ? `<span class="t1">${esc(p[0])}</span>.<span class="t2">${esc(p[1])}</span>.<span class="t3">${esc(p[2])}</span>` : esc(t || ""); };

/* Postman da segurança. modo: "jwt" (token no header Authorization) ou "cookie" (cofre HttpOnly do navegador) */
function pmSeg(id, modo) {
  const sl = $(id);
  const LV0 = (typeof LIVROS_INI !== "undefined" ? LIVROS_INI : [{ id_livro: 1, titulo: "Jogador Número 1", autor: "Ernest Cline", ano_publicacao: 2011 }, { id_livro: 2, titulo: "Divergente", autor: "Veronica Roth", ano_publicacao: 2011 }, { id_livro: 3, titulo: "Aurora Rising", autor: "Amie Kaufman", ano_publicacao: 2019 }]);
  sl.insertAdjacentHTML("beforeend", `
  <div class="pm2" data-sem-clique>
    <div class="pm2-l">
      <div class="pm2-lin"><select class="pm2-m"><option>GET</option><option>POST</option></select><input class="pm2-u" spellcheck="false"><button class="btn pm2-go">Send</button></div>
      ${modo === "jwt" ? `<label class="pm2-lab">Headers · Authorization</label><input class="pm2-h" spellcheck="false" placeholder="Bearer &lt;cole o token aqui&gt;">`
        : `<label class="pm2-lab">🍪 Cookies que o navegador guardou</label><div class="pm2-jar">(vazio)</div>`}
      <label class="pm2-lab">Body · raw · JSON</label><textarea class="pm2-b" spellcheck="false"></textarea>
      <div class="pm2-at"></div>
    </div>
    <div class="pm2-r"><div class="pm2-st">—</div><pre class="pm2-o">Escolha um pedido aqui ao lado e clique em <b>Send</b>. 📮</pre><div class="pm2-rel">🕒 relógio da API: <b class="pm2-hr">agora</b></div></div>
  </div>`);
  const q = s => sl.querySelector(s), M = q(".pm2-m"), U = q(".pm2-u"), H = q(".pm2-h"), B = q(".pm2-b"), O = q(".pm2-o"), ST = q(".pm2-st");
  let livros, horas, jar, ultimo;
  const agora = () => Math.floor(Date.now() / 1000) + horas * 3600;
  const LOGIN = '{\n  "email": "lais@devcode.com",\n  "senha": "123"\n}', LIVRO = '{\n  "titulo": "Duna",\n  "autor": "Frank Herbert",\n  "ano_publicacao": 1965\n}';
  const pinta = () => { if (q(".pm2-jar")) q(".pm2-jar").innerHTML = jar ? `access_token=<span class="tok">${tokHTML(jar)}</span><br><small>HttpOnly · Secure · SameSite=Lax — o JavaScript não lê!</small>` : "(vazio)"; q(".pm2-hr").textContent = horas ? `+${horas} h` : "agora"; };
  const zera = () => { livros = LV0.map(l => ({ ...l })); horas = 0; jar = ""; ultimo = ""; M.value = "POST"; U.value = "/login"; B.value = LOGIN; if (H) H.value = ""; ST.textContent = "—"; ST.className = "pm2-st"; O.innerHTML = "Escolha um pedido aqui ao lado e clique em <b>Send</b>. 📮"; pinta(); };
  const mostra = (st, corpo, extra = "") => {
    const tx = { 200: "200 OK", 201: "201 CREATED", 400: "400 BAD REQUEST", 401: "401 UNAUTHORIZED", 404: "404 NOT FOUND" }[st];
    ST.textContent = tx; ST.className = "pm2-st s" + String(st)[0];
    let j = esc(JSON.stringify(corpo, null, 2));
    if (corpo.token) j = j.replace(esc(corpo.token), tokHTML(corpo.token));
    O.innerHTML = extra + j;
    O.animate([{ opacity: .2 }, { opacity: 1 }], { duration: 300 });
    if (st < 300) confete(...centro(ST));
  };
  async function envia() {
    const m = M.value, u = U.value.trim().replace(/\/+$/, "");
    let body = null;
    if (m === "POST" && u !== "/logout") { try { body = JSON.parse(B.value); } catch (e) { return mostra(400, { error: "JSON inválido no body" }); } }
    if (m === "GET" && u === "/livro") return mostra(200, { mensagem: "Lista de Livros", livros });
    if (m === "POST" && u === "/login") {
      if (body.email !== "lais@devcode.com" || String(body.senha) !== "123") return mostra(401, { error: "Credenciais inválidas" });
      const t = await jwtEncode({ id_usuario: 1, exp: agora() + 3600 }); ultimo = t;
      if (modo === "jwt") return mostra(200, { token: t });
      jar = t; pinta();
      return mostra(200, { message: "Login realizado com sucesso!" }, `<span class="hd">Set-Cookie: access_token=…; HttpOnly; Secure; SameSite=Lax</span>\n<span class="hd">↑ o navegador guardou no cofre sozinho 🍪🔐</span>\n\n`);
    }
    if (m === "POST" && u === "/logout" && modo === "cookie") { jar = ""; pinta(); return mostra(200, { message: "Logout realizado com sucesso!" }, `<span class="hd">Set-Cookie: access_token=; Expires=Thu, 01 Jan 1970</span>\n\n`); }
    if (m === "POST" && u === "/livros") {
      let token = modo === "jwt" ? (H.value.trim() || null) : (jar || null);
      if (!token) return mostra(401, { error: "Token de autenticação necessário" });
      if (modo === "jwt" && token.startsWith("Bearer ")) token = token.slice(7);
      const r = await jwtDecode(token, agora());
      if (!r.ok) return mostra(401, { error: r.erro });
      if (!body.titulo) return mostra(400, { error: "Título obrigatório" });
      if (livros.some(l => l.titulo.toLowerCase() === String(body.titulo).toLowerCase())) return mostra(400, { error: "Livro já cadastrado" });
      const novo = { id_livro: Math.max(0, ...livros.map(l => l.id_livro)) + 1, titulo: body.titulo, autor: body.autor, ano_publicacao: body.ano_publicacao };
      livros.push(novo);
      return mostra(201, { message: "Livro cadastrado com sucesso!", livro: novo, cadastrado_por: r.payload.id_usuario });
    }
    return mostra(404, { error: `Rota não existe: ${m} ${u}` });
  }
  const at = (rot, fn) => { const b = document.createElement("button"); b.className = "btn sec"; b.innerHTML = rot; b.onclick = e => { e.stopPropagation(); fn(); }; q(".pm2-at").append(b); };
  const pede = (m, u, b) => { M.value = m; U.value = u; B.value = b; envia(); };
  at("🔑 login certo", () => pede("POST", "/login", LOGIN));
  at("❌ senha errada", () => pede("POST", "/login", LOGIN.replace('"123"', '"999"')));
  at("📗 GET /livro", () => pede("GET", "/livro", ""));
  if (modo === "jwt") {
    at("📋 colar o token", () => { if (!ultimo) { O.innerHTML = "Faça o <b>login</b> primeiro para ganhar um token. 🔑"; return; } H.value = "Bearer " + ultimo; H.animate([{ background: "#FFF1DC" }, { background: "#fff" }], { duration: 900 }); });
    at("➕ POST /livros", () => pede("POST", "/livros", LIVRO));
    at("😈 mexer no token", () => { const p = H.value.replace("Bearer ", "").split("."); if (p.length !== 3) { O.innerHTML = "Cole um token primeiro. 📋"; return; } const pl = JSON.parse(unb64u(p[1])); pl.id_usuario = 99; H.value = "Bearer " + p[0] + "." + b64u(JSON.stringify(pl)) + "." + p[2]; pede("POST", "/livros", LIVRO); });
  } else {
    at("➕ POST /livros", () => pede("POST", "/livros", LIVRO));
    at("😈 XSS: document.cookie", () => { ST.textContent = "🛡️ BLOQUEADO"; ST.className = "pm2-st s2"; O.innerHTML = `<span class="hd">// o script do hacker roda no navegador:</span>\ndocument.cookie\n<span class="g">→ ""</span>\n\nO cookie <b>HttpOnly</b> não aparece para o JavaScript.\nO ladrão bateu na parede! 🐞🧱`; confete(...centro(ST)); });
    at("🚪 POST /logout", () => pede("POST", "/logout", ""));
  }
  at("⏰ +1 hora", () => { horas++; pinta(); O.innerHTML = `O relógio andou <b>1 hora</b>. ⏰\nO token vale só 1 hora (<code>exp</code>).\nTente o <b>POST /livros</b> de novo!`; });
  at("↺ zerar", zera);
  q(".pm2-go").onclick = e => { e.stopPropagation(); envia(); };
  [U, B, H].forEach(x => x && x.addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Enter" && x !== B) envia(); }));
  Deck.on(id, { entra: zera });
}
