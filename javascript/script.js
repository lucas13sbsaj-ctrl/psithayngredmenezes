"use strict";

/*
 * Os contatos estão diretamente nos links do HTML.
 * Assim, o WhatsApp e o Instagram também funcionam sem JavaScript.
 */

const cabecalho = document.querySelector("#cabecalho");
const botaoMenu = cabecalho.querySelector(".menu-toggle");
const rotuloMenu = botaoMenu.querySelector("[data-menu-rotulo]");
const marca = cabecalho.querySelector(".marca");

const overlayMenu = document.querySelector("#menu-overlay");
const painelMenu = overlayMenu.querySelector(".menu-overlay-interno");
const linksMobile = [...overlayMenu.querySelectorAll("nav a")];
const primeiroLinkDesktop = cabecalho.querySelector(".nav-desktop a");

const telaMobile = window.matchMedia("(max-width: 860px)");
const movimentoReduzido = window.matchMedia("(prefers-reduced-motion: reduce)");

const elementosDeFundo = document.querySelectorAll(
  "main, footer, .pular, .whatsapp-flutuante"
);

/* Menu */

function menuEstaAberto() {
  return botaoMenu.getAttribute("aria-expanded") === "true";
}

function atualizarMenu(aberto, focoAoFechar = botaoMenu) {
  if (aberto === menuEstaAberto()) return;

  botaoMenu.setAttribute("aria-expanded", String(aberto));
  botaoMenu.setAttribute("aria-label", aberto ? "Fechar menu" : "Abrir menu");
  rotuloMenu.textContent = aberto ? "Fechar" : "Menu";

  document.body.classList.toggle("menu-aberto", aberto);
  overlayMenu.classList.toggle("aberto", aberto);

  for (const elemento of elementosDeFundo) {
    elemento.inert = aberto;
  }

  if (aberto) {
    overlayMenu.inert = false;
    overlayMenu.setAttribute("aria-hidden", "false");
    painelMenu.scrollTop = 0;
    linksMobile[0].focus({ preventScroll: true });
  } else {
    focoAoFechar.focus({ preventScroll: true });
    overlayMenu.inert = true;
    overlayMenu.setAttribute("aria-hidden", "true");
  }
}

botaoMenu.addEventListener("click", () => {
  if (telaMobile.matches) atualizarMenu(!menuEstaAberto());
});

for (const link of [marca, ...linksMobile]) {
  link.addEventListener("click", () => {
    if (!menuEstaAberto()) return;

    const destino = document.querySelector(link.hash);
    atualizarMenu(false, destino || botaoMenu);
  });
}

document.addEventListener("keydown", (evento) => {
  if (!menuEstaAberto()) return;

  if (evento.key === "Escape") {
    evento.preventDefault();
    atualizarMenu(false);
    return;
  }

  if (evento.key !== "Tab") return;

  const ultimoLink = linksMobile[linksMobile.length - 1];

  if (evento.shiftKey && document.activeElement === marca) {
    evento.preventDefault();
    ultimoLink.focus();
  } else if (!evento.shiftKey && document.activeElement === ultimoLink) {
    evento.preventDefault();
    marca.focus();
  }
});

telaMobile.addEventListener("change", () => {
  if (!telaMobile.matches && menuEstaAberto()) {
    atualizarMenu(false, primeiroLinkDesktop);
  }
});

/* Retratos: mantém a moldura e o monograma se faltar uma imagem. */

for (const foto of document.querySelectorAll("[data-foto]")) {
  function atualizarFoto() {
    foto.hidden = foto.naturalWidth === 0;
  }

  foto.addEventListener("load", atualizarFoto);
  foto.addEventListener("error", atualizarFoto);

  if (foto.complete) atualizarFoto();
}

/* Entradas ao rolar */

function iniciarRevelacoes() {
  if (movimentoReduzido.matches || !("IntersectionObserver" in window)) return;

  const elementos = document.querySelectorAll(".revelar");

  const observador = new IntersectionObserver((entradas) => {
    // Somente etapas que entram juntas recebem um pequeno intervalo entre si.
    let passosNesteGrupo = 0;

    for (const entrada of entradas) {
      if (!entrada.isIntersecting) continue;

      const elemento = entrada.target;

      if (elemento.classList.contains("passo")) {
        elemento.style.setProperty("--atraso", `${passosNesteGrupo * 85}ms`);
        passosNesteGrupo++;
      }

      elemento.classList.add("visivel");
      observador.unobserve(elemento);
    }
  }, {
    threshold: 0.06,
    rootMargin: "0px 0px -12px 0px"
  });

  for (const elemento of elementos) {
    elemento.classList.add("preparado");
    observador.observe(elemento);
  }
}

iniciarRevelacoes();

/* Progresso de leitura e fundo do cabeçalho */

const barraProgresso = document.querySelector("[data-progresso]");
let quadroPendente = false;

function atualizarScroll() {
  const posicao = Math.max(0, window.scrollY);
  const alturaRolavel = document.documentElement.scrollHeight - window.innerHeight;
  const progresso = alturaRolavel > 0 ? Math.min(posicao / alturaRolavel, 1) : 0;

  cabecalho.classList.toggle("rolado", posicao > 32);
  barraProgresso.style.transform = `scaleX(${progresso})`;
  quadroPendente = false;
}

function solicitarAtualizacao() {
  if (quadroPendente) return;

  quadroPendente = true;
  window.requestAnimationFrame(atualizarScroll);
}

window.addEventListener("scroll", solicitarAtualizacao, { passive: true });
window.addEventListener("resize", solicitarAtualizacao);
window.addEventListener("pageshow", solicitarAtualizacao);

for (const pergunta of document.querySelectorAll(".faq details")) {
  pergunta.addEventListener("toggle", solicitarAtualizacao);
}

if ("ResizeObserver" in window) {
  const observadorAltura = new ResizeObserver(solicitarAtualizacao);
  observadorAltura.observe(document.body);
}

document.querySelector("[data-ano]").textContent = String(new Date().getFullYear());
atualizarScroll();