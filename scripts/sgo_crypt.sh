#!/usr/bin/env bash
# Encrypt or decrypt the saved sportsbook prices. The password is the repository secret SGO_KEY, read from the environment.
# If that key is ever replaced, files encrypted with the old key can only be opened with the old key.
#   sgo_crypt.sh encrypt <file listing paths, one per line> <out.tar.gpg>
#   sgo_crypt.sh decrypt <in.tar.gpg> <directory>
set -euo pipefail
[ -n "${SGO_KEY:-}" ] || { echo "SGO_KEY is not set" >&2; exit 1; }
[ "${#SGO_KEY}" -ge 20 ] || { echo "SGO_KEY is too short to protect the files" >&2; exit 1; }
G=(gpg --batch --yes --quiet --no-symkey-cache --pinentry-mode loopback --passphrase-fd 3)
case "${1:-}" in
  encrypt)
    tar -cf - -T "$2" | "${G[@]}" --symmetric --cipher-algo AES256 --s2k-digest-algo SHA512 --s2k-count 65011712 -o "$3" 3<<<"sgo-archive:$SGO_KEY"
    # Open it again and compare before anyone relies on it.
    "${G[@]}" --decrypt "$3" 3<<<"sgo-archive:$SGO_KEY" | tar -df - >/dev/null || { echo "check after encrypting failed" >&2; rm -f "$3"; exit 1; }
    ;;
  decrypt) mkdir -p "$3"; "${G[@]}" --decrypt "$2" 3<<<"sgo-archive:$SGO_KEY" | tar -xf - -C "$3" ;;
  *) echo "usage: sgo_crypt.sh encrypt|decrypt ..." >&2; exit 2 ;;
esac
