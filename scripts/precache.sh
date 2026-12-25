#!/bin/sh
# Regenerate docs/precache.json after adding or changing pages. The version is a
# hash of every file, so installed phones pick up changes on their next visit.
set -e
cd "$(dirname "$0")/../docs"
files=$(find . -type f ! -name precache.json ! -name sw.js ! -name '*.md' ! -name '.*' | sed 's|^\./||' | sort)
version=$(cat $files | sha256sum | cut -c1-12)
{
	printf '{"version":"%s","files":[' "$version"
	printf '%s\n' $files | sed 's/.*/"&"/' | paste -sd, -
	printf ']}\n'
} > precache.json
echo "precache.json: $(printf '%s\n' $files | wc -l) files, version $version"
