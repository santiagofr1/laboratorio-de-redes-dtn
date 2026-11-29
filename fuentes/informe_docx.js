// Convierte informe/informe.md a informe.docx (docx-js). Uso: node informe_docx.js in.md out.docx
const fs = require("fs");
const d = require("docx");
const { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType,
  ShadingType, BorderStyle, AlignmentType, LevelFormat, TableOfContents, PageBreak, Footer, Header,
  PageNumber, ExternalHyperlink } = d;

const [IN, OUT] = process.argv.slice(2);
let md = fs.readFileSync(IN, "utf8");
md = md.replace(/^---\n[\s\S]*?\n---\n/, ""); // front matter

const NAVY = "1B2A4A", ORANGE = "C8661A", GREY = "5A6B85", CODEBG = "F1F4F8", HEADBG = "1B2A4A";
const FONT = "Calibri", HFONT = "Arial", MONO = "Courier New";
const PAGE_W = 11906, MARGIN = 1247; // A4, márgenes ~2,2 cm
const CONTENT_W = PAGE_W - 2 * MARGIN;

// ---------- inline ----------
function inline(text, base = {}) {
  const runs = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*|https?:\/\/[^\s)|]+)/g;
  let last = 0, m;
  const push = (t, o = {}) => { if (t) runs.push(new TextRun({ text: t, font: FONT, ...base, ...o })); };
  while ((m = re.exec(text))) {
    push(text.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith("**")) {
      // permite `code` dentro de negrita
      inline(tok.slice(2, -2), { ...base, bold: true }).forEach((r) => runs.push(r));
    } else if (tok.startsWith("`")) push(tok.slice(1, -1), { font: MONO, size: (base.size || 22) - 2, color: base.color || "8A3B12" });
    else if (tok.startsWith("http")) runs.push(new ExternalHyperlink({ link: tok, children: [new TextRun({ text: tok, font: FONT, style: "Hyperlink", ...base })] }));
    else push(tok.slice(1, -1), { italics: true });
    last = m.index + tok.length;
  }
  push(text.slice(last));
  return runs;
}

// ---------- bloques ----------
const children = [];
const border = { style: BorderStyle.SINGLE, size: 4, color: "C9D2DE" };
const borders = { top: border, bottom: border, left: border, right: border };

function table(rows) {
  const cells = rows.map((r) => r.replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
  const header = cells[0], body = cells.slice(2);
  const n = header.length;
  // anchos proporcionales a la longitud del contenido
  const lens = header.map((_, i) => Math.max(...cells.filter((_, k) => k !== 1).map((r) => Math.min((r[i] || "").length, 60)), 4));
  const tot = lens.reduce((a, b) => a + b, 0);
  let widths = lens.map((l) => Math.max(1350, Math.round((CONTENT_W * l) / tot)));
  const diff = CONTENT_W - widths.reduce((a, b) => a + b, 0);
  widths[widths.indexOf(Math.max(...widths))] += diff;
  const mk = (txt, i, hdr, zebra) => new TableCell({
    borders, width: { size: widths[i], type: WidthType.DXA },
    shading: { fill: hdr ? HEADBG : zebra ? "F6F8FB" : "FFFFFF", type: ShadingType.CLEAR, color: "auto" },
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    children: [new Paragraph({ spacing: { before: 0, after: 0 }, children: inline(txt, hdr ? { bold: true, color: "FFFFFF", size: 19 } : { size: 19 }) })],
  });
  children.push(new Table({
    width: { size: CONTENT_W, type: WidthType.DXA }, columnWidths: widths,
    rows: [new TableRow({ tableHeader: true, children: header.map((h, i) => mk(h, i, true)) }),
      ...body.map((r, ri) => new TableRow({ children: Array.from({ length: n }, (_, i) => mk(r[i] || "", i, false, ri % 2 === 1)) }))],
  }));
  children.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
}

function codeBlock(lines) {
  lines.forEach((l, i) => children.push(new Paragraph({
    shading: { fill: CODEBG, type: ShadingType.CLEAR, color: "auto" },
    spacing: { before: i === 0 ? 120 : 0, after: i === lines.length - 1 ? 160 : 0, line: 240 },
    indent: { left: 120, right: 120 },
    border: i === 0 ? { top: { style: BorderStyle.SINGLE, size: 4, color: "C9D2DE", space: 4 } } : i === lines.length - 1 ? { bottom: { style: BorderStyle.SINGLE, size: 4, color: "C9D2DE", space: 4 } } : undefined,
    children: [new TextRun({ text: l.length ? l : " ", font: MONO, size: 16 })],
  })));
}

// ---------- portada ----------
const meta = (k) => { const m = md.match(new RegExp("\\*\\*" + k + ":\\*\\*\\s*(.*)")); return m ? m[1].trim() : ""; };
children.push(new Paragraph({ spacing: { before: 2600, after: 200 }, children: [new TextRun({ text: "LABORATORIO DE REDES", font: HFONT, size: 24, bold: true, color: ORANGE })] }));
children.push(new Paragraph({ spacing: { after: 240 }, children: [new TextRun({ text: "Redes Tolerantes a Demoras y Disrupciones (DTN)", font: HFONT, size: 56, bold: true, color: NAVY })] }));
children.push(new Paragraph({ spacing: { after: 1400 }, border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: ORANGE, space: 12 } },
  children: [new TextRun({ text: "Bundle Protocol v7 con dtn7-rs: prototipo store-and-forward sobre TCPCLv4", font: FONT, size: 28, color: GREY })] }));
[["Integrantes", meta("Integrantes")], ["Materia", meta("Materia")], ["Fecha", meta("Fecha")]].forEach(([k, v]) =>
  children.push(new Paragraph({ spacing: { after: 100 }, children: [new TextRun({ text: k + ": ", font: FONT, size: 24, bold: true, color: NAVY }), new TextRun({ text: v, font: FONT, size: 24 })] })));
children.push(new Paragraph({ children: [new PageBreak()] }));
children.push(new Paragraph({ spacing: { after: 200 }, children: [new TextRun({ text: "Índice", font: HFONT, size: 32, bold: true, color: NAVY })] }));
children.push(new TableOfContents("Índice", { hyperlink: true, headingStyleRange: "1-2" }));
children.push(new Paragraph({ children: [new PageBreak()] }));

// ---------- cuerpo ----------
const lines = md.split("\n");
let i = 0, skippedTitle = false;
// saltar bloque de metadatos (título h1 + líneas **Materia** etc. hasta el primer ---)
while (i < lines.length && !lines[i].startsWith("## ")) i++;
let firstH2 = true, numInst = 0, lastNum = false;
while (i < lines.length) {
  const l = lines[i];
  if (l.trim() && !/^\s*\d+\.\s/.test(l)) lastNum = false;
  if (l.startsWith("```")) {
    const buf = []; i++;
    while (i < lines.length && !lines[i].startsWith("```")) buf.push(lines[i++]);
    i++; codeBlock(buf); continue;
  }
  if (l.startsWith("|")) {
    const buf = [];
    while (i < lines.length && lines[i].startsWith("|")) buf.push(lines[i++]);
    table(buf); continue;
  }
  const h = l.match(/^(#{2,4})\s+(.*)/);
  if (h) {
    const lvl = h[1].length;
    if (lvl === 2 && !firstH2) children.push(new Paragraph({ children: [new PageBreak()] }));
    firstH2 = false;
    children.push(new Paragraph({ heading: [null, null, HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3][lvl], children: inline(h[2]) }));
    i++; continue;
  }
  if (/^---\s*$/.test(l) || !l.trim()) { i++; continue; }
  const b = l.match(/^(\s*)[-*]\s+(.*)/);
  if (b) { children.push(new Paragraph({ numbering: { reference: "vinetas", level: b[1].length >= 2 ? 1 : 0 }, spacing: { after: 60 }, children: inline(b[2]) })); i++; continue; }
  const n = l.match(/^(\s*)\d+\.\s+(.*)/);
  if (n) { if (!lastNum) numInst++; lastNum = true; children.push(new Paragraph({ numbering: { reference: "numeros", level: 0, instance: numInst }, spacing: { after: 60 }, children: inline(n[2]) })); i++; continue; }
  if (l.startsWith(">")) { children.push(new Paragraph({ indent: { left: 360 }, children: inline(l.replace(/^>\s?/, ""), { italics: true, color: GREY }) })); i++; continue; }
  // párrafo (une líneas consecutivas)
  const buf = [l];
  i++;
  while (i < lines.length && lines[i].trim() && !/^(#|```|\||\s*[-*]\s|\s*\d+\.\s|>|---)/.test(lines[i])) buf.push(lines[i++]);
  children.push(new Paragraph({ spacing: { after: 140, line: 276 }, alignment: AlignmentType.JUSTIFIED, children: inline(buf.join(" ")) }));
}


const doc = new Document({
  creator: "Laboratorio de Redes", title: "Redes Tolerantes a Demoras y Disrupciones (DTN)",
  features: { updateFields: true },
  styles: {
    default: { document: { run: { font: FONT, size: 22 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: HFONT, size: 34, bold: true, color: NAVY }, paragraph: { spacing: { before: 240, after: 200 }, keepNext: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: HFONT, size: 26, bold: true, color: NAVY }, paragraph: { spacing: { before: 280, after: 120 }, keepNext: true, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: HFONT, size: 23, bold: true, color: ORANGE }, paragraph: { spacing: { before: 200, after: 100 }, keepNext: true, outlineLevel: 2 } },
    ],
  },
  numbering: { config: [
    { reference: "vinetas", levels: [
      { level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } },
      { level: 1, format: LevelFormat.BULLET, text: "◦", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1000, hanging: 270 } } } }] },
    { reference: "numeros", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 300 } } } }] },
  ] },
  sections: [{
    properties: { page: { size: { width: PAGE_W, height: 16838 }, margin: { top: 1300, bottom: 1300, left: MARGIN, right: MARGIN } }, titlePage: true },
    headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "DTN · Laboratorio de Redes", font: FONT, size: 16, color: GREY })] })] }) },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 18, color: GREY })] })] }) },
    children,
  }],
});
Packer.toBuffer(doc).then((b) => { fs.writeFileSync(OUT, b); console.log("ok", OUT); });
