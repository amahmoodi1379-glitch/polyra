#!/bin/sh
# Start-up on the server: bring the database to the latest migration, refresh settings, then serve.
# If a migration fails the app does not start, so it never runs against an old database shape.
set -e
# The host mounts the storage disk (sound files, scene pictures) as root's folder, and the app runs as `node`: started as
# root, the start makes the folder and its folders the app's, then runs this script again as `node` (DECISIONS.md
# 6 Dec 2026). Started as anyone else it goes straight on.
if [ "$(id -u)" = "0" ]; then
  storage="${STORAGE_DIR:-/app/storage}"
  mkdir -p "$storage"
  find "$storage" -maxdepth 2 -type d ! -user node -exec chown node:node {} + \
    || echo "The storage folder $storage could not be given to the app; sound files cannot be saved."
  export HOME=/home/node
  exec setpriv --reuid=node --regid=node --init-groups "$0" "$@"
fi
node node_modules/prisma/build/index.js migrate deploy
node node_modules/tsx/dist/cli.mjs scripts/seed/index.ts
# DEMO_CONTENT=fr puts the French demo in for testers once; DEMO_CONTENT=remove takes it out (with testers'
# progress on it) before teachers build the real French content. A failure here never keeps the app down.
if [ "${DEMO_CONTENT:-}" = "fr" ]; then
  node node_modules/tsx/dist/cli.mjs scripts/demo.ts load || echo "The demo was not loaded."
elif [ "${DEMO_CONTENT:-}" = "remove" ]; then
  node node_modules/tsx/dist/cli.mjs scripts/demo.ts remove || echo "The demo was not removed."
fi
# Where the app and the work beside it run (scripts/server/processors.ts, DECISIONS.md 6 Dec 2026). The host gives the
# whole service one share of the processor, and the lowest priority only counts between processes on the same processor:
# with a share below two processors the app, the content load and the machine voice all run on one, so the app gets
# nearly every moment it wants and the voice only what is left. PIN_PROCESSORS=off leaves every process free.
app_pin=""
voice_pin=""
if [ "${PIN_PROCESSORS:-on}" != "off" ]; then
  plan=$(node node_modules/tsx/dist/cli.mjs scripts/server/processors.ts || true)
  app_cpus=$(echo "$plan" | sed -n 's/^app=\([0-9,]*\)$/\1/p')
  voice_cpu=$(echo "$plan" | sed -n 's/^voice=\([0-9]*\)$/\1/p')
  if [ -n "$app_cpus" ] && taskset -c "$app_cpus" true 2>/dev/null; then app_pin="taskset -c $app_cpus"; fi
  if [ -n "$voice_cpu" ] && taskset -c "$voice_cpu" true 2>/dev/null; then voice_pin="taskset -c $voice_cpu"; fi
fi
# In the background, one after the other so their memory never adds up (DECISIONS.md 2 Dec 2026):
#
# 1. The content packs (content/<language>/, written by Claude), at the lowest CPU priority and waiting before each
#    part while people use the app: only what is new since the last start, approved and published when ready. A
#    language whose files and loader code are the ones of its last complete load is not built again
#    (--skip-unchanged). The heap is held small: the first load into an empty database otherwise grows to about
#    1.5 GB. CONTENT_PACKS=off skips it.
# 2. The machine-voice generator (scripts/audio/worker.ts), so learners never wait for it: on one processor
#    (Piper then speaks with one thread; the app's own when the share is small), at the lowest CPU priority, using
#    the disk only when nothing else does, and resting between files. At each start it looks for sound files the
#    database lists but the disk lacks and has them made again. If it stops it starts again a minute later and
#    carries on where it left off. AUDIO_GENERATOR=off keeps it from starting.
(
  if [ "${CONTENT_PACKS:-on}" != "off" ]; then
    NODE_OPTIONS="--max-old-space-size=448" $app_pin nice -n 19 node node_modules/tsx/dist/cli.mjs scripts/content/load.ts --skip-unchanged \
      || echo "Some content packs were not loaded (see «خطاها»); the next start goes on from where they stopped."
  fi
  if [ "${AUDIO_GENERATOR:-on}" != "off" ]; then
    low="$voice_pin nice -n 19"
    if ionice -c 3 true 2>/dev/null; then low="$low ionice -c 3"; fi
    while true; do
      $low node --import tsx scripts/audio/worker.ts || echo "The machine-voice generator stopped; it starts again in a minute."
      sleep 60
    done
  fi
) &
# exec: Next.js becomes the main process and shuts down cleanly when the host stops it. Its heap is held at 768 MB
# (APP_HEAP_MB changes it) so the app, the content loader and the voice generator fit the service's memory together;
# with the learner content kept once per process the app needs about 300 MB (DECISIONS.md 3 Dec 2026).
export NODE_OPTIONS="${NODE_OPTIONS:-} --max-old-space-size=${APP_HEAP_MB:-768}"
exec $app_pin node node_modules/next/dist/bin/next start --port "${PORT:-3000}"
