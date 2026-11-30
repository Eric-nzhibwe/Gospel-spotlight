#!/usr/bin/env bash
# Gospel Spotlight 2027 – Render Build Script
# Static site: nothing to compile, just verify the entry point exists.

echo "Gospel Spotlight 2027 – Static build"
echo "Checking entry point..."

if [ ! -f "index.html" ]; then
  echo "ERROR: index.html not found"
  exit 1
fi

echo "Build complete. Ready to serve."
