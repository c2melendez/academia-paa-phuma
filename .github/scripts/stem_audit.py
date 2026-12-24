#!/usr/bin/env python3
"""Auditoría STEM horaria — independiente de lo que reporte el agente.

Cuenta, para una ventana [INICIO, FIN) en UTC, solo lo que GitHub registra:
  - commits nuevos (committer.date dentro de la ventana) en cualquier rama
  - runs de Actions creados en la ventana (excluye esta auditoría y los cron)
  - PR integrados (merged_at dentro de la ventana)
  - comentarios publicados en issues/PR (trazabilidad, no cuenta como trabajo)

Y calcula un veredicto mecánico. No modifica código, ramas ni PR.

Variables de entorno:
  GITHUB_REPOSITORY  owner/repo (lo pone Actions)
  AUDIT_SINCE/AUDIT_UNTIL  ISO-8601 UTC opcionales; si faltan, se usa la
                     última ventana cerrada de 60 min que termina en :55
  AUDIT_POST         "1" para comentar en el issue de auditoría
  GITHUB_STEP_SUMMARY  ruta del resumen del job (lo pone Actions)
"""
import json
import os
import re
import subprocess
import sys
from datetime import datetime, timedelta, timezone
from urllib.parse import urlsplit

REPO = os.environ["GITHUB_REPOSITORY"]
SELF_WORKFLOW = ".github/workflows/stem-audit.yml"
ISSUE_TITLE = "Auditoría STEM horaria"
BOT_LOGINS = {"github-actions[bot]"}
TGU = timezone(timedelta(hours=-6))
PASS = "✅ EJECUCIÓN TÉCNICA VERIFICABLE"
FAILED = "🔴 BLOQUEADO: CI fallido o interrumpido"
PENDING = "🟠 CAMBIO CON VALIDACIÓN PENDIENTE"
UNVERIFIED = "🟠 REVIEW: actividad sin CI satisfactorio verificable"
OLD_RUNS = "🟡 SOLO RUNS SOBRE SHA PREVIOS (no cuenta como avance)"
TRACE = "⚠️ SOLO TRAZABILIDAD: comentarios sin commits, runs ni integraciones"
IDLE = "⚪ SIN ACTIVIDAD"
FAILED_CONCLUSIONS = {"failure", "cancelled", "timed_out", "action_required",
                      "startup_failure", "stale"}


def gh_output(*args):
    out = subprocess.run(["gh", "api", *args], capture_output=True, text=True)
    if out.returncode != 0:
        raise RuntimeError(f"gh api {' '.join(args)}: {out.stderr.strip()}")
    return out.stdout.strip()


def gh(*args):
    return json.loads(gh_output(*args))


def collection(path, key=None, *, count_key=None, identity="id", older_than=None):
    """Follow GitHub's next links and verify reported totals when available."""
    separator = "&" if "?" in path else "?"
    endpoint = f"{path}{separator}per_page=100"
    rows, totals = [], set()
    seen = set()
    while endpoint:
        if endpoint in seen:
            raise ValueError(f"Paginación circular para {path}")
        seen.add(endpoint)
        headers, separator, body = gh_output("--include", endpoint).partition("\n\n")
        if not separator:
            raise ValueError(f"Respuesta sin cabeceras y cuerpo para {path}")
        page = json.loads(body)
        items = page if key is None else page[key]
        if not isinstance(items, list):
            raise ValueError(f"Página inválida para {path}")
        rows.extend(items)
        if count_key is not None:
            totals.add(page[count_key])
        if older_than is not None and items and older_than(items[-1]):
            break
        link = next((line for line in headers.splitlines() if line.lower().startswith("link:")), "")
        target = re.search(r'<([^>]+)>;\s*rel="next"', link)
        if not target:
            break
        next_url = urlsplit(target[1])
        if (next_url.scheme, next_url.netloc) != ("https", "api.github.com"):
            raise ValueError(f"Enlace de paginación inesperado para {path}")
        endpoint = next_url.path.lstrip("/") + ("?" + next_url.query if next_url.query else "")
    if len({row[identity] for row in rows}) != len(rows) or (
        count_key is not None and totals != {len(rows)}
    ):
        raise ValueError(f"Inventario incompleto o duplicado para {path}")
    return rows


def iso(dt):
    return dt.strftime("%Y-%m-%dT%H:%M:%SZ")


def parse(s):
    return datetime.strptime(s, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)


def window():
    s, u = os.environ.get("AUDIT_SINCE"), os.environ.get("AUDIT_UNTIL")
    if bool(s) != bool(u):
        raise ValueError("AUDIT_SINCE y AUDIT_UNTIL deben proporcionarse juntos")
    if s and u:
        start, end = parse(s), parse(u)
        if start >= end:
            raise ValueError("La ventana debe tener inicio anterior al fin")
        return start, end
    now = datetime.now(timezone.utc)
    end = now.replace(minute=55, second=0, microsecond=0)
    if end > now:
        end -= timedelta(hours=1)
    return end - timedelta(hours=1), end


ZERO = "0" * 40


def activity_timestamp(activity):
    return activity.get("timestamp") or activity["pushed_at"]


def pushes(start, end):
    """Empujes a ramas registrados por GitHub en la ventana (API de actividad, tiempo real)."""
    out = []
    for a in collection(f"repos/{REPO}/activity?direction=desc",
                        older_than=lambda row: parse(activity_timestamp(row)) < start):
        t = parse(activity_timestamp(a))
        if start <= t < end and a["activity_type"] in ("push", "branch_creation", "force_push") \
                and a["ref"].startswith("refs/heads/") and a["after"] != ZERO:
            out.append(a)
    return out


def inside(value, start, end):
    return start <= parse(value) < end


def comments_in_window(start, end):
    comments = []
    for endpoint in ("issues/comments", "pulls/comments"):
        comments.extend(
            c for c in collection(f"repos/{REPO}/{endpoint}?since={iso(start)}")
            if inside(c["created_at"], start, end) and c["user"]["login"] not in BOT_LOGINS
        )
    return comments


def ci_state(run, end):
    if run["run_attempt"] > 1:
        original = gh(f"repos/{REPO}/actions/runs/{run['id']}/attempts/1")
        if original["run_attempt"] != 1 or any(
            original[key] != run[key] for key in ("id", "head_sha", "created_at")
        ):
            raise ValueError(f"Identidad del primer intento inconsistente: run {run['id']}")
        run = original
    if run["status"] != "completed" or parse(run["updated_at"]) > end:
        return "pending"
    if run["conclusion"] in FAILED_CONCLUSIONS:
        return "failed"
    if run["conclusion"] != "success":
        return "unverified"
    jobs = collection(
        f"repos/{REPO}/actions/runs/{run['id']}/attempts/1/jobs",
        "jobs", count_key="total_count",
    )
    if any(j["run_id"] != run["id"] or j["run_attempt"] != 1 for j in jobs):
        raise ValueError(f"Jobs de otro run o intento: run {run['id']}")
    if any(j.get("head_sha") != run["head_sha"] for j in jobs):
        raise ValueError(f"SHA de job incompatible con el run {run['id']}")
    completed = [
        j for j in jobs if j["status"] == "completed"
        and j.get("started_at") and j.get("completed_at")
        and parse(run["created_at"]) <= parse(j["started_at"]) <= parse(j["completed_at"]) <= parse(run["updated_at"]) <= end
    ]
    if any(j["conclusion"] in FAILED_CONCLUSIONS for j in completed):
        return "failed"
    if any(j["conclusion"] == "success" for j in completed):
        return "success"
    return "unverified"


def window_verdict(shas, runs, comments, end):
    if not shas:
        return OLD_RUNS if runs else TRACE if comments else IDLE
    checked = {sha: [] for sha in shas}
    for run in runs:
        if run["head_sha"] in checked:
            checked[run["head_sha"]].append(ci_state(run, end))
    if any("failed" in states for states in checked.values()):
        return FAILED
    if any("pending" in states for states in checked.values()):
        return PENDING
    if all("success" in states for states in checked.values()):
        return PASS
    return UNVERIFIED



RECEIPT_RUN_RE = re.compile(
    r"https://github\.com/([^/\s]+)/([^/\s]+)/actions/runs/(\d+)/job/(\d+)"
)
RECEIPT_ARTIFACT_RE = re.compile(
    r"https://github\.com/([^/\s]+)/([^/\s]+)/actions/runs/(\d+)/artifacts/(\d+)"
)
RECEIPT_SHA_RE = re.compile(r"SHA-256\s+\W*([0-9a-f]{64})", re.IGNORECASE)
STEM_RECEIPT_IDS = ("01", "03", "04", "05", "09", "10", "11", "12", "13", "14", "15")


def parse_stem_receipt_line(line, stem_id):
    """Parse one ficha line only when run/job and artifact belong together."""
    run_match = RECEIPT_RUN_RE.search(line)
    artifact_match = RECEIPT_ARTIFACT_RE.search(line)
    if not run_match or not artifact_match:
        return None
    run_repo = f"{run_match.group(1)}/{run_match.group(2)}"
    artifact_repo = f"{artifact_match.group(1)}/{artifact_match.group(2)}"
    run_id, job_id = int(run_match.group(3)), int(run_match.group(4))
    artifact_run_id, artifact_id = int(artifact_match.group(3)), int(artifact_match.group(4))
    if run_repo != artifact_repo or run_id != artifact_run_id:
        return None
    label = re.search(r"\[([^\]]+)\]\(https://github\.com/", line)
    digest = RECEIPT_SHA_RE.search(line)
    attempt_match = re.search(r"\battempt=(\d+)\b", line, re.IGNORECASE)
    checkout_match = re.search(r"\bcheckout=([0-9a-f]{40})\b", line, re.IGNORECASE)
    return {
        "stem_id": stem_id,
        "label": label.group(1) if label else "receipt",
        "repository": run_repo,
        "run_id": run_id,
        "run_attempt": int(attempt_match.group(1)) if attempt_match else 1,
        "checkout_sha": checkout_match.group(1).lower() if checkout_match else None,
        "job_id": job_id,
        "artifact_id": artifact_id,
        "declared_sha256": digest.group(1).lower() if digest else None,
    }


def assess_stem_receipt(record, run, jobs, artifacts):
    """Assess exact run attempt, checkout, job and artifact metadata; never product PASS."""
    errors = []
    expected_attempt = record.get("run_attempt") or 1
    if run.get("id") != record["run_id"]:
        errors.append("run ID mismatch")
    if run.get("run_attempt") != expected_attempt:
        errors.append(f"run attempt mismatch (expected {expected_attempt}, got {run.get('run_attempt')})")
    if run.get("status") != "completed" or run.get("conclusion") != "success":
        errors.append(f"run not successful ({run.get('status')}/{run.get('conclusion')})")
    expected_sha = record.get("checkout_sha") or run.get("head_sha")
    if not run.get("head_sha") or (record.get("checkout_sha") and run.get("head_sha") != record["checkout_sha"]):
        errors.append("run checkout SHA mismatch")
    job = next((j for j in jobs if j.get("id") == record["job_id"]), None)
    if job is None:
        errors.append(f"job not found in attempt {expected_attempt}")
    else:
        if job.get("run_id") != record["run_id"] or job.get("run_attempt") != expected_attempt:
            errors.append("job run/attempt mismatch")
        if job.get("status") != "completed" or job.get("conclusion") != "success":
            errors.append(f"job not successful ({job.get('status')}/{job.get('conclusion')})")
        if not expected_sha or job.get("head_sha") != expected_sha:
            errors.append("job checkout SHA differs from declared/run checkout")
    artifact = next((a for a in artifacts if a.get("id") == record["artifact_id"]), None)
    if artifact is None:
        errors.append("artifact not attached to referenced run")
    else:
        if artifact.get("expired"):
            errors.append("artifact expired")
        workflow_run = artifact.get("workflow_run") or {}
        if workflow_run.get("id") and workflow_run.get("id") != record["run_id"]:
            errors.append("artifact workflow run ID mismatch")
        if workflow_run.get("head_sha") and expected_sha and workflow_run.get("head_sha") != expected_sha:
            errors.append("artifact checkout SHA differs from run")
        api_digest = artifact.get("digest")
        if api_digest and record.get("declared_sha256"):
            normalized = api_digest.removeprefix("sha256:").lower()
            if normalized != record["declared_sha256"]:
                errors.append("declared SHA-256 differs from GitHub artifact digest")
    return {
        **record,
        "status": "VERIFIED_METADATA" if not errors else "REVIEW",
        "errors": errors,
        "head_sha": run.get("head_sha"),
        "event": run.get("event"),
        "run_url": run.get("html_url"),
        "job_name": job.get("name") if job else None,
        "artifact_name": artifact.get("name") if artifact else None,
        "api_digest_available": bool(artifact and artifact.get("digest")),
    }


def audit_stem_receipts():
    """Read existing STEM fichas and verify their exact run-attempt/job/artifact metadata."""
    records = []
    for stem_id in STEM_RECEIPT_IDS:
        path = f"qa/stem/STEM-{stem_id}.md"
        payload = gh(f"repos/{REPO}/contents/{path}")
        if payload.get("encoding") != "base64" or not payload.get("content"):
            raise ValueError(f"No se pudo leer la ficha nativa {path}")
        import base64
        markdown = base64.b64decode(payload["content"]).decode("utf-8")
        for line in markdown.splitlines():
            record = parse_stem_receipt_line(line, stem_id)
            if record:
                records.append(record)

    if not records:
        return ["### Recibos STEM-01/03/04/05/09-15", "REVIEW: no se encontraron recibos enlazados en las fichas."]

    cache = {}
    results = []
    for record in records:
        key = (record["repository"], record["run_id"], record["run_attempt"])
        if key not in cache:
            repo, run_id, attempt = key
            run = gh(f"repos/{repo}/actions/runs/{run_id}/attempts/{attempt}")
            jobs = collection(
                f"repos/{repo}/actions/runs/{run_id}/attempts/{attempt}/jobs",
                "jobs", count_key="total_count",
            )
            artifacts = collection(
                f"repos/{repo}/actions/runs/{run_id}/artifacts",
                "artifacts", count_key="total_count",
            )
            cache[key] = (run, jobs, artifacts)
        run, jobs, artifacts = cache[key]
        results.append(assess_stem_receipt(record, run, jobs, artifacts))

    verified = sum(r["status"] == "VERIFIED_METADATA" for r in results)
    lines = [
        "### Recibos STEM-01/03/04/05/09-15",
        f"Metadatos verificados: **{verified}/{len(results)}**. Esta comprobación no concede PASS, REUSE ni integración.",
        "",
        "| Mecanismo | Recibo | Run / intento / job | Artefacto | SHA checkout | Estado |",
        "|---|---|---:|---:|---|---|",
    ]
    for result in results:
        sha = (result.get("head_sha") or "UNKNOWN")[:12]
        status = result["status"]
        if result["errors"]:
            status += ": " + "; ".join(result["errors"])
        if result.get("event") == "pull_request":
            status += " (PR; no implica merge)"
        if result.get("declared_sha256") and not result.get("api_digest_available"):
            status += " (SHA declarado; digest API no expuesto)"
        lines.append(
            f"| STEM-{result['stem_id']} | {result['label']} | "
            f"[{result['run_id']}]({result['run_url']}) / {result['run_attempt']} / {result['job_id']} | "
            f"{result['artifact_name'] or result['artifact_id']} | {chr(96)}{sha}{chr(96)} | {status} |"
        )
    return lines

SOURCE_FINGERPRINT_RE = re.compile(r"SOURCE-FINGERPRINT\s+path=([^\s]+)\s+blob=([0-9a-f]{40})", re.IGNORECASE)
DEPENDENCY_SNAPSHOT_RE = re.compile(
    r"DEPENDENCY-SNAPSHOT\s+planner_revision=([0-9.]+)\s+source_bound=(\d+)\s+"
    r"source_unbound=(\d+)\s+dependency_policy_complete=(true|false)\s+snapshot_paths=(\d+)",
    re.IGNORECASE,
)


def parse_stem_source_fingerprint_line(line, stem_id):
    match = SOURCE_FINGERPRINT_RE.search(line)
    if not match:
        return None
    return {"stem_id": stem_id, "path": match.group(1), "expected_blob": match.group(2).lower()}


def assess_stem_source_fingerprint(record, actual_blob):
    actual = (actual_blob or "").lower()
    return {
        **record,
        "actual_blob": actual or None,
        "status": "VERIFIED_METADATA" if actual == record["expected_blob"] else "REVIEW",
        "errors": [] if actual == record["expected_blob"] else ["source blob SHA mismatch or unavailable"],
    }


def parse_stem_dependency_snapshot_line(line, stem_id):
    match = DEPENDENCY_SNAPSHOT_RE.search(line)
    if not match:
        return None
    return {
        "stem_id": stem_id,
        "planner_revision": match.group(1),
        "source_bound": int(match.group(2)),
        "source_unbound": int(match.group(3)),
        "dependency_policy_complete": match.group(4).lower() == "true",
        "snapshot_paths": int(match.group(5)),
    }


def assess_stem_dependency_snapshot(record):
    complete = record["dependency_policy_complete"] and record["source_unbound"] == 0 and record["source_bound"] > 0
    return {
        **record,
        "status": "VERIFIED_METADATA" if complete else "REVIEW",
        "errors": [] if complete else ["dependency snapshot incomplete; do not promote current equivalence"],
    }


def audit_stem_source_fingerprints():
    """Verify source blob fingerprints and fail closed on incomplete planner dependencies."""
    source_records, dependency_records = [], []
    for stem_id in STEM_RECEIPT_IDS:
        path = f"qa/stem/STEM-{stem_id}.md"
        payload = gh(f"repos/{REPO}/contents/{path}")
        if payload.get("encoding") != "base64" or not payload.get("content"):
            raise ValueError(f"No se pudo leer la ficha nativa {path}")
        import base64
        markdown = base64.b64decode(payload["content"]).decode("utf-8")
        for line in markdown.splitlines():
            source = parse_stem_source_fingerprint_line(line, stem_id)
            if source:
                source_records.append(source)
            dependency = parse_stem_dependency_snapshot_line(line, stem_id)
            if dependency:
                dependency_records.append(assess_stem_dependency_snapshot(dependency))

    cache = {}
    source_results = []
    for record in source_records:
        path = record["path"]
        if path not in cache:
            try:
                cache[path] = gh(f"repos/{REPO}/contents/{path}?ref=main").get("sha")
            except Exception:
                cache[path] = None
        source_results.append(assess_stem_source_fingerprint(record, cache[path]))

    verified = sum(r["status"] == "VERIFIED_METADATA" for r in source_results)
    lines = [
        "### Huellas de fuente y dependencias del planificador",
        f"Blobs verificados: **{verified}/{len(source_results)}**. La verificación de huella no concede PASS ni equivalencia de producto.",
        "",
        "| STEM | Fuente | Blob esperado | Blob observado | Estado |",
        "|---|---|---|---|---|",
    ]
    for result in source_results:
        lines.append(
            f"| STEM-{result['stem_id']} | '{result['path']}' | '{result['expected_blob'][:12]}' | "
            f"'{(result['actual_blob'] or 'MISSING')[:12]}' | {result['status']} |"
        )
    if dependency_records:
        lines += ["", "| STEM | Planificador | source_bound | source_unbound | Rutas | Estado |",
                  "|---|---:|---:|---:|---:|---|"]
        for result in dependency_records:
            lines.append(
                f"| STEM-{result['stem_id']} | {result['planner_revision']} | {result['source_bound']} | "
                f"{result['source_unbound']} | {result['snapshot_paths']} | "
                f"{result['status']}: {'; '.join(result['errors']) or 'completo'} |"
            )
    return lines


def main():
    start, end = window()
    s, e = iso(start), iso(end)

    # Commits llevados a GitHub en la ventana. Solo cuentan como nuevos los fechados
    # dentro de la ventana; los anteriores se listan aparte (empuje de trabajo viejo).
    commits, stale = {}, {}
    for p in pushes(start, end):
        branch = p["ref"][len("refs/heads/"):]
        if p["before"] == ZERO:
            got = [gh(f"repos/{REPO}/commits/{p['after']}")]
        else:
            got = collection(f"repos/{REPO}/compare/{p['before']}...{p['after']}",
                             "commits", count_key="total_commits", identity="sha")
        for c in got:
            d = c["commit"]["committer"]["date"]
            bucket = commits if inside(d, start, end) else stale
            entry = bucket.setdefault(c["sha"], {"date": d, "branches": [],
                                                 "msg": c["commit"]["message"].splitlines()[0][:80]})
            if branch not in entry["branches"]:
                entry["branches"].append(branch)
        if p["activity_type"] == "force_push":
            stale.setdefault(p["after"], {"date": activity_timestamp(p), "branches": [branch],
                                          "msg": "FORCE-PUSH detectado"})

    runs_raw = collection(f"repos/{REPO}/actions/runs?created={s}..{e}",
                          "workflow_runs", count_key="total_count")
    # A GitHub search cannot return more than 1,000 runs for one filter.
    if len(runs_raw) >= 1000:
        raise ValueError("Límite de búsqueda de Actions: acortar la ventana")
    runs = [r for r in runs_raw if inside(r["created_at"], start, end)
            and r.get("path", "").split("@")[0] != SELF_WORKFLOW and r["event"] != "schedule"]
    merges = [p for p in collection(f"repos/{REPO}/pulls?state=closed&sort=updated&direction=desc",
                                    older_than=lambda row: parse(row["updated_at"]) < start)
              if p.get("merged_at") and inside(p["merged_at"], start, end)]
    merge_shas = {p["merge_commit_sha"] for p in merges}
    new_shas = commits.keys() | merge_shas
    for r in runs:
        r["_new_sha"] = r["head_sha"] in new_shas
        r["name"] = (r.get("name") or "").splitlines()[0][:70]

    comments = comments_in_window(start, end)
    receipt_lines = audit_stem_receipts()
    source_lines = audit_stem_source_fingerprints()

    runs_new = [r for r in runs if r["_new_sha"]]
    runs_old = [r for r in runs if not r["_new_sha"]]

    verdict = window_verdict(new_shas, runs, comments, end)

    tg = lambda d: d.astimezone(TGU).strftime("%Y-%m-%d %H:%M")
    L = [f"### {verdict}",
         f"Ventana **[{s}, {e})** UTC ({tg(start)} → {tg(end)} Tegucigalpa) · `{REPO}`",
         "",
         "| Commits nuevos | Runs sobre SHA nuevo | Runs sobre SHA previo | Integraciones | Comentarios |",
         "|---|---|---|---|---|",
         f"| {len(commits)} | {len(runs_new)} | {len(runs_old)} | {len(merges)} | {len(comments)} |",
         ""]
    if commits:
        L.append("**Commits**")
        for sha, c in sorted(commits.items(), key=lambda kv: kv[1]["date"]):
            L.append(f"- `{sha[:7]}` {c['date']} · {', '.join(c['branches'][:3])} · {c['msg']}")
    if stale:
        L.append("**Empujados en la ventana pero fechados antes (no cuentan)**")
        for sha, c in sorted(stale.items(), key=lambda kv: kv[1]["date"]):
            L.append(f"- `{sha[:7]}` {c['date']} · {', '.join(c['branches'][:3])} · {c['msg']}")
    if runs:
        L.append("**Runs**")
        for r in runs:
            tag = "SHA nuevo" if r["_new_sha"] else "SHA previo"
            L.append(f"- [{r['name']} #{r['id']}]({r['html_url']}) · {r['event']} · `{r['head_sha'][:7]}` ({tag}) · "
                 f"último intento {r['run_attempt']} · {r['status']}/{r['conclusion'] or '—'}")
    if any(r["run_attempt"] > 1 for r in runs_new):
        L.append("El veredicto usa el primer intento de los runs sobre SHA nuevos.")
    if merges:
        L.append("**Integraciones**")
        for p in merges:
            L.append(f"- [#{p['number']}]({p['html_url']}) {p['merged_at']} · {p['title'][:70]}")
    if comments:
        L.append("**Comentarios (trazabilidad)**")
        for c in comments:
            L.append(f"- {c['created_at']} · {c['user']['login']} · {c['html_url']}")
    L += ["", "_Generado por `.github/workflows/stem-audit.yml`. Solo cuenta lo que GitHub registra en la ventana; "
          "pruebas locales del agente y recibos anteriores no aparecen aquí por diseño._"]
    body = "\n".join(L + [""] + receipt_lines + [""] + source_lines)

    print(body)
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a") as f:
            f.write(body + "\n")

    if os.environ.get("AUDIT_POST") == "1" and verdict != IDLE:
        issues = collection(f"repos/{REPO}/issues?state=open&labels=auditoria-stem")
        num = next((i["number"] for i in issues if i["title"] == ISSUE_TITLE), None)
        if num is None:
            subprocess.run(["gh", "label", "create", "auditoria-stem", "--color", "5319e7",
                            "--description", "Auditoría STEM horaria", "-R", REPO], capture_output=True)
            num = gh(f"repos/{REPO}/issues", "-X", "POST", "-f", f"title={ISSUE_TITLE}",
                     "-f", "labels[]=auditoria-stem",
                     "-f", "body=Registro horario de lo que GitHub acredita en cada ventana STEM. "
                           "Lo escribe un workflow; no lo edita el agente.")["number"]
        gh(f"repos/{REPO}/issues/{num}/comments", "-X", "POST", "-f", f"body={body}")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:  # una auditoría que falla debe verse en rojo
        print(f"ERROR de auditoría: {exc}", file=sys.stderr)
        sys.exit(1)
