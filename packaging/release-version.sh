#!/usr/bin/env bash
# Prints the version to build: the release tag without its "v", or 0.0.0 without
# a tag. Refuses tags that must not become a release. Usage: release-version.sh [TAG]
set -euo pipefail

tag=${1:-}
if [ -z "$tag" ]; then
  echo 0.0.0
  exit
fi
if [[ ! $tag =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo "$tag is not a version like v0.1.0." >&2
  exit 1
fi
if ! git merge-base --is-ancestor "$tag" origin/main; then
  echo "$tag is not on main." >&2
  exit 1
fi
echo "${tag#v}"
