"use strict";

const movimentoReduzido = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
);
const telaMobile = window.matchMedia("(max-width: 860px)");

const DURACAO_ABERTURA_MENU = 700;
const DURACAO_FECHAMENTO_MENU = 360;
const ESTABILIDADE_PERCURSO = 44;

/* Menu mobile com abertura circular, reversível e acessível. */
function iniciarMenu() {
  const botao = document.querySelector("#botao-menu");
  const painel = document.querySelector("#menu-mobile");

  if (!botao || !painel) return;

  const marca = document.querySelector(".cabecalho .marca");
  const fundo = document.querySelectorAll(
    "main, footer, .pular, .whatsapp-flutuante"
  );

  const linksPainel = [...painel.querySelectorAll("a[href]")];
  const ultimoLink = linksPainel.at(-1);

  let animacao = null;
  let aberto = false;
  let destinoAoFechar = null;

  function liberarFundo(liberar) {
    fundo.forEach(elemento => {
      elemento.inert = !liberar;
    });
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
    // Mantém o ponto atual do movimento se a animação for invertida.
    const recorteAtual = getComputedStyle(painel).clipPath;
    const haviaAnimacao = Boolean(animacao);

    cancelarAnimacao();

    if (movimentoReduzido.matches || typeof painel.animate !== "function") {
      if (!abrindo) concluirFechamento();
      return;
    }

    const caixaBotao = botao.getBoundingClientRect();
    const caixaPainel = painel.getBoundingClientRect();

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

    animacao = painel.animate(
      [
        { clipPath: inicio },
        { clipPath: abrindo ? aberto : fechado }
      ],
      {
        duration: abrindo
          ? DURACAO_ABERTURA_MENU
          : DURACAO_FECHAMENTO_MENU,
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

  const linksComDestino = [
    ...(marca ? [marca] : []),
    ...painel.querySelectorAll('a[href^="#"]')
  ];

  linksComDestino.forEach(link => {
    link.addEventListener("click", evento => {
      if (!aberto) return;
      if (
        evento.ctrlKey ||
        evento.metaKey ||
        evento.shiftKey ||
        evento.altKey
      ) {
        return;
      }

      const destino = document.getElementById(link.hash.slice(1));
      if (!destino) return;

      evento.preventDefault();
      fecharMenu(destino);
    });
  });

  document.addEventListener("keydown", evento => {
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
    } else if (
      !evento.shiftKey &&
      document.activeElement === ultimoLink
    ) {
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

/* Mantém o comportamento de imagem alternativa quando o retrato falha. */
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

/* Revela cada elemento uma única vez, sem esconder conteúdo sem animação. */
function iniciarRevelacoes() {
  const elementos = [...document.querySelectorAll(".revelar")];
  if (!elementos.length) return;

  function mostrarTodos() {
    elementos.forEach(elemento => elemento.classList.add("visivel"));
  }

  if (
    movimentoReduzido.matches ||
    !("IntersectionObserver" in window)
  ) {
    mostrarTodos();
    return;
  }

  const observador = new IntersectionObserver(
    entradas => {
      entradas.forEach(entrada => {
        if (!entrada.isIntersecting) return;

        entrada.target.classList.add("visivel");
        observador.unobserve(entrada.target);
      });
    },
    {
      threshold: 0,
      rootMargin: "0px 0px -24px 0px"
    }
  );

  elementos.forEach(elemento => observador.observe(elemento));

  movimentoReduzido.addEventListener?.("change", evento => {
    if (!evento.matches) return;

    mostrarTodos();
    observador.disconnect();
  });
}

/* Evita que o destaque das etapas fique alternando com pequenas mudanças
   da área visível do navegador no celular. */
function iniciarPercurso() {
  const lista = document.querySelector(".linha-tempo");
  if (!lista || !("IntersectionObserver" in window)) return;

  const passos = [...lista.querySelectorAll(".passo")];
  if (!passos.length) return;

  let passoAtual = null;
  let quadroPendente = 0;

  function atualizar() {
    quadroPendente = 0;

    const alturaVisivel =
      window.visualViewport?.height || window.innerHeight;
    const centro = alturaVisivel / 2;

    let maisProximo = null;
    let menorDistancia = Infinity;

    passos.forEach(passo => {
      const area = passo.getBoundingClientRect();

      if (area.bottom <= 0 || area.top >= alturaVisivel) return;

      const distancia = Math.abs(
        area.top + area.height / 2 - centro
      );

      if (distancia < menorDistancia) {
        menorDistancia = distancia;
        maisProximo = passo;
      }
    });

    if (!maisProximo || maisProximo === passoAtual) return;

    if (passoAtual) {
      const areaAtual = passoAtual.getBoundingClientRect();
      const atualVisivel =
        areaAtual.bottom > 0 && areaAtual.top < alturaVisivel;

      const distanciaAtual = atualVisivel
        ? Math.abs(areaAtual.top + areaAtual.height / 2 - centro)
        : Infinity;

      // Só troca quando a nova etapa está claramente mais próxima.
      if (
        atualVisivel &&
        menorDistancia + ESTABILIDADE_PERCURSO >= distanciaAtual
      ) {
        return;
      }
    }

    passoAtual?.classList.remove("em-leitura");
    maisProximo.classList.add("em-leitura");
    passoAtual = maisProximo;
  }

  function agendarAtualizacao() {
    if (quadroPendente) return;
    quadroPendente = requestAnimationFrame(atualizar);
  }

  function pararAtualizacao() {
    window.removeEventListener("scroll", agendarAtualizacao);
    window.removeEventListener("resize", agendarAtualizacao);
    window.visualViewport?.removeEventListener(
      "resize",
      agendarAtualizacao
    );

    if (quadroPendente) {
      cancelAnimationFrame(quadroPendente);
      quadroPendente = 0;
    }
  }

  const observador = new IntersectionObserver(([entrada]) => {
    if (entrada.isIntersecting) {
      window.addEventListener("scroll", agendarAtualizacao, {
        passive: true
      });
      window.addEventListener("resize", agendarAtualizacao);
      window.visualViewport?.addEventListener(
        "resize",
        agendarAtualizacao
      );

      agendarAtualizacao();
    } else {
      pararAtualizacao();
      passoAtual?.classList.remove("em-leitura");
      passoAtual = null;
    }
  });

  observador.observe(lista);
}

function iniciarPagina() {
  iniciarMenu();
  iniciarRetrato();
  iniciarRevelacoes();
  iniciarPercurso();

  const anoRodape = document.querySelector("[data-ano]");
  if (anoRodape) {
    anoRodape.textContent = String(new Date().getFullYear());
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", iniciarPagina, {
    once: true
  });
} else {
  iniciarPagina();
}