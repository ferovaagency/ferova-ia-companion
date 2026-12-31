import { describe, expect, it } from "vitest";
import { avisoApartado } from "../src/lib/avisos";
import { motivoSpam, sinSenales, type MensajeSpam } from "../src/lib/spam";

const SPAM: [string, MensajeSpam][] = [
  ["el que llegó el 30-dic", { nombre: "Jennifer Gonzalez", mensaje: ">> https://enlace.example << Direct message: your profile is upgraded to claim a reward. Keep in mind. This enables a path to your prize" }],
  ["premio en español", { nombre: "Laura", mensaje: "Felicidades, has ganado un iPhone. Entra a https://premios.example para reclamar tu premio" }],
  ["premio en portugués", { mensaje: "Você ganhou! Acesse https://p.example" }],
  ["premio sin enlace", { mensaje: "Claim your reward now, write me on WhatsApp" }],
  ["acortador", { mensaje: "You have won $5000! https://bit.ly/abc" }],
  ["cripto", { mensaje: "Earn $5000 per day with bitcoin https://trade.example" }],
  ["código de enlace", { mensaje: 'Great site <a href="http://x.example">cheap shoes</a>' }],
  ["bbcode", { mensaje: "[url=http://x.example]click[/url]" }],
  ["ruso con enlace", { nombre: "Иван", mensaje: "Здравствуйте, продвижение сайтов недорого, смотрите https://site.example" }],
  ["letras al azar", { nombre: "hTqWpLxZkRb", mensaje: "xKdPqWnRtYbVcAsD" }],
  ["farmacia", { mensaje: "Buy cialis online https://p.example" }],
  ["envío masivo", { mensaje: "We grow your traffic https://seo.example. If you do not want to receive further messages reply STOP" }],
  ["enlace en el nombre", { nombre: "https://x.example", mensaje: "Hola" }],
  ["campo oculto", { nombre: "Ana", mensaje: "Hola, quiero información", detalle: { _trampa: "x", _segundos: 30 } }],
  ["instantáneo", { nombre: "Ana", mensaje: "Hola, quiero información", detalle: { _segundos: 0.4 } }],
];

const REALES: [string, MensajeSpam][] = [
  ["agencia con la tienda de un cliente", { nombre: "Carolina Pérez", empresa: "Moda Sur", mensaje: "Hola María Fer, tengo una agencia y necesito una auditoría técnica para la tienda de un cliente: https://www.modasur.com.co ¿Cuánto cuesta?", detalle: { _segundos: 45, website: "" } }],
  ["inglés con tienda", { nombre: "Jennifer Gonzalez", empresa: "Bright Media", mensaje: "Hi, we are a Miami agency looking for white label SEO for a Shopify store, https://www.brightshop.com. Can you share pricing?" }],
  ["app de recompensas", { empresa: "LoyalCo", mensaje: "We run a loyalty app where customers claim rewards and gift cards. We need a technical SEO audit of https://loyalco.com" }],
  ["programa de puntos", { mensaje: "I liked your reward program case study. Our store is https://shop.com" }],
  ["cliente de apuestas", { mensaje: "Un cliente tiene un sitio de apuestas legales en Colombia, https://apuestas.example.co, y perdió tráfico tras una migración" }],
  ["cliente cripto", { mensaje: "Our client is a crypto exchange, https://exchange.example.com, and lost rankings after the November core update" }],
  ["ventas al día", { mensaje: "We make $3,000 a day in sales on https://tiendap.com and want more organic traffic" }],
  ["tres tiendas", { mensaje: "Son tres tiendas: https://a.com https://b.com https://c.com, todas en Shopify" }],
  ["ruso sin enlace", { nombre: "Анна", mensaje: "Здравствуйте, нужна помощь с сайтом магазина" }],
  ["autocompletado rápido", { nombre: "Ana Gómez", mensaje: "Necesito SEO para mi tienda", detalle: { _segundos: 3.2 } }],
  ["nombre pegado", { nombre: "MariaFernandaCalderonLopez", mensaje: "Hola, quiero cotizar una migración" }],
  ["una palabra", { nombre: "Pedro", mensaje: "Woocommerce" }],
  ["premios como tema", { mensaje: "Hacemos los premios de ecommerce y su página https://premios.org perdió posiciones" }],
  ["email marketing", { mensaje: "Our unsubscribe rate is high and organic traffic is low, https://mailco.com" }],
  ["descarga de un recurso", { nombre: "Julián Mora", empresa: "www.agenciamora.com", mensaje: "Descargó el paquete de muestra para agencias (SEO marca blanca)", detalle: { _segundos: 9 } }],
  ["portugués", { mensaje: "Olá, preciso de SEO para minha loja https://lojab.com.br" }],
  ["coreano", { nombre: "김민수", mensaje: "안녕하세요, 콜롬비아 시장에 관심이 있습니다. https://seoultrade.co.kr" }],
  ["error en Koa", { mensaje: "No me carga el libro https://librero-ia.ferova.com.co/l/1" }],
  ["vacío", { nombre: null, mensaje: undefined, detalle: "texto" }],
];

describe("motivoSpam", () => {
  it.each(SPAM)("aparta: %s", (_, m) => { expect(motivoSpam(m)).not.toBeNull(); });
  it.each(REALES)("deja pasar: %s", (_, m) => { expect(motivoSpam(m)).toBeNull(); });
  it("no se demora con textos largos o hechos para trabar una regla", () => {
    const t0 = performance.now();
    for (const m of ["a ".repeat(2500), "your ".repeat(1000), "make 1".repeat(800), ">".repeat(5000), "claim a b c ".repeat(400), "https://" + "a-.".repeat(1600)]) motivoSpam({ mensaje: m });
    expect(performance.now() - t0).toBeLessThan(500);
  });
});

describe("avisoApartado", () => {
  const datos = { mensaje: "You have won a prize, claim your reward https://x.example" };
  it("filtra las dos webs y Lee con Koa", () => {
    expect(avisoApartado("web", datos)).not.toBeNull();
    expect(avisoApartado("koa", datos)).not.toBeNull();
  });
  it("no filtra Ferova One ni los reportes que citan spam", () => {
    expect(avisoApartado("one", datos)).toBeNull();
    expect(avisoApartado("koa", { ...datos, tipo: "Reporte de un perfil" })).toBeNull();
  });
  it("las señales internas no salen en el correo", () => {
    expect(sinSenales({ _trampa: "", _segundos: 41, country: "Colombia" })).toEqual({ country: "Colombia" });
  });
});
