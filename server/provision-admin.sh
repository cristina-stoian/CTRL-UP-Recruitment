#!/usr/bin/env bash
set +x
set +a
set -euo pipefail

if [[ $# != 2 || ! -t 0 ]]; then
    echo 'Usage from an interactive terminal: bash provision-admin.sh CONFIG EMAIL' >&2
    exit 1
fi

unset operations_password
trap 'unset operations_password' EXIT
IFS= read -r -s -p 'New staging password (16–72 bytes): ' operations_password
printf '\n' >&2
builtin printf '%s\n' "$operations_password" |
    php "$(dirname "$0")/provision-admin.php" "$1" "$2"
