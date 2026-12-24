#!/bin/sh
# Vercel corre esto antes de cada build: exit 0 = no publicar, exit 1 = publicar.
# Si el commit del último deploy no está en el clon (Vercel clona solo los últimos commits
# y el robot hace uno cada 15 minutos), se publica en lugar de fallar con "bad object".
if ! git cat-file -e "$VERCEL_GIT_PREVIOUS_SHA^{commit}" 2>/dev/null; then
  echo "No está el commit del último deploy: se publica."
  exit 1
fi
# Solo cambiaron archivos internos que no modifican ninguna página: no se publica.
git diff --quiet "$VERCEL_GIT_PREVIOUS_SHA" HEAD -- . ':(exclude)data/instagram.json' ':(exclude)data/tiktok.json' ':(exclude)data/ig-series-estado.json' ':(exclude)data/estado.json'
