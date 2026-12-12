#!/bin/sh
# Local checkpoint watcher. Only rebuild a stable revision. No publication or credentials.
cd "$(dirname "$0")" || exit 1
set -eu
fingerprint(){ find src db drizzle .openai -type f -print | LC_ALL=C sort | xargs shasum | cat - package.json build.js worker.js tests.js | shasum; }
prev=''
while :; do
 key=$(fingerprint)
 if [ "$prev" != "$key" ]; then
  if [ -s src/depot.js ] && grep -q 'depot.js' src/main.js && npm test && node rig-test.js && node expansion-test.js && npm run build; then
   echo "Checked $key"; prev=$key
   echo "$key" > /tmp/t3-passed
  else
   echo "Waiting for complete revision"
  fi
 fi
 [ "${1:-}" = --watch ] || { [ "$prev" = "$key" ] && exit 0; exit 1; }
 sleep 15
done
