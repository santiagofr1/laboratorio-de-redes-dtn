# Redes Tolerantes a Demoras y Disrupciones (DTN)

Trabajo práctico de Laboratorio de Redes – Noviembre de 2026

Integrantes: Santiago Frances y Felipe Arbinzetti

Armamos un prototipo de red DTN con Bundle Protocol v7 (RFC 9171) usando dtn7-rs sobre TCPCLv4 (RFC 9174). Son tres nodos en contenedores Docker: nodo-a y nodo-c nunca están en la misma red, y nodo-b hace de relevo guardando los bundles hasta que puede entregarlos.

En el repositorio están:

- `informe/`: el informe en PDF y en Word.
- `presentacion/`: la presentación en PowerPoint y en PDF.
- `prototipo/`: el Dockerfile, el docker-compose, los scripts de la demo y las capturas de tráfico que usamos en el informe.

Para correr la demo:

```bash
cd prototipo
docker build -t dtn7-node:0.21.0 .
./scripts/demo.sh
```
