#!/bin/sh
# Rebuild the disposable local mirror database from the archival snapshot (never touches production).
set -e
H=${MIRROR_HOST:-/tmp}; P=${MIRROR_PORT:-54329}
psql -h "$H" -p "$P" -U postgres -qc "drop database if exists mirror" -c "create database mirror"
python3 -I "$(dirname "$0")/build_mirror.py"
