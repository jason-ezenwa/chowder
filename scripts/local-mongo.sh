#!/bin/bash
set -e

# A single-node replica set for this checkout (Better Auth needs transactions),
# on a port away from any MongoDB on 27017. Needs mongod and mongosh.

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DATA_DIR="$REPO_ROOT/.mongo-data"
PORT="${LOCAL_MONGO_PORT:-27018}"
DATABASE="$(node -e "process.stdout.write(require('$REPO_ROOT/packages/contracts/dist/cjs/index.js').DATABASE_NAME)" 2>/dev/null || echo app-db)"

ping() {
  mongosh --quiet --port "$PORT" --eval 'quit(db.adminCommand({ping:1}).ok ? 0 : 2)' >/dev/null 2>&1
}

case "$1" in
  start)
    mkdir -p "$DATA_DIR"

    if ! ping; then
      mongod --replSet rs0 --port "$PORT" --bind_ip 127.0.0.1 --dbpath "$DATA_DIR" \
        --logpath "$DATA_DIR/mongod.log" --pidfilepath "$DATA_DIR/mongod.pid" --fork >/dev/null
    fi

    until ping; do sleep 1; done

    mongosh --quiet --port "$PORT" --eval "try { rs.status() } catch { rs.initiate({_id:'rs0',members:[{_id:0,host:'127.0.0.1:${PORT}'}]}) }" >/dev/null

    until mongosh --quiet --port "$PORT" --eval 'quit(db.hello().isWritablePrimary ? 0 : 2)' >/dev/null 2>&1; do
      sleep 1
    done

    echo "MongoDB is running. Put this in apps/server/.env:"
    echo "MONGODB_URI=mongodb://127.0.0.1:${PORT}/${DATABASE}?replicaSet=rs0"
    ;;
  stop)
    if ping; then
      mongosh --quiet --port "$PORT" --eval 'db.getSiblingDB("admin").shutdownServer()' >/dev/null 2>&1 || true
      echo "MongoDB stopped."
    else
      echo "MongoDB is not running on port ${PORT}."
    fi
    ;;
  *)
    echo "Usage: scripts/local-mongo.sh start|stop" >&2
    exit 1
    ;;
esac
