// Generador de la presentación DTN (pptxgenjs). Uso: node deck.js <salida.pptx>
const fs = require("fs");
const path = require("path");
const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const QRCode = require("qrcode");
const REPO = "https://github.com/santiagofr1/laboratorio-de-redes-dtn";
const REPO_CORTO = "github.com/santiagofr1/laboratorio-de-redes-dtn";
const fa = require("react-icons/fa");
const { applyTheme } = require("./apply_theme.js");

const OUT = process.argv[2] || "presentacion.pptx";

const THEME = {
  name: "DTN Espacio Profundo",
  headFontFace: "Arial",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "0B1426", lt1: "FFFFFF", dk2: "1B2A4A", lt2: "EEF2F7",
    accent1: "F28C28", accent2: "2BB3A3", accent3: "5B7DB1",
    accent4: "E5484D", accent5: "8A9BB8", accent6: "F2C14E",
    hlink: "2B7BB9", folHlink: "5B7DB1",
  },
};
const HEX = THEME.colors;

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.33 x 7.5
pres.title = "Redes Tolerantes a Demoras y Disrupciones (DTN)";
pres.subject = "Laboratorio de Redes";
pres.author = "Laboratorio de Redes";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;
// colores de esquema
const DARK = C.text1, NAVY = C.text2, WHITE = C.background1, LIGHT = C.background2;
const ORANGE = C.accent1, TEAL = C.accent2, BLUE = C.accent3, RED = C.accent4, MUTED = C.accent5, GOLD = C.accent6;

// ---------- íconos ----------
async function icon(name, color) {
  const svg = ReactDOMServer.renderToStaticMarkup(
    React.createElement(fa[name], { color: "#" + color, size: 256 })
  );
  const buf = await sharp(Buffer.from(svg)).resize(256, 256).png().toBuffer();
  return "image/png;base64," + buf.toString("base64");
}
const ICONS = {};
async function loadIcons() {
  const list = {
    FaSchool: "FFFFFF", FaBus: "FFFFFF", FaBuilding: "FFFFFF", FaSatellite: "FFFFFF",
    FaDatabase: "FFFFFF", FaTag: "FFFFFF", FaLayerGroup: "FFFFFF", FaExchangeAlt: "FFFFFF",
    FaClock: "FFFFFF", FaRoute: "FFFFFF", FaServer: "FFFFFF", FaNetworkWired: "FFFFFF",
    FaMicrochip: "FFFFFF", FaGlobeAmericas: "FFFFFF", FaDocker: "FFFFFF", FaRust: "FFFFFF",
    FaCheck: "FFFFFF", FaTimes: "FFFFFF", FaLockOpen: "FFFFFF", FaShieldAlt: "FFFFFF",
    FaExclamationTriangle: "FFFFFF", FaLightbulb: "FFFFFF", FaRocket: "FFFFFF",
    FaPowerOff: "FFFFFF", FaRedo: "FFFFFF", FaHourglassEnd: "FFFFFF", FaPaperPlane: "FFFFFF",
    FaBullseye: "FFFFFF", FaSearch: "FFFFFF", FaBook: "FFFFFF",
    FaTerminal: "FFFFFF", FaQuestion: "FFFFFF", FaWifi: "FFFFFF", FaSatelliteDish: "FFFFFF",
    FaLeaf: "FFFFFF", FaHeartbeat: "FFFFFF", FaHdd: "FFFFFF", FaWrench: "FFFFFF",
    FaDesktop: "FFFFFF", FaRandom: "FFFFFF", FaDoorOpen: "FFFFFF", FaCalendarAlt: "FFFFFF",
    FaChartLine: "FFFFFF", FaShareAlt: "FFFFFF", FaUserShield: "FFFFFF", FaQrcode: "FFFFFF",
  };
  for (const [n, col] of Object.entries(list)) ICONS[n] = await icon(n, col);
}

// ---------- capturas de pantalla reales (terminal y Wireshark) ----------
function captura(s, archivo, x, y, w, alt) { // respeta la proporción del PNG
  const ruta = path.join(__dirname, "capturas_ppt", archivo);
  const cab = fs.readFileSync(ruta);
  const h = w * cab.readUInt32BE(20) / cab.readUInt32BE(16);
  s.addImage({ path: ruta, x, y, w, h, altText: alt, objectName: nm("captura") });
  return h;
}

// ---------- layouts ----------
const FOOT = "DTN · Bundle Protocol v7 · Laboratorio de Redes";
pres.defineSlideMaster({
  title: "PORTADA",
  background: { color: DARK },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.8, y: 2.3, w: 9.2, h: 1.9,
        fontFace: THEME.headFontFace, fontSize: 44, bold: true, color: WHITE, valign: "bottom", align: "left", margin: 0 },
        text: "Título" } },
    { placeholder: { options: { name: "body", type: "body", x: 0.8, y: 4.35, w: 9.2, h: 0.9,
        fontSize: 20, color: GOLD, valign: "top", margin: 0 }, text: "Subtítulo" } },
  ],
});
pres.defineSlideMaster({
  title: "CONTENIDO",
  background: { color: WHITE },
  margin: [0.5, 0.6, 0.6, 0.6],
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.35, w: 12.1, h: 0.85,
        fontFace: THEME.headFontFace, fontSize: 32, bold: true, color: NAVY, valign: "middle", align: "left", margin: 0 },
        text: "Título" } },
    { text: { text: FOOT, options: { x: 0.6, y: 7.0, w: 8, h: 0.3, fontSize: 10, color: MUTED, margin: 0 } } },
  ],
  slideNumber: { x: 12.2, y: 7.0, w: 0.5, h: 0.3, fontSize: 10, color: MUTED, align: "right" },
});
pres.defineSlideMaster({
  title: "OSCURO",
  background: { color: DARK },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.35, w: 12.1, h: 0.85,
        fontFace: THEME.headFontFace, fontSize: 32, bold: true, color: WHITE, valign: "middle", align: "left", margin: 0 },
        text: "Título" } },
    { text: { text: FOOT, options: { x: 0.6, y: 7.0, w: 8, h: 0.3, fontSize: 10, color: MUTED, margin: 0 } } },
  ],
  slideNumber: { x: 12.2, y: 7.0, w: 0.5, h: 0.3, fontSize: 10, color: MUTED, align: "right" },
});

// ---------- helpers ----------
let objN = 0;
const nm = (p) => `${p}-${++objN}`;
function shadow() { return { type: "outer", color: "0B1426", opacity: 0.12, blur: 6, offset: 2, angle: 90 }; }
function card(s, x, y, w, h, fill = LIGHT, opts = {}) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.12, fill: { color: fill },
    line: { color: fill, width: 0 }, shadow: opts.noShadow ? undefined : shadow(), objectName: nm("tarjeta") });
}
function badge(s, x, y, d, iconName, fill = ORANGE) {
  s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fill }, line: { color: fill, width: 0 }, objectName: nm("circulo") });
  const p = d * 0.24;
  s.addImage({ data: ICONS[iconName], x: x + p, y: y + p, w: d - 2 * p, h: d - 2 * p, altText: iconName, objectName: nm("icono") });
}
function numBadge(s, x, y, d, n, fill = ORANGE, color = WHITE) {
  s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fill }, line: { color: fill, width: 0 }, objectName: nm("num") });
  s.addText(String(n), { x, y, w: d, h: d, align: "center", valign: "middle", fontSize: d * 26, bold: true,
    color, margin: 0, isTextBox: true, fontFace: THEME.headFontFace });
}
function txt(s, text, o) { s.addText(text, Object.assign({ isTextBox: true, margin: 0, valign: "top", fontSize: 15, color: DARK }, o)); }
function bullets(items, o = {}) {
  return items.map((t, i) => {
    const runs = typeof t === "string" ? { text: t } : t;
    return { text: runs.text, options: Object.assign({ bullet: { indent: 16 }, breakLine: i < items.length - 1, paraSpaceAfter: 6 }, runs.options || {}, o) };
  });
}
function slide(master, title, section, notes) {
  const s = pres.addSlide({ masterName: master, sectionTitle: section });
  s.addText(title, { placeholder: "title" });
  if (notes) s.addNotes(notes);
  return s;
}
function code(s, text, x, y, w, h, fs = 13) {
  card(s, x, y, w, h, NAVY, { noShadow: true });
  txt(s, text, { x: x + 0.25, y: y + 0.2, w: w - 0.5, h: h - 0.4, fontFace: "Courier New", fontSize: fs, color: WHITE });
}

async function build() {
  await loadIcons();

  // ===== 1. Portada =====
  pres.addSection({ title: "Apertura" });
  {
    const s = pres.addSlide({ masterName: "PORTADA", sectionTitle: "Apertura" });
    s.addText("Redes Tolerantes a Demoras y Disrupciones (DTN)", { placeholder: "title" });
    s.addText("Bundle Protocol v7 con dtn7-rs: store-and-forward en la práctica", { placeholder: "body" });
    txt(s, [
      { text: "Integrantes: ", options: { bold: true, color: WHITE } }, { text: "Santiago Frances y Felipe Arbinzetti", options: { color: LIGHT, breakLine: true } },
      { text: "Materia: ", options: { bold: true, color: WHITE } }, { text: "Laboratorio de Redes", options: { color: LIGHT, breakLine: true } },
      { text: "Fecha: ", options: { bold: true, color: WHITE } }, { text: "Noviembre de 2026", options: { color: LIGHT } },
    ], { x: 0.8, y: 5.4, w: 7, h: 1.5, fontSize: 15, paraSpaceAfter: 2 });
    // motivo: tres nodos con bundles
    const ys = [1.4, 3.3, 5.2];
    s.addShape(pres.shapes.LINE, { x: 11.55, y: 2.1, w: 0, h: 3.8, line: { color: MUTED, width: 2, dashType: "dash" }, objectName: "enlace-portada" });
    ["FaSchool", "FaBus", "FaBuilding"].forEach((ic, i) => badge(s, 10.85, ys[i], 1.4, ic, i === 1 ? ORANGE : NAVY));
    [2.85, 4.75].forEach((y) => s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 11.9, y, w: 0.42, h: 0.3, rectRadius: 0.05,
      fill: { color: GOLD }, line: { color: GOLD, width: 0 }, objectName: nm("bundle") }));
    s.addNotes("Presentación del grupo y del tema: DTN, redes tolerantes a demoras y disrupciones. El dibujo de la derecha resume el prototipo: una escuela, un colectivo que hace de relevo y una municipalidad, con mensajes (bundles) que viajan guardados en el relevo.");
  }

  // ===== 2. Agenda =====
  {
    const s = slide("CONTENIDO", "Agenda", "Apertura", "00:30 — Recorrer rápido los seis bloques. Contar que todo gira alrededor de un mismo ejemplo: una escuela rural, un colectivo y una municipalidad, que después es la topología del prototipo. Remarcar que las pruebas del prototipo son el corazón de la presentación.");
    const items = [
      ["El problema", "Qué es DTN y dónde hace falta"],
      ["Cómo funciona DTN", "Capa Bundle, tipos de nodo, protocolos y ruteo"],
      ["Herramienta y alternativas", "dtn7-rs frente a ION, µD3TN y HDTN"],
      ["El prototipo", "Pre-requisitos, arquitectura y configuración"],
      ["Demo y tráfico", "Cuatro casos y capturas de Wireshark"],
      ["Cierre", "Seguridad, lecciones y conclusiones"],
    ];
    items.forEach(([h, d], i) => {
      const col = i % 3, row = Math.floor(i / 3);
      const x = 0.6 + col * 4.1, y = 1.6 + row * 2.6;
      card(s, x, y, 3.8, 2.2);
      numBadge(s, x + 0.3, y + 0.3, 0.75, i + 1, i === 4 ? ORANGE : NAVY);
      txt(s, h, { x: x + 0.3, y: y + 1.2, w: 3.3, h: 0.45, fontSize: 20, bold: true, color: NAVY });
      txt(s, d, { x: x + 0.3, y: y + 1.65, w: 3.3, h: 0.45, fontSize: 14, color: DARK });
    });
  }

  // ===== 3. Contexto y problema =====
  pres.addSection({ title: "Problema y objetivos" });
  {
    const s = slide("CONTENIDO", "Cuando no hay camino extremo a extremo", "Problema y objetivos",
      "01:30 — Arrancar por el escenario: una escuela rural sin Internet; un colectivo pasa dos veces por día por la escuela y por la municipalidad, que sí tiene conexión. Preguntar al curso cómo mandarían un archivo: 'que lo lleve el colectivo en un pendrive' es exactamente DTN, pero automatizado. Después dar la definición (derecha): DTN es una arquitectura para entornos sin conexión continua extremo a extremo, donde TCP/IP se cae o es ineficiente. Nombrar las cuatro características (retardos largos, contactos intermitentes, errores o asimetría, sin infraestructura fija) y cerrar con las áreas donde se usa: espacio, zonas rurales, desastres, sensores y redes militares. Este mismo escenario va a ser la topología del prototipo.");
    card(s, 0.6, 1.5, 7.0, 5.25);
    txt(s, "Escenario: escuela rural", { x: 0.95, y: 1.75, w: 6.4, h: 0.45, fontSize: 20, bold: true, color: NAVY });
    const nodes = [["FaSchool", "Escuela", "sin Internet", NAVY], ["FaBus", "Colectivo", "pasa 2 veces por día", ORANGE], ["FaBuilding", "Municipalidad", "con Internet", NAVY]];
    nodes.forEach(([ic, a, b, col], i) => {
      const x = 1.0 + i * 2.25;
      badge(s, x + 0.35, 2.55, 1.2, ic, col);
      txt(s, a, { x: x - 0.1, y: 3.9, w: 2.1, h: 0.4, fontSize: 16, bold: true, align: "center", color: NAVY });
      txt(s, b, { x: x - 0.1, y: 4.3, w: 2.1, h: 0.4, fontSize: 14, align: "center", color: DARK });
      if (i < 2) s.addShape(pres.shapes.LINE, { x: x + 1.65, y: 3.15, w: 0.65, h: 0, line: { color: MUTED, width: 2, dashType: "dash", endArrowType: "triangle" }, objectName: nm("flecha") });
    });
    card(s, 0.95, 5.0, 6.3, 1.45, WHITE, { noShadow: true });
    txt(s, [
      { text: "La escuela y la municipalidad nunca están conectadas al mismo tiempo. ", options: { bold: true, color: RED } },
      { text: "Una conexión TCP extremo a extremo es imposible: hace falta que el colectivo guarde y reenvíe los datos." },
    ], { x: 1.2, y: 5.1, w: 5.8, h: 1.25, fontSize: 15, valign: "middle" });

    // definición y características
    txt(s, "¿Qué es DTN?", { x: 7.95, y: 1.5, w: 4.75, h: 0.42, fontSize: 20, bold: true, color: NAVY });
    txt(s, "Una arquitectura de red para entornos sin conexión continua extremo a extremo, donde TCP/IP se cae o es ineficiente.", { x: 7.95, y: 1.95, w: 4.75, h: 0.85, fontSize: 14 });
    const car = [["Retardos largos", "de segundos a días"], ["Contactos intermitentes", "esporádicos o programados"], ["Errores o asimetría", "datos en un sentido, sin respuesta inmediata"], ["Sin infraestructura fija", "zonas remotas o de emergencia"]];
    car.forEach(([h, d], i) => {
      const y = 2.9 + i * 0.52;
      s.addShape(pres.shapes.RECTANGLE, { x: 7.95, y: y + 0.06, w: 0.07, h: 0.36, fill: { color: ORANGE }, line: { color: ORANGE, width: 0 }, objectName: nm("marca") });
      txt(s, [{ text: h + ": ", options: { bold: true, color: NAVY } }, { text: d }], { x: 8.15, y, w: 4.55, h: 0.48, fontSize: 13, valign: "middle" });
    });
    txt(s, "Dónde se usa", { x: 7.95, y: 5.05, w: 4.75, h: 0.4, fontSize: 16, bold: true, color: NAVY });
    const apps = [["FaSatellite", "Espacio"], ["FaSchool", "Rural"], ["FaHeartbeat", "Desastres"], ["FaLeaf", "Sensores"], ["FaUserShield", "Militar"]];
    apps.forEach(([ic, l], i) => {
      const x = 7.95 + i * 0.96;
      badge(s, x + 0.12, 5.5, 0.62, ic, TEAL);
      txt(s, l, { x: x - 0.1, y: 6.17, w: 1.06, h: 0.32, fontSize: 12, align: "center", color: DARK });
    });
  }

  // ===== 4. Objetivos =====
  {
    const s = slide("CONTENIDO", "Objetivos", "Problema y objetivos",
      "01:00 — Un objetivo general y tres específicos, cada uno con un criterio de verificación concreto. Adelantar que los cuatro casos de la demo y las capturas son la evidencia: el primero se prueba con los casos 1 y 2, el segundo con los casos 3 y 4, y el tercero con el análisis de tráfico.");
    card(s, 0.6, 1.45, 12.1, 1.25, NAVY, { noShadow: true });
    badge(s, 0.9, 1.7, 0.75, "FaBullseye", ORANGE);
    txt(s, [{ text: "Objetivo general  ", options: { bold: true, color: GOLD } },
      { text: "Implementar y evaluar una red DTN (BPv7) que entregue mensajes entre nodos que nunca están conectados directamente.", options: { color: WHITE } }],
      { x: 1.9, y: 1.55, w: 10.6, h: 1.05, fontSize: 17, valign: "middle" });
    const obj = [
      ["Entrega con y sin camino", "A→C en redes IP distintas; con C fuera de alcance, B guarda y reenvía", "payload idéntico; entrega tras ≥ 20 s sin contacto", "Casos 1 y 2"],
      ["Persistencia y expiración", "Reinicio del relevo con el bundle adentro y lifetime de 15 s", "entrega tras el reinicio; descarte al expirar", "Casos 3 y 4"],
      ["Análisis de tráfico", "Capturar y explicar TCPCLv4 y BPv7 campo por campo", "cada campo identificado en el volcado", "Capturas .pcap"],
    ];
    obj.forEach(([h, d, k, ev], i) => {
      const x = 0.6 + i * 4.1, y = 3.0;
      card(s, x, y, 3.9, 3.7);
      numBadge(s, x + 0.3, y + 0.3, 0.7, i + 1);
      txt(s, h, { x: x + 0.3, y: y + 1.15, w: 3.3, h: 0.45, fontSize: 18, bold: true, color: NAVY });
      txt(s, d, { x: x + 0.3, y: y + 1.65, w: 3.3, h: 0.85, fontSize: 14 });
      txt(s, [{ text: "Criterio: ", options: { bold: true, color: TEAL } }, { text: k, options: { italic: true } }], { x: x + 0.3, y: y + 2.5, w: 3.3, h: 0.7, fontSize: 14 });
      txt(s, ev, { x: x + 0.3, y: y + 3.2, w: 3.3, h: 0.32, fontSize: 12, bold: true, color: ORANGE });
    });
  }

  // ===== 5a. Marco teórico: cómo funciona =====
  pres.addSection({ title: "Marco teórico" });
  {
    const s = slide("CONTENIDO", "Cómo funciona DTN", "Marco teórico",
      "02:00 (primera mitad de los 4 minutos de marco teórico) — Tres ideas. 1) La capa Bundle: DTN agrega una capa nueva entre la aplicación y el transporte; arma una red superpuesta (overlay) que une redes distintas. 2) Store-carry-and-forward: a diferencia de un router IP, que descarta o reenvía en el momento, un nodo DTN guarda el bundle en disco, si es móvil lo lleva físicamente, y lo reenvía cuando aparece un contacto. El almacenamiento pasa a ser un recurso de red. 3) Tipos de nodo: host (origen o destino, no reenvía), router (reenvía dentro de una región DTN) y gateway (une regiones DTN o DTN con TCP/IP). Volver al ejemplo: la escuela es host, el colectivo es router y la municipalidad sería el gateway hacia Internet. Aclarar que el gateway no se implementó: en el prototipo nodo-c es sólo el host de destino.");
    // 1) capa Bundle: pilas comparadas
    card(s, 0.6, 1.5, 3.95, 5.25);
    numBadge(s, 0.85, 1.7, 0.5, 1, NAVY);
    txt(s, "Una capa nueva: Bundle", { x: 1.5, y: 1.7, w: 2.95, h: 0.5, fontSize: 16, bold: true, color: NAVY, valign: "middle" });
    const stackI = ["Aplicación", "Transporte", "Red (IP)", "Enlace", "Física"];
    const stackD = ["Aplicación", "Bundle", "Transporte", "Red (IP)", "Enlace", "Física"];
    txt(s, "Internet", { x: 0.85, y: 2.4, w: 1.6, h: 0.3, fontSize: 12, bold: true, align: "center", color: MUTED });
    txt(s, "DTN", { x: 2.7, y: 2.4, w: 1.6, h: 0.3, fontSize: 12, bold: true, align: "center", color: ORANGE });
    const lh = 0.42;
    stackI.forEach((l, i) => {
      const y = 2.75 + (i + (i >= 1 ? 1 : 0)) * lh;
      s.addShape(pres.shapes.RECTANGLE, { x: 0.85, y, w: 1.6, h: lh - 0.04, fill: { color: LIGHT }, line: { color: "C9D2DE", width: 0.75 }, objectName: nm("capa") });
      txt(s, l, { x: 0.85, y, w: 1.6, h: lh - 0.04, fontSize: 11, align: "center", valign: "middle" });
    });
    stackD.forEach((l, i) => {
      const y = 2.75 + i * lh, b = l === "Bundle";
      s.addShape(pres.shapes.RECTANGLE, { x: 2.7, y, w: 1.6, h: lh - 0.04, fill: { color: b ? ORANGE : LIGHT }, line: { color: b ? ORANGE : "C9D2DE", width: 0.75 }, objectName: nm("capa") });
      txt(s, l, { x: 2.7, y, w: 1.6, h: lh - 0.04, fontSize: 11, bold: b, align: "center", valign: "middle", color: b ? WHITE : DARK });
    });
    txt(s, "Red superpuesta (overlay) entre la aplicación y el transporte: une redes distintas (TCP/IP, LTP espacial, radio).", { x: 0.85, y: 5.4, w: 3.5, h: 1.2, fontSize: 13 });

    // 2) store-carry-and-forward
    card(s, 4.7, 1.5, 3.95, 5.25);
    numBadge(s, 4.95, 1.7, 0.5, 2, ORANGE);
    txt(s, "Store-carry-and-forward", { x: 5.6, y: 1.7, w: 2.95, h: 0.5, fontSize: 16, bold: true, color: NAVY, valign: "middle" });
    const scf = [["FaHdd", "Almacena", "guarda el bundle en disco, no en un buffer volátil"], ["FaBus", "Transporta", "si el nodo es móvil, lleva los datos físicamente"], ["FaPaperPlane", "Reenvía", "cuando aparece un contacto con el siguiente salto"]];
    scf.forEach(([ic, h, d], i) => {
      const y = 2.45 + i * 1.0;
      badge(s, 4.95, y, 0.62, ic, i === 1 ? ORANGE : NAVY);
      txt(s, h, { x: 5.75, y: y - 0.04, w: 2.75, h: 0.32, fontSize: 14, bold: true, color: NAVY });
      txt(s, d, { x: 5.75, y: y + 0.28, w: 2.75, h: 0.55, fontSize: 12 });
    });
    txt(s, [{ text: "Router IP: ", options: { bold: true, color: RED } }, { text: "reenvía o descarta en el momento. " }, { text: "Nodo DTN: ", options: { bold: true, color: TEAL } }, { text: "espera el contacto sin perder el bundle." }], { x: 4.95, y: 5.4, w: 3.5, h: 1.2, fontSize: 13 });

    // 3) tipos de nodos
    card(s, 8.8, 1.5, 3.9, 5.25);
    numBadge(s, 9.05, 1.7, 0.5, 3, NAVY);
    txt(s, "Tipos de nodo", { x: 9.7, y: 1.7, w: 2.9, h: 0.5, fontSize: 16, bold: true, color: NAVY, valign: "middle" });
    const tipos = [["FaDesktop", "Host", "origen o destino; no reenvía", "escuela"], ["FaRandom", "Router", "reenvía dentro de una región DTN", "colectivo"], ["FaDoorOpen", "Gateway", "une regiones DTN o DTN con TCP/IP", "municipalidad"]];
    tipos.forEach(([ic, h, d, ej], i) => {
      const y = 2.45 + i * 1.0;
      badge(s, 9.05, y, 0.62, ic, TEAL);
      txt(s, [{ text: h + "  ", options: { bold: true, color: NAVY } }, { text: "→ " + ej, options: { color: ORANGE, italic: true, fontSize: 12 } }], { x: 9.85, y: y - 0.04, w: 2.75, h: 0.32, fontSize: 14 });
      txt(s, d, { x: 9.85, y: y + 0.28, w: 2.75, h: 0.55, fontSize: 12 });
    });
    txt(s, "Los tres guardan los bundles en disco mientras esperan un enlace. El gateway no se implementó en el prototipo.", { x: 9.05, y: 5.4, w: 3.45, h: 1.2, fontSize: 13 });
  }

  // ===== 5b. Marco teórico: protocolos y ruteo =====
  {
    const s = slide("CONTENIDO", "Protocolos y ruteo", "Marco teórico",
      "02:00 (segunda mitad del marco teórico) — 1) Bundle Protocol v7 (RFC 9171): el bundle se codifica en CBOR; el bloque primario lleva versión, flags, destino, origen, marca de tiempo y lifetime, y no cambia en el camino; los bloques de extensión (Previous Node, Hop Count) sí cambian en cada salto. Los nodos se nombran con EID, independientes de la IP. El tiempo DTN se cuenta en ms desde el 1/1/2000. 2) TCPCLv4 (RFC 9174): adapta BP a TCP en el puerto 4556; cada salto abre su propia sesión con Contact Header, SESS_INIT, XFER_SEGMENT y XFER_ACK. Esto lo vamos a ver en las capturas. 3) Ruteo: la RFC 4838 no fija un algoritmo; hay tres familias. Determinista si se conocen los contactos (CGR, estático, típico del espacio), probabilístico si hay patrones (PRoPHET) y por difusión si no se sabe nada (epidemic, spray and wait). Usamos epidemic: con tres nodos no tiene costo.");
    // 1) BPv7
    card(s, 0.6, 1.5, 4.6, 5.25);
    badge(s, 0.85, 1.7, 0.6, "FaLayerGroup", NAVY);
    txt(s, "Bundle Protocol v7 · RFC 9171", { x: 1.6, y: 1.7, w: 3.5, h: 0.6, fontSize: 15, bold: true, color: NAVY, valign: "middle" });
    const blq = [["Bloque primario", "versión 7 · flags · destino · origen · timestamp · lifetime", NAVY, "no cambia"], ["Previous Node", "quién lo reenvió", BLUE, "cambia por salto"], ["Hop Count", "límite y contador de saltos", BLUE, "cambia por salto"], ["Payload", "datos de la aplicación", ORANGE, ""]];
    blq.forEach(([h, d, col, tag], i) => {
      const y = 2.5 + i * 0.68;
      s.addShape(pres.shapes.RECTANGLE, { x: 0.85, y, w: 4.1, h: 0.6, fill: { color: col }, line: { color: WHITE, width: 1 }, objectName: nm("bloque") });
      txt(s, [{ text: h + "  ", options: { bold: true } }, { text: tag, options: { italic: true, color: GOLD, fontSize: 11 } }], { x: 0.97, y: y + 0.02, w: 3.9, h: 0.28, fontSize: 12, color: WHITE });
      txt(s, d, { x: 0.97, y: y + 0.3, w: 3.9, h: 0.28, fontSize: 11, color: WHITE });
    });
    txt(s, [{ text: "EID: ", options: { bold: true, color: NAVY } }, { text: "nombre lógico, sin IP: ", options: {} }, { text: "dtn://nodo-c/incoming", options: { fontFace: "Courier New", fontSize: 12 } }], { x: 0.85, y: 5.3, w: 4.1, h: 0.4, fontSize: 13 });
    txt(s, [{ text: "Formato: ", options: { bold: true, color: NAVY } }, { text: "CBOR. Tiempo en ms desde el 1/1/2000." }], { x: 0.85, y: 5.75, w: 4.1, h: 0.7, fontSize: 13 });

    // 2) TCPCLv4
    card(s, 5.4, 1.5, 3.4, 5.25);
    badge(s, 5.65, 1.7, 0.6, "FaExchangeAlt", ORANGE);
    txt(s, "TCPCLv4 · RFC 9174", { x: 6.4, y: 1.7, w: 2.3, h: 0.6, fontSize: 15, bold: true, color: NAVY, valign: "middle" });
    txt(s, "Capa de convergencia: lleva bundles sobre TCP, puerto 4556.", { x: 5.65, y: 2.4, w: 2.95, h: 0.6, fontSize: 12 });
    const hs = [["Contact Header", "\"dtn!\" v4 · CAN_TLS"], ["SESS_INIT", "keepalive · MRU · Node ID"], ["XFER_SEGMENT", "el bundle"], ["XFER_ACK", "confirmación del salto"]];
    hs.forEach(([h, d], i) => {
      const y = 3.1 + i * 0.78;
      card(s, 5.65, y, 2.95, 0.6, i >= 2 ? "FDE9D4" : WHITE, { noShadow: true });
      txt(s, h, { x: 5.8, y: y + 0.03, w: 2.7, h: 0.28, fontSize: 12, bold: true, color: NAVY, fontFace: "Courier New" });
      txt(s, d, { x: 5.8, y: y + 0.3, w: 2.7, h: 0.27, fontSize: 11 });
      if (i < 3) s.addShape(pres.shapes.LINE, { x: 7.125, y: y + 0.6, w: 0, h: 0.18, line: { color: MUTED, width: 1.5, endArrowType: "triangle" }, objectName: nm("flecha") });
    });
    txt(s, "Una sesión independiente por salto.", { x: 5.65, y: 6.25, w: 2.95, h: 0.4, fontSize: 12, italic: true, color: NAVY });

    // 3) ruteo
    card(s, 9.0, 1.5, 3.7, 5.25);
    badge(s, 9.25, 1.7, 0.6, "FaRoute", NAVY);
    txt(s, "Ruteo: tres familias", { x: 10.0, y: 1.7, w: 2.6, h: 0.6, fontSize: 15, bold: true, color: NAVY, valign: "middle" });
    txt(s, "La RFC 4838 no fija un algoritmo: depende de qué se sabe de los contactos.", { x: 9.25, y: 2.4, w: 3.3, h: 0.6, fontSize: 12 });
    const rt = [["FaCalendarAlt", "Determinista", "contactos conocidos: CGR, estático", false], ["FaChartLine", "Probabilístico", "historial de encuentros: PRoPHET", false], ["FaShareAlt", "Difusión", "réplicas: epidemic, spray and wait", true]];
    rt.forEach(([ic, h, d, us], i) => {
      const y = 3.15 + i * 1.0;
      if (us) card(s, 9.15, y - 0.1, 3.45, 0.95, "FDE9D4", { noShadow: true });
      badge(s, 9.25, y, 0.55, ic, us ? ORANGE : TEAL);
      txt(s, h, { x: 9.95, y: y - 0.05, w: 2.6, h: 0.32, fontSize: 14, bold: true, color: NAVY });
      txt(s, d, { x: 9.95, y: y + 0.27, w: 2.6, h: 0.5, fontSize: 12 });
    });
    txt(s, [{ text: "Prototipo: ", options: { bold: true, color: ORANGE } }, { text: "epidemic, sin costo con 3 nodos." }], { x: 9.25, y: 6.15, w: 3.35, h: 0.5, fontSize: 12 });
  }

  // ===== 6. Herramienta y evolución =====
  {
    const s = slide("CONTENIDO", "dtn7-rs y la evolución de DTN", "Marco teórico",
      "01:30 — Qué es dtn7-rs: daemon dtnd y herramientas dtnsend, dtnrecv, dtnquery. Desarrollada por el proyecto dtn7 (Universidad de Marburg). Licencia MIT o Apache-2.0. Versión 0.21.0. Madurez: proyecto académico activo, ideal para docencia e investigación; para misiones reales se usan ION o HDTN. Recorrer la línea de tiempo desde 1998 hasta los RFC de 2022.");
    card(s, 0.6, 1.5, 4.6, 5.2, NAVY, { noShadow: true });
    badge(s, 0.9, 1.8, 0.85, "FaRust", ORANGE);
    txt(s, "dtn7-rs 0.21.0", { x: 1.95, y: 1.9, w: 3.1, h: 0.6, fontSize: 22, bold: true, color: WHITE });
    const kv = [["Qué es", "daemon dtnd + CLI dtnsend / dtnrecv / dtnquery"], ["Desarrolla", "proyecto dtn7, Univ. de Marburg (Alemania)"], ["Licencia", "MIT o Apache-2.0"], ["Lenguaje", "Rust (async, tokio)"], ["Comunidad", "GitHub dtn7 (dtn7-rs y dtn7-go), crates.io"], ["Madurez", "académico activo; docencia e investigación"]];
    kv.forEach(([k, v], i) => {
      txt(s, k, { x: 0.9, y: 2.85 + i * 0.62, w: 4.1, h: 0.28, fontSize: 13, bold: true, color: GOLD });
      txt(s, v, { x: 0.9, y: 3.12 + i * 0.62, w: 4.1, h: 0.35, fontSize: 14, color: WHITE });
    });
    // línea de tiempo
    const tl = [["1998", "Interplanetary Internet (Cerf, JPL)"], ["2003", "Fall: arquitectura DTN (SIGCOMM)"], ["2007", "RFC 4838 y 5050 (BPv6)"], ["2008", "Prueba en la nave EPOXI"], ["2016", "DTN operativo en la ISS"], ["2022", "RFC 9171–9174: BPv7"]];
    s.addShape(pres.shapes.LINE, { x: 5.75, y: 4.1, w: 6.4, h: 0, line: { color: MUTED, width: 2 }, objectName: "eje-tiempo" });
    tl.forEach(([y, d], i) => {
      const x = 5.6 + i * 1.25;
      const last = i === tl.length - 1;
      s.addShape(pres.shapes.OVAL, { x: x + 0.3, y: 3.95, w: 0.3, h: 0.3, fill: { color: last ? ORANGE : NAVY }, line: { color: WHITE, width: 2 }, objectName: nm("hito") });
      const up = i % 2 === 0;
      txt(s, y, { x: x - 0.1, y: up ? 2.55 : 4.45, w: 1.1, h: 0.4, fontSize: 18, bold: true, align: "center", color: last ? ORANGE : NAVY });
      txt(s, d, { x: x - 0.25, y: up ? 2.95 : 4.85, w: 1.4, h: 0.9, fontSize: 12, align: "center" });
    });
    txt(s, [{ text: "Hoy: ", options: { bold: true, color: ORANGE } }, { text: "CCSDS adopta BPv7 y DTN es parte de la arquitectura lunar (Artemis / LunaNet)." }], { x: 5.9, y: 6.1, w: 6.8, h: 0.6, fontSize: 14 });
  }

  // ===== 7. Alternativas =====
  {
    const s = slide("CONTENIDO", "Alternativas y por qué dtn7-rs", "Marco teórico",
      "02:00 — Comparar con ION (JPL, la referencia espacial con LTP y CGR), µD3TN (embebidos) y HDTN (alto rendimiento, NASA Glenn). Elegimos dtn7-rs porque se instala con un comando, se configura entera por CLI (reproducible con Docker Compose), implementa el estándar actual que Wireshark disecciona y tiene licencia permisiva. ION sería la elección para un escenario espacial real, pero su configuración excede lo didáctico.");
    const H = (t) => ({ text: t, options: { bold: true, color: WHITE, fill: { color: NAVY }, fontSize: 14 } });
    const yes = "Sí", no = "No";
    const rows = [
      [H("Criterio"), H("dtn7-rs (elegida)"), H("ION (JPL)"), H("µD3TN"), H("HDTN (Glenn)")],
      ["Lenguaje", "Rust", "C", "C", "C++"],
      ["BPv7", yes, yes, yes, yes],
      ["LTP (espacio)", no, yes, no, yes],
      ["BPSec", no, yes, "Parcial", yes],
      ["Ruteo", "Epidemic, Spray&Wait, estático", "CGR", "Contact plans", "CGR, estático"],
      ["Instalación", "cargo install dtn7", "compilar fuente", "compilar / Docker", "compilar (Boost)"],
      ["Curva de aprendizaje", "Baja", "Alta", "Media", "Alta"],
    ].map((r, ri) => r.map((c, ci) => {
      if (typeof c !== "string") return c;
      const o = { fontSize: 14, color: DARK, fill: { color: ri % 2 ? WHITE : LIGHT } };
      if (ci === 1) { o.bold = true; o.fill = { color: "FDE9D4" }; }
      if (ci === 0) o.bold = true;
      return { text: c, options: o };
    }));
    s.addTable(rows, { x: 0.6, y: 1.5, w: 8.4, colW: [2.0, 2.2, 1.4, 1.4, 1.4], rowH: 0.5, border: { type: "solid", color: "D5DCE6", pt: 0.75 }, valign: "middle", margin: [0.04, 0.1, 0.04, 0.1] });
    card(s, 9.4, 1.5, 3.3, 5.2, NAVY, { noShadow: true });
    badge(s, 9.7, 1.8, 0.75, "FaCheck", ORANGE);
    txt(s, "Por qué la elegimos", { x: 9.7, y: 2.75, w: 2.8, h: 0.45, fontSize: 18, bold: true, color: WHITE });
    txt(s, bullets(["Un comando para instalar", "Toda la configuración por CLI: reproducible", "Estándar actual (BPv7 + TCPCLv4)", "Wireshark lo decodifica", "Licencia permisiva"]), { x: 9.7, y: 3.3, w: 2.8, h: 3.2, fontSize: 14, color: WHITE });
  }

  // ===== 8. Pre-requisitos =====
  pres.addSection({ title: "Prototipo" });
  {
    const s = slide("CONTENIDO", "Pre-requisitos de implementación", "Prototipo",
      "02:00 — Puertos: TCP 4556 entre vecinos es lo único que hay que abrir en el firewall; la API en el 3000 queda sólo en localhost; los beacons UDP 3003 están deshabilitados. Nombres: DTN no usa DNS para los EID, la tabla EID → tcp://IP:4556 se carga como peers estáticos. Dos redes sin ruteo IP entre ellas. Recursos mínimos: unos 20 MiB de RAM por nodo. El reloj tiene que estar sincronizado porque el lifetime es absoluto.");
    const H = (t) => ({ text: t, options: { bold: true, color: WHITE, fill: { color: NAVY }, fontSize: 14 } });
    const r = (a, b, c, hl) => [a, b, c].map((t) => ({ text: t, options: { fontSize: 14, fill: { color: hl ? "FDE9D4" : WHITE }, bold: hl && t === a } }));
    s.addTable([[H("Puerto"), H("Uso"), H("Exposición")],
      r("TCP 4556", "TCPCLv4 (bundles)", "entre vecinos", true),
      r("TCP 3000", "API REST + web", "sólo 127.0.0.1"),
      r("UDP 3003", "beacons", "deshabilitado"),
      r("TCP 16162", "MTCP", "no usado")],
      { x: 0.6, y: 1.5, w: 6.0, colW: [1.5, 2.4, 2.1], rowH: 0.5, border: { type: "solid", color: "D5DCE6", pt: 0.75 }, valign: "middle", margin: [0.04, 0.1, 0.04, 0.1] });
    code(s, "nft add rule inet filter input \\\n  ip saddr 10.10.1.0/24 tcp dport 4556 accept", 0.6, 4.3, 6.0, 1.1, 13);
    txt(s, "Única regla de firewall necesaria en un nodo real.", { x: 0.6, y: 5.55, w: 6, h: 0.4, fontSize: 13, italic: true, color: MUTED });
    const req = [
      ["FaTag", "Resolución de nombres", "EID → tcp://IP:4556 con peers estáticos (-s). Sin DNS."],
      ["FaNetworkWired", "Direccionamiento", "red_ab 10.10.1.0/24 · red_bc 10.10.2.0/24, sin ruteo IP entre ellas."],
      ["FaMicrochip", "Hardware / software", "~20 MiB de RAM por nodo · Docker + Compose · Wireshark ≥ 3.6"],
      ["FaClock", "Reloj sincronizado", "NTP o GPS: el lifetime se evalúa en tiempo absoluto."],
    ];
    req.forEach(([ic, h, d], i) => {
      const y = 1.5 + i * 1.32;
      card(s, 7.0, y, 5.7, 1.15);
      badge(s, 7.2, y + 0.2, 0.75, ic, i === 3 ? ORANGE : TEAL);
      txt(s, h, { x: 8.15, y: y + 0.12, w: 4.4, h: 0.38, fontSize: 16, bold: true, color: NAVY });
      txt(s, d, { x: 8.15, y: y + 0.5, w: 4.4, h: 0.6, fontSize: 14 });
    });
  }

  // ===== 9. Arquitectura =====
  {
    const s = slide("CONTENIDO", "Arquitectura de la solución", "Prototipo",
      "02:30 — Diapositiva más importante. Es el escenario del principio llevado a contenedores: nodo-a es la escuela (host), nodo-b el colectivo (router con almacén) y nodo-c la municipalidad (host destino). Recorrer el flujo: la aplicación usa dtnsend contra la API del nodo A; el bundle viaja por TCPCLv4 al puerto 4556 de B; B lo guarda en su almacén sled; cuando hay contacto con C lo reenvía por una sesión TCPCL nueva; dtnrecv en C lo entrega a la aplicación. Señalar que A y C no comparten ninguna red: la única manera de llegar es a través de la capa Bundle de B. La captura se hace en B, que ve los dos enlaces.");
    // zonas de red
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.6, y: 1.5, w: 6.0, h: 4.5, rectRadius: 0.15, fill: { color: "E4F4F2" }, line: { color: TEAL, width: 1.5, dashType: "dash" }, objectName: "zona-red-ab" });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 6.75, y: 1.5, w: 5.95, h: 4.5, rectRadius: 0.15, fill: { color: "E6ECF5" }, line: { color: BLUE, width: 1.5, dashType: "dash" }, objectName: "zona-red-bc" });
    txt(s, "red_ab · 10.10.1.0/24", { x: 0.85, y: 1.62, w: 4, h: 0.35, fontSize: 14, bold: true, color: TEAL });
    txt(s, "red_bc · 10.10.2.0/24", { x: 8.6, y: 1.62, w: 3.9, h: 0.35, fontSize: 14, bold: true, color: BLUE, align: "right" });
    function nodeBox(x, w, icon, name, eid, ips, col, rol) {
      card(s, x, 2.3, w, 2.9, WHITE);
      badge(s, x + w / 2 - 0.45, 2.45, 0.9, icon, col);
      txt(s, name, { x, y: 3.45, w, h: 0.4, fontSize: 17, bold: true, align: "center", color: NAVY });
      txt(s, eid, { x, y: 3.85, w, h: 0.35, fontSize: 13, align: "center", fontFace: "Courier New" });
      txt(s, ips, { x, y: 4.2, w, h: 0.35, fontSize: 13, align: "center", color: MUTED });
      txt(s, rol, { x, y: 4.6, w, h: 0.4, fontSize: 13, bold: true, italic: true, align: "center", color: ORANGE });
    }
    nodeBox(0.9, 2.3, "FaSchool", "nodo-a", "dtn://nodo-a/", "10.10.1.10", NAVY, "host · escuela");
    nodeBox(5.25, 2.85, "FaBus", "nodo-b (relevo)", "dtn://nodo-b/", "10.10.1.20 · 10.10.2.20", ORANGE, "router · colectivo");
    nodeBox(10.15, 2.3, "FaBuilding", "nodo-c", "dtn://nodo-c/", "10.10.2.30", NAVY, "host · municipalidad");
    const arrow = (x, w, y) => s.addShape(pres.shapes.LINE, { x, y, w, h: 0, line: { color: ORANGE, width: 3, beginArrowType: "triangle", endArrowType: "triangle" }, objectName: nm("enlace") });
    arrow(3.25, 1.95, 3.75); arrow(8.15, 1.95, 3.75);
    txt(s, "TCPCLv4\n:4556", { x: 3.25, y: 3.0, w: 1.95, h: 0.65, fontSize: 13, bold: true, align: "center", color: ORANGE });
    txt(s, "TCPCLv4\n:4556", { x: 8.15, y: 3.0, w: 1.95, h: 0.65, fontSize: 13, bold: true, align: "center", color: ORANGE });
    // almacén
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 5.55, y: 5.3, w: 2.25, h: 0.55, rectRadius: 0.08, fill: { color: NAVY }, line: { color: NAVY, width: 0 }, objectName: "almacen" });
    s.addImage({ data: ICONS.FaHdd, x: 5.68, y: 5.4, w: 0.35, h: 0.35, altText: "almacén" });
    txt(s, "almacén sled", { x: 6.1, y: 5.3, w: 1.6, h: 0.55, fontSize: 13, bold: true, valign: "middle", color: WHITE });
    txt(s, "tcpdump -i any", { x: 5.9, y: 1.95, w: 1.6, h: 0.3, fontSize: 12, align: "center", fontFace: "Courier New", color: NAVY, fill: { color: WHITE } });
    // apps
    txt(s, [{ text: "dtnsend ", options: { bold: true, fontFace: "Courier New" } }, { text: "→ API :3000" }], { x: 0.9, y: 5.4, w: 2.5, h: 0.4, fontSize: 13, color: NAVY });
    txt(s, [{ text: "API :3000 → " }, { text: "dtnrecv", options: { bold: true, fontFace: "Courier New" } }], { x: 10.0, y: 5.4, w: 2.5, h: 0.4, fontSize: 13, color: NAVY, align: "right" });
    txt(s, [{ text: "A y C nunca comparten red. ", options: { bold: true, color: ORANGE } }, { text: "Cada salto es una sesión independiente y el relevo guarda el bundle hasta que haya contacto." }], { x: 0.6, y: 6.25, w: 12.1, h: 0.5, fontSize: 15, valign: "middle" });
  }

  // ===== 10. Diseño del prototipo =====
  {
    const s = slide("CONTENIDO", "Diseño del prototipo", "Prototipo",
      "02:00 — Entorno: primero quisimos usar máquinas virtuales, pero era lento; por eso usamos Docker Compose. Requisitos: Docker Engine con Compose, unos 20 MiB de RAM por nodo y una imagen de unos 150 MB construida en dos etapas. Topología: tres nodos en línea. nodo-a en la red_ab, nodo-c en la red_bc y nodo-b en las dos, con IPs fijas. A y C no comparten red.");
    txt(s, "Entorno", { x: 0.6, y: 1.35, w: 6, h: 0.4, fontSize: 18, bold: true, color: NAVY });
    const envs = [["Máquinas virtuales", "quisimos usar 3 VMs, pero era lento", false], ["Docker Compose", "lo que usamos: liviano, reproducible con un archivo", true]];
    envs.forEach(([h, d, ok], i) => {
      const y = 1.85 + i * 1.0;
      card(s, 0.6, y, 6.0, 0.85, ok ? "FDE9D4" : LIGHT, { noShadow: !ok });
      badge(s, 0.78, y + 0.15, 0.55, ok ? "FaCheck" : "FaTimes", ok ? ORANGE : MUTED);
      txt(s, h, { x: 1.55, y: y + 0.08, w: 4.9, h: 0.35, fontSize: 15, bold: true, color: NAVY });
      txt(s, d, { x: 1.55, y: y + 0.45, w: 4.9, h: 0.33, fontSize: 13 });
    });
    txt(s, "Requisitos", { x: 7.0, y: 1.35, w: 5.7, h: 0.4, fontSize: 18, bold: true, color: NAVY });
    card(s, 7.0, 1.85, 5.7, 1.85, LIGHT, { noShadow: true });
    txt(s, bullets(["Linux con Docker Engine y Compose v2", "Unos 20 MiB de RAM por nodo", "Imagen de unos 150 MB (dtn7-rs 0.21.0), en dos etapas", "Wireshark o tshark para el análisis"]), { x: 7.2, y: 1.98, w: 5.35, h: 1.65, fontSize: 14 });
    txt(s, "Topología y direccionamiento", { x: 0.6, y: 3.95, w: 8, h: 0.4, fontSize: 18, bold: true, color: NAVY });
    const nodo = (x, w, nombre, ips, rol, col) => {
      card(s, x, 4.55, w, 1.6, WHITE);
      txt(s, nombre, { x, y: 4.68, w, h: 0.4, fontSize: 17, bold: true, align: "center", color: NAVY });
      txt(s, ips, { x, y: 5.1, w, h: 0.5, fontSize: 13, align: "center", fontFace: "Courier New" });
      txt(s, rol, { x, y: 5.68, w, h: 0.35, fontSize: 13, bold: true, align: "center", color: col });
    };
    nodo(0.6, 2.6, "nodo-a", "10.10.1.10", "host (origen)", ORANGE);
    nodo(5.0, 3.35, "nodo-b", "10.10.1.20 · 10.10.2.20", "router (relevo)", ORANGE);
    nodo(10.1, 2.6, "nodo-c", "10.10.2.30", "host (destino)", ORANGE);
    [[3.3, 1.6, "red_ab", "10.10.1.0/24", TEAL], [8.45, 1.55, "red_bc", "10.10.2.0/24", BLUE]].forEach(([x, w, n, r, col]) => {
      s.addShape(pres.shapes.LINE, { x, y: 5.35, w, h: 0, line: { color: col, width: 3 }, objectName: nm("red") });
      txt(s, n, { x, y: 4.75, w, h: 0.3, fontSize: 13, bold: true, align: "center", color: col });
      txt(s, r, { x, y: 5.45, w, h: 0.3, fontSize: 11, align: "center", color: col });
    });
    txt(s, "A y C no comparten red: sólo se llega a través de la capa Bundle de nodo-b.", { x: 0.6, y: 6.35, w: 12.1, h: 0.4, fontSize: 14, italic: true, color: NAVY });
  }

  // ===== 11. Implementación =====
  {
    const s = slide("CONTENIDO", "Implementación y configuración", "Prototipo",
      "04:00 — Pasos: construir la imagen, definir los nodos en docker-compose.yml, levantarlos y comprobar los vecinos. Después explicar el comando del relevo y, para cada opción, qué alternativas había y por qué elegimos esa. -D sled: persistencia en disco; mem pierde todo al reiniciar. -r epidemic: se envía a todos los vecinos; static pedía rutas a mano y spray and wait sirve con muchos nodos. --disable_nd: apaga los beacons. -j 5s: reintentos cada 5 segundos. -C: TCP y puerto; mtcp y udp no confirman. -s: tabla de vecinos a mano. -e incoming: buzón donde el nodo recibe. Comprobar los vecinos: docker exec dtn-b dtnquery peers pregunta al nodo-b a quiénes tiene anotados; tiene que listar a nodo-a y nodo-c, con su IP, el puerto 4556, tipo Static (cargados con -s) y los fallos. Estar en la lista no significa estar encendido. Alternativas para decir: memoria para guardar; ruteo estático o spray and wait; beacons para descubrir vecinos; MTCP o UDP para transportar.");
    code(s, "dtnd -n nodo-b -W /data \\\n  -D sled -r epidemic \\\n  --disable_nd -j 5s \\\n  -C tcp:port=4556 \\\n  -s tcp://10.10.1.10:4556/nodo-a \\\n  -s tcp://10.10.2.30:4556/nodo-c \\\n  -e incoming", 0.6, 1.4, 4.7, 2.35, 12);
    txt(s, "Pasos clave", { x: 0.6, y: 3.95, w: 4.7, h: 0.4, fontSize: 17, bold: true, color: NAVY });
    [["Construir la imagen", "docker build"], ["Definir los tres nodos", "docker-compose.yml"], ["Levantarlos", "docker compose up -d"], ["Comprobar los vecinos", "dtnquery peers"]].forEach(([h, c], i) => {
      const y = 4.45 + i * 0.6;
      numBadge(s, 0.6, y, 0.45, i + 1, NAVY);
      txt(s, h, { x: 1.2, y: y - 0.02, w: 4.1, h: 0.26, fontSize: 13, bold: true, color: NAVY });
      txt(s, c, { x: 1.2, y: y + 0.25, w: 4.1, h: 0.25, fontSize: 12, fontFace: "Courier New" });
    });
    const H = (t) => ({ text: t, options: { bold: true, color: WHITE, fill: { color: NAVY }, fontSize: 14 } });
    const r = (a, c) => [{ text: a, options: { bold: true, fontSize: 13, color: ORANGE, fontFace: "Courier New" } }, { text: c, options: { fontSize: 14 } }];
    s.addTable([[H("Elegido"), H("Por qué")],
      r("-D sled", "persistencia en disco para no perder información ante reinicios"),
      r("-r epidemic", "se envía el bundle a todos los vecinos"),
      r("--disable_nd", "apaga los beacons"),
      r("-j 5s", "configura los reintentos cada 5 s"),
      r("-C tcp", "configura el uso de TCP y el puerto"),
      r("-s", "agrega la tabla de vecinos a mano"),
      r("-e incoming", "crea el buzón donde el nodo recibe los mensajes")],
      { x: 5.55, y: 1.4, w: 7.15, colW: [1.9, 5.25], rowH: 0.62, border: { type: "solid", color: "D5DCE6", pt: 0.75 }, valign: "middle", margin: [0.04, 0.08, 0.04, 0.08], fill: { color: WHITE } });
  }

  // ===== 12. Demo =====
  pres.addSection({ title: "Demo y resultados" });
  {
    const s = slide("OSCURO", "Demostración en vivo", "Demo y resultados",
      "07:30 — Demostración en vivo. En la terminal, dentro de prototipo/, correr un caso por vez: ./scripts/demo.sh 1, 2, 3 y 4. Cada uno levanta los nodos, corre, muestra un resumen y limpia. Para correr los cuatro seguidos: ./scripts/demo.sh. En pantalla están las capturas de los cuatro casos de una corrida real; usarlas si algo falla.");
    const casos = [
      ["1 · Entrega directa", "Todo encendido: A envía a C y C recibe el mensaje."],
      ["2 · Store-and-forward", "C apagado: queda ForwardPending en B y llega al volver."],
      ["3 · Persistencia", "Se reinicia B: el bundle sigue ahí y se entrega."],
      ["4 · Expiración (15 s)", "Pasa a Deleted y C no recibe nada."],
    ];
    casos.forEach(([h, d], i) => {
      const x = 0.45 + (i % 2) * 6.35, y = 1.35 + Math.floor(i / 2) * 2.6;
      txt(s, h, { x, y, w: 3.2, h: 0.35, fontSize: 16, bold: true, color: GOLD });
      txt(s, "./scripts/demo.sh " + (i + 1), { x: x + 3.3, y: y + 0.04, w: 2.75, h: 0.3, fontSize: 12, align: "right", fontFace: "Courier New", color: MUTED });
      const alto = captura(s, `demo_resumen${i + 1}.png`, x, y + 0.45, 6.1, "Terminal: resultado del caso " + (i + 1));
      txt(s, d, { x, y: y + 0.55 + alto, w: 6.1, h: 0.35, fontSize: 13, color: LIGHT });
    });
  }
  // ===== 13. Análisis de tráfico =====
  {
    const s = slide("CONTENIDO", "Análisis de tráfico: TCPCL", "Demo y resultados",
      "01:00 — TCPCL funciona sobre TCP: después de abrir la conexión, los nodos se presentan, acuerdan parámetros, transfieren el bundle y lo confirman. Todo esto viaja dentro del bundle, en la flecha XFER_SEGMENT: el bloque primario es la etiqueta y no cambia; Previous Node y Hop Count son otros bloques del mismo bundle, que B actualiza antes de reenviarlo. Resumen de lo que se ve en el análisis: conexión TCP, Contact Header, SESS_INIT, XFER_SEGMENT y XFER_ACK. Cada salto es una sesión independiente. Las tres diapositivas siguientes muestran las capturas.");
    // diagrama de escalera
    card(s, 0.6, 1.5, 5.6, 5.25);
    txt(s, "nodo-a", { x: 0.8, y: 1.65, w: 1.4, h: 0.35, fontSize: 14, bold: true, align: "center", color: NAVY });
    txt(s, "nodo-b", { x: 4.6, y: 1.65, w: 1.4, h: 0.35, fontSize: 14, bold: true, align: "center", color: NAVY });
    s.addShape(pres.shapes.LINE, { x: 1.5, y: 2.05, w: 0, h: 4.5, line: { color: MUTED, width: 1.5 }, objectName: "vida-a" });
    s.addShape(pres.shapes.LINE, { x: 5.3, y: 2.05, w: 0, h: 4.5, line: { color: MUTED, width: 1.5 }, objectName: "vida-b" });
    const msgs = [["TCP SYN / SYN-ACK / ACK", 1, MUTED], ["Contact Header  dtn! v4", 1, NAVY], ["Contact Header", -1, NAVY], ["SESS_INIT  keepalive 30 s", 1, TEAL], ["SESS_INIT", -1, TEAL], ["XFER_SEGMENT  [bundle]", 1, ORANGE], ["XFER_ACK  147 B", -1, ORANGE]];
    msgs.forEach(([m, dir, col], i) => {
      const y = 2.45 + i * 0.6;
      s.addShape(pres.shapes.LINE, { x: 1.5, y, w: 3.8, h: 0, flipH: dir < 0, line: { color: col, width: 2, endArrowType: "triangle" }, objectName: nm("mensaje") });
      txt(s, m, { x: 1.6, y: y - 0.3, w: 3.6, h: 0.28, fontSize: 12, align: "center", color: col === MUTED ? DARK : col, bold: true });
    });
    // campos clave
    const fields = [
      ["Contact Header", "versión 4 · ", "TLS = 0"],
      ["SESS_INIT", "keepalive 30 s · MRU 64 000 B · Node ID dtn://nodo-a/", ""],
    ];
    fields.forEach(([h, d, warn], i) => {
      const y = 1.5 + i * 0.95;
      card(s, 6.5, y, 6.2, 0.82, LIGHT, { noShadow: true });
      txt(s, h, { x: 6.7, y: y + 0.07, w: 5.8, h: 0.33, fontSize: 15, bold: true, color: NAVY });
      txt(s, [{ text: d }, ...(warn ? [{ text: warn, options: { bold: true, color: RED } }] : [])], { x: 6.7, y: y + 0.43, w: 5.8, h: 0.33, fontSize: 13 });
    });
    // cómo está formado el bundle
    card(s, 6.5, 3.45, 6.2, 3.3, NAVY, { noShadow: true });
    txt(s, "Bundle (viaja en XFER_SEGMENT) · 147 B", { x: 6.7, y: 3.52, w: 5.8, h: 0.4, fontSize: 15, bold: true, color: GOLD, valign: "middle" });
    const partes = [["Bloque primario", "flags 0x20004 · timestamp DTN · lifetime 3 600 000 ms"], ["Previous Node", "nodo anterior: nodo-a → nodo-b"], ["Hop Count", "saltos: 1 → 2 · máximo 32"], ["Payload", "el mensaje, 26 B"]];
    partes.forEach(([h, d], i) => {
      const y = 4.02 + i * 0.67;
      card(s, 6.65, y, 5.9, 0.58, i === 3 ? "FDE9D4" : WHITE, { noShadow: true });
      txt(s, h, { x: 6.8, y, w: 1.75, h: 0.58, fontSize: 13, bold: true, color: NAVY, valign: "middle" });
      txt(s, d, { x: 8.6, y, w: 3.85, h: 0.58, fontSize: 12, valign: "middle" });
    });
  }

  // ===== capturas de Wireshark =====
  {
    const s = slide("CONTENIDO", "Wireshark: la sesión TCPCLv4", "Demo y resultados",
      "01:00 — Arriba la lista de tramas entre nodo-a y nodo-b. Contact Header: magic 64746e21 es dtn! en ASCII, versión 4, CAN_TLS sin activar. SESS_INIT: keepalive de 30 s, MRU de 64000 y Node ID dtn://nodo-a/.");
    captura(s, "ws_lista_sesion.png", 1.9, 1.35, 9.5, "Wireshark: tramas entre nodo-a y nodo-b");
    txt(s, "Contact Header (trama 4)", { x: 0.6, y: 2.95, w: 6, h: 0.35, fontSize: 15, bold: true, color: NAVY });
    captura(s, "ws_contact_header.png", 0.6, 3.4, 5.9, "Wireshark: campos del Contact Header");
    txt(s, "SESS_INIT (trama 9)", { x: 6.8, y: 2.95, w: 6, h: 0.35, fontSize: 15, bold: true, color: NAVY });
    captura(s, "ws_sess_init.png", 6.8, 3.4, 5.9, "Wireshark: campos de SESS_INIT");
  }
  {
    const s = slide("CONTENIDO", "Wireshark: el bloque primario", "Demo y resultados",
      "01:00 — Es el bloque primario del bundle, la etiqueta. Señalar los cinco campos marcados. Flags 0x20004: no fragmentar y pedir reporte de entrega, que no está activado porque los nodos corren sin -g. Nodo destino: nodo-c. Nodo fuente: nodo-a. Timestamp DTN: hora de creación en milisegundos desde el año 2000. Lifetime: 3600000 ms, vive una hora. Este bloque no cambia en el camino.");
    captura(s, "ws_primario.png", 0.6, 1.35, 7.15, "Wireshark: bloque primario con flags, timestamp DTN y lifetime resaltados");
    // resaltados sobre la captura: [fila en píxeles del recorte, desde, hasta]
    const k = 7.15 / 900;
    const campos = [
      ["Flags", "no fragmentar · reporte de entrega (no activado)", ORANGE, 47, 48, 897],
      ["Nodo destino", "dtn://nodo-c/incoming", BLUE, 256, 62, 512],
      ["Nodo fuente", "dtn://nodo-a/incoming", GOLD, 351, 62, 426],
      ["Timestamp DTN", "847981039259 ms desde el 1/1/2000", TEAL, 579, 100, 340],
      ["Lifetime", "3 600 000 ms = 1 hora", RED, 636, 60, 262],
    ];
    campos.forEach(([h, d, col, fila, desde, hasta], i) => {
      s.addShape(pres.shapes.RECTANGLE, { x: 0.6 + desde * k, y: 1.35 + (fila - 10) * k, w: (hasta - desde) * k, h: 20 * k,
        fill: { color: col, transparency: 70 }, line: { color: col, width: 1.5 }, objectName: nm("resaltado") });
      const y = 1.35 + i * 1.09;
      card(s, 8.2, y, 4.5, 0.95, LIGHT, { noShadow: true });
      s.addShape(pres.shapes.RECTANGLE, { x: 8.4, y: y + 0.12, w: 0.35, h: 0.35, fill: { color: col }, line: { color: col, width: 0 }, objectName: nm("color") });
      txt(s, h, { x: 8.9, y: y + 0.09, w: 3.6, h: 0.4, fontSize: 16, bold: true, color: NAVY, valign: "middle" });
      txt(s, d, { x: 8.4, y: y + 0.57, w: 4.2, h: 0.33, fontSize: 13 });
    });
  }
  {
    const s = slide("CONTENIDO", "Wireshark: qué cambia en cada salto", "Demo y resultados",
      "01:00 — El mismo bundle en los dos saltos. Cambian sólo Previous Node (de nodo-a a nodo-b) y Hop Count (de 1 a 2, con máximo 32). El bloque primario es inmutable.");
    txt(s, "Salto A → B", { x: 0.9, y: 1.3, w: 5.6, h: 0.35, fontSize: 16, bold: true, color: NAVY });
    captura(s, "ws_salto1.png", 0.9, 1.75, 5.4, "Wireshark: Previous Node nodo-a, Hop Count 1");
    txt(s, "Salto B → C", { x: 7.0, y: 1.3, w: 5.6, h: 0.35, fontSize: 16, bold: true, color: NAVY });
    captura(s, "ws_salto2.png", 7.0, 1.75, 5.4, "Wireshark: Previous Node nodo-b, Hop Count 2");
    // resaltados sobre las filas que cambian (píxeles del recorte)
    const k = 5.4 / 600;
    [0.9, 7.0].forEach((x) => [[219, 78, 388, ORANGE], [541, 78, 230, TEAL]].forEach(([fila, desde, hasta, col]) => {
      s.addShape(pres.shapes.RECTANGLE, { x: x + desde * k, y: 1.75 + (fila - 10) * k, w: (hasta - desde) * k, h: 20 * k,
        fill: { color: col, transparency: 70 }, line: { color: col, width: 1.5 }, objectName: nm("resaltado") });
    }));
  }

  // ===== 14. Resultados =====
  {
    const s = slide("CONTENIDO", "Resultados: los cuatro casos pasaron", "Demo y resultados",
      "02:00 — Se probaron cuatro casos y los cuatro dieron lo esperado; recorrer la tabla fila por fila. Métricas: unos 83 ms de A a C con el camino disponible, entrega diferida unos 22 s después del envío, un bundle de 147 bytes para 26 de mensaje y un reintento cada 5 s. Abajo, como evidencia, el log de nodo-b en el caso 2: intentos fallidos mientras C está apagado y, cuando vuelve, el envío exitoso. Tiempos: el reintento cada 5 s se configura con -j; la espera de conexión de 3 s es fija en el código de dtn7-rs (no se configura); el lifetime se configura con -l en dtnsend.");
    [["83 ms", "de A a C con camino"], ["22 s", "entrega con C caído"], ["147 B", "bundle (26 de mensaje)"], ["5 s", "entre reintentos"]].forEach(([n, l], i) => {
      const x = 0.6 + i * 3.08;
      card(s, x, 1.35, 2.85, 1.15, i === 1 ? "FDE9D4" : LIGHT, { noShadow: true });
      txt(s, n, { x, y: 1.4, w: 2.85, h: 0.65, fontSize: 32, bold: true, color: i === 1 ? ORANGE : NAVY, align: "center", valign: "middle", fontFace: THEME.headFontFace });
      txt(s, l, { x, y: 2.07, w: 2.85, h: 0.32, fontSize: 13, align: "center" });
    });
    const H = (t) => ({ text: t, options: { bold: true, color: WHITE, fill: { color: NAVY }, fontSize: 14 } });
    const fila = (a, b, c) => [{ text: a, options: { bold: true, color: NAVY } }, { text: b }, { text: c }, { text: "✔ OK", options: { bold: true, color: TEAL, align: "center" } }];
    s.addTable([[H("Caso"), H("Qué se probó"), H("Qué se observó"), H("Resultado")],
      fila("1 · Entrega directa", "envío de A a C con todo encendido", "C recibe el mismo mensaje"),
      fila("2 · Store-and-forward", "C apagado 20 s", "ForwardPending en B; llega al volver C"),
      fila("3 · Persistencia", "reinicio de B con el bundle adentro", "sigue en el almacén y se entrega"),
      fila("4 · Expiración", "lifetime de 15 s, C apagado 30 s", "Deleted; C no recibe nada")],
      { x: 0.6, y: 2.75, w: 12.1, colW: [2.7, 3.8, 4.2, 1.4], rowH: 0.44, fontSize: 14, color: DARK, border: { type: "solid", color: "D5DCE6", pt: 0.75 }, valign: "middle", margin: [0.03, 0.1, 0.03, 0.1], fill: { color: WHITE } });
    txt(s, "Evidencia: log de nodo-b en el caso 2 (extracto)", { x: 0.6, y: 5.12, w: 8, h: 0.32, fontSize: 14, bold: true, color: NAVY });
    code(s, "14:17:29.633 ERROR Failed to send data to 10.10.2.30:4556: Timeout connecting\n14:17:41.898 INFO  Sending bundle ... failed after 3.0013s\n14:17:46.898 INFO  Sending bundle ... failed after 3.00s\n14:17:48.938 INFO  Sending bundle succeeded: ...847981046630-0 tcp in 41.6ms", 0.6, 5.5, 12.1, 1.3, 12);
  }

  // ===== 15. Seguridad =====
  pres.addSection({ title: "Cierre" });
  {
    const s = slide("CONTENIDO", "Seguridad: hoy viaja en texto claro", "Cierre",
      "03:00 — En la configuración del prototipo no hay cifrado: sin TLS entre nodos y sin BPSec en el bundle. Cualquiera que capture el tráfico ve quién manda, a quién y el mensaje tal cual: Caso 1: hola desde nodo-a. Riesgos: escucha, suplantación de Node ID (no está autenticado), denegación de servicio por llenado del almacén y robo físico del relevo, que guarda los bundles sin cifrar. Hardening aplicado: API publicada en el host sólo en 127.0.0.1, sin NET_ADMIN, sin descubrimiento automático, imagen mínima y versión fijada. Cada riesgo con su solución: contra la escucha, TLS; contra la suplantación, certificados atados al Node ID; contra el llenado del almacén, cuotas y lifetime corto; contra el robo, disco cifrado. No hay claves ni credenciales en los archivos del prototipo; si se activara TLS, la clave privada iría en un archivo con permisos 0600 montado como secreto, nunca dentro de la imagen. En DTN las claves hay que pre-distribuirlas, porque no se pueden negociar en línea con el destino. Cerrar con mantenimiento: respaldo de la configuración (es declarativa) y del almacén /data con el daemon detenido; actualizar es cambiar DTN7_VERSION y reconstruir.");
    card(s, 0.6, 1.5, 4.4, 5.25, NAVY, { noShadow: true });
    badge(s, 0.85, 1.75, 0.75, "FaLockOpen", RED);
    txt(s, "Evidencia", { x: 1.8, y: 1.85, w: 3.1, h: 0.55, fontSize: 20, bold: true, color: WHITE, valign: "middle" });
    const resalta = (x0, y0, k, desde, hasta, fila) => s.addShape(pres.shapes.RECTANGLE, { x: x0 + desde * k, y: y0 + fila * 19 * k, w: (hasta - desde) * k, h: 19 * k,
      fill: { color: ORANGE, transparency: 72 }, line: { color: ORANGE, width: 1 }, objectName: nm("resaltado") });
    txt(s, "Captura en hexadecimal:", { x: 0.85, y: 3.0, w: 3.95, h: 0.3, fontSize: 14, color: LIGHT });
    captura(s, "ws_hex_bytes.png", 0.8, 3.4, 4.0, "Wireshark: bytes del mensaje en hexadecimal");
    resalta(0.8, 3.4, 4.0 / 480, 413, 477, 0);
    resalta(0.8, 3.4, 4.0 / 480, 4, 446, 1);
    txt(s, "Los mismos bytes en ASCII:", { x: 0.85, y: 4.4, w: 3.95, h: 0.3, fontSize: 14, color: LIGHT });
    captura(s, "ws_hex_ascii.png", 1.2, 4.8, 3.2, "Wireshark: se lee hola desde nodo-a");
    resalta(1.2, 4.8, 3.2 / 212, 145, 172, 0);
    resalta(1.2, 4.8, 3.2 / 212, 4, 161, 1);
    const col = (x, title, ic, fill, items) => {
      badge(s, x, 1.55, 0.7, ic, fill);
      txt(s, title, { x: x + 0.85, y: 1.6, w: 2.9, h: 0.6, fontSize: 18, bold: true, color: NAVY, valign: "middle" });
      items.forEach(([h, d], i) => {
        const y = 2.45 + i * 1.08;
        card(s, x, y, 3.65, 0.95, LIGHT, { noShadow: true });
        txt(s, h, { x: x + 0.15, y: y + 0.12, w: 3.35, h: 0.32, fontSize: 16, bold: true, color: NAVY });
        txt(s, d, { x: x + 0.15, y: y + 0.5, w: 3.35, h: 0.33, fontSize: 13 });
      });
    };
    // cada fila: problema a la izquierda, su solución a la derecha
    col(5.25, "Problema", "FaExclamationTriangle", RED, [["Escucha", "texto claro en enlaces inalámbricos"], ["Suplantación", "el Node ID no está autenticado"], ["Llenado del almacén", "inundación de bundles con epidemic"], ["Robo del relevo", "sled guarda sin cifrar en disco"]]);
    col(9.05, "Solución", "FaShieldAlt", TEAL, [["Cifrar los enlaces", "TLS en TCPCL"], ["Autenticar los nodos", "certificados atados al Node ID"], ["Poner límites", "cuotas y lifetime corto"], ["Cifrar los datos", "disco cifrado"]]);
  }

  // ===== 16. Dificultades =====
  {
    const s = slide("CONTENIDO", "Dificultad: contenedores que quedaban abiertos", "Cierre",
      "01:00 — Nuestra dificultad: las pruebas dejaban los contenedores abiertos y nos quedábamos sin RAM sin darnos cuenta. Lo resolvimos en el script de la demo: al terminar, o si se corta con Ctrl+C, apaga y borra los contenedores, y los nodos ya no vuelven solos al reiniciar la computadora. La lección: una prueba termina recién cuando el entorno queda limpio.");
    card(s, 0.6, 1.55, 5.9, 3.7, LIGHT, { noShadow: true });
    badge(s, 0.95, 1.9, 0.85, "FaExclamationTriangle", RED);
    txt(s, "Problema", { x: 2.05, y: 2.05, w: 4.2, h: 0.55, fontSize: 24, bold: true, color: NAVY, valign: "middle" });
    txt(s, bullets(["Las pruebas dejaban los contenedores abiertos", "Seguían ocupando memoria", "Nos quedábamos sin RAM sin darnos cuenta"]), { x: 0.95, y: 3.05, w: 5.3, h: 2.0, fontSize: 18 });
    card(s, 6.8, 1.55, 5.9, 3.7, NAVY, { noShadow: true });
    badge(s, 7.15, 1.9, 0.85, "FaCheck", TEAL);
    txt(s, "Solución", { x: 8.25, y: 2.05, w: 4.2, h: 0.55, fontSize: 24, bold: true, color: WHITE, valign: "middle" });
    txt(s, bullets(["El script apaga y borra todo al terminar", "También si se corta con Ctrl+C", "Los nodos no vuelven solos al reiniciar la PC"]), { x: 7.15, y: 3.05, w: 5.3, h: 2.0, fontSize: 18, color: WHITE });
    badge(s, 0.6, 5.75, 0.65, "FaLightbulb", ORANGE);
    txt(s, [{ text: "Lección: ", options: { bold: true, color: ORANGE } }, { text: "una prueba termina recién cuando el entorno queda limpio." }], { x: 1.45, y: 5.75, w: 11.2, h: 0.65, fontSize: 18, valign: "middle" });
  }

  // ===== 17. Conclusiones =====
  {
    const s = slide("OSCURO", "Conclusiones y trabajo futuro", "Cierre",
      "01:30 — Los tres objetivos se cumplieron y cada uno tiene evidencia (capturas y logs). Limitaciones: reloj compartido entre contenedores, enlaces virtuales sin pérdidas, sin TLS ni BPSec y sin CRC en el bloque primario. Trabajo futuro: probar en redes reales; usar Raspberry Pi con sensores o placas embebidas que envíen datos; y usar TLS o cifrar los datos en cada nodo. Ejemplo de aplicación, como propuesta: un campo sin señal con sensores en los lotes; la camioneta lleva una Raspberry Pi, junta los datos al pasar y los entrega en la casa, donde hay Internet. DTN no reemplaza a TCP/IP, lo complementa donde no hay camino extremo a extremo.");
    const obj = ["Entrega A→C con camino y tras 22 s sin contacto", "Persistencia ante reinicio y descarte por lifetime", "Tráfico TCPCL explicado campo por campo"];
    txt(s, "Objetivos cumplidos", { x: 0.6, y: 1.5, w: 6, h: 0.45, fontSize: 20, bold: true, color: GOLD });
    obj.forEach((o, i) => {
      const y = 2.1 + i * 0.85;
      badge(s, 0.6, y, 0.6, "FaCheck", TEAL);
      txt(s, o, { x: 1.4, y, w: 5.2, h: 0.6, fontSize: 16, color: WHITE, valign: "middle" });
    });
    card(s, 0.6, 4.75, 5.95, 2.0, NAVY, { noShadow: true });
    txt(s, [{ text: "Aplicabilidad (propuesta): ", options: { bold: true, color: ORANGE } }, { text: "un campo sin señal con sensores en los lotes. La camioneta lleva una Raspberry Pi, junta los datos al pasar y los entrega en la casa, donde hay Internet.", options: { color: WHITE, breakLine: true } },
      { text: "DTN complementa a TCP/IP: ", options: { bold: true, color: ORANGE } }, { text: "aporta valor donde no hay camino extremo a extremo.", options: { color: WHITE } }],
      { x: 0.85, y: 4.85, w: 5.5, h: 1.8, fontSize: 15, valign: "middle", paraSpaceAfter: 8 });
    txt(s, "Limitaciones", { x: 7.0, y: 1.5, w: 5.7, h: 0.45, fontSize: 20, bold: true, color: GOLD });
    txt(s, bullets(["Reloj compartido entre contenedores", "Enlaces virtuales sin pérdida ni latencia", "Sin TLS, BPSec ni CRC en el bloque primario"]), { x: 7.0, y: 2.02, w: 5.7, h: 1.55, fontSize: 14, color: WHITE });
    txt(s, "Trabajo futuro", { x: 7.0, y: 3.65, w: 5.7, h: 0.45, fontSize: 20, bold: true, color: GOLD });
    const fut = [["FaWifi", "Probar en redes reales"], ["FaRocket", "Raspberry Pi con sensores o placas embebidas que envíen datos"], ["FaShieldAlt", "Usar TLS o cifrar los datos en cada nodo"]];
    fut.forEach(([ic, t], i) => {
      const y = 4.25 + i * 0.85;
      badge(s, 7.0, y, 0.6, ic, ORANGE);
      txt(s, t, { x: 7.8, y, w: 4.9, h: 0.6, fontSize: 16, color: WHITE, valign: "middle" });
    });
  }

  // ===== 18. Bibliografía =====
  {
    const s = slide("CONTENIDO", "Bibliografía y recursos", "Cierre",
      "Mostrar las referencias principales. Invitar a escanear el QR (o entrar a github.com/santiagofr1/laboratorio-de-redes-dtn): lleva al repositorio con el informe completo, el Dockerfile, el docker-compose.yml, los scripts y las capturas, para que cualquiera pueda reproducir el prototipo (no hay credenciales en ningún archivo).");
    txt(s, "Estándares", { x: 0.6, y: 1.5, w: 5.5, h: 0.4, fontSize: 18, bold: true, color: NAVY });
    txt(s, bullets(["RFC 4838 – Arquitectura DTN (2007)", "RFC 9171 – Bundle Protocol v7 (2022)", "RFC 9172 / 9173 – BPSec", "RFC 9174 – TCPCLv4", "RFC 5326 – LTP · RFC 6693 – PRoPHET"]), { x: 0.6, y: 1.95, w: 5.6, h: 2.3, fontSize: 14 });
    txt(s, "Artículos y trabajos", { x: 0.6, y: 4.0, w: 5.5, h: 0.4, fontSize: 18, bold: true, color: NAVY });
    txt(s, bullets(["Fall, K. (2003). A DTN Architecture for Challenged Internets. SIGCOMM", "Vahdat & Becker (2000). Epidemic Routing", "Spyropoulos et al. (2005). Spray and Wait", "Báez Suárez, A. (2024). Estudio y simulación de Redes Tolerantes a Retardo en entorno urbano y rural. TFG"]), { x: 0.6, y: 4.45, w: 5.6, h: 2.3, fontSize: 13 });
    txt(s, "Software y documentación", { x: 6.5, y: 1.5, w: 6.2, h: 0.4, fontSize: 18, bold: true, color: NAVY });
    txt(s, bullets(["dtn7-rs: github.com/dtn7/dtn7-rs", "ION: github.com/nasa-jpl/ION-DTN", "µD3TN: gitlab.com/d3tn/ud3tn", "HDTN: github.com/nasa/HDTN", "Wireshark: disectores tcpcl y bpv7"]), { x: 6.5, y: 1.95, w: 6.2, h: 2.3, fontSize: 14 });
    card(s, 6.5, 4.4, 6.2, 2.35, NAVY, { noShadow: true });
    // QR del repositorio
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 6.7, y: 4.6, w: 1.95, h: 1.95, rectRadius: 0.08, fill: { color: WHITE }, line: { color: WHITE, width: 0 }, objectName: "fondo-qr" });
    const qr = await QRCode.toDataURL(REPO, { margin: 1, width: 600, color: { dark: "#0B1426", light: "#FFFFFF" } });
    s.addImage({ data: qr.replace(/^data:/, ""), x: 6.8, y: 4.7, w: 1.75, h: 1.75, altText: "QR del repositorio", objectName: "qr-repositorio" });
    txt(s, "Material entregado", { x: 8.85, y: 4.55, w: 3.7, h: 0.45, fontSize: 17, bold: true, color: GOLD, valign: "middle" });
    txt(s, bullets(["Informe completo (PDF y Word)", "Dockerfile, docker-compose.yml y scripts", "Capturas .pcap y logs"]), { x: 8.85, y: 5.0, w: 3.7, h: 0.85, fontSize: 13, color: WHITE });
    txt(s, [{ text: "Repositorio (sin credenciales)", options: { bold: true, color: GOLD, breakLine: true } }, { text: REPO_CORTO, options: { color: WHITE, fontSize: 10.5, hyperlink: { url: REPO }, breakLine: true } }, { text: "Enlace al informe (PDF)", options: { color: WHITE, fontSize: 11, underline: { style: "sng" }, hyperlink: { url: REPO + "/blob/main/informe/informe.pdf" } } }], { x: 8.85, y: 5.9, w: 3.75, h: 0.8, fontSize: 12 });
  }

  // ===== 19. Preguntas =====
  {
    const s = pres.addSlide({ masterName: "PORTADA", sectionTitle: "Cierre" });
    s.addText("¿Preguntas?", { placeholder: "title" });
    s.addText("Gracias", { placeholder: "body" });
    badge(s, 10.6, 2.6, 1.9, "FaQuestion", ORANGE);
    txt(s, [{ text: "Santiago Frances y Felipe Arbinzetti", options: { bold: true, color: WHITE, breakLine: true } },
      { text: "Repositorio: ", options: { bold: true, color: GOLD } }, { text: REPO_CORTO, options: { color: LIGHT, hyperlink: { url: REPO } } }],
      { x: 0.8, y: 5.6, w: 8, h: 0.9, fontSize: 15, paraSpaceAfter: 2 });
    s.addNotes("Cierre fuera de los 40 minutos. Tener a mano la demo por si piden repetir algún caso.");
  }

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("ok", OUT);
}
build().catch((e) => { console.error(e); process.exit(1); });
