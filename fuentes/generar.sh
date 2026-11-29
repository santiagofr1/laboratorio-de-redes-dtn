#!/usr/bin/env bash
# Regenera presentacion.pptx/.pdf e informe.docx/.pdf a partir de las fuentes.
# Requisitos: Node 18+, LibreOffice (soffice) con python3-uno.  Primera vez: npm install (en esta carpeta).
set -euo pipefail
cd "$(dirname "$0")"; RAIZ=..
node deck.js "$RAIZ/presentacion/presentacion.pptx"
(cd "$RAIZ/presentacion" && soffice --headless --convert-to pdf presentacion.pptx >/dev/null)
node informe_docx.js "$RAIZ/informe/informe.md" /tmp/informe_base.docx
python3 actualizar_indice.py /tmp/informe_base.docx "$RAIZ/informe/informe.docx" "$RAIZ/informe/informe.pdf"
echo "Listo."
