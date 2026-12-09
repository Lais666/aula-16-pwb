/* ===== Aulas CRUD (05–08): realce de sintaxe + editor que digita ===== */
function realca(txt, lang) {
  const e = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const R = {
    py: [[/#.*$/m, "c"], [/r?"[^"\n]*"?|r?'[^'\n]*'?/, "s"], [/@[\w.]+/, "f"], [/\b(?:from|import|def|return|if|for|in|not|as|try|finally|except|True|None)\b/, "k"], [/\b\d+\b/, "n"], [/\b[A-Za-z_]\w*(?=\()/, "f"]],
    sql: [[/--.*$/m, "c"], [/'[^'\n]*'?/, "s"], [/\b(?:CREATE|TABLE|INTEGER|VARCHAR|GENERATED|BY|DEFAULT|AS|IDENTITY|PRIMARY|KEY|INSERT|INTO|VALUES|SELECT|FROM|WHERE|UPDATE|SET|DELETE)\b/i, "k"], [/\b\d+\b/, "n"]],
    html: [[/<!--[\s\S]*?(?:-->|$)/, "c"], [/\{%[\s\S]*?(?:%\}|$)|\{\{[\s\S]*?(?:\}\}|$)/, "j"], [/<\/?[\w!]+|\/?>/, "t"], [/"[^"\n]*"?/, "s"], [/\b[\w-]+(?==)/, "f"]],
    css: [[/\/\*[\s\S]*?(?:\*\/|$)/, "c"], [/^[^{}\n:]+(?=\{)/m, "t"], [/\b[\w-]+(?=\s*:)/, "f"], [/#[0-9a-fA-F]{3,6}\b|\b\d+(?:px|%)?/, "n"]]
  }[lang];
  let out = "", s = txt;
  while (s.length) {
    let best = null;
    for (const [re, cl] of R) { const m = re.exec(s); if (m && m[0] && (!best || m.index < best.i)) best = { i: m.index, t: m[0], cl }; }
    if (!best) { out += e(s); break; }
    out += e(s.slice(0, best.i)) + `<span class="${best.cl}">${e(best.t)}</span>`; s = s.slice(best.i + best.t.length);
  }
  return out;
}

/* digita(id, lang, passos, base?)
   passos = [[código, título, explicação], …]; base = código que já existia (aparece apagadinho) */
function digita(id, lang, passos, base = "") {
  const sl = $(id), src = sl.querySelector(".src"), ex = sl.querySelector(".exp"), bar = sl.querySelector(".barra b");
  const [bAnt, bProx, bTudo] = sl.querySelectorAll(".nav .btn");
  let n = 0, timer = null;
  const pronto = k => passos.slice(0, k).map(p => p[0]).join("");
  const velho = base ? `<span class="velho">${realca(base, lang)}</span>` : "";
  const explica = () => {
    const p = passos[n - 1];
    ex.innerHTML = n === 0 ? `<span class="qtag">// ${passos.length} passos</span><h3>Vamos digitar</h3><p>${base ? "O código apagadinho é o que <b>já tínhamos</b>. " : ""}Clique em <b>▶ digitar</b>: o código vai aparecendo e eu explico cada parte.</p>`
      : `<span class="qtag">// passo ${n}/${passos.length}</span><h3>${p[1]}</h3><p>${p[2]}</p>`;
    bar.style.width = (n / passos.length * 100) + "%";
    bProx.textContent = n >= passos.length ? "✓ completo!" : "▶ digitar";
  };
  const pinta = (feito, novo, cursor) => {
    src.innerHTML = velho + realca(feito, lang) + (novo ? `<span class="novo">${realca(novo, lang)}</span>` : "") + (cursor ? '<span class="cur"></span>' : "");
    src.scrollTop = src.scrollHeight;
  };
  const para = () => { clearInterval(timer); timer = null; };
  const vai = k => { para(); n = k; if (n === 0) pinta("", "", true); else pinta(pronto(n - 1), passos[n - 1][0], false); explica(); };
  bProx.onclick = e => {
    e.stopPropagation();
    if (timer) { vai(n); return; }
    if (n >= passos.length) { confete(...centro(bProx)); return; }
    n++; explica();
    const feito = pronto(n - 1), alvo = passos[n - 1][0]; let i = 0;
    const vel = Math.max(1, Math.ceil(alvo.length / 90));
    timer = setInterval(() => { i += vel; if (i >= alvo.length) { para(); pinta(feito, alvo, false); return; } pinta(feito, alvo.slice(0, i), true); }, 22);
  };
  bAnt.onclick = e => { e.stopPropagation(); if (n > 0) vai(n - 1); };
  bTudo.onclick = e => { e.stopPropagation(); vai(passos.length); src.scrollTop = 0; };
  Deck.on(id, { entra() { vai(0); src.scrollTop = 0; }, sai() { para(); } });
}

/* HTML do editor (para não repetir em cada slide) */
function editor(arquivo) {
  return `<div class="ed en" data-sem-clique><div class="aba"><i></i>${arquivo}</div><pre class="src"></pre></div>
  <div class="exp en" style="--d:200"></div><div class="barra"><b></b></div>
  <div class="nav" data-sem-clique><button class="btn sec">◀</button><button class="btn">▶ digitar</button><button class="btn sec">⏩ tudo</button></div>`;
}
