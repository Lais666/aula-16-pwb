// Componentes comuns das aulas de PWB: confete, quiz, quiz final
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const centro = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

function confete(x, y) {
  const cores = ["#D7141D", "#0A8A94", "#C26A00", "#111214", "#128A4A"];
  for (let k = 0; k < 40; k++) {
    const c = document.createElement("i"); c.className = "confete";
    c.style.background = cores[k % cores.length]; c.style.left = x + "px"; c.style.top = y + "px";
    document.body.appendChild(c);
    const a = Math.random() * Math.PI * 2, v = 120 + Math.random() * 260;
    c.animate([{ transform: "translate(0,0) rotate(0)", opacity: 1 },
      { transform: `translate(${Math.cos(a) * v}px, ${Math.sin(a) * v + 260}px) rotate(${Math.random() * 720}deg)`, opacity: 0 }],
      { duration: 1100 + Math.random() * 600, easing: "cubic-bezier(.2,.8,.3,1)" }).onfinish = () => c.remove();
  }
}

// Quiz: <div class="quiz" data-certa="índice" data-explica="#id"> com botões .op
function ligaQuiz(q, aoResponder) {
  const certa = +q.dataset.certa, ops = [...q.querySelectorAll(".op")];
  ops.forEach((op, n) => op.onclick = e => {
    e.stopPropagation();
    if (q.classList.contains("resolvido")) return;
    if (n === certa) {
      op.classList.add("certo"); q.classList.add("resolvido"); confete(...centro(op));
      const ex = q.dataset.explica && document.querySelector(q.dataset.explica); if (ex) ex.classList.add("ve");
      aoResponder && aoResponder(true);
    } else {
      op.classList.add("errado"); aoResponder && aoResponder(false);
      setTimeout(() => op.classList.remove("errado"), 700);
    }
  });
}
function resetaQuiz(slide) {
  slide.querySelectorAll(".quiz[data-certa]").forEach(q => { q.classList.remove("resolvido"); q.querySelectorAll(".op").forEach(o => o.classList.remove("certo", "errado")); });
  slide.querySelectorAll(".explica").forEach(e => e.classList.remove("ve"));
}
document.querySelectorAll(".quiz[data-certa]").forEach(q => ligaQuiz(q));
document.querySelectorAll(".quizslide").forEach(s => Deck.on(s.id, { entra: resetaQuiz }));

// Quiz final: quizFinal([[pergunta, [opções], índiceCerto], ...], "mensagem de 5/5")
function quizFinal(Q, msgPerfeito) {
  let i = 0, pts = 0;
  function mostra() {
    const [p, ops, c] = Q[i];
    $("fN").textContent = i + 1; $("fBar").style.width = (i / Q.length * 100) + "%";
    $("fP").textContent = p; $("fProx").style.visibility = "hidden";
    const q = $("fQ"); q.className = "quiz"; q.dataset.certa = c;
    q.innerHTML = ops.map((o, k) => `<button class="op"><span class="l">${"ABCD"[k]}</span>${esc(o)}</button>`).join("");
    let errou = false;
    ligaQuiz(q, ok => { if (ok) { if (!errou) pts++; $("fPts").textContent = pts; $("fProx").style.visibility = "visible"; } else errou = true; });
    [$("fP"), q].forEach(el => el.animate([{ opacity: 0, transform: "translateY(30px)" }, { opacity: 1, transform: "none" }], { duration: 500, easing: "cubic-bezier(.22,1,.36,1)" }));
  }
  function fim() {
    ["fP", "fQ"].forEach(id => $(id).style.display = "none"); document.querySelector("#final .rodape").style.display = "none";
    $("fBar").style.width = "100%"; $("fRes").style.display = "block"; $("fNota").textContent = pts + "/" + Q.length;
    $("fMsg").textContent = pts === Q.length ? msgPerfeito : pts >= Q.length / 2 ? "Mandou bem! Revise o que errou 💪" : "Errar faz parte — bora revisar juntos 🤝";
    for (let k = 0; k < 4; k++) setTimeout(() => confete(innerWidth * (0.2 + 0.2 * k), innerHeight / 3), k * 200);
  }
  function reinicia() {
    i = 0; pts = 0; $("fPts").textContent = 0; $("fRes").style.display = "none";
    ["fP", "fQ"].forEach(id => $(id).style.display = ""); document.querySelector("#final .rodape").style.display = "";
    mostra();
  }
  $("fProx").onclick = e => { e.stopPropagation(); i++; i < Q.length ? mostra() : fim(); };
  $("fDe").onclick = e => { e.stopPropagation(); reinicia(); };
  Deck.on("final", { entra: reinicia });
}
