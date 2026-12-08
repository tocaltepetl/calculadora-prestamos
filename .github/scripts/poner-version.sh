#!/usr/bin/env bash
# Pone la versión en el pie de cada página (`<span class="ver">…</span>`) de public/**/index.html
# y falla si alguna página no tiene el marcador.
#
# Uso: poner-version.sh vX.Y.Z
set -euo pipefail
version=${1:?falta la versión}
mapfile -t paginas < <(find public -name index.html | sort)
[ "${#paginas[@]}" -gt 0 ] || { echo "::error::No hay páginas en public/."; exit 1; }
for p in "${paginas[@]}"; do
  sed -i -E "s|(class=\"ver\"[^>]*>)[^<]*(</span>)|\1$version\2|" "$p"
  grep -q ">$version</span>" "$p" || { echo "::error::No se encontró el marcador de versión en $p."; exit 1; }
  echo "$p → $version"
done
