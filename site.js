(() => {
  const dados = window.GUEDES || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const raiz = document.documentElement;
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Carregamento: a porcentagem conta as imagens e as letras que já chegaram
  if (raiz.classList.contains("carregando")) {
    const carga = $("#carga"), numero = $("#carga-numero");
    const espera = $$(".topo img, .cena img, .peca img, .carga img").map((i) =>
      i.complete ? Promise.resolve() : new Promise((r) => { i.onload = i.onerror = r; }));
    espera.push(document.fonts?.ready);
    let chegou = 0, mostra = 0, antes = performance.now();
    espera.forEach((e) => Promise.resolve(e).then(() => { chegou++; }));
    const relogio = setInterval(() => {
      const agora = performance.now();
      // no máximo 1 ponto a cada 14 ms, para dar tempo de ver a marca se formar
      mostra = Math.min(mostra + (agora - antes) / 14, (chegou / espera.length) * 100);
      antes = agora;
      numero.textContent = Math.floor(mostra) + "%";
      carga.style.setProperty("--carga", mostra.toFixed(1));
      if (mostra >= 100 || raiz.classList.contains("pronto")) {
        clearInterval(relogio);
        setTimeout(() => { raiz.classList.remove("carregando"); raiz.classList.add("pronto"); }, 150);
      }
    }, 30);
  }

  // Menu do celular
  const abre = $(".abre-menu"), menu = $("#menu");
  const mostrarMenu = (sim) => {
    menu.classList.toggle("aberto", sim);
    abre.setAttribute("aria-expanded", sim);
    abre.textContent = sim ? "Fechar" : "Menu";
  };
  abre.addEventListener("click", () => mostrarMenu(!menu.classList.contains("aberto")));
  menu.addEventListener("click", (e) => e.target.closest("a") && mostrarMenu(false));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.classList.contains("aberto")) { mostrarMenu(false); abre.focus(); }
  });

  // Imagens que chegarem depois: basta o nome em dados.js
  $$("[data-vaga]").forEach((vaga) => {
    const arquivo = dados.imagens?.[vaga.dataset.vaga];
    if (!arquivo) return;
    const img = new Image();
    img.alt = vaga.dataset.alt;
    img.onload = () => { vaga.replaceChildren(img); vaga.classList.add("cheia"); };
    img.src = "imagens/" + arquivo;
  });

  // Serviço que ganhar foto em dados.js passa para o carrossel
  const trilho = $("#trilho");
  $$("[data-foto]").forEach((linha) => {
    const arquivo = dados.imagens?.[linha.dataset.foto];
    if (!arquivo) return;
    const peca = document.createElement("article"), quadro = document.createElement("div"), legenda = document.createElement("div"), img = new Image();
    peca.className = "peca";
    peca.dataset.servico = linha.dataset.servico;
    quadro.className = "quadro";
    legenda.className = "legenda";
    img.src = "imagens/" + arquivo;
    img.alt = "Ilustração: " + linha.dataset.servico;
    img.draggable = false;
    quadro.append(img);
    legenda.append($("h4", linha), $("p", linha));
    peca.append(quadro, legenda);
    trilho.append(peca);
    linha.remove();
  });
  if (!$(".pedir")) $("#outros").remove();

  // Serviços e pedido andam juntos
  const form = $("#pedido"), escolhas = $("#escolhas"), previa = $("#previa");
  const servicos = $$("[data-servico]").map((el) => {
    const nome = el.dataset.servico;
    const rotulo = document.createElement("label");
    const caixa = document.createElement("input");
    caixa.type = "checkbox";
    const texto = document.createElement("span");
    texto.textContent = nome;
    rotulo.append(caixa, texto);
    escolhas.append(rotulo);

    return { nome, caixa };
  });

  const linkContato = $('.menu a[href="#contato"]');
  const zap = $("#enviar-whatsapp"), flutua = $("#whatsapp-flutuante");

  // WhatsApp: com um número brasileiro completo em dados.js, abre a conversa com a Guedes.
  // Sem número, abre o WhatsApp com a mensagem pronta e a pessoa escolhe o contato.
  const numero = String(dados.whatsapp || "").replace(/\D/g, "");
  const temZap = /^55[1-9]\d9?\d{8}$/.test(numero);
  const mostrar = (canal, texto) => $$(`[data-canal="${canal}"]`).forEach((e) => { e.textContent = texto; });
  if (temZap) mostrar("whatsapp", numero.replace(/^55(\d\d)(\d+)(\d{4})$/, "($1) $2-$3"));
  for (const canal of ["email", "horario"]) if (dados[canal]) mostrar(canal, dados[canal]);
  // o botão flutuante sai quando a parte do pedido, que tem o seu próprio, ou o rodapé está na tela
  if ("IntersectionObserver" in window) {
    const naTela = new Set();
    const olho = new IntersectionObserver((vistos) => {
      vistos.forEach((v) => naTela[v.isIntersecting ? "add" : "delete"](v.target));
      flutua.classList.toggle("some", naTela.size > 0);
    }, { rootMargin: "0px 0px -45% 0px" });
    [$("#contato"), $(".rodape")].forEach((el) => olho.observe(el));
  }

  function atualizar() {
    const marcados = servicos.filter((s) => s.caixa.checked);
    linkContato.textContent = marcados.length ? `Pedido (${marcados.length})` : "Contato";

    const campo = (n) => form.elements[n].value.trim();
    const partes = [];
    if (marcados.length) partes.push("Serviços:\n" + marcados.map((s) => s.nome).join("\n"));
    if (campo("empresa")) partes.push("Empresa: " + campo("empresa"));
    if (campo("cidade")) partes.push("Cidade: " + campo("cidade"));
    if (campo("detalhe")) partes.push(campo("detalhe"));
    const pedido = partes.length ? "Olá, Guedes. Quero um orçamento.\n\n" + partes.join("\n\n") : "";
    previa.textContent = pedido || "Marque um serviço para começar.";

    const mensagem = encodeURIComponent(pedido || "Olá, Guedes. Quero um orçamento.");
    zap.href = flutua.href = `https://wa.me/${temZap ? numero : ""}?text=${mensagem}`;
  }
  // tocar em um dos outros serviços já deixa ele marcado no pedido
  $$(".pedir").forEach((linha) => linha.addEventListener("click", () => {
    servicos.find((s) => s.nome === linha.dataset.servico).caixa.checked = true;
    atualizar();
  }));
  form.addEventListener("input", atualizar);
  form.addEventListener("submit", (e) => e.preventDefault());
  atualizar();

  // Carrossel de serviços
  {
    const caixa = $("#carrossel"), pecas = $$(".peca", trilho), marcas = $("#marcas"), total = pecas.length, meio = Math.floor(total / 2);
    const casas = new Array(total).fill(null);
    let atual = 0;
    const botoes = pecas.map((p, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "marca-servico";
      b.setAttribute("aria-label", $("h3, h4", p).textContent);
      b.append(document.createElement("i"));
      b.addEventListener("click", () => ir(i));
      marcas.append(b);
      return b;
    });
    function ir(n) {
      atual = (n + total) % total;
      pecas.forEach((p, i) => {
        const casa = ((i - atual + total + meio) % total) - meio;
        // quem dá a volta troca de lado sem atravessar a tela
        const pula = casas[i] !== null && Math.abs(casa - casas[i]) > 1 && Math.abs(casa) > 1;
        p.classList.toggle("pula", pula);
        p.style.setProperty("--casa", casa);
        p.classList.toggle("atual", casa === 0);
        p.classList.toggle("longe", Math.abs(casa) > 2);
        p.setAttribute("aria-hidden", casa !== 0);
        casas[i] = casa;
        botoes[i].setAttribute("aria-current", casa === 0);
      });
      trilho.offsetWidth;
      pecas.forEach((p) => p.classList.remove("pula"));
    }
    caixa.classList.add("gira");
    $("#comando").hidden = false;
    ir(0);
    $("#anterior").addEventListener("click", () => ir(atual - 1));
    $("#proximo").addEventListener("click", () => ir(atual + 1));
    // a barrinha que enche é o relógio: quando completa, passa para o próximo
    marcas.addEventListener("animationend", () => ir(atual + 1));
    // espera quando o mouse ou o foco está em cima, ou quando está fora da tela
    const motivos = new Set(["fora"]);
    const esperar = (motivo, sim) => { motivos[sim ? "add" : "delete"](motivo); caixa.classList.toggle("espera", motivos.size > 0); };
    esperar("fora", "IntersectionObserver" in window);
    trilho.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && esperar("mouse", true));
    trilho.addEventListener("pointerleave", () => esperar("mouse", false));
    caixa.addEventListener("focusin", (e) => esperar("foco", e.target.matches(":focus-visible")));
    caixa.addEventListener("focusout", () => esperar("foco", false));
    if ("IntersectionObserver" in window) new IntersectionObserver(([v]) => esperar("fora", !v.isIntersecting), { threshold: 0.35 }).observe(caixa);

    // arrastar com o dedo ou o mouse; tocar numa foto do lado traz ela para o meio
    let inicio = null, andou = 0;
    trilho.addEventListener("pointerdown", (e) => { if (!e.button) { inicio = e.clientX; andou = 0; } });
    addEventListener("pointermove", (e) => {
      if (inicio === null) return;
      andou = e.clientX - inicio;
      if (Math.abs(andou) > 6) { trilho.classList.add("puxando"); trilho.style.setProperty("--puxa", andou + "px"); }
    });
    const soltar = (e) => {
      if (inicio === null) return;
      inicio = null;
      trilho.classList.remove("puxando");
      trilho.style.setProperty("--puxa", "0px");
      if (e.type === "pointerup" && Math.abs(andou) > 50) ir(atual - Math.sign(andou));
      setTimeout(() => { andou = 0; });   // o próximo toque já vale como toque
    };
    addEventListener("pointerup", soltar);
    addEventListener("pointercancel", soltar);
    trilho.addEventListener("click", (e) => {
      if (Math.abs(andou) > 6) { e.preventDefault(); e.stopPropagation(); return; }
      const p = e.target.closest(".peca"), i = pecas.indexOf(p);
      if (p && i !== atual) { e.stopPropagation(); ir(i); }
    }, true);
  }

  // Movimento: só para quem não pediu menos movimento no aparelho
  if ("IntersectionObserver" in window && !calmo) {
    // Tempo de cada parte: [quais, quanto sobe na tela antes de entrar (%), pausa (ms), duração (ms), intervalo entre vizinhas (ms)].
    // O rodapé não tem efeito.
    [
      [".abertura > *, .outros-texto, .responsavel-texto h2", 14, 80, 750, 90],   // textos: curtos, leem rápido
      [".carrossel, .retrato", 18, 60, 850, 0],                                                  // fotos: grandes, precisam estar mais à vista
      [".pedir, .pessoa", 12, 40, 650, 80],                                                      // linhas: uma depois da outra
      [".pedido, .saida", 14, 0, 550, 80],                                                       // pedido: é para usar, entra logo
    ].forEach(([quais, sobe, pausa, dura, intervalo]) => {
      const olho = new IntersectionObserver((vistos) => {
        vistos.filter((v) => v.isIntersecting).forEach((v, i) => {
          const el = v.target;
          olho.unobserve(el);
          el.style.setProperty("--espera", pausa + Math.min(i, 4) * intervalo + "ms");
          el.style.setProperty("--dura", dura + "ms");
          el.classList.add("visto");
          // terminou: solta o elemento, para os botões responderem na hora
          el.addEventListener("transitionend", function fim(e) {
            if (e.target !== el || e.propertyName !== "transform") return;
            el.removeEventListener("transitionend", fim);
            el.classList.remove("entra", "visto");
          });
        });
      }, { rootMargin: `0px 0px -${sobe}% 0px` });
      $$(quais).forEach((el) => { el.classList.add("entra"); olho.observe(el); });
    });
  }
})();
