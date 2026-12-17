#!/usr/bin/env bash
# Roda cada seção num processo separado, com pausa, para evitar o rebaixamento de CPU
# que o Windows aplicou neste notebook após ~3 s de carga contínua (ver bench.mjs).
cd "$(dirname "$0")"
N=${1:-400}; SEED=${2:-2026}; PAUSE=${3:-20}
for s in A B1 B2 C D1 D2 E; do
  node bench.mjs "$N" "$SEED" "$s"
  sleep "$PAUSE"
done
