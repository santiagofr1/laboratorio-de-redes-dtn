---
title: "Redes Tolerantes a Demoras y Disrupciones (DTN)"
subtitle: "Bundle Protocol v7 con dtn7-rs: prototipo store-and-forward sobre TCPCLv4"
materia: "Laboratorio de Redes"
integrantes: "Santiago Frances y Felipe Arbinzetti"
fecha: "Noviembre de 2026"
---

# Redes Tolerantes a Demoras y Disrupciones (DTN)

**Materia:** Laboratorio de Redes
**Integrantes:** Santiago Frances y Felipe Arbinzetti
**Fecha:** Noviembre de 2026

---

## Resumen

Las redes tradicionales basadas en TCP/IP suponen que existe un camino extremo a extremo entre emisor y receptor durante toda la comunicación, con latencias bajas y pérdidas acotadas. Esa suposición falla en escenarios como las comunicaciones espaciales, las zonas rurales sin conectividad permanente, las redes de sensores, las situaciones de emergencia o los vehículos que sólo tienen conexión de forma intermitente. Las **Redes Tolerantes a Demoras y Disrupciones** (*Delay/Disruption Tolerant Networking*, DTN) resuelven este problema con una capa superpuesta (*overlay*) llamada **Bundle Protocol** (BP). Esta capa usa el principio de **almacenamiento, transporte y reenvío** (*store-carry-and-forward*): cada nodo guarda los mensajes (*bundles*) en almacenamiento persistente hasta que surge una oportunidad de contacto con el siguiente salto.

En este trabajo se estudian la arquitectura DTN (RFC 4838), el Bundle Protocol versión 7 (RFC 9171), la capa de convergencia TCP versión 4 (TCPCLv4, RFC 9174) y el marco de seguridad BPSec (RFC 9172). Se implementó un prototipo funcional de tres nodos (A–B–C) con la implementación libre **dtn7-rs 0.21.0** en contenedores Docker. En la topología, A y C nunca comparten una red, y B actúa como nodo de relevo con almacén persistente en disco.

Se validaron cuatro casos de uso:

1. Entrega extremo a extremo con el camino disponible.
2. Entrega diferida cuando el destino está fuera de alcance (*store-and-forward*).
3. Persistencia de los bundles ante el reinicio del nodo intermedio.
4. Descarte de bundles por vencimiento de su tiempo de vida (*lifetime*).

El tráfico se capturó con `tcpdump` y se analizó con los disectores TCPCLv4 y BPv7 de Wireshark/tshark 4.x, campo por campo. El análisis de seguridad muestra que, en la configuración del prototipo, la información viaja **en texto claro**: la bandera `CAN_TLS` está en 0 y el payload se lee directamente en el volcado hexadecimal. Por eso se proponen medidas de hardening y alternativas como TLS en TCPCLv4, BPSec o túneles WireGuard.

---

## 1. Introducción y objetivos

### 1.1 Problema que resuelve la tecnología

Internet funciona muy bien cuando se cumplen algunas condiciones implícitas:

- existe un **camino extremo a extremo** continuo entre emisor y receptor;
- el **retardo de ida y vuelta (RTT)** es bajo, de milisegundos a pocos segundos;
- la **tasa de pérdida** es baja;
- los enlaces son aproximadamente **simétricos** en capacidad.

TCP, por ejemplo, necesita un *three-way handshake*, confirmaciones (ACK) y temporizadores de retransmisión dimensionados para RTTs terrestres. Si el destino está inalcanzable durante minutos u horas, la conexión se aborta y los datos se pierden, o la aplicación tiene que reintentar por su cuenta.

**¿Qué es DTN?** Es una arquitectura de red pensada para entornos donde **no existe una conexión continua extremo a extremo** y donde TCP/IP se cae o resulta ineficiente. Surge para operar en entornos hostiles, en los que fallan los supuestos de las redes convencionales. Sus características típicas son:

- **Retardos largos o variables:** desde segundos hasta días.
- **Conexiones intermitentes:** los contactos son esporádicos, programados o dependen de la situación.
- **Alta tasa de errores o asimetría:** la información viaja en un sentido sin retorno inmediato.
- **Falta de infraestructura fija:** entornos remotos o de emergencia.

Hay muchos escenarios reales en los que estas condiciones se dan. Se los llama **redes desafiadas** (*challenged networks*) y son las principales áreas de aplicación de DTN:

| Escenario | Desafío principal |
|---|---|
| Comunicaciones interplanetarias (Tierra–Marte) | RTT de 6 a 44 minutos; contactos planificados según órbitas |
| Satélites LEO / CubeSats | Ventanas de contacto de pocos minutos por pasada |
| Comunidades rurales o aisladas | Sin enlace permanente; conectividad sólo cuando pasa un vehículo (*data mule*) |
| Redes de sensores ambientales / agro | Nodos con batería que duermen la mayor parte del tiempo |
| Emergencias y catástrofes | Infraestructura destruida; redes ad-hoc efímeras |
| Redes militares / tácticas | Interferencia, movilidad, cortes deliberados |
| Vehículos y redes submarinas | Movilidad alta, acústica submarina con altísima latencia |

**Escenario concreto de referencia.** Una escuela rural ubicada a 40 km de la ciudad más cercana no tiene enlace a Internet permanente. Un colectivo escolar hace el recorrido dos veces por día y pasa por la escuela y por la municipalidad, que sí tiene conectividad. Con DTN, el colectivo lleva una pequeña computadora con Wi-Fi que actúa como **nodo de relevo**: cuando llega a la escuela recibe los bundles salientes (planillas de asistencia, mensajes, reportes) y cuando llega a la municipalidad los entrega. En sentido inverso hace lo mismo. Ninguna conexión TCP extremo a extremo funcionaría en este escenario, porque emisor y receptor **nunca están conectados al mismo tiempo**. Esta es exactamente la topología del prototipo: nodo-a = escuela, nodo-b = colectivo, nodo-c = municipalidad.

### 1.2 Alcance del trabajo

- Estudio teórico de la arquitectura DTN, el Bundle Protocol v7, las capas de convergencia y los algoritmos de ruteo DTN.
- Comparación entre implementaciones de BPv7 (dtn7-rs, ION, µD3TN, HDTN).
- Implementación de un prototipo de tres nodos en contenedores Docker en una única máquina física, con dos redes IP separadas.
- Pruebas funcionales, captura y análisis del tráfico TCPCLv4/BPv7.
- Análisis de seguridad de la solución.

**Quedan fuera del alcance:** el despliegue sobre hardware de radio real, el uso de LTP (*Licklider Transmission Protocol*) sobre enlaces de alta latencia y la implementación de BPSec, que no está disponible en la versión de dtn7-rs utilizada.

### 1.3 Objetivo general

Comprender, implementar y evaluar una red DTN funcional basada en Bundle Protocol v7 que demuestre la entrega confiable de mensajes entre dos nodos que nunca están conectados directamente al mismo tiempo.

### 1.4 Objetivos específicos (medibles)

1. **Lograr la entrega con y sin camino disponible.** Desplegar una topología DTN de 3 nodos (A–B–C) en la que A y C estén en redes IP distintas y entregar un bundle de A a C. Luego, con el nodo C fuera de alcance, el bundle debe quedar almacenado en B en estado `ForwardPending` y entregarse automáticamente cuando C vuelva, sin intervención del emisor. *Criterio: el payload recibido en C es idéntico al enviado, también después de ≥ 20 s de desconexión.* Se verifica con los casos 1 y 2.
2. **Verificar la persistencia y la expiración**: un bundle almacenado debe sobrevivir al reinicio del nodo B, y un bundle con *lifetime* de 15 s debe descartarse si el contacto no se restablece a tiempo. *Criterio: entrega tras reinicio; no entrega tras expiración.* Se verifica con los casos 3 y 4.
3. **Capturar y explicar** el intercambio TCPCLv4 (Contact Header, SESS_INIT, XFER_SEGMENT, XFER_ACK) y la estructura de un bundle BPv7 (bloque primario, bloques canónicos). *Criterio: identificación de cada campo en los volcados.*

---

## 2. Marco teórico

### 2.1 Principios de funcionamiento

#### 2.1.1 Arquitectura superpuesta: la capa Bundle

DTN agrega una nueva capa, la **capa Bundle**, entre la capa de aplicación y las capas de transporte o enlace de cada red atravesada. El Bundle Protocol funciona como un *overlay* que conecta regiones heterogéneas: una red TCP/IP terrestre, un enlace espacial con LTP, una red de sensores con UDP, Bluetooth, etc.

```
  Nodo A (origen)           Nodo B (relevo)            Nodo C (destino)
+----------------+     +-----------------------+     +----------------+
|  Aplicación    |     |                       |     |  Aplicación    |
+----------------+     +-----------------------+     +----------------+
| Bundle Protocol| <-> |    Bundle Protocol    | <-> | Bundle Protocol|
|                |     |  [almacén persistente]|     |                |
+----------------+     +-----------+-----------+     +----------------+
|   TCPCLv4      |     |  TCPCLv4  |  TCPCLv4  |     |   TCPCLv4      |
+----------------+     +-----------+-----------+     +----------------+
|   TCP / IP     |     |  TCP/IP   |  TCP/IP   |     |   TCP / IP     |
+----------------+     +-----------+-----------+     +----------------+
      red_ab 10.10.1.0/24          red_bc 10.10.2.0/24
```

Cada salto DTN es una conversación **independiente** entre dos nodos vecinos. No existe una conexión de transporte extremo a extremo: TCP termina y se origina en cada nodo intermedio.

#### 2.1.2 Store-carry-and-forward

Un nodo DTN que recibe un bundle:

1. lo **almacena** en memoria persistente (disco o flash), no sólo en un buffer volátil;
2. consulta al **agente de ruteo** cuáles vecinos son candidatos para el siguiente salto;
3. si hay un contacto disponible, lo **reenvía**; si no, lo **conserva** hasta que aparezca un contacto o venza su *lifetime*.

Este es el cambio de paradigma central: el almacenamiento se convierte en un recurso de red tan importante como el ancho de banda. Un router IP convencional reenvía o descarta el paquete en el momento; un nodo DTN, en cambio, puede esperar horas a que aparezca un contacto sin perder el bundle. Si el nodo es móvil, además **transporta** físicamente los datos (*carry*) hasta el siguiente encuentro.

#### 2.1.3 Tipos de nodos

La arquitectura DTN (RFC 4838) distingue tres papeles. Todos guardan los bundles en **almacenamiento no volátil** mientras esperan un enlace:

| Tipo | Función | En el escenario | En el prototipo |
|---|---|---|---|
| **Host** | Origen o destino final de los bundles: envía y recibe, pero no reenvía | Escuela | `nodo-a` y `nodo-c` |
| **Router** | Reenvía bundles dentro de una misma región DTN; opcionalmente también es host | Colectivo | `nodo-b` (relevo) |
| **Gateway** | Une distintas regiones DTN, o una región DTN con otra red (por ejemplo TCP/IP). Adapta la comunicación entre capas inferiores y puede manejar custodia | Municipalidad, que conecta con Internet | No se implementó: `nodo-c` sólo es destino |

#### 2.1.4 Contactos

Un **contacto** es un intervalo de tiempo durante el cual dos nodos pueden comunicarse. Según su naturaleza, los contactos pueden ser:

- **Programados** (*scheduled*): se conocen de antemano. Por ejemplo, la pasada de un satélite, calculable a partir de la órbita. En este caso se usa *Contact Graph Routing* (CGR).
- **Oportunistas** (*opportunistic*): ocurren por azar. Por ejemplo, dos teléfonos que se cruzan.
- **Predecibles** (*probabilistic*): siguen patrones estadísticos, como el recorrido de un colectivo. En este caso se usa PRoPHET (RFC 6693).
- **Persistentes**: siempre disponibles, como en una LAN.

#### 2.1.5 Identificadores de endpoint (EID)

Los nodos y las aplicaciones se identifican con **Endpoint IDs** con forma de URI, independientes de la dirección IP:

- esquema **`dtn`**: `dtn://nodo-c/incoming` (nodo `nodo-c`, servicio `incoming`). Es el que se usa en el prototipo;
- esquema **`ipn`**: `ipn:15.1` (nodo 15, servicio 1). Es numérico y compacto, y se usa en el ámbito espacial (ION/CCSDS);
- `dtn:none`: endpoint nulo.

La correspondencia entre un EID y una dirección de capa inferior (por ejemplo `tcp://10.10.2.30:4556`) la resuelve cada nodo localmente mediante configuración estática o descubrimiento de vecinos. Este es el equivalente DTN de la "resolución de nombres".

#### 2.1.6 Lifetime y tiempo DTN

Todo bundle tiene una **marca de tiempo de creación** y un **tiempo de vida** (*lifetime*). Cuando se cumple el tiempo de vida, cualquier nodo que tenga el bundle lo descarta. El tiempo DTN se mide en **milisegundos desde la época DTN, el 1 de enero de 2000 a las 00:00:00 UTC**. Esto exige relojes razonablemente sincronizados entre nodos, por ejemplo mediante NTP o GPS. Si un nodo no tiene reloj confiable, se usa el *Bundle Age Block*.

#### 2.1.7 Custodia y confiabilidad

En BPv6 (RFC 5050) existía la **transferencia de custodia** (*custody transfer*): un nodo aceptaba formalmente la responsabilidad de entregar el bundle y liberaba al nodo anterior. En BPv7 la custodia **se quitó del protocolo base** y quedó delegada a extensiones. La confiabilidad salto a salto queda en manos de la capa de convergencia: en TCPCLv4, el mensaje `XFER_ACK` confirma la recepción completa en el siguiente salto.

### 2.2 Protocolos involucrados

#### 2.2.1 Bundle Protocol versión 7 (RFC 9171, enero 2022)

Un bundle se codifica en **CBOR** (*Concise Binary Object Representation*, RFC 8949) como un arreglo de longitud indefinida (`0x9F … 0xFF`) que contiene un **bloque primario** seguido de uno o más **bloques canónicos**. El último bloque siempre es el bloque de *payload*.

**Bloque primario** (inmutable salvo en fragmentación):

| Campo | Descripción |
|---|---|
| Version | Siempre `7` |
| Bundle Processing Control Flags | Banderas: es fragmento, payload administrativo, no fragmentar, pedir reportes de recepción, reenvío, entrega y borrado |
| CRC Type | 0 = ninguno, 1 = CRC-16 X.25, 2 = CRC-32C |
| Destination EID | Destino final |
| Source Node ID | Origen |
| Report-to EID | A quién enviar los reportes de estado |
| Creation Timestamp | (tiempo DTN en ms, número de secuencia). Junto con el origen identifica unívocamente al bundle |
| Lifetime | Tiempo de vida en ms |
| Fragment offset / Total ADU length | Sólo si es fragmento |
| CRC | Si el tipo de CRC es distinto de 0 |

**Bloques canónicos** (`[tipo, número, flags, CRC type, datos]`):

| Código | Bloque | Función |
|---|---|---|
| 1 | Payload | Datos de la aplicación (siempre número de bloque 1) |
| 6 | Previous Node | Identifica el nodo que reenvió el bundle en el último salto |
| 7 | Bundle Age | Edad del bundle en ms (para nodos sin reloj) |
| 10 | Hop Count | Límite y contador de saltos; evita ciclos (análogo al TTL de IP) |
| 11 / 12 | BIB / BCB | Bloques de integridad y confidencialidad de BPSec (RFC 9172) |

#### 2.2.2 TCP Convergence Layer v4 (RFC 9174)

La capa de convergencia (CL) adapta el Bundle Protocol a un transporte concreto. TCPCLv4 usa **TCP en el puerto 4556**, asignado por IANA a `dtn-bundle`, y define:

1. **Contact Header** (6 bytes): magic `dtn!` (`0x64746E21`), versión `4` y flags (`CAN_TLS`).
2. **Negociación TLS** opcional: si ambos extremos indican `CAN_TLS`, se negocia TLS 1.3 antes de seguir.
3. **SESS_INIT** (tipo `0x07`): intervalo de *keepalive*, *Segment MRU*, *Transfer MRU*, Node ID del emisor y extensiones. Se negocia el mínimo de ambos extremos.
4. **XFER_SEGMENT** (tipo `0x01`): transporta el bundle, posiblemente segmentado (banderas `START`/`END`), con un *Transfer ID*.
5. **XFER_ACK** (tipo `0x02`): confirma los bytes recibidos de una transferencia.
6. **XFER_REFUSE** (`0x03`): rechazo, por ejemplo cuando el bundle ya fue recibido.
7. **KEEPALIVE** (`0x04`), **SESS_TERM** (`0x05`) y **MSG_REJECT** (`0x06`).

```
 nodo-a (10.10.1.10)                          nodo-b (10.10.1.20:4556)
   |--------------- TCP SYN / SYN-ACK / ACK ------------------->|
   |---- Contact Header  "dtn!" v4 flags=0x00 ----------------->|
   |<--- Contact Header  "dtn!" v4 flags=0x00 ------------------|
   |---- SESS_INIT keepalive=30s MRU=64000 id=dtn://nodo-a/ --->|
   |<--- SESS_INIT keepalive=30s MRU=64000 id=dtn://nodo-b/ ----|
   |---- XFER_SEGMENT id=1 START|END  [bundle BPv7 CBOR] ------>|
   |<--- XFER_ACK     id=1 len=147 ---------------------------- |
   |            ... KEEPALIVE cada 30 s / SESS_TERM ...         |
```

#### 2.2.3 Otras capas de convergencia

- **LTP** (*Licklider Transmission Protocol*, RFC 5326): pensado para enlaces de muy alta latencia (espaciales). No hace handshake y distingue datos "rojos" (confiables) de datos "verdes" (no confiables).
- **UDPCL** (RFC 7122) y **MTCP** (*Minimal TCP*, draft): más simples.
- **HTTP**: dtn7-rs lo ofrece como CLA alternativa.
- **Bluetooth, LoRa, BLE**: implementaciones experimentales para IoT.

#### 2.2.4 BPSec (RFC 9172 y RFC 9173)

Define seguridad **a nivel de bloque y extremo a extremo** (desde el *security source* hasta el *security acceptor*), independiente de la capa de convergencia:

- **BIB** (*Block Integrity Block*): integridad mediante HMAC-SHA2.
- **BCB** (*Block Confidentiality Block*): cifrado autenticado con AES-GCM.

### 2.3 Ruteo en DTN

El ruteo en DTN tiene que adaptarse a condiciones cambiantes y a menudo hostiles. La RFC 4838 describe los requisitos, pero **no fija un protocolo de ruteo estándar**, porque los escenarios son demasiado distintos entre sí. Los algoritmos se suelen agrupar en tres familias, según cuánto se sabe de los contactos:

- **Deterministas:** el movimiento y los contactos de los nodos se conocen o se pueden predecir (por ejemplo, órbitas de satélites). Ejemplos: CGR, ruteo estático.
- **Probabilísticos:** se apoyan en probabilidades e historiales de contacto cuando la movilidad es impredecible pero tiene patrones. Ejemplo: PRoPHET.
- **Por difusión:** replican el mensaje en varios nodos para maximizar la probabilidad de entrega, a cambio de más sobrecarga. Ejemplos: Epidemic, Spray and Wait.

| Algoritmo | Familia | Idea | Ventaja | Desventaja |
|---|---|---|---|---|
| **Flooding / Epidemic** (Vahdat & Becker, 2000) | Difusión | Copiar cada bundle a todo vecino que no lo tenga | Máxima probabilidad de entrega y mínima latencia | Consumo alto de almacenamiento y ancho de banda |
| **Spray and Wait** (Spyropoulos et al., 2005) | Difusión | Distribuir L copias y luego esperar el contacto directo con el destino | Acota las copias | Necesita ajustar L |
| **PRoPHET** (RFC 6693) | Probabilístico | Probabilidad de entrega según el historial de encuentros | Aprovecha la movilidad predecible | Converge lento |
| **CGR** (*Contact Graph Routing*) | Determinista | Dijkstra sobre un plan de contactos conocido | Óptimo con contactos programados (espacio) | Requiere conocer el plan |
| **Estático** | Determinista | Tabla de rutas manual | Determinístico y simple | No se adapta |

En el prototipo se usó **epidemic**. Con sólo tres nodos en línea, el costo de replicación es despreciable, y garantiza que B tome el bundle aunque no tenga una ruta explícita hacia C. dtn7-rs además lleva una lista de bundles ya vistos (estado `Deleted` en el almacén) para no volver a aceptarlos.

### 2.4 Evolución histórica

| Año | Hito |
|---|---|
| 1998 | Vint Cerf y el JPL (NASA) inician el proyecto **Interplanetary Internet (IPN)** |
| 2002 | Se crea el **DTN Research Group (DTNRG)** en el IRTF |
| 2003 | Kevin Fall publica *"A Delay-Tolerant Network Architecture for Challenged Internets"* (ACM SIGCOMM), que generaliza la idea más allá del espacio |
| 2007 | **RFC 4838** (arquitectura DTN, informativa) y **RFC 5050** (Bundle Protocol v6, experimental) |
| 2008 | NASA prueba DTN en la nave EPOXI a ~32 millones de km (experimento DINET con ION) |
| 2008 | **RFC 5326** (LTP) |
| 2014 | Se crea el **DTN Working Group** en el IETF para llevar BP al *standards track* |
| 2015–16 | DTN se pone en operación en la Estación Espacial Internacional |
| 2022 | **RFC 9171 (BPv7)**, **RFC 9172/9173 (BPSec)** y **RFC 9174 (TCPCLv4)**: estándares propuestos |
| 2023+ | Despliegues en misiones lunares (programa Artemis / LunaNet), CCSDS adopta BPv7 |

### 2.5 La herramienta elegida: dtn7-rs

- **Qué es:** un daemon (`dtnd`) más herramientas de línea de comandos (`dtnsend`, `dtnrecv`, `dtnquery`, `dtntrigger`) que implementan BPv7 en Rust.
- **Quién la desarrolla:** el proyecto **dtn7**, originado en la Universidad de Marburg (Alemania), grupo de Sistemas Distribuidos. Tiene una implementación hermana en Go (dtn7-go).
- **Licencia:** MIT o Apache-2.0 (doble licencia, a elección).
- **Versión usada:** 0.21.0 (crates.io).
- **Características:** CLAs TCPCLv4, MTCP, UDP, HTTP y HTTP-pull; ruteo epidemic, flooding, spray-and-wait, estático, *sink* y externo; almacenes en memoria, `sled` (persistente en disco) y `sneakers`; descubrimiento de vecinos por *beacons* multicast; API REST y WebSocket (puerto 3000) para las aplicaciones; interfaz web de estado.
- **Madurez:** proyecto académico activo, orientado a investigación y prototipado, con publicaciones científicas asociadas. No está pensado para misiones críticas, para las que se prefiere ION o HDTN.

### 2.6 Comparación con alternativas

| Criterio | **dtn7-rs** (elegida) | **ION** (NASA JPL) | **µD3TN** (D3TN GmbH) | **HDTN** (NASA Glenn) |
|---|---|---|---|---|
| Lenguaje | Rust | C | C | C++ |
| Licencia | MIT / Apache-2.0 | Abierta (NASA/Caltech) | Libre (dual con comercial) | Apache-2.0 |
| BP soportado | BPv7 | BPv6 y BPv7 | BPv7 (y BPv6) | BPv6 y BPv7 |
| CLAs | TCPCLv4, MTCP, UDP, HTTP | TCPCL, LTP, UDP, STCP, BSSP | TCPCLv3/v4, MTCP, SPP | TCPCLv3/v4, LTP, UDP, STCP |
| Ruteo | Epidemic, Spray&Wait, estático, flooding | CGR (contact plans) | Contact plans, AAP | CGR, estático |
| BPSec | No disponible en 0.21 | Sí | Parcial | Sí |
| Curva de aprendizaje | **Baja** (un binario, CLI clara) | Alta (archivos `.rc` múltiples) | Media | Alta |
| Instalación | `cargo install dtn7` | Compilar desde fuente | Compilar / Docker | Compilar (Boost, etc.) |
| Uso típico | Investigación, IoT, docencia | Misiones espaciales reales | Embebidos, CubeSats | Alto rendimiento espacial |

**Justificación de la elección.** dtn7-rs se instala con un solo comando, se configura entera por línea de comandos (lo que facilita la reproducibilidad con Docker Compose), implementa la versión estándar actual (BPv7 + TCPCLv4) que Wireshark disecciona de forma nativa, y su licencia permisiva permite distribuir el prototipo sin restricciones. ION sería la elección para un escenario espacial con contactos programados y LTP, pero su complejidad de configuración excede el objetivo didáctico del trabajo.

---

## 3. Pre-requisitos de implementación

### 3.1 Puertos

| Puerto | Proto | Uso | ¿Exponer? |
|---|---|---|---|
| **4556** | TCP | TCPCLv4: intercambio de bundles entre nodos (IANA `dtn-bundle`) | Sí, entre nodos vecinos |
| 4556 | UDP | CLA UDP (no usada en el prototipo) | No |
| 16162 | TCP | CLA MTCP (no usada) | No |
| 3000 | TCP | API REST/WebSocket e interfaz web de `dtnd` | **Sólo localhost** |
| 3003 | UDP | Beacons de descubrimiento de vecinos (multicast 224.0.0.26) | No (deshabilitado) |
| 1113 | UDP | LTP (referencia, no usado) | No |

En un despliegue real con firewall (iptables/nftables) sólo hace falta permitir **TCP/4556 entrante desde los vecinos DTN**:

```bash
nft add rule inet filter input ip saddr 10.10.1.0/24 tcp dport 4556 accept
nft add rule inet filter input tcp dport 3000 ip saddr != 127.0.0.1 drop
```

### 3.2 Resolución de nombres

DTN no usa DNS para resolver EIDs. Cada nodo mantiene una tabla **EID → dirección de convergencia**, que puede ser:

- **estática**: en el prototipo, con la opción `-s tcp://10.10.2.30:4556/nodo-c`;
- **dinámica**: con *beacons* de descubrimiento (IPND en otras implementaciones, beacons propios en dtn7-rs).

En un despliegue sobre Internet se podría usar DNS para resolver el *host* de la CLA (`tcp://relevo.ejemplo.org:4556/nodo-b`), pero el EID `dtn://nodo-b/` sigue siendo un nombre lógico independiente. En Docker, el DNS interno del motor resuelve los nombres de servicio, aunque en el prototipo se usaron **IPs fijas** para que las capturas sean reproducibles.

### 3.3 Direccionamiento

| Nodo | EID | red_ab (10.10.1.0/24) | red_bc (10.10.2.0/24) | API (host) |
|---|---|---|---|---|
| nodo-a | `dtn://nodo-a/` | 10.10.1.10 | — | 127.0.0.1:3001 |
| nodo-b | `dtn://nodo-b/` | 10.10.1.20 | 10.10.2.20 | 127.0.0.1:3002 |
| nodo-c | `dtn://nodo-c/` | — | 10.10.2.30 | 127.0.0.1:3003 |

Las redes Docker son *bridges* separados **sin ruteo IP entre sí**. A no tiene ninguna ruta IP hacia C, así que la única forma de que A le llegue a C es a través del Bundle Protocol en B.

### 3.4 Recursos de hardware y software

| Recurso | Usado en el prototipo | Mínimo estimado |
|---|---|---|
| CPU | 12 núcleos (host) | 1 núcleo por nodo |
| RAM | 14 GiB (host) | ~20 MiB por `dtnd` |
| Disco | Imagen de ~150 MB | Almacén proporcional al volumen de bundles en espera |
| SO host | Linux (kernel 7.0) | Cualquier sistema con Docker |
| Docker Engine + Compose v2 | Sí | — |
| Imagen base | `debian:bookworm-slim` | — |
| Compilación | `rust:1-bookworm` (etapa *builder*) | Rust ≥ 1.70 |
| Análisis | Wireshark 4.2 / tshark 4.x | Wireshark ≥ 3.6 (disectores TCPCLv4/BPv7) |

### 3.5 Dependencias

- `dtn7` 0.21.0 (crate de Rust) y sus dependencias: `tokio`, `sled`, `serde_cbor`, `axum`, etc.
- `tcpdump` y `tshark` dentro de la imagen, para capturar y decodificar.
- `procps` (`pkill`), para detener las capturas desde el script.
- **Sincronización horaria:** los contenedores comparten el reloj del host. En nodos físicos se necesita NTP o GPS, porque el *lifetime* se evalúa con tiempo absoluto.

---

## 4. Desarrollo del prototipo

### 4.1 Entorno elegido y alternativas

| Alternativa | Pros | Contras | Decisión |
|---|---|---|---|
| VMs (VirtualBox / KVM) | Aislamiento completo, se parece más a hardware real | Pesado (3 VMs), lento de reproducir | Descartada |
| **Contenedores Docker + Compose** | Liviano, reproducible con un archivo, redes separadas fáciles de crear | Comparte kernel y reloj con el host | **Elegida** |

Primero se quiso usar máquinas virtuales, pero resultaba lento. Se eligió Docker Compose porque es liviano, cada contenedor tiene su propia pila de red y su propio almacén, y el prototipo se reproduce con un solo comando.

### 4.2 Topología

```
           red_ab 10.10.1.0/24                     red_bc 10.10.2.0/24
  +-----------------+        +-----------------------------+        +-----------------+
  |    nodo-a       |        |           nodo-b            |        |     nodo-c      |
  | dtn://nodo-a/   | TCPCL  |        dtn://nodo-b/        | TCPCL  | dtn://nodo-c/   |
  | 10.10.1.10      |<------>| 10.10.1.20     10.10.2.20   |<------>| 10.10.2.30      |
  | "escuela"       |  4556  |  "colectivo" (almacén sled) |  4556  | "municipalidad" |
  +-----------------+        +-----------------------------+        +-----------------+
         ^ dtnsend                    ^ tcpdump -i any                   ^ dtnrecv
```

### 4.3 Construcción de la imagen (`prototipo/Dockerfile`)

Se usa una construcción **multi-etapa**: la primera etapa compila `dtn7` con `cargo install --locked`, y la segunda copia sólo los binarios a una imagen Debian *slim*, con lo que se evita incluir el toolchain de Rust (~1,5 GB).

```dockerfile
FROM rust:1-bookworm AS builder
ARG DTN7_VERSION=0.21.0
RUN cargo install dtn7 --version ${DTN7_VERSION} --locked

FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends \
      tcpdump procps iproute2 iputils-ping curl ca-certificates tshark
COPY --from=builder /usr/local/cargo/bin/dtn* /usr/local/bin/
ENTRYPOINT ["dtnd"]
```

### 4.4 Configuración de los nodos (`prototipo/docker-compose.yml`)

Configuración del nodo relevo:

```yaml
nodo-b:
  command: >
    -n nodo-b -W /data -D sled -r epidemic --disable_nd -j 5s -U
    -C tcp:port=4556
    -s tcp://10.10.1.10:4556/nodo-a
    -s tcp://10.10.2.30:4556/nodo-c
    -e incoming
  networks:
    red_ab: { ipv4_address: 10.10.1.20 }
    red_bc: { ipv4_address: 10.10.2.20 }
  ports: ["127.0.0.1:3002:3000"]
```

### 4.5 Alternativas de configuración analizadas y decisiones

| Parámetro | Opciones | Elegida | Justificación |
|---|---|---|---|
| `-C` capa de convergencia | `tcp` (TCPCLv4), `mtcp`, `udp`, `http` | **`tcp`** | Es el estándar IETF (RFC 9174), ofrece confiabilidad salto a salto con `XFER_ACK` y Wireshark lo disecciona. MTCP es más simple pero no tiene handshake ni ACK. UDP no garantiza la entrega |
| `-r` ruteo | `epidemic`, `flooding`, `sprayandwait`, `static`, `sink` | **`epidemic`** | Con 3 nodos en línea no hay sobrecosto relevante y no hace falta mantener una tabla de rutas. `static` exigiría un archivo de rutas por nodo. `sprayandwait` sólo tiene sentido con muchos nodos móviles |
| `-D` almacén | `mem`, `sled`, `sneakers` | **`sled`** | Persistente en disco: es lo que habilita el caso 3 (reinicio). `mem` pierde todo al reiniciar, lo cual contradice el principio de DTN |
| Descubrimiento | beacons (`-i`) o peers estáticos (`-s`) | **estáticos + `--disable_nd`** | Determinismo y capturas limpias, sin tráfico multicast. En una red con nodos móviles se usaría `-i 2s` |
| `-j` janitor | 0 (desactivado) … N s | **5 s** | Es el intervalo con que el nodo reintenta los bundles pendientes y purga los vencidos. Un valor bajo agiliza la demo; en producción convienen 30–60 s para no saturar con intentos de conexión |
| `-U` (API sin restricción) | activado / desactivado | **activado + bind a 127.0.0.1** | Permite usar la interfaz web desde el host durante la demo. En el host el puerto sólo se publica en loopback, pero los nodos vecinos sí lo alcanzan (ver §6.4) |
| `-g` reportes de estado | activado / desactivado | **desactivado** | Los *status reports* duplican el tráfico; no aportan a los objetivos |
| Lifetime | 3600 s por defecto | 3600 s (casos 1–3), **15 s** (caso 4) | Para demostrar la expiración en un tiempo razonable |
| Simulación de disrupción | apagar el nodo | **`docker stop/start`** | Apagar el nodo cierra la conexión, y el reintento queda a cargo de la capa Bundle |

### 4.6 Puesta en marcha paso a paso

Esta guía permite reproducir el prototipo desde cero en una computadora con Linux. Todos los archivos están en el repositorio https://github.com/santiagofr1/laboratorio-de-redes-dtn, que se descarga con `git clone https://github.com/santiagofr1/laboratorio-de-redes-dtn.git`. En Windows o macOS se puede usar Docker Desktop con los mismos comandos. La configuración completa de los nodos está en el Anexo C.

**1. Instalar Docker y Wireshark** (Debian/Ubuntu):

```bash
sudo apt install docker.io docker-compose-v2 wireshark
sudo usermod -aG docker $USER      # cerrar sesión y volver a entrar
```

**2. Construir la imagen del nodo.** La primera vez tarda unos 5 minutos porque compila dtn7-rs:

```bash
cd prototipo
docker build -t dtn7-node:0.21.0 .
```

**3. Correr la demostración completa.** Un solo comando levanta los tres nodos, corre los cuatro casos, decodifica las capturas, muestra un resumen y al terminar (o si se corta con Ctrl+C) apaga y borra los contenedores:

```bash
./scripts/demo.sh
```

Para un solo caso: `./scripts/demo.sh 2` (1 a 4). El resultado esperado está en la sección 5.1.

**4. Revisar las capturas y los logs.** Quedan en `prototipo/capturas/local/`. Las de `prototipo/capturas/`, que se citan en este informe, no se modifican:

```bash
cat capturas/local/resumen.txt
wireshark -d tcp.port==4556,tcpcl capturas/local/01_entrega_directa.pcap
```

**5. Explorar a mano (opcional).** Se levantan los nodos, se comprueba que se ven y al terminar se eliminan:

```bash
docker compose up -d
docker exec dtn-b dtnquery peers   # nodo-b debe listar a nodo-a y nodo-c
docker compose down -v
```

## 5. Pruebas y resultados

### 5.1 Casos de prueba

| # | Caso | Procedimiento | Resultado esperado | Resultado obtenido |
|---|---|---|---|---|
| 1 | Entrega directa | `dtnsend` A→C con todo encendido | C recibe el payload | ✅ Recibido en ~83 ms |
| 2 | Store-and-forward | Apagar C, enviar, esperar 20 s, encender C | Bundle `ForwardPending` en B, luego entregado | ✅ Entregado ~22 s después del envío |
| 3 | Persistencia | Apagar C, enviar, **reiniciar B**, encender C | El bundle sobrevive al reinicio | ✅ Presente después del reinicio y entregado |
| 4 | Expiración | Apagar C, enviar con lifetime 15 s, esperar 30 s, encender C | Bundle descartado, C no recibe nada | ✅ Estado `Deleted`; C sin bundles |

Salida completa en `prototipo/resultados_demo.txt`. Extracto del caso 2:

```
==> CASO 2 - Disrupción: nodo-c queda fuera de alcance (store-and-forward)
   nodo-c APAGADO (fuera de alcance)
Bundle-Id: dtn://nodo-a/incoming-847981046630-0
Result: Sent 159 bytes
==> El bundle queda almacenado en nodo-b (ForwardPending):
  "dtn://nodo-a/incoming-847981046630-0 {ForwardPending}"
==> Vuelve el contacto B-C
   nodo-c ENCENDIDO (vuelve el contacto)
==> nodo-c recibe:
Caso 2: enviado mientras nodo-c estaba fuera de alcance
```

Log de `nodo-b` durante el caso 2 (`capturas/log_nodo-b.txt`), en el que se ve el ciclo de reintentos del *janitor*:

```
14:17:26.463 INFO  Session terminated for dtn://nodo-c/ (10.10.2.30:4556)
14:17:29.633 ERROR Failed to send data to 10.10.2.30:4556: Timeout connecting
14:17:29.633 INFO  Failed to forward bundle to any CLA: ...847981046630-0
14:17:36.899 INFO  Sending bundle ... failed after 3.0017s
14:17:41.898 INFO  Sending bundle ... failed after 3.0013s
14:17:46.898 INFO  Sending bundle ... failed after 3.00s
14:17:48.938 INFO  Sending bundle succeeded: ...847981046630-0 10.10.2.30:4556 tcp in 41.6ms
```

**Interpretación.** Cuando C se apaga, el kernel de C cierra el socket y B detecta `SESS_TERM`/EOF. Cada vez que corre el janitor (cada 5 s), B intenta abrir una nueva conexión TCP hacia C, con un *timeout* de conexión de 3 s. Mientras tanto el bundle **no se pierde**: permanece en el almacén `sled` de B. En cuanto C acepta la conexión, se completa el handshake TCPCL y el bundle se transfiere en ~42 ms.

### 5.2 Métricas

| Métrica | Valor medido |
|---|---|
| Tamaño del bundle (caso 1, payload de 26 B) | 147 B (CBOR); sobrecosto de BPv7 ≈ 121 B |
| Tamaño en la trama TCPCL (XFER_SEGMENT) | 147 B de datos + 22 B de cabecera TCPCL (tipo 1 + flags 1 + Transfer ID 8 + long. extensiones 4 + long. datos 8); el XFER_ACK ocupa 18 B |
| Latencia A→C (camino disponible, 2 saltos) | ~83 ms, ~40 ms por salto (dominada por esperas de TCP, ver §5.3.1) |
| Intervalo entre reintentos durante la disrupción | 5 s (= `-j`), con hasta 3 s de espera de conexión en cada intento |
| Tiempo desde la reconexión hasta la entrega | < 5 s (próximo ciclo del janitor) |
| Keepalive negociado | 30 s |
| MRU de segmento y de transferencia | 64 000 B |

### 5.3 Análisis de tráfico

Captura: `tcpdump -i any -s0 -w ... tcp port 4556` dentro de `nodo-b`, que ve **ambos** enlaces. Decodificación: `tshark -d tcp.port==4556,tcpcl -V -O tcpcl,bpv7`.

#### 5.3.1 Resumen de la captura del caso 1 (`capturas/01_entrega_directa.pcap`)

```
 4  0.000085  10.10.1.10 → 10.10.1.20  TCPCL  78  Contact Header
 6  0.000103  10.10.1.20 → 10.10.1.10  TCPCL  78  Contact Header
 8  0.000126  10.10.1.20 → 10.10.1.10  TCPCL 110  SESS_INIT
 9  0.000127  10.10.1.10 → 10.10.1.20  TCPCL 110  SESS_INIT
12  0.041834  10.10.1.10 → 10.10.1.20  BPv7  241  dtn://nodo-a/incoming → dtn://nodo-c/incoming
14  0.041902  10.10.1.20 → 10.10.1.10  TCPCL  90  XFER_ACK
19  0.042518  10.10.2.20 → 10.10.2.30  TCPCL  78  Contact Header
21  0.042573  10.10.2.30 → 10.10.2.20  TCPCL  78  Contact Header
23  0.042615  10.10.2.20 → 10.10.2.30  TCPCL 110  SESS_INIT
24  0.042616  10.10.2.30 → 10.10.2.20  TCPCL 110  SESS_INIT
27  0.082905  10.10.2.20 → 10.10.2.30  BPv7  241  dtn://nodo-a/incoming → dtn://nodo-c/incoming
29  0.082996  10.10.2.30 → 10.10.2.20  TCPCL  90  XFER_ACK
```

Se observan **dos sesiones TCPCL independientes** (A↔B y B↔C), una por salto. La sesión B↔C recién se abre cuando B ya recibió el bundle: la capa Bundle decide el siguiente salto *después* de almacenarlo. En cada salto pasan unos 40 ms entre la apertura de la sesión y el envío del XFER_SEGMENT (tramas 9→12 y 24→27). La captura muestra que ese tiempo termina cuando llega el ACK de TCP pendiente (tramas 10–11 y 25–26): el bundle sale microsegundos después. Es el patrón de la combinación del **algoritmo de Nagle**, que retiene un segmento chico mientras haya datos sin confirmar, con el **ACK retardado** del receptor. El código de dtn7-rs 0.21 no activa `TCP_NODELAY`. Por lo tanto, la latencia de ~83 ms está dominada por TCP y no por el almacenamiento en `sled` ni por el ruteo.

#### 5.3.2 Contact Header

```
DTN TCP Convergence Layer Protocol Version 4
    Contact Header
        Protocol Magic: 64746e21        ← "dtn!" en ASCII
        Version: 4                      ← TCPCLv4 (RFC 9174)
        Contact Flags: 0x00
            .... ...0 = CAN_TLS: Not set
        [Negotiated Use TLS: False]     ← la sesión NO se cifra
```

- **Magic:** permite descartar de inmediato conexiones que no son TCPCL.
- **Version:** un nodo TCPCLv3 rechazaría esta sesión.
- **CAN_TLS:** si ambos extremos lo activaran, se haría un handshake TLS antes de SESS_INIT. Acá vale 0, así que todo lo que sigue va en claro.

#### 5.3.3 SESS_INIT

```
    TCPCLv4 Message: SESS_INIT
        Message Type: SESS_INIT (0x07)
        Keepalive Interval: 30s
        Segment MRU: 64000 octets
        Transfer MRU: 64000 octets
        Node ID Length: 13 octets
        Node ID Data (UTF8): dtn://nodo-a/
        Extension Items Length: 0 octets
        [Negotiated Keepalive Interval: 30s]
```

- **Keepalive Interval:** cada cuántos segundos se envía un `KEEPALIVE` si no hay tráfico. Se negocia el mínimo de ambos extremos. En la captura del caso 2 se ven, a los 30 s, segmentos de 1 byte (KEEPALIVE, tipo `0x04`) y de 3 bytes (SESS_TERM: tipo, flags y código de razón) en la sesión A↔B (tramas 34–38).
- **Segment MRU:** tamaño máximo de un `XFER_SEGMENT` que el receptor acepta. Un bundle más grande se parte en varios segmentos.
- **Transfer MRU:** tamaño máximo de un bundle completo.
- **Node ID:** EID del nodo par. Con esto B sabe que la sesión es con `dtn://nodo-a/` y puede asociarla a su tabla de vecinos.

#### 5.3.4 XFER_SEGMENT y XFER_ACK

```
    TCPCLv4 Message: XFER_SEGMENT, Xfer ID: 1, Flags: START|END
        Message Type: XFER_SEGMENT (0x01)
        Transfer Flags: 0x03, START, END    ← el bundle entra en un solo segmento
        Transfer ID: 0x0000000000000001
        Segment Length: 147 octets
        Segment Data: 9f88071a00020004008201712f2f6e6f646f2d63...
```

- **START/END** en el mismo segmento indica una transferencia de un único segmento.
- **Transfer ID:** asocia cada `XFER_ACK` con su transferencia y permite reanudar o rechazar.
- El `XFER_ACK` posterior (18 B de mensaje TCPCL) confirma los 147 bytes. Recién entonces el nodo emisor da el envío por hecho (`Sending bundle succeeded`). Sólo elimina su copia cuando entregó directamente al destino; en caso contrario la conserva hasta que vence.

#### 5.3.5 Bundle BPv7 decodificado

```
DTN Bundle Protocol Version 7, Payload-Size: 26, Blocks: 4,
    Dst: dtn://nodo-c/incoming, Src: dtn://nodo-a/incoming, Time: 847981039259, Seq: 0
    Indefinite Array: 9f                                ← inicio del arreglo CBOR
    Primary Block, CRC Type: None
        Version: 7
        Bundle Flags: 0x0000000000020004
            .... ..1. .... .... .... .... = Request reporting of bundle delivery: Set
            .... .... .... .... .... .1.. = Bundle must not be fragmented: Set
            .... .... .... .... .... ...0 = Bundle is a fragment: Not set
        CRC Type: None (0)
        Destination Endpoint ID: dtn://nodo-c/incoming   (Scheme Code: dtn (1))
        Source Node ID:          dtn://nodo-a/incoming
        Report-to Node ID:       dtn://nodo-a/incoming
        Creation Timestamp
            DTN Time: 847981039259ms   → [UTC: Nov 14, 2026 14:17:19.259]
            Sequence Number: 0
        Lifetime: 3600000ms            → [Expire Time: Nov 14, 2026 15:17:19.259 UTC]
    Canonical Block: Previous Node, Block Num: 3
        Type Code: Previous Node (6)
            Previous Node ID: dtn://nodo-a/
    Canonical Block: Hop Count, Block Num: 2
        Type Code: Hop Count (10)
            Hop Limit: 32
            Hop Count: 1
    Canonical Block: Payload, Block Num: 1
        Type Code: Payload (1)
        Block Type-Specific Data: 26 octets
    Indefinite Break: ff                                ← fin del arreglo CBOR
```

Campos principales:

- **Version 7:** identifica BPv7 (en BPv6 el formato no era CBOR sino SDNV).
- **Bundle Flags `0x20004`:** el bit 2 (`0x4`, no fragmentar) le indica a los nodos intermedios que no deben partir el bundle. El bit 17 (`0x20000`) pide un reporte de entrega, que no se genera porque el daemon corre sin `-g`.
- **CRC Type 0:** sin CRC. Es un apartamiento del estándar: la RFC 9171 (§4.3.1) exige CRC en el bloque primario salvo que lo proteja un bloque de integridad de BPSec, y dtn7-rs 0.21 genera los bundles sin ninguno. TCP detecta errores en el tránsito, pero no mientras el bundle está almacenado.
- **Destination / Source / Report-to:** EIDs con esquema `dtn` (código 1). El esquema `ipn` tendría código 2.
- **Creation Timestamp:** 847 981 039 259 ms desde el 1/1/2000 equivale a 26,87 años, es decir, noviembre de 2026. Esto confirma la época DTN. El par *(Source, Timestamp, Seq)* es el **identificador único del bundle**, y dtn7-rs lo representa como `dtn://nodo-a/incoming-847981039259-0`.
- **Lifetime 3 600 000 ms** = 1 hora. Pasado ese tiempo, cualquier nodo lo descarta (caso 4).
- **Previous Node (tipo 6):** se reescribe en cada salto.
- **Hop Count (tipo 10):** límite 32, contador 1 en el primer salto.
- **Payload (tipo 1):** los 26 bytes de la aplicación.

#### 5.3.6 Cambios en el segundo salto (B → C)

Volcado hexadecimal del bundle que B reenvía a C (trama 27, archivo `capturas/01_entrega_directa.hex.txt`):

```
0050  .. .. .. .. .. .. .. .. .. .. .. .. .. 93 9f 88   ................
0060  07 1a 00 02 00 04 00 82 01 71 2f 2f 6e 6f 64 6f   .........q//nodo
0070  2d 63 2f 69 6e 63 6f 6d 69 6e 67 82 01 71 2f 2f   -c/incoming..q//
0080  6e 6f 64 6f 2d 61 2f 69 6e 63 6f 6d 69 6e 67 82   nodo-a/incoming.
...
00b0  36 ee 80 85 06 03 00 00 4c 82 01 69 2f 2f 6e 6f   6.......L..i//no
00c0  64 6f 2d 62 2f 85 0a 02 00 00 44 82 18 20 02 85   do-b/.....D.. ..
00d0  01 01 00 00 58 1a 43 61 73 6f 20 31 3a 20 68 6f   ....X.Caso 1: ho
00e0  6c 61 20 64 65 73 64 65 20 6e 6f 64 6f 2d 61 0a   la desde nodo-a.
00f0  ff                                                .
```

Lectura del CBOR:

| Bytes | Significado CBOR | Campo BPv7 |
|---|---|---|
| `9f` | arreglo indefinido | inicio del bundle |
| `88` | arreglo de 8 elementos | bloque primario (sin CRC ni fragmentación) |
| `07` | entero 7 | versión |
| `1a 00 02 00 04` | entero 32 bits = 0x20004 | flags |
| `00` | 0 | CRC type |
| `82 01 71 "//nodo-c/incoming"` | [1, texto de 17 B] | destino (esquema dtn) |
| `85 06 03 00 00 4c …"//nodo-b/"` | bloque [6, 3, 0, 0, bstr] | **Previous Node = nodo-b** (cambió) |
| `85 0a 02 00 00 44 82 18 20 02` | bloque [10, 2, 0, 0, [32, **2**]] | **Hop Count = 2** (se incrementó) |
| `85 01 01 00 00 58 1a "Caso 1: …"` | bloque [1, 1, 0, 0, bstr de 26 B] | payload **en texto claro** |
| `ff` | break | fin del bundle |

El bloque primario es idéntico en ambos saltos, porque es inmutable. Sólo cambian los bloques de extensión *Previous Node* y *Hop Count*.

#### 5.3.7 Captura del caso 2: la disrupción vista en la red

```
 7   0.17  10.10.2.20 → 10.10.2.30  TCP [SYN]  puerto 36404           ← intento 1
 8   1.18  10.10.2.20 → 10.10.2.30  TCP [TCP Retransmission] [SYN]
 9   2.20  10.10.2.20 → 10.10.2.30  TCP [TCP Retransmission] [SYN]  (timeout 3 s)
10   7.43  10.10.2.20 → 10.10.2.30  TCP [SYN]  puerto 36414           ← intento 2 (janitor)
13  12.43  10.10.2.20 → 10.10.2.30  TCP [SYN]  puerto 54308           ← intento 3
16  17.43  10.10.2.20 → 10.10.2.30  TCP [SYN]  puerto 54324           ← intento 4
19  22.43  10.10.2.20 → 10.10.2.30  TCP [SYN]  puerto 33148           ← nodo-c volvió
20  22.43  10.10.2.30 → 10.10.2.20  TCP [SYN, ACK]
22  22.43  10.10.2.20 → 10.10.2.30  TCPCL Contact Header
26  22.43  10.10.2.20 → 10.10.2.30  TCPCL SESS_INIT
30  22.47  10.10.2.20 → 10.10.2.30  BPv7  dtn://nodo-a/incoming → dtn://nodo-c/incoming
32  22.47  10.10.2.30 → 10.10.2.20  TCPCL XFER_ACK
```

Esta captura es la evidencia central del trabajo: **cada 5 s aparece un nuevo puerto origen**, es decir, una nueva conexión iniciada por el janitor de dtn7-rs y no una retransmisión de TCP. El bundle permanece almacenado en la capa Bundle mientras tanto, y cuando vuelve el contacto se arma una sesión TCPCL nueva y se entrega.

---

## 6. Consideraciones de seguridad

### 6.1 ¿La información viaja cifrada?

**No.** En la configuración del prototipo, todo viaja en **texto claro**:

- `Contact Flags: CAN_TLS = 0` y `[Negotiated Use TLS: False]`: la sesión TCPCL no está cifrada;
- el bundle no lleva bloques BIB ni BCB (tipos 11/12): no hay seguridad extremo a extremo;
- en el volcado hexadecimal se lee el mensaje "Caso 1: hola desde nodo-a" y todos los EIDs.

Cualquier atacante con acceso a un segmento de red intermedio puede **leer, modificar o inyectar bundles**. Como el Node ID de SESS_INIT no está autenticado, un nodo malicioso también puede **suplantar** a otro nodo.

### 6.2 Mecanismos de protección disponibles en el estándar

| Mecanismo | Nivel | Protege | Estado en dtn7-rs 0.21 |
|---|---|---|---|
| TLS 1.3 en TCPCLv4 (RFC 9174 §4.4) | Salto a salto | Confidencialidad, integridad y autenticación del par (certificados X.509 con el Node ID en el SAN) | No disponible |
| BPSec BIB (RFC 9172/9173) | Extremo a extremo, por bloque | Integridad (HMAC-SHA2) | No disponible |
| BPSec BCB | Extremo a extremo, por bloque | Confidencialidad (AES-GCM) | No disponible |
| Túnel bajo la CL (WireGuard / IPsec) | Salto a salto, capa 3 | Todo el tráfico TCPCL | Aplicable externamente |
| Cifrado en la aplicación (age, GPG) | Extremo a extremo | Payload | Aplicable externamente |

Una particularidad de DTN es que **no se puede negociar claves en línea** con el destino, porque puede no haber camino. Por eso, en DTN la gestión de claves se hace con **claves pre-distribuidas** o con PKI cuyos certificados viajan antes del despliegue. Este es un problema abierto de investigación.

### 6.3 Almacenamiento de claves y datos sensibles

- En el prototipo **no hay claves**, porque no se usa TLS ni BPSec. No hay credenciales en ningún archivo del prototipo.
- El **almacén `sled`** (`/data` dentro del contenedor) guarda los bundles **sin cifrar en disco**. En un nodo relevo físico, como el colectivo del escenario, el robo del equipo expone todos los mensajes en tránsito. Mitigaciones: cifrado del disco (LUKS) y cifrado del payload en la aplicación.
- Si se usara TLS, las claves privadas deberían estar en archivos con permisos `0600`, fuera de la imagen Docker (montadas como *secret* o volumen de sólo lectura), nunca dentro de los archivos de configuración ni de la imagen.

### 6.4 Hardening aplicado en el prototipo

1. **API REST publicada en el host sólo en loopback:** `ports: ["127.0.0.1:300X:3000"]`. La opción `-U` permite llamadas RPC desde cualquier origen, así que no publicar el puerto en todas las interfaces es crítico: sin esta medida, cualquier equipo de la LAN podría enviar, leer o **borrar** bundles con `dtnrecv -d`.
2. **Sin capacidades de administración de red:** sólo se agrega `NET_RAW` (para tcpdump) y no se concede `NET_ADMIN`.
3. **Descubrimiento deshabilitado** (`--disable_nd`): el nodo no anuncia su presencia por multicast ni acepta pares desconocidos por beacons. Sólo habla con los vecinos configurados.
4. **Imagen mínima multi-etapa:** sin compilador ni toolchain en la imagen final.
5. **Versión fijada** (`dtn7 0.21.0`, `--locked`): build reproducible y dependencias auditables.
6. **Hop Limit 32 y Lifetime:** limitan el impacto de ciclos de ruteo y de bundles "zombies".

**Límites de estas medidas:**

- La publicación en loopback protege frente al host y la LAN, pero **dentro de las redes Docker cada nodo alcanza la API de sus vecinos** (por ejemplo, desde nodo-a responde `http://10.10.1.20:3000`). Para evitarlo habría que quitar `-U` o filtrar el puerto 3000 en cada nodo.
- Los contenedores corren como **root** y conservan las capacidades por defecto de Docker. Para llegar al mínimo privilegio haría falta `cap_drop: [ALL]`, agregar sólo lo necesario y usar un usuario sin privilegios.

### 6.5 Riesgos identificados

| Riesgo | Impacto | Probabilidad | Mitigación |
|---|---|---|---|
| Escucha del tráfico (texto claro) | Alto | Alta en enlaces inalámbricos | TLS en TCPCL / WireGuard / cifrado en la aplicación |
| Suplantación de nodo (Node ID no autenticado) | Alto | Media | TLS con certificados atados al Node ID |
| Agotamiento del almacén (DoS por inundación de bundles) | Alto: el relevo deja de aceptar | Media, se agrava con epidemic | Cuotas por origen, lifetime acotado, Spray&Wait en vez de epidemic |
| Acceso a la API sin autenticación (`-U`) | Crítico | Baja desde el host; media desde un nodo vecino | No usar `-U` en producción; filtrar el puerto 3000; proxy inverso con autenticación |
| Robo físico del nodo relevo | Medio | Media | Disco cifrado, payload cifrado de extremo a extremo |
| Desincronización de relojes | Medio: expiraciones prematuras | Media | NTP/GPS; Bundle Age Block |

### 6.6 Respaldo, actualización y mantenimiento

- **Respaldo:** la configuración completa es declarativa (`Dockerfile` + `docker-compose.yml` + scripts): copiando la carpeta `prototipo/` se reconstruye el entorno completo en otra máquina. El almacén de bundles es transitorio por naturaleza, pero si hace falta se puede respaldar el directorio `/data` con el daemon detenido (`docker cp`), porque `sled` no garantiza consistencia en copias en caliente.
- **Actualización:** cambiar `DTN7_VERSION` en el Dockerfile, reconstruir y recrear. Conviene vaciar los almacenes antes de un cambio mayor de versión, por posibles cambios de formato.
- **Monitoreo:** `dtnquery info`, `dtnquery peers`, `dtnquery store` y la interfaz web en el puerto 3000.

---

## 7. Conclusiones

### 7.1 Cumplimiento de objetivos

| Objetivo | Estado | Evidencia |
|---|---|---|
| 1. Entrega A→C con el camino disponible y tras ≥ 20 s de desconexión | ✅ Cumplido | Casos 1 y 2, log del janitor, `01_entrega_directa.pcap` y `02_disrupcion_store_forward.pcap` |
| 2. Persistencia ante reinicio y expiración por lifetime | ✅ Cumplido | Casos 3 y 4, `resultados_demo.txt` |
| 3. Captura y explicación de TCPCLv4 y BPv7 | ✅ Cumplido | §5.3 |

### 7.2 Dificultades encontradas y cómo se resolvieron

1. **Contenedores que quedaban abiertos.** Después de las pruebas los contenedores seguían corriendo y consumiendo recursos sin que lo notáramos. **Solución:** el script de la demo apaga y borra todo al terminar, también si se corta con Ctrl+C, y los nodos ya no vuelven solos al reiniciar la computadora. *Lección:* una prueba termina recién cuando el entorno queda limpio.
2. **Wireshark no siempre reconoce TCPCL** en el puerto 4556. Se fuerza con `-d tcp.port==4556,tcpcl` (en la interfaz: *Decode As…*).

### 7.3 Lecciones aprendidas

- DTN no reemplaza a TCP/IP sino que **se apoya en él** donde existe. Su valor aparece cuando el camino extremo a extremo no existe.
- El almacenamiento persistente es parte del diseño de red: el tamaño del disco del relevo define cuántos datos se pueden "cargar" durante una desconexión.
- La elección del ruteo es un compromiso entre probabilidad de entrega y consumo de recursos.
- La seguridad en DTN es más difícil que en Internet porque no hay interacción en línea con el destino para negociar claves.

**Aplicabilidad posible (no probada).** Un campo sin señal con sensores o placas embebidas en los lotes que guardan sus lecturas. La camioneta que recorre el campo lleva una Raspberry Pi: junta los datos al pasar cerca de cada sensor y los entrega al llegar al casco, donde hay Internet. Haría falta portar o configurar un nodo DTN en esos equipos, usar descubrimiento de vecinos y cifrar los datos.

### 7.4 Limitaciones

- Todos los nodos comparten el kernel y el **reloj** del host, así que no se probó la desincronización horaria.
- Los enlaces son Ethernet virtual sin pérdidas ni latencia. No se emularon las demoras de un enlace interplanetario.
- No se probaron TLS ni BPSec porque dtn7-rs 0.21 no los ofrece.
- dtn7-rs 0.21 genera el bloque primario sin CRC, que la RFC 9171 exige en ausencia de BPSec.
- La API de cada nodo queda accesible para sus vecinos y los contenedores corren como root (§6.4).
- Topología lineal estática: no se evaluó movilidad real ni ruteo probabilístico.

### 7.5 Trabajo futuro

- Probar el prototipo en redes reales.
- Usar Raspberry Pi con sensores o placas embebidas que envíen datos.
- Usar TLS o cifrar los datos en cada nodo.

---

## 8. Bibliografía

### Estándares IETF/IRTF

1. Cerf, V. et al. **RFC 4838** – *Delay-Tolerant Networking Architecture*. IRTF, 2007. https://www.rfc-editor.org/rfc/rfc4838
2. Scott, K., Burleigh, S. **RFC 5050** – *Bundle Protocol Specification* (BPv6). 2007. https://www.rfc-editor.org/rfc/rfc5050
3. Burleigh, S., Fall, K., Birrane, E. **RFC 9171** – *Bundle Protocol Version 7*. IETF, 2022. https://www.rfc-editor.org/rfc/rfc9171
4. Birrane, E., McKeever, K. **RFC 9172** – *Bundle Protocol Security (BPSec)*. 2022. https://www.rfc-editor.org/rfc/rfc9172
5. Birrane, E. et al. **RFC 9173** – *Default Security Contexts for BPSec*. 2022. https://www.rfc-editor.org/rfc/rfc9173
6. Sipos, B. et al. **RFC 9174** – *DTN TCP Convergence-Layer Protocol Version 4*. 2022. https://www.rfc-editor.org/rfc/rfc9174
7. Ramadas, M., Burleigh, S., Farrell, S. **RFC 5326** – *Licklider Transmission Protocol – Specification*. 2008. https://www.rfc-editor.org/rfc/rfc5326
8. Lindgren, A. et al. **RFC 6693** – *Probabilistic Routing Protocol for Intermittently Connected Networks (PRoPHET)*. 2012.
9. Bormann, C., Hoffman, P. **RFC 8949** – *Concise Binary Object Representation (CBOR)*. 2020.

### Artículos

10. Fall, K. *A Delay-Tolerant Network Architecture for Challenged Internets*. ACM SIGCOMM 2003.
11. Vahdat, A., Becker, D. *Epidemic Routing for Partially-Connected Ad Hoc Networks*. Duke University, Tech. Rep. CS-200006, 2000.
12. Spyropoulos, T., Psounis, K., Raghavendra, C. *Spray and Wait: An Efficient Routing Scheme for Intermittently Connected Mobile Networks*. ACM WDTN 2005.
13. Báez Suárez, A. *Estudio y simulación de Redes Tolerantes a Retardo en entorno urbano y rural*. Trabajo Final de Grado, Grado en Ingeniería de Tecnologías y Servicios de Telecomunicación (área de Redes inalámbricas). Tutor: F. Adelantado Freixer. Enero de 2024. Licencia CC BY-NC-ND 3.0 ES. Se consultó como antecedente sobre los escenarios rurales y urbanos de DTN.

### Software y documentación

14. dtn7-rs – repositorio oficial: https://github.com/dtn7/dtn7-rs · crate: https://crates.io/crates/dtn7 · docs: https://docs.rs/dtn7
15. ION (Interplanetary Overlay Network), NASA JPL: https://github.com/nasa-jpl/ION-DTN
16. µD3TN: https://gitlab.com/d3tn/ud3tn
17. HDTN (High-rate DTN), NASA Glenn: https://github.com/nasa/HDTN
18. Wireshark – disectores TCPCLv4 y BPv7: https://www.wireshark.org/docs/dfref/t/tcpcl.html · https://www.wireshark.org/docs/dfref/b/bpv7.html
19. NASA – *Delay/Disruption Tolerant Networking*: https://www.nasa.gov/communicating-with-missions/delay-disruption-tolerant-networking/

### Repositorio del trabajo

20. Archivos de configuración, scripts, capturas y este informe (sin credenciales reales): https://github.com/santiagofr1/laboratorio-de-redes-dtn

---

## 9. Anexos

### Anexo A – Estructura de los archivos entregados

```
laboratorio-de-redes/
├── informe/
│   ├── informe.md                  ← fuente de este documento
│   ├── informe.docx                ← versión Word
│   └── informe.pdf                 ← versión PDF para distribuir
├── presentacion/
│   ├── presentacion.pptx           ← 23 diapositivas con notas del orador
│   └── presentacion.pdf            ← versión PDF
├── fuentes/                        ← generadores de la presentación y del informe
└── prototipo/
    ├── Dockerfile                  ← imagen del nodo (dtn7-rs 0.21.0)
    ├── docker-compose.yml          ← topología A–B–C
    ├── scripts/
    │   ├── demo.sh                 ← casos de prueba 1–4, resumen y limpieza
    │   └── analizar_capturas.sh    ← decodificación con tshark
    ├── resultados_demo.txt         ← salida de la última ejecución
    └── capturas/                   ← evidencia citada (las nuevas van a capturas/local/)
        ├── 01_entrega_directa.pcap (+ .resumen.txt, .detalle.txt, .hex.txt)
        ├── 02_disrupcion_store_forward.pcap (+ .resumen.txt, .detalle.txt, .hex.txt)
        └── log_nodo-{a,b,c}.txt
```

### Anexo B – Comandos útiles

```bash
# Estado de un nodo
docker exec dtn-b dtnquery info
docker exec dtn-b dtnquery peers
docker exec dtn-b dtnquery store

# Los comandos de este anexo requieren los nodos levantados (docker compose up -d)

# Enviar y recibir manualmente
echo "hola" | docker exec -i dtn-a dtnsend -r dtn://nodo-c/incoming
docker exec dtn-c dtnrecv -e incoming

# Bundle codificado sin enviarlo (para estudiar el CBOR)
echo "hola" | docker exec -i dtn-a dtnsend -D -r dtn://nodo-c/incoming

# Abrir una captura en Wireshark con TCPCL decodificado
wireshark -d tcp.port==4556,tcpcl capturas/01_entrega_directa.pcap
#  (o: Analyze → Decode As… → TCP port 4556 → TCPCL)

# Filtros de visualización útiles
#   tcpcl                       mensajes de la capa de convergencia
#   bpv7                        bundles
#   tcpcl.v4.mhdr.type == 0x07  sólo SESS_INIT
#   tcp.flags.syn==1 && tcp.flags.ack==0   intentos de conexión durante la disrupción
```

### Anexo C – Archivos de configuración completos

Son los archivos exactos del prototipo. Con ellos y el `Dockerfile` de la sección 4.3 se reconstruye todo el entorno. No contienen credenciales.

**`prototipo/docker-compose.yml`**

```yaml
# Prototipo DTN: tres nodos en línea, A y C nunca comparten red.
#   [nodo-a] --- red_ab (10.10.1.0/24) --- [nodo-b] --- red_bc (10.10.2.0/24) --- [nodo-c]
# B actúa como nodo intermedio ("data mule" / relevo) con almacenamiento persistente.
name: dtn-lab

x-nodo: &nodo
  image: dtn7-node:0.21.0
  restart: "no"               # no vuelven solos al reiniciar la compu
  cap_add: [NET_RAW]          # sólo para tcpdump; sin NET_ADMIN
  volumes:
    - ./capturas:/capturas

services:
  nodo-a:
    <<: *nodo
    container_name: dtn-a
    hostname: nodo-a
    command: >
      -n nodo-a -W /data -D sled -r epidemic --disable_nd -j 5s -U
      -C tcp:port=4556
      -s tcp://10.10.1.20:4556/nodo-b
      -e incoming
    networks:
      red_ab: { ipv4_address: 10.10.1.10 }
    ports: ["127.0.0.1:3001:3000"]

  nodo-b:
    <<: *nodo
    container_name: dtn-b
    hostname: nodo-b
    command: >
      -n nodo-b -W /data -D sled -r epidemic --disable_nd -j 5s -U
      -C tcp:port=4556
      -s tcp://10.10.1.10:4556/nodo-a
      -s tcp://10.10.2.30:4556/nodo-c
      -e incoming
    networks:
      red_ab: { ipv4_address: 10.10.1.20 }
      red_bc: { ipv4_address: 10.10.2.20 }
    ports: ["127.0.0.1:3002:3000"]

  nodo-c:
    <<: *nodo
    container_name: dtn-c
    hostname: nodo-c
    command: >
      -n nodo-c -W /data -D sled -r epidemic --disable_nd -j 5s -U
      -C tcp:port=4556
      -s tcp://10.10.2.20:4556/nodo-b
      -e incoming
    networks:
      red_bc: { ipv4_address: 10.10.2.30 }
    ports: ["127.0.0.1:3003:3000"]

networks:
  red_ab:
    ipam: { config: [ { subnet: 10.10.1.0/24 } ] }
  red_bc:
    ipam: { config: [ { subnet: 10.10.2.0/24 } ] }
```

**`prototipo/scripts/demo.sh`**

```bash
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
```

**`prototipo/scripts/analizar_capturas.sh`**

```bash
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
```

---

### Anexo D – Glosario

| Término | Significado |
|---|---|
| **Bundle** | Unidad de datos del Bundle Protocol: un mensaje completo con sus bloques, codificado en CBOR |
| **BP / BPv7** | *Bundle Protocol*, versión 7 (RFC 9171): la capa que agrega DTN entre la aplicación y el transporte |
| **BPSec** | Seguridad del Bundle Protocol (RFC 9172): bloques de integridad (BIB) y de confidencialidad (BCB) |
| **CBOR** | *Concise Binary Object Representation* (RFC 8949): formato binario compacto, parecido a un JSON binario |
| **CLA / capa de convergencia** | Adaptador que lleva los bundles sobre un transporte concreto (TCP, UDP, LTP) |
| **Contacto** | Intervalo de tiempo en el que dos nodos pueden comunicarse |
| **Data mule** | Nodo móvil que transporta datos físicamente entre zonas sin conexión, como el colectivo del escenario |
| **EID** | *Endpoint ID*: nombre lógico de un nodo o servicio, como `dtn://nodo-c/incoming`, independiente de la IP |
| **Janitor** | Tarea periódica de dtn7-rs que reintenta los bundles pendientes y borra los vencidos (`-j 5s`) |
| **Lifetime** | Tiempo de vida de un bundle; al vencer, cualquier nodo lo descarta |
| **Store-carry-and-forward** | Guardar el bundle en disco, transportarlo si el nodo se mueve y reenviarlo cuando hay contacto |
| **TCPCLv4** | *TCP Convergence Layer* versión 4 (RFC 9174): la capa de convergencia sobre TCP, puerto 4556 |
