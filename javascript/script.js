"use strict";

const movimentoReduzido = window.matchMedia("(prefers-reduced-motion: reduce)");
const telaMobile = window.matchMedia("(max-width: 860px)");

/* Menu mobile com abertura curta, reversível e acessível. */
function iniciarMenu() {
  const botao = document.querySelector("#botao-menu");
  const painel = document.querySelector("#menu-mobile");
  if (!botao || !painel) return;

  const marca = document.querySelector(".cabecalho .marca");
  const fundo = document.querySelectorAll(
    "main, footer, .pular, .whatsapp-flutuante"
  );
  const linksPainel = [...painel.querySelectorAll("a[href]")];
  const ultimoLink = linksPainel[linksPainel.length - 1];

  let animacao = null;
  let aberto = false;
  let destinoAoFechar = null;

  function liberarFundo(liberar) {
    for (const elemento of fundo) elemento.inert = !liberar;
  }

  function cancelarAnimacao() {
    if (!animacao) return;
    animacao.onfinish = null;
    animacao.cancel();
    animacao = null;
  }

  function concluirFechamento() {
    const destino = destinoAoFechar;
    destinoAoFechar = null;

    painel.hidden = true;
    painel.inert = true;
    document.body.classList.remove("menu-aberto");
    liberarFundo(true);

    if (destino) {
      if (window.location.hash === `#${destino.id}`) {
        destino.scrollIntoView({ block: "start" });
      } else {
        window.location.hash = destino.id;
      }
      destino.focus({ preventScroll: true });
    } else if (!telaMobile.matches) {
      marca?.focus({ preventScroll: true });
    }
  }

  function animarPainel(abrindo) {
  // Lê o estado visual antes de cancelar, para permitir inverter a animação.
  const recorteAtual = getComputedStyle(painel).clipPath;
  const haviaAnimacao = Boolean(animacao);

  cancelarAnimacao();

  if (movimentoReduzido.matches || typeof painel.animate !== "function") {
    if (!abrindo) concluirFechamento();
    return;
  }

  const caixaBotao = botao.getBoundingClientRect();
  const caixaPainel = painel.getBoundingClientRect();

  // Converte o centro do botão para coordenadas dentro do painel.
  const x = caixaBotao.left + caixaBotao.width / 2 - caixaPainel.left;
  const y = caixaBotao.top + caixaBotao.height / 2 - caixaPainel.top;

  const distanciaX = Math.max(x, caixaPainel.width - x);
  const distanciaY = Math.max(y, caixaPainel.height - y);
  const raio = Math.ceil(Math.hypot(distanciaX, distanciaY)) + 2;

  const fechado = `circle(0px at ${x}px ${y}px)`;
  const aberto = `circle(${raio}px at ${x}px ${y}px)`;

  const inicio = haviaAnimacao
    ? recorteAtual
    : abrindo
      ? fechado
      : aberto;

  const fim = abrindo ? aberto : fechado;

  animacao = painel.animate(
    [
      { clipPath: inicio },
      { clipPath: fim }
    ],
    {
      duration: abrindo ? 700 : 500,
      easing: abrindo
        ? "cubic-bezier(.16, 1, .3, 1)"
        : "cubic-bezier(.4, 0, 1, 1)",
      fill: "both"
    }
  );

  animacao.onfinish = () => {
    if (!abrindo) concluirFechamento();
    cancelarAnimacao();
  };
}

  function abrirMenu() {
    if (!telaMobile.matches || aberto) return;

    aberto = true;
    destinoAoFechar = null;
    painel.hidden = false;
    painel.inert = false;
    painel.scrollTop = 0;

    botao.setAttribute("aria-expanded", "true");
    botao.setAttribute("aria-label", "Fechar menu");
    document.body.classList.add("menu-aberto");
    liberarFundo(false);
    botao.focus({ preventScroll: true });
    animarPainel(true);
  }

  function fecharMenu(destino = null) {
    if (!aberto) return;

    aberto = false;
    destinoAoFechar = destino;
    botao.setAttribute("aria-expanded", "false");
    botao.setAttribute("aria-label", "Abrir menu");
    botao.focus({ preventScroll: true });
    painel.inert = true;
    animarPainel(false);
  }

  botao.addEventListener("click", () => {
    if (aberto) fecharMenu();
    else abrirMenu();
  });

  for (const link of [marca, ...painel.querySelectorAll('a[href^="#"]')].filter(Boolean)) {
    link.addEventListener("click", (evento) => {
      if (!aberto) return;
      if (evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;

      const destino = document.getElementById(link.hash.slice(1));
      if (!destino) return;

      evento.preventDefault();
      fecharMenu(destino);
    });
  }

  document.addEventListener("keydown", (evento) => {
    if (!aberto) return;

    if (evento.key === "Escape") {
      evento.preventDefault();
      fecharMenu();
      return;
    }

    if (evento.key !== "Tab" || !marca || !ultimoLink) return;

    if (evento.shiftKey && document.activeElement === marca) {
      evento.preventDefault();
      ultimoLink.focus();
    } else if (!evento.shiftKey && document.activeElement === ultimoLink) {
      evento.preventDefault();
      marca.focus();
    }
  });

  telaMobile.addEventListener("change", () => {
    if (telaMobile.matches || painel.hidden) return;

    aberto = false;
    destinoAoFechar = null;
    botao.setAttribute("aria-expanded", "false");
    botao.setAttribute("aria-label", "Abrir menu");
    cancelarAnimacao();
    concluirFechamento();
  });
}

/* Preserva o comportamento de imagem alternativa quando o retrato falha. */
function iniciarRetrato() {
  const foto = document.querySelector("[data-retrato]");
  if (!foto) return;

  function atualizar() {
    foto.hidden = foto.naturalWidth === 0;
  }

  foto.addEventListener("load", atualizar);
  foto.addEventListener("error", atualizar);
  if (foto.complete) atualizar();
}

/* Revelações curtas, uma única vez, respeitando movimento reduzido. */
function iniciarRevelacoes() {
  if (movimentoReduzido.matches || !("IntersectionObserver" in window)) return;

  const observador = new IntersectionObserver((entradas) => {
    for (const entrada of entradas) {
      if (!entrada.isIntersecting) continue;
      entrada.target.classList.add("visivel");
      observador.unobserve(entrada.target);
    }
  }, { threshold: 0.08, rootMargin: "0px 0px -24px 0px" });

  document.querySelectorAll(".revelar").forEach((elemento) => {
    observador.observe(elemento);
  });
}

/* Destaque discreto da etapa mais próxima do centro da tela. */
function iniciarPercurso() {
  const lista = document.querySelector(".linha-tempo");
  if (!lista || !("IntersectionObserver" in window)) return;

  const passos = [...lista.querySelectorAll(".passo")];
  let passoAtual = null;
  let quadro = 0;

  function atualizar() {
    quadro = 0;
    const centro = window.innerHeight / 2;
    let proximo = null;
    let menorDistancia = Infinity;

    for (const passo of passos) {
      const area = passo.getBoundingClientRect();
      if (area.bottom <= 0 || area.top >= window.innerHeight) continue;
      const distancia = Math.abs(area.top + area.height / 2 - centro);
      if (distancia < menorDistancia) {
        menorDistancia = distancia;
        proximo = passo;
      }
    }

    if (proximo === passoAtual) return;
    passoAtual?.classList.remove("em-leitura");
    proximo?.classList.add("em-leitura");
    passoAtual = proximo;
  }

  function agendar() {
    if (!quadro) quadro = requestAnimationFrame(atualizar);
  }

  const observador = new IntersectionObserver(([entrada]) => {
    if (entrada.isIntersecting) {
      window.addEventListener("scroll", agendar, { passive: true });
      window.addEventListener("resize", agendar);
      agendar();
    } else {
      window.removeEventListener("scroll", agendar);
      window.removeEventListener("resize", agendar);
      if (quadro) {
        cancelAnimationFrame(quadro);
        quadro = 0;
      }
    }
  });

  observador.observe(lista);
}

iniciarMenu();
iniciarRetrato();
iniciarRevelacoes();
iniciarPercurso();

const anoRodape = document.querySelector("[data-ano]");
if (anoRodape) anoRodape.textContent = String(new Date().getFullYear());

