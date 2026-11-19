#!/bin/sh
# Runs a command with the repo's .env loaded, so a package.json script can read a port as
# $JLMR_METRO_PORT instead of writing the number (PROJECT.md D13).
#
# Pass the command as one quoted string, so the variables expand after the file loads:
#   ../scripts/with-env.sh 'expo start --port $JLMR_METRO_PORT'
set -e

root=$(cd "$(dirname "$0")/.." && pwd)
if [ ! -f "$root/.env" ]; then
  echo "No .env at the repo root. Copy .env.example to .env." >&2
  exit 1
fi

set -a
. "$root/.env"
set +a

exec sh -c "$*"
