#!/usr/bin/env bash
# Decodifica las capturas .pcap con tshark (dentro de la imagen del nodo, que ya lo trae)
# y genera, para cada una, un resumen (una línea por trama) y un detalle TCPCLv4/BPv7.
# Uso: ./scripts/analizar_capturas.sh [carpeta]
#   Por defecto: capturas/local (lo que generó la última demo).
#   Con "capturas" se decodifican las del repositorio (reescribe sus .txt).
set -euo pipefail
cd "$(dirname "$0")/.."
DIR="${1:-capturas/local}"
shopt -s nullglob
pcaps=("$DIR"/*.pcap)
if (( ${#pcaps[@]} == 0 )); then
  echo "No hay capturas en $DIR. Corré antes: ./scripts/demo.sh" >&2; exit 1
fi
T=(docker run --rm --entrypoint tshark -v "$(realpath "$DIR"):/c:ro" dtn7-node:0.21.0)
for pcap in "${pcaps[@]}"; do
  base=$(basename "$pcap" .pcap)
  echo "-> $base"
  "${T[@]}" -r "/c/$base.pcap" -d tcp.port==4556,tcpcl              > "$DIR/$base.resumen.txt" 2>/dev/null
  "${T[@]}" -r "/c/$base.pcap" -d tcp.port==4556,tcpcl -V -O tcpcl,bpv7 > "$DIR/$base.detalle.txt" 2>/dev/null
  "${T[@]}" -r "/c/$base.pcap" -d tcp.port==4556,tcpcl -Y bpv7 -x     > "$DIR/$base.hex.txt" 2>/dev/null
done
echo "Listo. Archivos en $DIR/"
