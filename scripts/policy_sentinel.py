"""STEM-08 policy-drift sentinel. Advisory, never grants PASS or deletes gates.

Run on a native checkout: python policy_sentinel.py --root PATH
Optional --apply-known repairs ONLY a recognized stale positive witness, never
the native gate or ledger. Run the repository's existing CI after any repair.
"""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys

# Signals are candidates for causal review, NOT adjudicated policy violations.
# Quotas, immutable historical cohorts, security and exact evidence identities
# can legitimately be fixed. Preserve those; examine scope and dependency.
RULES = (
 ("DEP-01", re.compile(r"(?:length|size|count|registered_pass|semantic_pass|remaining|total|len\([^)\n]+\))\s*(?:===|!==|==|!=)\s*(?:439|450|375|150|989|1289|24|75)\b|\b(?:assert\.equal|assertEqual|toBe)\s*\([^\n]{0,180}\b(?:439|450|375|150|989|1289|24|75)\b"),
  "Fixed population equality: distinguish historical witness or contractual quota from growing inventory."),
 ("DEP-04", re.compile(r"(?:dependency_hashes|dependency_hash|staleDeps|DEPENDENCY_CHANGED|source_blob_pins|base_ledger|git_blob_dependencies).{0,130}(?:!==|===|!=|==|throw|revalid|block|need\(|require\()|(?:need|require|assert)\(.{0,130}(?:dependency_hashes|source_blob_pins|base_ledger)"),
  "Dependency pin or invalidation: review criterion/scope impact and preservation of compatible evidence."),
 ("DEP-05", re.compile(r"(?:publication|published|activation|admission|adjudication|RDG_READY).{0,120}(?:required|pending|throw|blocked|!==|===|need\(|require\()|(?:need|require|assert)\(.{0,130}(?:publication|activation|RDG_READY)"),
  "Lifecycle gate: check for a circular prerequisite; preserve admission/publication/activation authority."),
 ("DEP-08", re.compile(r"(?:scope|subtopic|bankVersion|block_id|criteria_revision|denominator|catalog).{0,90}(?:===|!==|==|!=).{0,100}(?:Operaciones|MAT-ARIT-01|NATURALES-01|7\.10|7\.11|[\"']3[\"'])|(?:denominator|target_total)\s*[:=]\s*(?:None|null)\b"),
  "Scope/revision/denominator pin: confirm adapter is historical or has current macro coverage."),
 ("DEP-12", re.compile(r"(?:s\.build|scripts\.build|pkg\.scripts\.build)\s*(?:!==|===|!=|==)\s*[\"']|(?:syntaxFingerprint|fingerprint)\(.{0,50}(?:assert\.match|toMatch)"),
  "Fixed build/fingerprint assumption: changed valid builds must fall back safely, not fail unrelated witnesses."),
)
PREFIXES = ("scripts/", "qa/", "src/", "tests/", ".github/workflows/", "sistema-maestro/")
EXTENSIONS = {".py", ".js", ".mjs", ".cjs", ".ts", ".tsx", ".sh", ".yml", ".yaml"}
EXCLUDE = {"fixtures", "evidence", "generated", "node_modules", "dist", "archive", "__pycache__"}
OLD = "  const pkg=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));\n  const write="
NEW = "  // Positive witness is the supported optimization contract, not the evolving app build.\n  const pkg={type:'module',scripts:{'check:syntax':'node scripts/check-syntax.mjs',build:'npm run check:syntax && npm run check:m1 && node scripts/build-current.mjs'}};\n  const write="
OLD_NEG = "  pkg.scripts.prebuild='echo extra';write();assert.equal(syntaxFingerprint(cwd),null);"
NEW_NEG = "  pkg.scripts.build+=' && node scripts/publish-study-c09.mjs';write();assert.equal(syntaxFingerprint(cwd),null);\n  pkg.scripts.build='npm run check:syntax && npm run check:m1 && node scripts/build-current.mjs';write();\n"+OLD_NEG
BASE_BUILD = "npm run check:syntax && npm run check:m1 && node scripts/build-current.mjs"
WITNESS = "tests/qa-module.test.js"

def sha(data):
    return hashlib.sha256(data).hexdigest()

def tracked(root):
    p = subprocess.run(["git", "-C", str(root), "ls-files", "-z"], check=True, capture_output=True)
    return sorted(set(x.decode("utf-8") for x in p.stdout.split(b"\0") if x))

def index_source_blobs(root):
    # The index can differ from HEAD even when worktree bytes equal HEAD.
    p = subprocess.run(["git", "-C", str(root), "ls-files", "--stage", "-z"],
                       check=True, capture_output=True)
    result = {}
    for record in p.stdout.split(b"\0"):
        if not record:
            continue
        header, name = record.split(b"\t", 1)
        mode, oid, stage = header.decode("ascii").split()
        path = name.decode("utf-8")
        if source_path(path):
            result.setdefault(path, []).append((mode, oid, stage))
    return result

def head_source_blobs(root, head):
    # Resolve committed source identity once, independently of index/stat cache.
    p = subprocess.run(["git", "-C", str(root), "ls-tree", "-r", "-z", head],
                       check=True, capture_output=True)
    result = {}
    for record in p.stdout.split(b"\0"):
        if not record:
            continue
        header, name = record.split(b"\t", 1)
        mode, kind, oid = header.decode("ascii").split()
        path = name.decode("utf-8")
        if source_path(path):
            result[path] = (mode, kind, oid)
    return result

def committed_blob_matches(data, identity, mode):
    if not identity or identity[0] != mode or identity[1] != "blob":
        return False
    oid = identity[2]
    if len(oid) not in (40, 64):
        return False
    h = hashlib.sha1() if len(oid) == 40 else hashlib.sha256()
    h.update(("blob %d\0" % len(data)).encode("ascii"))
    h.update(data)
    return h.hexdigest() == oid

def source_path(path):
    p = Path(path)
    return (path.startswith(PREFIXES) and p.suffix in EXTENSIONS
            and not EXCLUDE.intersection(p.parts)
            and p.name not in {"policy_sentinel.py", "test_stem_policy_sentinel.py"})

def signals(path, text):
    found = []
    for n, line in enumerate(text.splitlines(), 1):
        if line.lstrip().startswith(("//", "#", "*")):
            continue
        for code, pattern, reason in RULES:
            if pattern.search(line):
                found.append({"rule": code, "path": path, "line": n,
                              "reason": reason, "disposition": "REVIEW_NOT_VIOLATION"})
    return found

def repair_known(root, apply=False):
    """Exact preconditions; never patch an unknown version or a production gate."""
    paths = [WITNESS, "scripts/qa-module.mjs", "package.json"]
    try:
        for name in paths:
            p = root / name
            if p.is_symlink() or p.resolve() != p or not p.is_file():
                return {"state": "NOT_APPLICABLE"}
        witness = (root / WITNESS).read_bytes()
        t = witness.decode("utf-8")
        runner = (root / paths[1]).read_text(encoding="utf-8")
        pkg = json.loads((root / paths[2]).read_text(encoding="utf-8"))
        if (t.count(OLD) != 1 or t.count(OLD_NEG) != 1 or
            "const a=syntaxFingerprint(cwd);assert.match(a,/^[a-f0-9]{64}$/);" not in t or
            "s.build!=='"+BASE_BUILD+"'" not in runner or
            pkg["scripts"]["build"] != BASE_BUILD+" && node scripts/publish-study-c09.mjs"):
            return {"state": "NOT_APPLICABLE_OR_ALREADY_REPAIRED"}
        updated = t.replace(OLD, NEW, 1).replace(OLD_NEG, NEW_NEG, 1).encode()
        if apply:
            # Refuse a moving file; preserve unrelated user changes.
            if (root / WITNESS).read_bytes() != witness:
                return {"state": "CONCURRENT_CHANGE_REFUSED"}
            (root / WITNESS).write_bytes(updated)
        return {"state": "REPAIRED_REQUIRES_NATIVE_CI" if apply else "KNOWN_REPAIR_AVAILABLE",
                "path": WITNESS, "before_sha256": sha(witness), "after_sha256": sha(updated),
                "new_pass": 0, "gate_removed": False}
    except (OSError, UnicodeError, KeyError, ValueError, TypeError):
        return {"state": "NOT_APPLICABLE_OR_UNREADABLE"}

def scan(root, apply=False):
    root = Path(root).resolve()
    head = subprocess.run(["git","-C",str(root),"rev-parse","HEAD"],check=True,capture_output=True,text=True).stdout.strip()
    files = tracked(root)
    repair = repair_known(root, apply)
    committed = head_source_blobs(root, head)
    indexed = {name for name in files if source_path(name)}
    # Report deleted or newly indexed source too; no silent shrinking of scope.
    index_before = index_source_blobs(root)
    source_changes = set(committed) ^ indexed
    for name, entries in index_before.items():
        identity = committed.get(name)
        if not identity or entries != [(identity[0], identity[2], '0')]:
            source_changes.add(name)
    findings, errors, hashes = [], [], {}
    for name in sorted(set(committed) | indexed):
        try:
            p = root / name
            if p.is_symlink() or p.resolve() != p:
                raise ValueError("noncanonical path")
            data = p.read_bytes()
            text = data.decode("utf-8")
            hashes[name] = sha(data)
            mode = "100755" if p.stat().st_mode & 0o100 else "100644"
            if not committed_blob_matches(data, committed.get(name), mode):
                source_changes.add(name)
            findings.extend(signals(name, text))
        except (OSError, ValueError, UnicodeError):
            errors.append(name)
            source_changes.add(name)
    end_head = subprocess.run(["git","-C",str(root),"rev-parse","HEAD"],check=True,capture_output=True,text=True).stdout.strip()
    end_indexed = {name for name in tracked(root) if source_path(name)}
    source_changes.update(indexed ^ end_indexed)
    index_after = index_source_blobs(root)
    source_changes.update(name for name in set(index_before) | set(index_after)
                          if index_before.get(name) != index_after.get(name))
    matches_head = head == end_head and not source_changes and not errors
    return {"authority": "ADVISORY_NO_PASS_NO_GATE_REMOVAL", "head": head,
            "end_head": end_head, "checkout_matches_head": matches_head,
            "source_changes": sorted(source_changes),
            "tracked": len(files), "scanned": len(hashes), "unreadable": errors,
            "scope_complete": not errors and head == end_head and indexed == end_indexed and index_before == index_after,
            "source_digest": sha(json.dumps(hashes,sort_keys=True).encode()),
            "findings": findings, "known_repair": repair,
            "limits": "Heuristic line-level signals over observed source bytes, not a semantic proof. Untracked files are excluded; a modified checkout is not evidence for HEAD. Review every signal; validate all changes in native CI."}

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--root", default=".")
    p.add_argument("--apply-known", action="store_true")
    p.add_argument("--github-warnings", action="store_true")
    p.add_argument("--output")
    a = p.parse_args()
    result = scan(a.root, a.apply_known)
    if a.github_warnings:
        # Group by file/rule to avoid flooding CI, retain every match in JSON.
        emitted = set()
        for row in result["findings"]:
            key = (row["path"],row["rule"])
            if key in emitted:
                continue
            emitted.add(key)
            if len(emitted)>40:
                continue
            print("::warning file="+row["path"]+",line="+str(row["line"])+"::"+row["rule"]+" "+row["reason"],file=sys.stderr)
        print('STEM_POLICY_DRIFT scanned=%d findings=%d file_rule_groups=%d unreadable=%d' % (result['scanned'],len(result['findings']),len(emitted),len(result['unreadable'])),file=sys.stderr)
    report = json.dumps(result, ensure_ascii=False, indent=2)+"\n"
    if a.output:
        Path(a.output).write_text(report,encoding="utf-8")
    else:
        print(report,end="")

if __name__ == "__main__":
    main()
