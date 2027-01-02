"""Move the old, unencrypted sportsbook artifacts (sgo-prices-<run>) into one encrypted archive. Used by sgo-archive.yml.
  python3 sgo_archive.py fetch  <dir>   download every old artifact byte for byte and write index.json
  python3 sgo_archive.py delete <dir>   delete an old artifact only if its copy in <dir> matches GitHub's checksum
"""
import hashlib, json, os, re, subprocess, sys
R = os.environ["GITHUB_REPOSITORY"]
def gh(*a): return subprocess.run(["gh", "api", *a], check=True, capture_output=True).stdout
def old():
    rows, page = [], 1
    while True:
        a = json.loads(gh(f"repos/{R}/actions/artifacts?per_page=100&page={page}"))["artifacts"]
        rows += [x for x in a if re.fullmatch(r"sgo-prices-\d+", x["name"]) and not x["expired"]]
        if len(a) < 100: return rows
        page += 1
def sha(b): return "sha256:" + hashlib.sha256(b).hexdigest()
def verified(x, d, index):
    p = f"{d}/{x['id']}.zip"
    if not os.path.exists(p) or not x.get("digest"): return False
    return sha(open(p, "rb").read()) == x["digest"] == index.get(str(x["id"]), {}).get("sha256")
if __name__ == "__main__":
    mode, d = sys.argv[1], sys.argv[2]
    if mode == "fetch":
        os.makedirs(d, exist_ok=True); index, bad = {}, 0
        for x in old():
            b = gh(f"repos/{R}/actions/artifacts/{x['id']}/zip"); h = sha(b)
            if h != x.get("digest"): print("checksum differs or is missing:", x["id"]); bad += 1
            open(f"{d}/{x['id']}.zip", "wb").write(b); index[x["id"]] = {"name": x["name"], "created": x["created_at"], "sha256": h}
        json.dump(index, open(f"{d}/index.json", "w")); print(f"copied {len(index)} artifacts, {bad} without a matching checksum")
        sys.exit(1 if bad or not index else 0)
    elif mode == "delete":
        index = json.load(open(f"{d}/index.json")); done = kept = 0
        for x in old():
            if verified(x, d, index): gh("-X", "DELETE", f"repos/{R}/actions/artifacts/{x['id']}"); done += 1
            else: print("kept, no verified copy:", x["id"]); kept += 1
        print(f"deleted {done}, kept {kept}"); sys.exit(1 if kept else 0)
    else: sys.exit("usage: sgo_archive.py fetch|delete <dir>")
