# Imagen de nodo DTN basada en dtn7-rs (Bundle Protocol v7, RFC 9171)
FROM rust:1-bookworm AS builder
ARG DTN7_VERSION=0.21.0
RUN cargo install dtn7 --version ${DTN7_VERSION} --locked

FROM debian:bookworm-slim
RUN apt-get update && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
      tcpdump procps iproute2 iputils-ping curl ca-certificates tshark \
    && rm -rf /var/lib/apt/lists/*
COPY --from=builder /usr/local/cargo/bin/dtn* /usr/local/bin/
WORKDIR /data
EXPOSE 3000 4556 16162
ENTRYPOINT ["dtnd"]
