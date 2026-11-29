#!/usr/bin/env bash
# Guion de demostración del prototipo DTN (dtn7-rs, BPv7 sobre TCPCLv4).
# Uso: ./scripts/demo.sh
# Sin argumentos hace todo: levanta los nodos, corre los casos 1 a 4, decodifica las
# capturas y al terminar (o si se corta con Ctrl+C) apaga y borra todo lo que levantó.
# Opcional, para mostrar un solo caso: ./scripts/demo.sh 2  (también limpia al terminar)
# Las capturas y logs nuevos van a capturas/local/ (no pisan los del repositorio).
set -euo pipefail
cd "$(dirname "$0")/.."

CASO="${1:-todo}"
case "$CASO" in
  1|2|3|4|todo) ;;
  *) echo "uso: $0 [1|2|3|4]   (sin argumentos corre todo)"; exit 1 ;;
esac

C_ON=$'\e[1;36m'; C_OFF=$'\e[0m'
paso() { echo; echo "${C_ON}==> $*${C_OFF}"; }
esperar() { echo "   (esperando ${1}s)"; sleep "$1"; }

captura_inicio() { # $1 = nombre de archivo
  docker exec -d dtn-b tcpdump -U -i any -s0 -w "/capturas/local/$1" tcp port 4556
  sleep 1
}
captura_fin() { docker exec dtn-b pkill -INT tcpdump || true; sleep 1; }

enviar() { # $1 = mensaje, $2 = lifetime (s). Deja ID y ENVIADO para el resumen.
  local salida
  MENSAJE="$1"
  salida=$(echo "$1" | docker exec -i dtn-a dtnsend -s dtn://nodo-a/incoming \
    -r dtn://nodo-c/incoming -l "${2:-3600}")
  echo "$salida"
  ID=$(sed -n 's/^Bundle-Id: //p' <<<"$salida")
  ENVIADO=$(sed -n 's/^Time: //p' <<<"$salida")
}
recibir() { # Deja en RECIBIDO lo que llegó a nodo-c
  RECIBIDO=$(docker exec dtn-c dtnrecv -e incoming 2>/dev/null || true)
  if [[ -n "$RECIBIDO" ]]; then echo "$RECIBIDO"; else echo "   (no hay bundles para nodo-c)"; fi
}

# ---------- datos para el resumen final ----------
RESUMEN=()
anotar() { RESUMEN+=("$1"); }
titulo() { # $1 = nombre del caso, $2 = 0 si pasó
  local r="OK"; (( $2 == 0 )) || r="FALLÓ"
  anotar ""; anotar "$1  ->  $r"
}
estado_en_b() { # estado del último bundle enviado, según el almacén de nodo-b
  local e
  e=$(docker exec dtn-b dtnquery store | sed -n "s|.*\"$ID {\(.*\)}.*|\1|p")
  echo "${e:-no está}"
}
tamano_en_b() { # bytes del último bundle enviado, tal como lo guardó nodo-b
  local t=${ID%-*}; t=${t##*-}
  docker exec dtn-b dtnquery bundles -v | sed -n "s|.* $t \([0-9]*\)\".*|\1|p"
}
leer_captura() { # $1 = archivo, resto = argumentos de tshark
  local f="$1"; shift
  docker run --rm --entrypoint tshark -v "$PWD/capturas/local:/c:ro" dtn7-node:0.21.0 \
    -r "/c/$f" -d tcp.port==4556,tcpcl "$@" 2>/dev/null || true
}
demora() { # segundos entre el envío y la llegada del bundle a nodo-c, según la captura
  local fin
  fin=$(leer_captura "$1" -Y 'bpv7 && ip.dst==10.10.2.30' -T fields -e frame.time_epoch | tail -1)
  [[ -n "$fin" ]] || return 0
  LC_ALL=C awk -v a="$(date -d "$ENVIADO" +%s.%N)" -v b="$fin" \
    'BEGIN { d = b - a; if (d < 1) printf "%.0f ms", d * 1000; else printf "%.1f s", d }'
}
mostrar_resumen() {
  (( ${#RESUMEN[@]} )) || return 0
  paso "RESUMEN"
  printf '%s\n' "${RESUMEN[@]}" | tee capturas/local/resumen.txt
  echo; echo "Detalle, capturas (.pcap) y logs en: $PWD/capturas/local/"
}

apagar_c()   { docker stop -t 2 dtn-c >/dev/null; echo "   nodo-c APAGADO (fuera de alcance)"; }
encender_c() { docker start dtn-c >/dev/null; echo "   nodo-c ENCENDIDO (vuelve el contacto)"; }
almacen_b() { docker exec dtn-b dtnquery bundles -v; docker exec dtn-b dtnquery store; }

caso1() {
  paso "CASO 1 - Entrega extremo a extremo con el camino A-B-C disponible"
  captura_inicio 01_entrega_directa.pcap
  enviar "Caso 1: hola desde nodo-a"
  esperar 3
  paso "nodo-c recibe:"; recibir
  captura_fin
  local ok=1; [[ "$RECIBIDO" == "$MENSAJE" ]] && ok=0
  titulo "CASO 1 - Entrega directa" "$ok"
  anotar "  nodo-c recibió: ${RECIBIDO:-nada}"
  anotar "  Bundle de $(tamano_en_b) bytes para $(( $(printf '%s\n' "$MENSAJE" | wc -c) )) de mensaje"
  anotar "  Tardó de A a C: $(demora 01_entrega_directa.pcap)"
}

caso2() {
  paso "CASO 2 - Disrupción: nodo-c queda fuera de alcance (store-and-forward)"
  captura_inicio 02_disrupcion_store_forward.pcap
  apagar_c
  enviar "Caso 2: enviado mientras nodo-c estaba fuera de alcance"
  esperar 20
  paso "El bundle queda almacenado en nodo-b (ForwardPending):"; almacen_b
  local antes; antes=$(estado_en_b)
  paso "Vuelve el contacto B-C"
  encender_c
  esperar 12
  paso "nodo-c recibe:"; recibir
  captura_fin
  local ok=1 intentos
  [[ "$antes" == ForwardPending && "$RECIBIDO" == "$MENSAJE" ]] && ok=0
  # se cuentan en el log de nodo-b: sin respuesta ARP no llega a salir ningún SYN a la red
  intentos=$(docker logs dtn-b 2>&1 | grep -F "$ID" | grep -c 'failed after' || true)
  titulo "CASO 2 - Guardar y reenviar (C apagado)" "$ok"
  anotar "  Con C apagado, en nodo-b: $antes"
  anotar "  Intentos fallidos de B para enviarlo a C: $intentos"
  anotar "  nodo-c lo recibió: $([[ -n "$RECIBIDO" ]] && echo "sí, $(demora 02_disrupcion_store_forward.pcap) después del envío" || echo no)"
}

caso3() {
  paso "CASO 3 - Persistencia: nodo-b se reinicia con un bundle almacenado"
  apagar_c
  enviar "Caso 3: sobreviví al reinicio de nodo-b"
  esperar 4
  paso "Almacén de nodo-b antes del reinicio:"; almacen_b
  local antes despues; antes=$(estado_en_b)
  docker restart dtn-b >/dev/null; esperar 5
  paso "Almacén de nodo-b después del reinicio (backend sled en disco):"; almacen_b
  despues=$(estado_en_b)
  encender_c
  esperar 12
  paso "nodo-c recibe:"; recibir
  local ok=1
  [[ "$antes" == ForwardPending && "$despues" == ForwardPending && "$RECIBIDO" == "$MENSAJE" ]] && ok=0
  titulo "CASO 3 - Persistencia (se reinicia B)" "$ok"
  anotar "  En nodo-b antes del reinicio:   $antes"
  anotar "  En nodo-b después del reinicio: $despues"
  anotar "  nodo-c recibió: ${RECIBIDO:-nada}"
}

caso4() {
  paso "CASO 4 - Expiración: bundle con lifetime de 15 s y enlace caído 30 s"
  apagar_c
  enviar "Caso 4: este mensaje debería expirar" 15
  esperar 4
  paso "Almacén de nodo-b (bundle presente):"; almacen_b
  local antes despues; antes=$(estado_en_b)
  esperar 26
  paso "Almacén de nodo-b tras vencer el lifetime (lo eliminó el janitor):"; almacen_b
  despues=$(estado_en_b)
  encender_c
  esperar 10
  paso "nodo-c recibe:"; recibir
  local ok=1
  [[ "$antes" == ForwardPending && "$despues" == Deleted && -z "$RECIBIDO" ]] && ok=0
  titulo "CASO 4 - Expiración (vida de 15 s)" "$ok"
  anotar "  En nodo-b antes de vencer: $antes"
  anotar "  En nodo-b ya vencido:      $despues"
  anotar "  nodo-c recibió: ${RECIBIDO:-nada (correcto)}"
}

apagar_todo() {
  # setsid: otro Ctrl+C no corta la limpieza a la mitad. -t 1: no esperar 10 s por nodo.
  setsid -w docker compose down -v --remove-orphans -t 1
  echo "Nodos apagados y eliminados: no queda ningún contenedor del prototipo en memoria."
}
guardar_logs() {
  local n
  for n in a b c; do
    if docker inspect "dtn-$n" >/dev/null 2>&1; then
      docker logs "dtn-$n" > "capturas/local/log_nodo-$n.txt" 2>&1
    fi
  done
}
levantar() {
  if ! docker image inspect dtn7-node:0.21.0 >/dev/null 2>&1; then
    paso "Falta la imagen: se construye ahora (unos 5 minutos, necesita Internet)"
    docker build -t dtn7-node:0.21.0 .
  fi
  docker compose up -d
  local i
  for i in {1..20}; do
    if docker exec dtn-b dtnquery peers >/dev/null 2>&1; then sleep 2; return 0; fi
    sleep 1
  done
  echo "nodo-b no responde. Revisá: docker logs dtn-b" >&2; exit 1
}
# Corre siempre al salir: también si algo falla o se corta con Ctrl+C.
al_salir() {
  local estado=$?
  set +e
  trap - EXIT
  trap '' INT TERM HUP
  docker exec dtn-b pkill -INT tcpdump >/dev/null 2>&1
  sleep 1
  guardar_logs
  paso "Apagando y limpiando el prototipo"; apagar_todo
  mostrar_resumen
  exit "$estado"
}

mkdir -p capturas/local
trap al_salir EXIT
trap 'exit 130' INT TERM HUP
levantar

case "$CASO" in
  1) caso1 ;; 2) caso2 ;; 3) caso3 ;; 4) caso4 ;;
  todo)
    rm -f capturas/local/*.pcap capturas/local/*.txt
    caso1; caso2; caso3; caso4
    paso "Decodificando las capturas"; bash scripts/analizar_capturas.sh ;;
esac
