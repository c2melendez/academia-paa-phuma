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
import hashlib
import json
import os
import re
import subprocess
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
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
LOCAL_E1_IDS = ("01", "02", "04", "05")
STEM_RECEIPT_IDS = ("01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12", "13", "14", "15")

STEM_AUDIT_SCOPE_NOTES = {
    "01": (
        "STEM-01: esta auditoría comprueba identidad de run/job/artefacto y compara "
        "las huellas E2 declaradas con el checkout E1 asociado. No reconstruye por sí "
        "sola el grafo transitivo, la autoridad del consumidor ni la causalidad de "
        "cambios pertinentes/ajenos; no concede PASS, REUSE ni aceptación de producto. "
        "Consultar la ficha STEM-01 y el registro transversal para el dictamen independiente."
    ),
    "02": (
        "STEM-02: cuando el checkout incluye los archivos nativos, esta auditoría contrasta "
        "el snapshot de dependencias del planificador, el rol de cada oráculo (reconstrucción "
        "desde el estímulo, referencia independiente o el propio motor) y la importación del "
        "generador. No ejecuta la suite, no completa el grafo A–H y no concede PASS, REUSE ni "
        "aceptación de producto. Verificar metadatos de un recibo histórico no descarta "
        "graph_complete=false ni un autooráculo."
    ),
    "03": (
        "STEM-03: cuando el checkout incluye los archivos nativos, esta auditoría contrasta "
        "el índice de identidad de estímulos, su consumidor en el baseline, la prueba de bloqueo "
        "de duplicado y permuta y la ausencia de observador de solapamiento de comandos o "
        "workflows. No ejecuta la comparación semántica, no mide tiempos de CI, no detecta por sí "
        "sola duplicados en bancos no exportados y no concede PASS, REUSE ni aceptación de "
        "producto. Verificar metadatos de un recibo histórico no descarta estas discrepancias."
    ),
    "04": (
        "STEM-04: cuando el checkout incluye los archivos nativos, esta auditoría contrasta "
        "el runner M0 de siete etapas, la consolidación de build con la huella de syntax, "
        "la invocación única en CI, el artefacto m0-verification, la prueba nativa y el "
        "vínculo STEM-04 en el planificador 7.11. No ejecuta M0, no mide tiempos reales ni "
        "atribuye ahorro, no observa solapamiento de comandos o workflows y no concede PASS, "
        "REUSE ni aceptación de producto. Verificar metadatos de un recibo histórico no "
        "descarta estas discrepancias."
    ),
    "05": (
        "STEM-05: cuando el checkout incluye los archivos nativos, esta auditoría contrasta "
        "el índice incremental por ID y hash, la vinculación per-criterio a bytes de fuente, "
        "el consumidor del baseline, la prueba nativa, la invocación en CI y el vínculo "
        "STEM-05 en el planificador 7.11. No ejecuta el índice, no revalida criterios "
        "individualmente, no completa el grafo de dependencias y no concede PASS, REUSE ni "
        "aceptación de producto. Verificar metadatos de un recibo histórico no descarta "
        "estas discrepancias."
    ),
    "06": (
        "STEM-06: cuando el checkout incluye los archivos nativos, esta auditoría contrasta "
        "la lectura compartida, la publicación CAS, la reclamación del escritor, el intento "
        "con momentos M1/M2, el cursor de continuidad y la invocación en CI. No ejecuta "
        "CAS real, no abre lease de producción, no mide concurrencia real y no concede "
        "PASS, REUSE ni aceptación de producto. Verificar metadatos de un recibo histórico "
        "no descarta estas discrepancias."
    ),
    "07": (
        "STEM-07: cuando el checkout incluye los archivos nativos, esta auditoría contrasta "
        "el consumidor del proveedor de Cell de Play, la observación read-only, la invocación "
        "en CI, el alcance de enlaces guiados y el vínculo STEM-07 en el planificador 7.11. "
        "No ejecuta el proveedor Play, no acredita reutilización cross-repo, no concede "
        "PASS, REUSE ni aceptación de producto. Verificar metadatos de un recibo histórico "
        "no descarta estas discrepancias."
    ),
    "08": (
        "STEM-08: cuando el checkout incluye los archivos nativos, esta auditoría contrasta "
        "la vista de productividad, el sentinel de restricciones heredadas, la invocación "
        "en CI, las pruebas nativas y el vínculo STEM-08 en el planificador 7.11. No mide "
        "tiempos reales, no atribuye ahorro, no concede PASS, REUSE ni aceptación de "
        "producto. Verificar metadatos de un recibo histórico no descarta estas "
        "discrepancias."
    ),
    "11": (
        "STEM-11: contrasta agrupación, índice de identidad, writer lanes, cursor, "
        "continuidad M1/M2, CAS, planificador 7.11 y pruebas nativas. La observación "
        "es estática: no demuestra lote real, adjudicación individual, lease vivo ni "
        "productividad. No concede PASS, REUSE ni aceptación de producto."
    ),
    "12": (
        "STEM-12: contrasta aislamiento de cohortes de navegador, bloqueo de salida, "
        "trabajadores acotados, agregador fail-closed, vínculo de recibo a checkout/run, "
        "pruebas nativas e invocación en CI. La observación es estática: no ejecuta "
        "navegadores, no mide tiempo de pared ni coste, no verifica estabilidad. "
        "No concede PASS, REUSE ni aceptación de producto."
    ),
    "13": (
        "STEM-13: contrasta selector de alcance por contenido y linaje exacto, la misma "
        "decisión para pruebas y recibos, restricciones de confianza y publicación, "
        "vínculo del consumidor de artefactos, pruebas nativas y compuertas por nombre "
        "de rama histórico. La observación es estática: no ejecuta workflows. No concede "
        "PASS, REUSE ni aceptación de producto."
    ),
    "15": (
        "STEM-15: contrasta la medición de rendimiento y la aplicación efectiva de SAC en PAA. "
        "La observación es estática: no mide tiempos reales, no atribuye ahorro, no concede "
        "PASS, REUSE ni aceptación de producto."
    ),
}

def stem_audit_scope_notes(stem_ids):
    """Expose explicit scope limits for mechanisms covered by this receipt auditor."""
    return [STEM_AUDIT_SCOPE_NOTES[sid] for sid in sorted(set(stem_ids))
            if sid in STEM_AUDIT_SCOPE_NOTES]

STEM_SOURCE_RE = re.compile(r"^\|\s*`([^`]+)`\s*\|\s*`?([0-9a-f]{40})`?\s*\|", re.IGNORECASE)


def parse_stem_source_line(line, stem_id):
    """Parse one native E2 source row (repository path + Git blob SHA)."""
    match = STEM_SOURCE_RE.search(line.strip())
    if not match:
        return None
    record = {"stem_id": stem_id, "path": match.group(1).strip(),
            "declared_sha": match.group(2).lower()}
    tail = line.strip()[match.end():].strip()
    if stem_id in LOCAL_E1_IDS and re.search(r"\bE1\s*=", tail, re.I):
        binding = re.fullmatch(r"E1=([1-9][0-9]{0,19})\s*\|", tail)
        record["e1_artifact"] = int(binding[1]) if binding else None
    return record


def source_checkout(source, results):
    """Legacy local rows require a unique verified checkout. E1=<artifact> pins one receipt."""
    local = source["stem_id"] in LOCAL_E1_IDS
    candidates = [r for r in results if r["stem_id"] == source["stem_id"]
                  and r["repository"] == REPO]
    if not local:
        return candidates[0].get("head_sha") if candidates else None
    if "e1_artifact" in source:
        candidates = [r for r in candidates if r["artifact_id"] == source["e1_artifact"]]
    heads = {r.get("head_sha") for r in candidates if r["status"] == "VERIFIED_METADATA"}
    if len(heads) == 1:
        head = heads.pop()
        if re.fullmatch(r"[a-f0-9]{40}", head or ""):
            return head
    return None


def assess_stem_source(record, payload=None, error=None):
    """Verify a declared E2 blob against the exact E1 checkout."""
    errors = []
    if error:
        errors.append(error)
    if payload is None:
        errors.append("source blob unavailable at receipt checkout")
    else:
        actual = (payload.get("sha") or "").lower()
        if not actual:
            errors.append("GitHub did not return a source blob SHA")
        elif actual != record["declared_sha"]:
            errors.append("declared blob SHA differs from checkout blob")
    return {**record, "actual_sha": payload.get("sha") if payload else None,
            "status": "VERIFIED_SOURCE" if not errors else "REVIEW",
            "errors": errors}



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
    return {
        "stem_id": stem_id,
        "label": label.group(1) if label else "receipt",
        "repository": run_repo,
        "run_id": run_id,
        "job_id": job_id,
        "artifact_id": artifact_id,
        "declared_sha256": digest.group(1).lower() if digest else None,
    }


def assess_stem_receipt(record, run, jobs, artifacts):
    """Assess receipt identity and GitHub execution metadata, never product PASS."""
    errors = []
    if run.get("id") != record["run_id"]:
        errors.append("run ID mismatch")
    if run.get("status") != "completed" or run.get("conclusion") != "success":
        errors.append(f"run not successful ({run.get('status')}/{run.get('conclusion')})")
    job = next((j for j in jobs if j.get("id") == record["job_id"]), None)
    if job is None:
        errors.append("job not found in latest run attempt")
    else:
        if job.get("run_id") != record["run_id"] or job.get("run_attempt") != run.get("run_attempt", 1):
            errors.append("job run/attempt mismatch")
        if job.get("status") != "completed" or job.get("conclusion") != "success":
            errors.append(f"job not successful ({job.get('status')}/{job.get('conclusion')})")
        if not run.get("head_sha") or job.get("head_sha") != run.get("head_sha"):
            errors.append("job checkout SHA differs from run")
    artifact = next((a for a in artifacts if a.get("id") == record["artifact_id"]), None)
    if artifact is None:
        errors.append("artifact not attached to referenced run")
    else:
        if artifact.get("expired"):
            errors.append("artifact expired")
        api_digest = artifact.get("digest")
        # Local E1 metadata cannot inherit another consumer's authority.
        if record.get("stem_id") == "04" and (
                artifact.get("name") != "m0-verification" or run.get("event") != "push"
                or run.get("head_branch") != "main" or (job or {}).get("name") != "validate"):
            errors.append("STEM-04: incorrect M0 producer")
        if record.get("stem_id") in LOCAL_E1_IDS:
            repo = run.get("repository") or {}
            origin = artifact.get("workflow_run") or {}
            if record["repository"] != REPO or repo.get("full_name") != REPO:
                errors.append(f"STEM-{record['stem_id']}: incompatible consumer")
            if (not repo.get("id") or origin.get("repository_id") != repo["id"]
                    or origin.get("id") != run.get("id")
                    or origin.get("head_sha") != run.get("head_sha")):
                errors.append(f"STEM-{record['stem_id']}: artifact repository/run/checkout mismatch")
            if not (re.fullmatch(r"[0-9a-f]{64}", record.get("declared_sha256") or "")
                    and re.fullmatch(r"sha256:[0-9a-fA-F]{64}", api_digest or "")):
                errors.append(f"STEM-{record['stem_id']}: missing or invalid artifact digest")
        if api_digest and record.get("declared_sha256"):
            normalized = api_digest.removeprefix("sha256:").lower()
            if normalized != record["declared_sha256"]:
                errors.append("declared SHA-256 differs from GitHub artifact digest")
    return {
        **record,
        "status": "VERIFIED_METADATA" if not errors else "REVIEW",
        "errors": errors,
        "head_sha": run.get("head_sha"),
        "head_branch": run.get("head_branch"),
        "event": run.get("event"),
        "run_url": run.get("html_url"),
        "artifact_name": artifact.get("name") if artifact else None,
        "api_digest_available": bool(artifact and artifact.get("digest")),
    }


def classify_oracle_text(name, text):
    """Classify an oracle source. A comment that names the generator is not an import."""
    if re.search(r"""(?m)^import\s+.+\bgenerat|\bfrom\s+['\"][^'\"]*generat""", text):
        return "IMPORTS_GENERATOR"
    if "no certifican veracidad semántica" in text:
        return "STRUCTURAL_STORED_KEY"
    if re.search(r"Independent oracle|No generator inputs|Does not import the generator|no generator imports|without importing the generator", text, re.I):
        return "INDEPENDENT_FROM_STIMULUS"
    return "UNCLASSIFIED"


def classify_scoring_oracle(text):
    """A reference function compared with the engine is not a self-oracle."""
    imports_engine = "evaluarAprobacion" in text and "scoring/models" in text
    independent = "function reference(" in text and "function posteriorScore(" in text
    if imports_engine and independent:
        return "INDEPENDENT_REFERENCE"
    if imports_engine:
        return "SELF_ORACLE"
    return "UNCLASSIFIED"


def assess_stem02_observation(obs):
    """Diagnostic STEM-02 contrast. Never grants product acceptance."""
    findings = []
    if obs.get("graph_complete") is False:
        findings.append({
            "id": "DEPENDENCY_GRAPH_INCOMPLETE",
            "detail": "el planificador declara graph_complete=false; no autoriza REUSE selectivo",
        })
    for role in obs.get("oracle_roles") or []:
        kind = role.get("role")
        if kind == "IMPORTS_GENERATOR":
            findings.append({"id": "ORACLE_IMPORTS_GENERATOR", "detail": f"{role.get('name')} importa un generador"})
        elif kind == "STRUCTURAL_STORED_KEY":
            findings.append({"id": "STORED_KEY_NOT_INDEPENDENT", "detail": f"{role.get('name')} no reconstruye la respuesta"})
        elif kind == "SELF_ORACLE":
            findings.append({"id": "SELF_ORACLE", "detail": f"{role.get('name')} usa el motor como su propia referencia"})
    if obs.get("checkout_incomplete"):
        findings.append({
            "id": "CHECKOUT_INCOMPLETE",
            "detail": "el checkout del auditor no incluye los archivos nativos de STEM-02; la ausencia de hallazgo no los descarta",
        })
    independent = any(r.get("role") in {"INDEPENDENT_FROM_STIMULUS", "INDEPENDENT_REFERENCE"} for r in (obs.get("oracle_roles") or []))
    return {
        "mechanism": "STEM-02",
        "implementation_observed": True if independent else False if obs.get("oracle_roles") else None,
        "evidence_validity": "NO_VERIFICADO" if obs.get("checkout_incomplete") else "REVALIDACION_PENDIENTE",
        "product_acceptance": "NOT_GRANTED",
        "findings": findings,
    }


def observe_paa_stem02(root):
    """Read the native PAA planner and oracle sources. No network."""
    root = Path(root)
    planner_path = root / "qa/certification/criterion-impact.mjs"
    oracle_paths = [
        "qa/certification/percentages-r207-oracle.mjs",
        "qa/certification/fractions-r208-oracle.mjs",
        "qa/certification/operations-exam-oracle.mjs",
        "qa/certification/genetics-study-oracle.mjs",
        "tests/stem-scoring-oracle.test.js",
    ]
    if not planner_path.is_file() or any(not (root / rel).is_file() for rel in oracle_paths):
        return assess_stem02_observation({"checkout_incomplete": True, "oracle_roles": []})
    planner = planner_path.read_text()
    graph_complete = None
    match = re.search(r"graph_complete\s*:\s*(true|false)", planner)
    if match:
        graph_complete = match.group(1) == "true"
    roles = []
    for rel in oracle_paths:
        text = (root / rel).read_text()
        role = classify_scoring_oracle(text) if rel.endswith("stem-scoring-oracle.test.js") else classify_oracle_text(rel, text)
        roles.append({"name": rel, "role": role})
    return assess_stem02_observation({"graph_complete": graph_complete, "oracle_roles": roles})


def format_stem02_observation(obs):
    lines = [
        "### Observación local STEM-02",
        (
            f"Implementación observada: **{obs['implementation_observed']}**. "
            f"Vigencia de evidencia: **{obs['evidence_validity']}**. "
            f"Aceptación de producto: **{obs['product_acceptance']}**. "
            "Estas tres dimensiones no se sustituyen."
        ),
        "",
    ]
    if not obs["findings"]:
        lines.append("Sin discrepancias de las reglas locales STEM-02 en los archivos presentes. Esto no es PASS ni vigencia del HEAD.")
        return lines
    lines.append("| Hallazgo | Detalle |")
    lines.append("|---|---|")
    for finding in obs["findings"]:
        lines.append(f"| {finding['id']} | {finding['detail']} |")
    return lines



STEM03_PAIR = [('deploy', 'push', 'validate', 'Measure PHUMA pair baseline without granting semantic PASS'), ('stem-audit', 'push', 'stem05', 'Run the existing PHUMA Pair index and 7.11 planner')]


def stem03_overlap(runs, checkout, fetch=collection):
    """Bounded, read-only contrast of two actual steps on the audited SHA."""
    if not re.fullmatch("[a-f0-9]{40}", checkout or ""):
        return "REVIEW · checkout"
    evidence = []
    for workflow, event, job, title in STEM03_PAIR:
        candidates = [r for r in runs if r.get("head_sha") == checkout
                      and r.get("head_branch") == "main" and r.get("event") == event
                      and r.get("path") == f".github/workflows/{workflow}.yml"
                      and r.get("run_attempt") == 1 and r.get("id")]
        if not candidates:
            return "REVIEW · sin pareja completa en ventana"
        run = max(candidates, key=lambda r: r["id"])["id"]
        jobs = fetch(f"repos/{REPO}/actions/runs/{run}/attempts/1/jobs",
                     "jobs", count_key="total_count")
        matches = [(j, step) for j in jobs if j.get("name") == job
                   and j.get("head_sha") == checkout and j.get("run_id") == run
                   and j.get("run_attempt") == 1 for step in j.get("steps", [])
                   if step.get("name") == title]
        if len(matches) != 1 or matches[0][1].get("conclusion") != "success":
            return f"REVIEW · {run}/{job}"
        j, step = matches[0]
        evidence.append(f"{workflow} {run}/{j['id']} paso {step['number']} success")
    return f"{checkout} · node scripts/phuma-pair-baseline.mjs · " + " / ".join(evidence) + " · KEEP_DISTINCT_OBLIGATIONS · sin REUSE"


def assess_stem03_observation(obs):
    """Diagnostic STEM-03 contrast. Never grants product acceptance or reuse."""
    findings = []
    if obs.get("checkout_incomplete"):
        findings.append({
            "id": "CHECKOUT_INCOMPLETE",
            "detail": "el checkout del auditor no incluye los archivos nativos de STEM-03; la ausencia de hallazgo no los descarta",
        })
    else:
        checks = (
            ("identity_index_present", "IDENTITY_INDEX_MISSING", "preventive-originality.mjs no exporta stimulusIdentityIndex y classifyIdentityPair"),
            ("identity_consumer", "IDENTITY_CONSUMER_MISSING", "phuma-pair-baseline.mjs no consume stimulusIdentityIndex ni publica stimulus_index_summary"),
            ("identity_test", "IDENTITY_TEST_MISSING", "tests/stem-adm-mechanisms.test.js no cubre duplicado exacto, permuta y consolidación G"),
            ("planner_binds_stem03", "PLANNER_NO_STEM03_BINDING", "criterion-impact 7.11 no vincula evidencia STEM-03"),
            ("overlap_observer", "NO_CI_OVERLAP_OBSERVER", "no existe observador nativo de solapamiento de comandos o workflows"),
        )
        for key, finding_id, detail in checks:
            if obs.get(key) is False:
                findings.append({"id": finding_id, "detail": detail})
    observed = bool(obs.get("identity_index_present") and obs.get("identity_consumer") and obs.get("identity_test"))
    return {
        "mechanism": "STEM-03",
        "implementation_observed": True if observed else (None if obs.get("checkout_incomplete") else False),
        "evidence_validity": "NO_VERIFICADO" if obs.get("checkout_incomplete") else "REVALIDACION_PENDIENTE",
        "product_acceptance": "NOT_GRANTED",
        "findings": findings,
    }


def observe_paa_stem03(root):
    """Read the native PAA identity index, consumer, test and planner. No network."""
    root = Path(root)
    needed = [
        "qa/certification/preventive-originality.mjs",
        "scripts/phuma-pair-baseline.mjs",
        "tests/stem-adm-mechanisms.test.js",
        "qa/certification/criterion-impact.mjs",
    ]
    if any(not (root / rel).is_file() for rel in needed):
        return assess_stem03_observation({"checkout_incomplete": True})
    preventive = (root / "qa/certification/preventive-originality.mjs").read_text(encoding="utf-8")
    baseline = (root / "scripts/phuma-pair-baseline.mjs").read_text(encoding="utf-8")
    tests = (root / "tests/stem-adm-mechanisms.test.js").read_text(encoding="utf-8")
    planner = (root / "qa/certification/criterion-impact.mjs").read_text(encoding="utf-8")
    # Check the reviewed dependencies, not filenames or comments.
    import hashlib
    source = root / "scripts/phuma-pair-baseline.mjs"
    bound = source.is_file() and "stem03=planStem03Overlap(" in source.read_text()
    expected = {
        ".github/workflows/deploy.yml": "60e08d9585de5cc134b3d97b9c8ad9ac884e72828bd4d23e02b461c826fda09a",
        ".github/workflows/stem-audit.yml": "16f89d998b47d7f1cfa12bfd4655a50db1115c74e2a7506982b0058f83d412a3",
        "qa/certification/preventive-originality.mjs": "65c3ee2c444cd6ca21d62422360fa1ba4d93849396ebdbeed7013f72b3560a9c",
        ".github/workflows/stem03-bilateral.yml": "ff8ae4ff7db49ce9845e25875beb357f1d211a6b9b2afd821e324ef0bdb9e4dd"
    }
    observed = all((root / p).is_file() and
                   hashlib.sha256((root / p).read_bytes()).hexdigest() == digest and
                   f'"{p}": "{digest}"' in planner for p, digest in expected.items())
    return assess_stem03_observation({
        "identity_index_present": ("export function stimulusIdentityIndex" in preventive
                                    and "export function classifyIdentityPair" in preventive),
        "identity_consumer": "stimulusIdentityIndex" in baseline and "stimulus_index_summary" in baseline,
        "identity_test": all(token in tests for token in (
            "STEM-03 PAA", "BLOCK_EXACT_DUPLICATE", "BLOCK_OPTION_PERMUTATION", "ALLOW_PARAMETRIC_CONSOLIDATION_G")),
        "planner_binds_stem03": bound and "export function planStem03Overlap(" in planner,
        "overlap_observer": observed and bound,
    })


def format_stem03_observation(obs):
    lines = [
        "### Observación local STEM-03",
        (
            f"Implementación observada: **{obs['implementation_observed']}**. "
            f"Vigencia de evidencia: **{obs['evidence_validity']}**. "
            f"Aceptación de producto: **{obs['product_acceptance']}**. "
            "Estas tres dimensiones no se sustituyen."
        ),
        "",
    ]
    if not obs["findings"]:
        lines.append("Sin discrepancias de las reglas locales STEM-03 en los archivos presentes. Esto no es PASS ni vigencia del HEAD.")
        return lines
    lines.append("| Hallazgo | Detalle |")
    lines.append("|---|---|")
    for finding in obs["findings"]:
        lines.append(f"| {finding['id']} | {finding['detail']} |")
    return lines


def assess_paa_stem04_observation(obs):
    """Diagnostic STEM-04 contrast for PAA. Never grants PASS, REUSE or acceptance."""
    findings = []
    if obs.get("checkout_incomplete"):
        findings.append({
            "id": "CHECKOUT_INCOMPLETE",
            "detail": "el checkout del auditor no incluye los archivos nativos de STEM-04; la ausencia de hallazgo no los descarta",
        })
    else:
        checks = (
            ("runner", "M0_RUNNER_MISSING", "scripts/qa-module.mjs no contiene el runner nativo de siete etapas"),
            ("seven_stages", "SEVEN_STAGE_COVERAGE_MISSING", "el runner no declara exactamente las siete etapas syntax, tests, coverage, quality, games, inventory y build"),
            ("single_syntax_guard", "SINGLE_SYNTAX_REUSE_NOT_GUARDED", "el runner no limita la consolidación de build a la huella de syntax con fallback"),
            ("ci_invocation", "NATIVE_RUNNER_NOT_IN_CI", "deploy.yml no invoca npm run qa:m0 una vez ni adjunta m0-verification"),
            ("package_entry", "QA_M0_ENTRY_MISSING", "package.json no define qa:m0 como node scripts/qa-module.mjs M0"),
            ("native_tests", "STEM04_NATIVE_TESTS_MISSING", "tests/qa-module.test.js no cubre etapa ausente, fallo, siete etapas y fallback de huella"),
        )
        for key, finding_id, detail in checks:
            if obs.get(key) is False:
                findings.append({"id": finding_id, "detail": detail})
        if obs.get("planner_binds_stem04") is False:
            findings.append({
                "id": "PLANNER_NO_STEM04_BINDING",
                "detail": "criterion-impact 7.11 no vincula evidencia STEM-04",
            })
        if obs.get("dependency_graph_complete") is False:
            findings.append({
                "id": "DEPENDENCY_GRAPH_INCOMPLETE",
                "detail": "el planificador declara graph_complete=false; no autoriza REUSE selectivo",
            })
    required = ("runner", "seven_stages", "single_syntax_guard", "ci_invocation",
                "package_entry", "native_tests")
    observed = all(obs.get(k) is True for k in required)
    return {
        "mechanism": "STEM-04",
        "implementation_observed": None if obs.get("checkout_incomplete") else observed,
        "evidence_validity": "NO_VERIFICADO" if obs.get("checkout_incomplete") else "REVALIDACION_PENDIENTE",
        "product_acceptance": "NOT_GRANTED",
        "findings": findings,
    }


def stem05_binding(planner, producer):
    return ("export function planStem05Review(" in planner
            and "cache.get(p)===h" in planner
            and "REVIEW_FULL_NATIVE_SCOPE" in planner
            and "continuity.stem05=planStem05Review(checkout,[continuity])" in producer)


def stem04_binding(planner, producer):
    return ("export function observeNativeM0(checkout," in planner
            and "read('reports/qa-m0.json')" in planner
            and "REVIEW_FULL_NATIVE_SCOPE" in planner
            and "continuity.stem04=observeNativeM0(checkout)" in producer)


def observe_paa_stem04(root):
    """Read the native PAA M0 runner, workflow, package entry, tests and planner. No network."""
    root = Path(root)
    needed = [
        "scripts/phuma-pair-baseline.mjs",
        "scripts/qa-module.mjs",
        ".github/workflows/deploy.yml",
        "package.json",
        "tests/qa-module.test.js",
        "qa/certification/criterion-impact.mjs",
    ]
    if any(not (root / rel).is_file() for rel in needed):
        return assess_paa_stem04_observation({"checkout_incomplete": True})
    runner = (root / "scripts/qa-module.mjs").read_text(encoding="utf-8")
    deploy = (root / ".github/workflows/deploy.yml").read_text(encoding="utf-8")
    package = json.loads((root / "package.json").read_text(encoding="utf-8"))
    tests = (root / "tests/qa-module.test.js").read_text(encoding="utf-8")
    planner = (root / "qa/certification/criterion-impact.mjs").read_text(encoding="utf-8")
    block = re.search(r"const stages=\[(.*?)\];", runner, re.S)
    stages = re.findall(r"(?m)^\s*\['([a-z]+)',", block.group(1)) if block else []
    expected = ["syntax", "tests", "coverage", "quality", "games", "inventory", "build"]
    return assess_paa_stem04_observation({
        "runner": all(token in runner for token in (
            "const stages=[", "export function evaluate", "export function run(")) and bool(stages),
        "seven_stages": stages == expected,
        "single_syntax_guard": all(token in runner for token in (
            "export function syntaxFingerprint", "export function sharedBuildCommands",
            "sharedSyntaxFrom:'syntax'", "syntaxExecutions:1")),
        "ci_invocation": (deploy.count("npm run qa:m0") == 1 and "m0-verification" in deploy),
        "package_entry": (package.get("scripts") or {}).get("qa:m0") == "node scripts/qa-module.mjs M0",
        "native_tests": all(token in tests for token in (
            "etapa obligatoria ausente bloquea cierre",
            "solo etapas presentes y PASS permiten cierre",
            "STEM-04 preserves all seven obligations",
            "changed or unavailable fingerprint restores full original build")),
        "planner_binds_stem04": stem04_binding(planner, (root / "scripts/phuma-pair-baseline.mjs").read_text(encoding="utf-8")),
        "dependency_graph_complete": False if "graph_complete:false" in planner else None,
    })


def format_stem04_observation(obs):
    lines = [
        "### Observación local STEM-04",
        (
            f"Implementación observada: **{obs['implementation_observed']}**. "
            f"Vigencia de evidencia: **{obs['evidence_validity']}**. "
            f"Aceptación de producto: **{obs['product_acceptance']}**. "
            "Estas tres dimensiones no se sustituyen."
        ),
        "",
    ]
    if not obs["findings"]:
        lines.append("Sin discrepancias de las reglas locales STEM-04 en los archivos presentes. Esto no es PASS ni vigencia del HEAD.")
        return lines
    lines.append("| Hallazgo | Detalle |")
    lines.append("|---|---|")
    for finding in obs["findings"]:
        lines.append(f"| {finding['id']} | {finding['detail']} |")
    return lines


def assess_stem11_observation(obs):
    """Static STEM-11 capability contrast; never authenticates E1 or product acceptance."""
    required={"batching":"BATCH_PLANNER_MISSING","indexing":"NATIVE_INDEX_MISSING",
              "continuity":"M1_M2_CONTINUITY_MISSING","cas":"CAS_WRITER_GUARD_MISSING",
              "planner":"CRITERION_PLANNER_711_MISSING","tests":"STEM11_NATIVE_TESTS_MISSING",
              "no_pass_guard":"BATCH_PASS_GUARD_MISSING"}
    findings=[]
    if obs.get("checkout_incomplete"):
        findings.append({"id":"CHECKOUT_INCOMPLETE","detail":"faltan instrumentos nativos STEM-11 en el checkout"})
    for key,code in required.items():
        if not obs.get(key): findings.append({"id":code,"detail":key})
    if obs.get("ci_invocation") is False:
        findings.append({"id":"STEM11_RUNNER_NOT_IN_CI","detail":"deploy.yml/qa:m0 no ejecutan la suite nativa npm test con los tests STEM-11"})
    if obs.get("dependency_graph_complete") is False:
        findings.append({"id":"DEPENDENCY_GRAPH_INCOMPLETE","detail":"snapshot conservador incompleto; REUSE selectivo permanece bloqueado"})
    return {"mechanism":"STEM-11",
            "implementation_observed":None if obs.get("checkout_incomplete") else all(obs.get(k) for k in required),
            "evidence_validity":"NO_VERIFICADO" if obs.get("checkout_incomplete") else "REVALIDACION_PENDIENTE",
            "product_acceptance":"NOT_GRANTED","findings":findings}


def assess_paa_stem05_observation(obs):
    """Diagnostic STEM-05 contrast for PAA. Never grants PASS, REUSE or acceptance."""
    findings = []
    if obs.get("checkout_incomplete"):
        findings.append({
            "id": "CHECKOUT_INCOMPLETE",
            "detail": "el checkout del auditor no incluye los archivos nativos de STEM-05; la ausencia de hallazgo no los descarta",
        })
    else:
        checks = (
            ("incremental_index", "INCREMENTAL_INDEX_MISSING", "incremental-index.mjs no exporta digest, fingerprint ni buildIndex"),
            ("pair_baseline_consumer", "PAIR_BASELINE_MISSING", "phuma-pair-baseline.mjs no consume el índice incremental ni publica baseline"),
            ("native_tests", "STEM05_NATIVE_TESTS_MISSING", "tests/stem-adm-mechanisms.test.js no cubre evidencia per-criterio ni hashes falsos"),
            ("ci_invocation", "STEM05_RUNNER_NOT_IN_CI", "deploy.yml o stem-audit.yml no invocan phuma-pair-baseline.mjs"),
        )
        for key, finding_id, detail in checks:
            if obs.get(key) is False:
                findings.append({"id": finding_id, "detail": detail})
        if obs.get("planner_binds_stem05") is False:
            findings.append({
                "id": "PLANNER_NO_STEM05_BINDING",
                "detail": "criterion-impact 7.11 no vincula evidencia incremental STEM-05",
            })
        if obs.get("dependency_graph_complete") is False:
            findings.append({
                "id": "DEPENDENCY_GRAPH_INCOMPLETE",
                "detail": "el planificador declara graph_complete=false; no autoriza REUSE selectivo",
            })
    required = ("incremental_index", "pair_baseline_consumer", "native_tests", "ci_invocation")
    observed = all(obs.get(k) is True for k in required)
    return {
        "mechanism": "STEM-05",
        "implementation_observed": None if obs.get("checkout_incomplete") else observed,
        "evidence_validity": "NO_VERIFICADO" if obs.get("checkout_incomplete") else "REVALIDACION_PENDIENTE",
        "product_acceptance": "NOT_GRANTED",
        "findings": findings,
    }


def observe_paa_stem05(root):
    """Read the native PAA incremental index, pair baseline, tests, CI and planner. No network."""
    root = Path(root)
    needed = [
        "qa/certification/incremental-index.mjs",
        "scripts/phuma-pair-baseline.mjs",
        "tests/stem-adm-mechanisms.test.js",
        "qa/certification/criterion-impact.mjs",
        ".github/workflows/deploy.yml",
        ".github/workflows/stem-audit.yml",
    ]
    if any(not (root / rel).is_file() for rel in needed):
        return assess_paa_stem05_observation({"checkout_incomplete": True})
    index = (root / "qa/certification/incremental-index.mjs").read_text(encoding="utf-8")
    baseline = (root / "scripts/phuma-pair-baseline.mjs").read_text(encoding="utf-8")
    tests = (root / "tests/stem-adm-mechanisms.test.js").read_text(encoding="utf-8")
    deploy = (root / ".github/workflows/deploy.yml").read_text(encoding="utf-8")
    stem_audit = (root / ".github/workflows/stem-audit.yml").read_text(encoding="utf-8")
    planner = (root / "qa/certification/criterion-impact.mjs").read_text(encoding="utf-8")
    return assess_paa_stem05_observation({
        "incremental_index": all(token in index for token in (
            "export const digest", "export function fingerprint", "export function buildIndex")),
        "pair_baseline_consumer": ("incremental-index" in baseline or "digest" in baseline or "fingerprint" in baseline),
        "native_tests": ("STEM-05 PAA" in tests),
        "ci_invocation": (deploy.count("phuma-pair-baseline.mjs") >= 1 or stem_audit.count("phuma-pair-baseline.mjs") >= 1),
        "planner_binds_stem05": (
            "reviewedDossierSources(continuity.entries,continuity.adjudication)" in baseline
            and "attachCriterionEvidence(continuity.entries,BANK,criterionOptions)" in baseline
            and "planAgainstReviewedIndex(criterionEntries,criterionBaseline,criterionOptions)" in baseline
            and "actual!==row.source_sha256" in planner and stem05_binding(planner, baseline)),
        "dependency_graph_complete": False if "graph_complete:false" in planner else None,
    })


def format_stem05_observation(obs):
    lines = [
        "### Observación local STEM-05",
        (
            f"Implementación observada: **{obs['implementation_observed']}**. "
            f"Vigencia de evidencia: **{obs['evidence_validity']}**. "
            f"Aceptación de producto: **{obs['product_acceptance']}**. "
            "Estas tres dimensiones no se sustituyen."
        ),
        "",
    ]
    if not obs["findings"]:
        lines.append("Sin discrepancias de las reglas locales STEM-05 en los archivos presentes. Esto no es PASS ni vigencia del HEAD.")
        return lines
    lines.append("| Hallazgo | Detalle |")
    lines.append("|---|---|")
    for finding in obs["findings"]:
        lines.append(f"| {finding['id']} | {finding['detail']} |")
    return lines


def assess_paa_stem06_observation(obs):
    """Diagnostic STEM-06 contrast for PAA. Never grants PASS, REUSE or acceptance."""
    findings = []
    if obs.get("checkout_incomplete"):
        findings.append({
            "id": "CHECKOUT_INCOMPLETE",
            "detail": "el checkout del auditor no incluye los archivos nativos de STEM-06; la ausencia de hallazgo no los descarta",
        })
    else:
        checks = (
            ("continuity_cas", "CONTINUITY_CAS_MISSING", "continuity-cas.mjs no implementa lectura compartida, publicación CAS ni reclamación"),
            ("production_batches", "PRODUCTION_BATCHES_MISSING", "production-batches.mjs no conserva el intento, los momentos M1/M2 ni claimWriter"),
            ("continuity_cursor", "CONTINUITY_CURSOR_MISSING", "current-continuity-cursor.mjs no deriva ni valida el cursor"),
            ("native_tests", "STEM06_NATIVE_TESTS_MISSING", "tests no cubren continuidad, CAS ni cursor"),
            ("ci_invocation", "STEM06_RUNNER_NOT_IN_CI", "deploy.yml o stem-audit.yml no incluyen continuidad ni cursor"),
            ("no_pass_guard", "STEM06_PASS_GUARD_MISSING", "el mecanismo no conserva CONTINUITY_ATTEMPT_ONLY_NO_PASS ni CAS_REJECTED"),
        )
        for key, finding_id, detail in checks:
            if obs.get(key) is False:
                findings.append({"id": finding_id, "detail": detail})
    required = ("continuity_cas", "production_batches", "continuity_cursor", "native_tests", "ci_invocation", "no_pass_guard")
    observed = all(obs.get(k) is True for k in required)
    return {
        "mechanism": "STEM-06",
        "implementation_observed": None if obs.get("checkout_incomplete") else observed,
        "evidence_validity": "NO_VERIFICADO" if obs.get("checkout_incomplete") else "REVALIDACION_PENDIENTE",
        "product_acceptance": "NOT_GRANTED",
        "findings": findings,
    }


def observe_paa_stem06(root):
    """Read the native PAA continuity, CAS, cursor and CI. No network."""
    root = Path(root)
    needed = [
        "qa/certification/continuity-cas.mjs",
        "qa/certification/production-batches.mjs",
        "qa/certification/current-continuity-cursor.mjs",
        "qa/certification/incremental-index.mjs",
        "scripts/phuma-pair-baseline.mjs",
        "tests/stem-adm-mechanisms.test.js",
        "tests/adm-current-continuity-cursor.test.js",
        ".github/workflows/deploy.yml",
        ".github/workflows/stem-audit.yml",
    ]
    if any(not (root / rel).is_file() for rel in needed):
        return assess_paa_stem06_observation({"checkout_incomplete": True})
    cas = (root / "qa/certification/continuity-cas.mjs").read_text(encoding="utf-8")
    batches = (root / "qa/certification/production-batches.mjs").read_text(encoding="utf-8")
    cursor = (root / "qa/certification/current-continuity-cursor.mjs").read_text(encoding="utf-8")
    tests_a = (root / "tests/stem-adm-mechanisms.test.js").read_text(encoding="utf-8")
    tests_b = (root / "tests/adm-current-continuity-cursor.test.js").read_text(encoding="utf-8")
    deploy = (root / ".github/workflows/deploy.yml").read_text(encoding="utf-8")
    stem_audit = (root / ".github/workflows/stem-audit.yml").read_text(encoding="utf-8")
    producer = (root / "scripts/phuma-pair-baseline.mjs").read_text(encoding="utf-8")
    statements = [line.strip() for line in producer.splitlines()]
    cursor_call = "continuity.next=currentContinuityCursor(continuity.production_batches);"
    snapshot_call = "assertContinuitySnapshot(snapshot,observeSnapshot());"
    bound = (cursor_call in statements and snapshot_call in statements
             and statements.index(cursor_call) < statements.index(snapshot_call)
             and "continuity.continuity_attempt=observeContinuity(priorAttempt," in producer)
    return assess_paa_stem06_observation({
        "continuity_cas": all(token in cas for token in (
            "readSharedAttempt", "publishCas", "casClaimWriter", "claimCurrentBatch", "CAS_REJECTED")),
        "production_batches": all(token in batches for token in (
            "validAttempt", "createContinuityAttempt", "observeContinuity", "recordMoment", "claimWriter")),
        "continuity_cursor": bound and all(token in cursor for token in (
            "currentContinuityCursor", "assertContinuitySnapshot")),
        "native_tests": ("STEM-06 CAS:" in tests_a and "STEM-06 DC: native continuity snapshot" in tests_b),
        "ci_invocation": ("node scripts/phuma-pair-baseline.mjs" in deploy and "continuity-cas.mjs" in stem_audit and "current-continuity-cursor.mjs" in stem_audit),
        "no_pass_guard": ("CONTINUITY_ATTEMPT_ONLY_NO_PASS" in batches and "CAS_REJECTED" in cas),
    })


def format_stem06_observation(obs):
    lines = [
        "### Observación local STEM-06",
        (
            f"Implementación observada: **{obs['implementation_observed']}**. "
            f"Vigencia de evidencia: **{obs['evidence_validity']}**. "
            f"Aceptación de producto: **{obs['product_acceptance']}**. "
            "Estas tres dimensiones no se sustituyen."
        ),
        "",
    ]
    if not obs["findings"]:
        lines.append("Sin discrepancias de las reglas locales STEM-06 en los archivos presentes. Esto no es PASS ni vigencia del HEAD.")
        return lines
    lines.append("| Hallazgo | Detalle |")
    lines.append("|---|---|")
    for finding in obs["findings"]:
        lines.append(f"| {finding['id']} | {finding['detail']} |")
    return lines



# Aggregate routing metadata is outside academic reuse. Reopen this
# exclusion if the reviewed conservative 7.11 planner changes.
STEM07_PLANNER = "9081c1b0d0b7b5456007bf7fd81cf58b89e972206d95ac310c46d486b2951789"
STEM07_PROVIDER = "9a18e20a0c23dd097394be6953e261698349f3eeff10dd3aa31b49078ea7982f"


def stem07_exclusion(raw):
    import hashlib
    return (hashlib.sha256(raw).hexdigest() == STEM07_PLANNER
            and b"REVIEW_FULL_NATIVE_SCOPE" in raw and b"reuse_authorized:false" in raw)


def stem07_consumer_matches(parity, baseline):
    lines = [line.strip() for line in baseline.splitlines()]
    cohort = "const cellStudy=recoverCurrentCellStudyCohort({includeBridge:true});"
    consume = "continuity.play_cell_provider=await observePlayCellProvider(fetch,cellStudy.records);"
    return (cohort in lines and consume in lines and lines.index(cohort) < lines.index(consume)
            and ("const providerDigest='" + STEM07_PROVIDER + "';") in parity.splitlines()
            and "digest('hex')!==providerDigest" in parity
            and "matchCellProvider(JSON.parse(bytes),records)" in parity)


def assess_paa_stem07_observation(obs):
    """Diagnostic STEM-07 contrast for PAA. Never grants PASS, REUSE or acceptance."""
    findings = []
    if obs.get("checkout_incomplete"):
        findings.append({
            "id": "CHECKOUT_INCOMPLETE",
            "detail": "el checkout del auditor no incluye los archivos nativos de STEM-07; la ausencia de hallazgo no los descarta",
        })
    else:
        checks = (
            ("cell_current_parity", "CELL_CURRENT_PARITY_MISSING", "cell-current-parity.mjs no exporta observePlayCellProvider"),
            ("phuma_pair_baseline", "PHUMA_PAIR_BASELINE_MISSING", "phuma-pair-baseline.mjs no consume observePlayCellProvider"),
            ("native_tests", "STEM07_NATIVE_TESTS_MISSING", "tests no cubren la observación del proveedor Cell de Play"),
            ("ci_invocation", "STEM07_RUNNER_NOT_IN_CI", "stem-audit.yml o deploy.yml no invocan phuma-pair-baseline.mjs"),
            ("no_pass_guard", "STEM07_PASS_GUARD_MISSING", "el mecanismo no conserva publication_authorized:false ni CAPABILITY_OBSERVATION_ONLY"),
        )
        for key, finding_id, detail in checks:
            if obs.get(key) is False:
                findings.append({"id": finding_id, "detail": detail})
        if obs.get("planner_binds_stem07") is False and not obs.get("reviewed_exclusion"):
            findings.append({
                "id": "PLANNER_NO_STEM07_BINDING",
                "detail": "Cambió el planificador 7.11. Revisar la exclusión de los metadatos STEM-07 antes de reutilizar evidencia.",
            })
    required = ("cell_current_parity", "phuma_pair_baseline", "native_tests", "ci_invocation", "no_pass_guard")
    observed = all(obs.get(k) is True for k in required)
    return {
        "mechanism": "STEM-07",
        "academic_reuse_excluded": obs.get("reviewed_exclusion") is True,
        "implementation_observed": None if obs.get("checkout_incomplete") else observed,
        "evidence_validity": "NO_VERIFICADO" if obs.get("checkout_incomplete") else "REVALIDACION_PENDIENTE",
        "product_acceptance": "NOT_GRANTED",
        "findings": findings,
    }


def observe_paa_stem07(root):
    """Read the native PAA consumer of Play's cell provider projection. No network."""
    root = Path(root)
    needed = [
        "qa/certification/cell-current-parity.mjs",
        "scripts/phuma-pair-baseline.mjs",
        "tests/stem-adm-mechanisms.test.js",
        ".github/workflows/stem-audit.yml",
    ]
    if any(not (root / rel).is_file() for rel in needed):
        return assess_paa_stem07_observation({"checkout_incomplete": True})
    parity = (root / "qa/certification/cell-current-parity.mjs").read_text(encoding="utf-8")
    baseline = (root / "scripts/phuma-pair-baseline.mjs").read_text(encoding="utf-8")
    tests = (root / "tests/stem-adm-mechanisms.test.js").read_text(encoding="utf-8")
    deploy = ""
    deploy_path = root / ".github/workflows/deploy.yml"
    if deploy_path.is_file():
        deploy = deploy_path.read_text(encoding="utf-8")
    planner_path = root / "qa/certification/criterion-impact.mjs"
    planner = planner_path.read_bytes() if planner_path.is_file() else b""
    return assess_paa_stem07_observation({
        "cell_current_parity": ("export async function observePlayCellProvider" in parity),
        "phuma_pair_baseline": stem07_consumer_matches(parity, baseline),
        "native_tests": ("STEM-07" in tests or "observePlayCellProvider" in tests),
        "ci_invocation": ("node scripts/phuma-pair-baseline.mjs" in deploy),
        "no_pass_guard": all(x in parity for x in ("publication_authorized:false", "CAPABILITY_OBSERVATION_ONLY", "c09_authorized:false", "new_pass:0")),
        "planner_binds_stem07": False,
        "reviewed_exclusion": stem07_exclusion(planner),
    })


def format_stem07_observation(obs):
    lines = [
        "### Observación local STEM-07",
        (
            f"Implementación observada: **{obs['implementation_observed']}**. "
            f"Vigencia de evidencia: **{obs['evidence_validity']}**. "
            f"Aceptación de producto: **{obs['product_acceptance']}**. "
            "Estas tres dimensiones no se sustituyen."
        ),
        "",
    ]
    if not obs["findings"]:
        lines.append("Sin discrepancias de las reglas locales STEM-07 en los archivos presentes. Esto no es PASS ni vigencia del HEAD.")
        return lines
    lines.append("| Hallazgo | Detalle |")
    lines.append("|---|---|")
    for finding in obs["findings"]:
        lines.append(f"| {finding['id']} | {finding['detail']} |")
    return lines



STEM08_CALLS = (
    'continuity.productivity=productivityReview(ledger.productivity_observations);',
    'continuity.productivity.cell_sim=cellPaceAction(cell,receipts?.cell_sim_pace,receipts?.cell_pages,readCellC09PagesE1(),receipts?.cell_pages_windows);',
    'continuity.next.sac=continuity.productivity.cell_sim;',
)


def stem08_binding(producer):
    """A definition or comment alone is not a native SAC consumer."""
    lines = [line.strip() for line in producer.splitlines()]
    if any(lines.count(call) != 1 for call in STEM08_CALLS):
        return False
    positions = [lines.index(call) for call in STEM08_CALLS]
    return positions == sorted(positions)


def stem08_sentinel(root):
    # Sparse audit jobs may omit this tracked file. Never mask a local deletion.
    name = "scripts/policy_sentinel.py"
    try:
        if (root / name).is_file():
            return (root / name).read_text(encoding="utf-8")
        if (root / ".git").exists():
            state = subprocess.check_output(["git", "ls-files", "-t", "--", name], cwd=root, text=True)
            if state.strip() == "S " + name:
                return subprocess.check_output(["git", "show", "HEAD:" + name], cwd=root, text=True)
    except (OSError, subprocess.CalledProcessError, UnicodeError):
        return None
    return None


def assess_paa_stem08_observation(obs):
    """Diagnostic STEM-08 contrast for PAA. Never grants PASS, REUSE or acceptance."""
    findings = []
    if obs.get("checkout_incomplete"):
        findings.append({
            "id": "CHECKOUT_INCOMPLETE",
            "detail": "el checkout del auditor no incluye los archivos nativos de STEM-08; la ausencia de hallazgo no los descarta",
        })
    else:
        checks = (
            ("productivity_review", "PRODUCTIVITY_REVIEW_MISSING", "macro-coverage.mjs no conserva el flujo de productividad hacia SAC"),
            ("policy_sentinel", "POLICY_SENTINEL_MISSING", "scripts/policy_sentinel.py no contiene el sentinel STEM-08"),
            ("native_tests", "STEM08_NATIVE_TESTS_MISSING", "tests no cubren la productividad STEM-08"),
            ("ci_invocation", "STEM08_RUNNER_NOT_IN_CI", "stem-audit.yml o deploy.yml no invocan phuma-pair-baseline.mjs"),
            ("no_pass_guard", "STEM08_PASS_GUARD_MISSING", "el mecanismo no conserva PRODUCTIVITY_OBSERVATION_ONLY_NO_PASS"),
        )
        for key, finding_id, detail in checks:
            if obs.get(key) is False:
                findings.append({"id": finding_id, "detail": detail})
        if obs.get("planner_binds_stem08") is False:
            findings.append({
                "id": "PLANNER_NO_STEM08_BINDING",
                "detail": "criterion-impact 7.11 no declara la exclusión de productividad y sentinel",
            })
    required = ("productivity_review", "policy_sentinel", "native_tests", "ci_invocation", "no_pass_guard")
    observed = all(obs.get(k) is True for k in required)
    return {
        "mechanism": "STEM-08",
        "implementation_observed": None if obs.get("checkout_incomplete") else observed,
        "evidence_validity": "NO_VERIFICADO" if obs.get("checkout_incomplete") else "REVALIDACION_PENDIENTE",
        "product_acceptance": "NOT_GRANTED",
        "findings": findings,
    }


def observe_paa_stem08(root):
    """Read the native PAA productivity review, sentinel, tests, CI and planner. No network."""
    root = Path(root)
    needed = [
        "qa/certification/macro-coverage.mjs",
        "tests/stem-adm-mechanisms.test.js",
        "scripts/phuma-pair-baseline.mjs",
        "qa/certification/criterion-impact.mjs",
    ]
    sentinel = stem08_sentinel(root)
    if sentinel is None or any(not (root / rel).is_file() for rel in needed):
        return assess_paa_stem08_observation({"checkout_incomplete": True})
    producer = (root / "scripts/phuma-pair-baseline.mjs").read_text(encoding="utf-8")
    macro = (root / "qa/certification/macro-coverage.mjs").read_text(encoding="utf-8")
    tests = (root / "tests/stem-adm-mechanisms.test.js").read_text(encoding="utf-8")
    deploy = ""
    deploy_path = root / ".github/workflows/deploy.yml"
    if deploy_path.is_file():
        deploy = deploy_path.read_text(encoding="utf-8")
    planner = (root / "qa/certification/criterion-impact.mjs").read_text(encoding="utf-8")
    planner_binds = ("STEM-08 scope: productivityReview and policy_sentinel are observation-only." in planner and "intentionally excluded from planner 7.11 binding" in planner)
    return assess_paa_stem08_observation({
        "productivity_review": ("export function productivityReview" in macro and stem08_binding(producer)),
        "policy_sentinel": ("STEM-08 policy-drift sentinel" in sentinel),
        "native_tests": ("STEM-08: unknown windows, revocation" in tests and "STEM-08: reconcile losses" in tests),
        "ci_invocation": ("node scripts/phuma-pair-baseline.mjs" in deploy),
        "no_pass_guard": ("PRODUCTIVITY_OBSERVATION_ONLY_NO_PASS" in macro),
        "planner_binds_stem08": planner_binds,
    })


def format_stem08_observation(obs):
    lines = [
        "### Observación local STEM-08",
        (
            f"Implementación observada: **{obs['implementation_observed']}**. "
            f"Vigencia de evidencia: **{obs['evidence_validity']}**. "
            f"Aceptación de producto: **{obs['product_acceptance']}**. "
            "Estas tres dimensiones no se sustituyen."
        ),
        "",
    ]
    if not obs["findings"]:
        lines.append("Sin discrepancias de las reglas locales STEM-08 en los archivos presentes. Esto no es PASS ni vigencia del HEAD.")
        return lines
    lines.append("| Hallazgo | Detalle |")
    lines.append("|---|---|")
    for finding in obs["findings"]:
        lines.append(f"| {finding['id']} | {finding['detail']} |")
    return lines


def assess_paa_stem09_observation(obs):
    """Diagnostic STEM-09 contrast for PAA. Never grants PASS, REUSE or acceptance."""
    findings = []
    if obs.get("checkout_incomplete"):
        findings.append({
            "id": "CHECKOUT_INCOMPLETE",
            "detail": "el checkout del auditor no incluye los archivos nativos de STEM-09; la ausencia de hallazgo no los descarta",
        })
    else:
        checks = (
            ("reuse_runner", "REUSE_RUNNER_MISSING", "scripts/wait-exact-ci.mjs no implementa el consumo exacto STEM-09"),
            ("native_tests", "STEM09_NATIVE_TESTS_MISSING", "tests/wait-exact-ci.test.js no cubre STEM-09"),
            ("ci_invocation", "STEM09_RUNNER_NOT_IN_CI", "Cambió el productor CI o su consumidor Pages"),
            ("no_pass_guard", "STEM09_PASS_GUARD_MISSING", "el mecanismo no conserva reuse_tests ni graph_complete:false"),
        )
        for key, finding_id, detail in checks:
            if obs.get(key) is False:
                findings.append({"id": finding_id, "detail": detail})
        if obs.get("planner_binds_stem09") is False:
            findings.append({
                "id": "PLANNER_NO_STEM09_BINDING",
                "detail": "criterion-impact 7.11 no vincula la reutilización STEM-09",
            })
    required = ("reuse_runner", "native_tests", "ci_invocation", "no_pass_guard")
    observed = all(obs.get(k) is True for k in required)
    return {
        "mechanism": "STEM-09",
        "implementation_observed": None if obs.get("checkout_incomplete") else observed,
        "evidence_validity": "NO_VERIFICADO" if obs.get("checkout_incomplete") else "REVALIDACION_PENDIENTE",
        "product_acceptance": "NOT_GRANTED",
        "findings": findings,
    }


STEM09_SOURCES = ('.github/workflows/deploy.yml', '.github/workflows/pages-docente.yml', 'scripts/wait-exact-ci.mjs', 'qa/certification/criterion-impact.mjs', 'package.json', 'scripts/qa-module.mjs', 'tests/wait-exact-ci.test.js', 'tests/qa-module.test.js', 'tests/stem-adm-mechanisms.test.js', 'scripts/build-current.mjs')


from functools import lru_cache


@lru_cache(maxsize=512)
def _sparse_at_commit(root, path, revision, index_identity):
    # Only immutable objects. Changed index or checkout requires a new sparse check.
    state = subprocess.check_output(["git", "ls-files", "-t", "--", path], cwd=root, text=True)
    if state.strip() != "S " + path:
        raise ValueError(path)
    return subprocess.check_output(["git", "show", revision + ":" + path], cwd=root)


def stem09_bytes(root, path):
    """Read omitted sparse paths from this checkout, never replace a deleted file."""
    import hashlib
    f = root / path
    if f.is_symlink():
        raise ValueError(path)
    if f.is_file():
        data = f.read_bytes()
    else:
        # The CI checkout is read-only here. Always prefer the worktree above.
        import re
        git = root / ".git"
        try:
            head = (git / "HEAD").read_text().strip()
            if re.fullmatch(r"ref: refs/heads/[a-zA-Z0-9_./-]+", head) and ".." not in head:
                head = (git / head[5:]).read_text().strip()
            idx = (git / "index").stat()
        except OSError:
            head = ""
        if re.fullmatch("[0-9a-f]{40}", head) and not os.environ.get("GIT_INDEX_FILE") and not os.environ.get("GIT_DIR"):
            return _sparse_at_commit(root.resolve(), path, head,
                                     (idx.st_dev, idx.st_ino, idx.st_size, idx.st_mtime_ns, idx.st_ctime_ns))
        state = subprocess.check_output(["git", "ls-files", "-t", "--", path], cwd=root, text=True)
        if state.strip() != "S " + path:
            raise ValueError(path)
        data = subprocess.check_output(["git", "show", "HEAD:" + path], cwd=root)
    return data


def stem09_blob(root, path):
    import hashlib
    data = stem09_bytes(root, path)
    return hashlib.sha1(f"blob {len(data)}\0".encode() + data).hexdigest()


def observe_paa_stem09(root):
    """Match the reviewed producer, fallback, browser smoke and deployment controls."""
    root = Path(root)
    try:
        matrix = json.loads((root / "qa/certification/stem-adm-matrix-2026-12-16.json").read_text(encoding="utf-8"))
        ref = (matrix["stem_revalidation_20261228_09"] if "stem_revalidation_20261228_09" in matrix
               else matrix["stem_revalidation_20261227_09"])
        pins = ref["source_blobs"]
        if (ref["repository"] != "c2melendez/academia-paa-phuma" or set(pins) != set(STEM09_SOURCES)
                or ref["reuse_authorized"] is not False or ref["new_pass"] != 0):
            raise ValueError("unreviewed scope")
        same = {p: stem09_blob(root, p) == pins[p] for p in STEM09_SOURCES}
    except (KeyError, TypeError, ValueError, OSError, subprocess.CalledProcessError):
        return assess_paa_stem09_observation({"checkout_incomplete": True})
    changed = [p for p in STEM09_SOURCES if not same[p]]
    result = assess_paa_stem09_observation({
        "reuse_runner": all(same[p] for p in STEM09_SOURCES if p.startswith("scripts/")),
        "native_tests": all(same[p] for p in STEM09_SOURCES if "test" in p),
        "ci_invocation": same[STEM09_SOURCES[0]] and same[STEM09_SOURCES[1]],
        "no_pass_guard": same[STEM09_SOURCES[3]],
    })
    if changed:
        result["implementation_observed"] = False
        result["findings"].append({"id": "STEM09_SOURCE_DRIFT", "detail": ", ".join(changed)})
    return result


def format_stem09_observation(obs):
    lines = [
        "### Observación local STEM-09",
        (
            f"Implementación observada: **{obs['implementation_observed']}**. "
            f"Vigencia de evidencia: **{obs['evidence_validity']}**. "
            f"Aceptación de producto: **{obs['product_acceptance']}**. "
            "Estas tres dimensiones no se sustituyen."
        ),
        "",
    ]
    if not obs["findings"]:
        lines.append("Sin discrepancias de las reglas locales STEM-09 en los archivos presentes. Esto no es PASS ni vigencia del HEAD.")
        return lines
    lines.append("| Hallazgo | Detalle |")
    lines.append("|---|---|")
    for finding in obs["findings"]:
        lines.append(f"| {finding['id']} | {finding['detail']} |")
    return lines


def assess_paa_stem10_observation(obs):
    """Diagnostic STEM-10 contrast for PAA. Never grants PASS, REUSE or acceptance."""
    findings = []
    if obs.get("checkout_incomplete"):
        findings.append({
            "id": "CHECKOUT_INCOMPLETE",
            "detail": "el checkout del auditor no incluye los archivos nativos de STEM-10; la ausencia de hallazgo no los descarta",
        })
    else:
        checks = (
            ("cell_scope", "STEM10_SELECTOR_MISSING", "scripts/qa-module.mjs no expone cellCandidateScope para la excepción editorial"),
            ("native_tests", "STEM10_NATIVE_TESTS_MISSING", "tests/stem-10-cell-scope.test.js no cubre STEM-10"),
            ("ci_invocation", "STEM10_RUNNER_NOT_IN_CI", "deploy.yml no invoca qa-module.mjs --cell-scope"),
            ("no_pass_guard", "STEM10_PASS_GUARD_MISSING", "criterion-impact.mjs no conserva new_pass:0, reuse_authorized:false ni graph_complete:false"),
        )
        for key, finding_id, detail in checks:
            if obs.get(key) is False:
                findings.append({"id": finding_id, "detail": detail})
        if obs.get("planner_binds_stem10") is False:
            findings.append({
                "id": "PLANNER_NO_STEM10_BINDING",
                "detail": "criterion-impact 7.11 no vincula la selección de regresión por impacto STEM-10",
            })
    required = ("cell_scope", "native_tests", "ci_invocation", "no_pass_guard")
    observed = all(obs.get(k) is True for k in required)
    return {
        "mechanism": "STEM-10",
        "implementation_observed": None if obs.get("checkout_incomplete") else observed,
        "evidence_validity": "NO_VERIFICADO" if obs.get("checkout_incomplete") else "REVALIDACION_PENDIENTE",
        "product_acceptance": "NOT_GRANTED",
        "findings": findings,
    }


STEM10_SOURCES = ('scripts/qa-module.mjs', 'tests/stem-10-cell-scope.test.js', '.github/workflows/deploy.yml', 'qa/certification/criterion-impact.mjs', 'scripts/run-adm-browser-cohorts.mjs', 'tests/adm-operational-dispatch.test.js', 'qa/certification/incremental-index.mjs', 'scripts/check-syntax.mjs')


def observe_paa_stem10(root):
    """Compare the reviewed impact selector and its consumers, including sparse checkouts."""
    root = Path(root)
    try:
        matrix = json.loads((root / "qa/certification/stem-adm-matrix-2026-12-16.json").read_text(encoding="utf-8"))
        ref = matrix["stem_revalidation_20261227_10"]
        pins = ref["source_blobs"]
        if (ref["repository"] != "c2melendez/academia-paa-phuma" or ref["mechanism"] != "STEM-10"
                or ref["reuse_authorized"] is not False or ref["new_pass"] != 0
                or ref["publication_authorized"] is not False or set(pins) != set(STEM10_SOURCES)):
            raise ValueError("unreviewed impact contract")
        changed = [p for p in STEM10_SOURCES if stem09_blob(root, p) != pins[p]]
    except (KeyError, TypeError, ValueError, OSError, subprocess.CalledProcessError):
        return assess_paa_stem10_observation({"checkout_incomplete": True})
    result = assess_paa_stem10_observation({
        "cell_scope": STEM10_SOURCES[0] not in changed,
        "native_tests": STEM10_SOURCES[1] not in changed,
        "ci_invocation": STEM10_SOURCES[2] not in changed,
        "no_pass_guard": STEM10_SOURCES[3] not in changed,
        "planner_binds_stem10": STEM10_SOURCES[3] not in changed,
    })
    if changed:
        result["implementation_observed"] = False
        result["findings"].append({"id": "STEM10_SOURCE_DRIFT", "detail": ", ".join(changed)})
    return result


def format_stem10_observation(obs):
    lines = [
        "### Observación local STEM-10",
        (
            f"Implementación observada: **{obs['implementation_observed']}**. "
            f"Vigencia de evidencia: **{obs['evidence_validity']}**. "
            f"Aceptación de producto: **{obs['product_acceptance']}**. "
            "Estas tres dimensiones no se sustituyen."
        ),
        "",
    ]
    if not obs["findings"]:
        lines.append("Sin discrepancias de las reglas locales STEM-10 en los archivos presentes. Esto no es PASS ni vigencia del HEAD.")
        return lines
    lines.append("| Hallazgo | Detalle |")
    lines.append("|---|---|")
    for finding in obs["findings"]:
        lines.append(f"| {finding['id']} | {finding['detail']} |")
    return lines


STEM11_SOURCES = ('qa/certification/production-batches.mjs', 'qa/certification/continuity-cas.mjs', 'qa/certification/criterion-impact.mjs', 'qa/certification/incremental-index.mjs', '.github/workflows/deploy.yml', 'scripts/phuma-pair-baseline.mjs', 'qa/certification/current-continuity-cursor.mjs', 'tests/adm-current-continuity-cursor.test.js', 'tests/stem-adm-mechanisms.test.js', 'tests/phuma-pair-certification.test.js', 'qa/certification/macro-coverage.mjs', 'qa/certification/native-dossier-gate-current.mjs', 'qa/certification/native-dossier-gate.mjs')


def stem11_sources(root):
    """Verify the real writer, recovery tests and dependencies even on sparse checkouts."""
    try:
        matrix = json.loads((root / "qa/certification/stem-adm-matrix-2026-12-16.json").read_text())
        ref = matrix["stem_revalidation_20261227_11"]
        pins = ref["source_blobs"]
        return (ref["repository"] == "c2melendez/academia-paa-phuma" and ref["mechanism"] == "STEM-11"
                and ref["criteria_revision"] == "7.11" and ref["new_pass"] == 0
                and ref["reuse_authorized"] is False and ref["publication_authorized"] is False
                and set(pins) == set(STEM11_SOURCES)
                and all(stem09_blob(root, path) == pins[path] for path in STEM11_SOURCES))
    except (OSError, ValueError, TypeError, KeyError, subprocess.CalledProcessError):
        return False


def observe_paa_stem11(root):
    root=Path(root)
    paths=["qa/certification/production-batches.mjs","qa/certification/incremental-index.mjs",
           "qa/certification/continuity-cas.mjs","qa/certification/criterion-impact.mjs",
           "qa/certification/current-continuity-cursor.mjs","tests/stem-adm-mechanisms.test.js",
           "tests/adm-current-continuity-cursor.test.js",".github/workflows/deploy.yml",
           "package.json"]
    if any(not (root/p).is_file() for p in paths):
        return assess_stem11_observation({"checkout_incomplete":True})
    batch,index,cas,planner,cursor,tests_a,tests_b,deploy,pkg=[(root/p).read_text() for p in paths]
    result = assess_stem11_observation({
        "batching":all(x in batch for x in ("buildBatches","simBatches","writer_lanes","batch_limit")),
        "indexing":all(x in index for x in ("buildIndex","fingerprint","stimulusKey")),
        "continuity":all(x in batch for x in ("validAttempt","recordMoment","claimWriter","M1","M2")) and
                     all(x in cursor for x in ("currentContinuityCursor","writer_lanes")),
        "cas":all(x in cas for x in ("claimCurrentBatch","casClaimWriter","CAS_REJECTED")),
        "planner":all(x in planner for x in ("criterionImpact","7.11","graph_complete:false")),
        "tests":all(x in tests_a for x in ("continuity-cas","casClaimWriter","CAS_REJECTED")) and
                all(x in tests_b for x in ("buildBatches","901","writer_lanes","claimCurrentBatch")),
        "ci_invocation":("npm run qa:m0" in deploy and '"test": "node --test tests/*.test.js"' in pkg),
        "no_pass_guard":"WORK_BATCHES_ONLY_NO_PASS_NO_REUSE" in batch and "new_pass:0" in batch,
        "dependency_graph_complete":False if "graph_complete:false" in planner else None,
    })


    if not stem11_sources(root):
        result["implementation_observed"] = False
        result["findings"].append({"id": "STEM11_SOURCE_DRIFT", "detail": "Verificar productor, CAS y pruebas de recuperación"})
    return result


def format_stem11_observation(obs):
    lines=["### Observación local STEM-11",
           f"Implementación observada: **{obs['implementation_observed']}**. Vigencia: **{obs['evidence_validity']}**. Aceptación: **{obs['product_acceptance']}**.",
           "La presencia de código/pruebas no acredita un lote real, adjudicación integral ni lease vivo."]
    lines += [f"- {x['id']}: {x['detail']}" for x in obs["findings"]]
    lines += ["Límite: el grafo incompleto conserva fallback amplio; E1/E2 se cotejan por separado."]
    return lines


STEM12_PATHS = [
    ".github/workflows/deploy.yml",
    "scripts/run-adm-browser-cohorts.mjs",
    "tests/adm-browser-cohort-receipts.test.js",
    "tests/adm-cell-reconciled-dossiers.test.js",
    "tests/adm-genetics-study.test.js",
    "tests/check-syntax.test.js",
    "qa/certification/criterion-impact.mjs",
    "package.json",
    "scripts/audit-adm-r146-published-browser.mjs",
    "scripts/audit-adm-r184-published-browser.mjs",
    "scripts/audit-adm-r88-browser.mjs",
    "scripts/audit-adm-r92-browser.mjs",
    "scripts/audit-adm-r94-browser.mjs",
    "qa/certification/production-batches.mjs"
]


def stem12_source_review(root):
    """Contrast the complete source set, including paths outside sparse checkout."""
    root = Path(root)
    ref = json.loads((root / "qa/certification/stem-adm-matrix-2026-12-16.json").read_text())["stem12_browser"]
    pins = ref["source_blobs"]
    if (ref["repository"] != REPO or ref["mechanism"] != "STEM-12"
            or ref["reuse_authorized"] is not False or ref["new_pass"] != 0
            or set(pins) != set(STEM12_PATHS)
            or any(stem09_blob(root, p) != pins[p] for p in pins)):
        raise ValueError("STEM-12 source drift")
    return ref


def stem12_reduce(expected, observations):
    """Serial reference order. A partial read can report gaps but never succeed."""
    seen = {}
    for path, records in observations:
        if path not in expected or path in seen:
            raise ValueError("foreign or repeated output")
        if not isinstance(records, list) or not records:
            raise ValueError("empty partition")
        fingerprint = hashlib.sha256(json.dumps(records, sort_keys=True, ensure_ascii=False,
                                               separators=(",", ":"), allow_nan=False).encode()).hexdigest()
        if [len(records), fingerprint] != expected[path][1:]:
            raise ValueError("different paths, assertions or results")
        seen[path] = fingerprint
    missing = [p for p in expected if p not in seen]
    return dict(verified=[p for p in expected if p in seen], pending=missing,
                complete=bool(expected) and not missing, new_pass=0, reuse_authorized=False)


def stem12_archives(ref, directory):
    """Read only local Actions ZIPs. Missing files are recoverable, invalid files fail."""
    import zipfile
    import io
    expected, results = ref["partitions"], []
    for archive in ref["archives"]:
        path = Path(directory) / (str(archive["id"]) + ".zip")
        if not path.exists():
            continue
        raw = path.read_bytes()
        if "sha256:" + hashlib.sha256(raw).hexdigest() != archive["digest"]:
            raise ValueError("wrong Actions ZIP")
        with zipfile.ZipFile(io.BytesIO(raw)) as z:
            for name, item in expected.items():
                if item[0] != archive["id"]:
                    continue
                if z.namelist().count(name) != 1:
                    raise ValueError("missing or repeated partition")
                data = json.loads(z.read(name))
                if (any(data[k] != ref["checkout"] for k in ("checkout", "checkout_sha", "sha") if k in data)
                        or str(data.get("run_id", ref["run"])) != str(ref["run"])
                        or data.get("issues") or data.get("failures") or data.get("status", "PASS") != "PASS"
                        or data.get("new_pass", 0) != 0 or data.get("summary", {}).get("new_pass", 0) != 0):
                    raise ValueError("failed or incompatible browser report")
                results.append((name, data.get("results", data.get("records"))))
    report = stem12_reduce(expected, results)
    report["pending_archives"] = sorted({expected[p][0] for p in report["pending"]})
    return report


def stem12_summary(root):
    try:
        ref = stem12_source_review(root)
        return [f"STEM-12 · {len(ref['source_blobs'])} huellas coincidentes. "
                f"Referencia de navegador {ref['run']} / {ref['job']}. Sin PASS ni REUSE."]
    except (OSError, ValueError, KeyError, TypeError, subprocess.CalledProcessError):
        return ["STEM-12 · REVIEW · verificar fuentes e identidad de las particiones."]


def assess_stem12_observation(obs):
    """Static STEM-12 capability contrast; never authenticates E1 or product acceptance."""
    required={"cohort_isolation":"COHORT_ISOLATION_MISSING",
              "output_lock":"OUTPUT_LOCK_MISSING",
              "bounded_workers":"BOUNDED_WORKERS_MISSING",
              "fail_closed_aggregation":"FAIL_CLOSED_AGGREGATOR_MISSING",
              "receipt_binding":"RECEIPT_BINDING_MISSING",
              "native_tests":"STEM12_NATIVE_TESTS_MISSING",
              "ci_invocation":"STEM12_RUNNER_NOT_IN_CI",
              "no_pass_guard":"BROWSER_PASS_GUARD_MISSING"}
    findings=[]
    if obs.get("checkout_incomplete"):
        findings.append({"id":"CHECKOUT_INCOMPLETE","detail":"faltan instrumentos nativos STEM-12 en el checkout"})
    for key,code in required.items():
        if not obs.get(key): findings.append({"id":code,"detail":key})
    if obs.get("dependency_graph_complete") is False:
        findings.append({"id":"DEPENDENCY_GRAPH_INCOMPLETE","detail":"snapshot conservador incompleto; REUSE selectivo permanece bloqueado"})
    return {"mechanism":"STEM-12",
            "implementation_observed":None if obs.get("checkout_incomplete") else all(obs.get(k) for k in required),
            "evidence_validity":"NO_VERIFICADO" if obs.get("checkout_incomplete") else "REVALIDACION_PENDIENTE",
            "product_acceptance":"NOT_GRANTED","findings":findings}


def observe_paa_stem12(root):
    root=Path(root)
    paths=["scripts/run-adm-browser-cohorts.mjs","tests/adm-browser-cohort-receipts.test.js",
           ".github/workflows/deploy.yml","package.json",
           "qa/certification/criterion-impact.mjs","qa/certification/production-batches.mjs"]
    if any(not (root/p).is_file() for p in paths):
        return assess_stem12_observation({"checkout_incomplete":True})
    cohorts,tests,deploy,pkg,planner,batch=[(root/p).read_text(encoding="utf-8") for p in paths]
    return assess_stem12_observation({
        "cohort_isolation":all(x in cohorts for x in ("checkIsolation","expectedCohort","content_hash","assert.equal(plan.find(s=>s.lane==='matematicas').port,4173)")),
        "output_lock":all(x in cohorts for x in ("withOutputLock","checkPort",".adm-r98.lock")),
        "bounded_workers":"Promise.all([worker(),worker()])" in cohorts and "errors.push" in cohorts,
        "fail_closed_aggregation":all(x in cohorts for x in ("checkResults","assert.deepEqual(errors,[])","missing or incomplete lane")) and "worker failed" in tests,
        "receipt_binding":all(x in cohorts for x in ("validateCohortReport","BROWSER_SUBCHECK_NO_SEMANTIC_PASS","missing checkout")) and "missing run ID" in tests,
        "native_tests":all(x in tests for x in ("checkIsolation","withOutputLock","checkResults","validateCohortReport","worker failed")),
        "ci_invocation":("node scripts/run-adm-browser-cohorts.mjs" in deploy and "npm run qa:m0" in deploy and '"test": "node --test tests/*.test.js"' in pkg),
        "no_pass_guard":all(x in cohorts for x in ("BROWSER_SUBCHECK_NO_SEMANTIC_PASS","semantic_pass:0","new_pass:0")),
        "dependency_graph_complete":False if "graph_complete:false" in planner else None,
    })


def format_stem12_observation(obs):
    lines=["### Observación local STEM-12",
           f"Implementación observada: **{obs['implementation_observed']}**. Vigencia: **{obs['evidence_validity']}**. Aceptación: **{obs['product_acceptance']}**.",
           "El aislamiento y el agregador en código/pruebas no acreditan tiempo de pared, estabilidad ni coste real."]
    lines += [f"- {x['id']}: {x['detail']}" for x in obs["findings"]]
    lines += ["Límite: no ejecuta navegadores ni mide coste; el grafo incompleto conserva fallback amplio; E1/E2 se cotejan por separado."]
    return lines


STEM13_PATHS = ('.github/workflows/deploy.yml', 'scripts/qa-module.mjs', 'scripts/check-syntax.mjs', 'scripts/audit-cell-repaired-exclusive-browser.mjs', 'scripts/audit-cell-study-repaired-browser.mjs', 'scripts/publish-cell-exclusive-pending.mjs', 'scripts/adm-cell-ce03-study-g.mjs', 'tests/stem-10-cell-scope.test.js', 'tests/stem-adm-mechanisms.test.js', 'package.json', 'qa/certification/cell-family-reconciliation.mjs', 'qa/certification/cell-focus-dossiers.mjs', 'qa/certification/cell-publication-e1.mjs', 'qa/certification/cell-study-current-evidence.mjs', 'qa/certification/criterion-impact.mjs', 'qa/certification/current-continuity-cursor.mjs', '.github/workflows/r54-bilateral.yml', '.github/workflows/adm-r238-cell-local-witness.yml', '.github/workflows/adm-r239-cell-pair-witness.yml', '.github/workflows/adm-r240-cell-level-witness.yml', '.github/workflows/adm-r241-cell-remaining-witness.yml', '.github/workflows/adm-r242-cell-reserved-witness.yml', '.github/workflows/adm-r246-cell-bilateral.yml', '.github/workflows/adm-r247-cell-coverage.yml', '.github/workflows/adm-r249-cell-composition.yml', '.github/workflows/pages-docente.yml', 'scripts/wait-exact-ci.mjs', 'scripts/audit-cell-exclusive-browser.mjs', 'qa/certification/cell-repaired-projection.mjs', 'qa/certification/check-provenance.mjs')
STEM13_CONTROL = 'STEM10_CELL_SCOPE {"required":true,"reason":"SUBSTANTIVE_OR_MIXED_CHANGE"}'
STEM13_EXPECTED = {'adm-cell-repaired-exclusive-browser-h': '208f1c802c0cd52a1acb0c150f752887783e009453b5c01a25847e30eb6b4f4d', 'adm-cell-repaired-study-browser-h': '3eba9fda84d3d360dc59e7e71d66b8edadfeb7aa5f9ba72c4916b22ade492cfe'}


def stem13_review(root):
    ref = json.loads((Path(root) / "qa/certification/stem-adm-matrix-2026-12-16.json").read_text())["stem13_lineage"]
    pins = ref["source_blobs"]
    if (ref["repository"] != REPO or ref["mechanism"] != "STEM-13"
            or ref["branch"] != "main" or ref["new_pass"] != 0
            or ref["publication_authorized"] is not False or ref["reuse_authorized"] is not False
            or ref["controls"] != STEM13_CONTROL or ref["expected"] != STEM13_EXPECTED
            or set(pins) != set(STEM13_PATHS) or any(stem09_blob(root, p) != pins[p] for p in pins)):
        raise ValueError("STEM-13 source or obligation drift")
    return ref


def stem13_summary(root):
    try:
        stem13_review(root)
        return "STEM-13 · fuentes cotejadas. E1 exige PR y productor verificados por el coordinador."
    except (ValueError, KeyError, TypeError, OSError, subprocess.SubprocessError):
        return "STEM-13 · REVIEW · contrato o fuente no verificados. Control amplio obligatorio."


def stem13_payload(name, data):
    # The browser workers finish out of order. Compare every field by ID
    # while preserving the original ZIP digest, checkout and other arrays.
    if name != "adm-cell-repaired-study-browser-h":
        return data
    rows = data["records"]
    ids = [row["id"] for row in rows]
    if len(ids) != 150 or not all(isinstance(x, str) and x for x in ids) or len(set(ids)) != 150:
        raise ValueError("invalid study inventory")
    return dict(data, records=sorted(rows, key=lambda row: row["id"]))


def stem13_recover(ref, directory):
    """Offline comparison only. Local files cannot attest GitHub trust or authorize publication."""
    root = Path(directory)
    lines = [re.sub(r"^\ufeff?\d{4}-\d\d-\d\dT\S+Z\s+", "", l) for l in (root / "job.log").read_text().splitlines()]
    heads = [lines[n+1] for n, line in enumerate(lines[:-1]) if "git log -1 --format=%H" in line]
    merges = [m.groups() for l in lines if (m := re.fullmatch(
        r"HEAD is now at ([0-9a-f]+) Merge ([0-9a-f]{40}) into ([0-9a-f]{40})", l))]
    if (len(heads) != 1 or not re.fullmatch("[0-9a-f]{40}", heads[0]) or len(merges) != 1
            or not heads[0].startswith(merges[0][0]) or merges[0][2] != ref["observed_head"]
            or merges[0][1] == merges[0][2] or lines.count("Syncing repository: " + REPO) != 1
            or "BASE_SHA: " + ref["observed_head"] not in lines or lines.count(STEM13_CONTROL) != 1):
        raise ValueError("STEM-13 missing decision or wrong checkout lineage")
    result = dict(checkout=heads[0], head=merges[0][1], base=merges[0][2],
                  authority="LOCAL_COMPARISON_ONLY", new_pass=0, reuse_authorized=False)
    import zipfile
    result["artifacts"] = {}
    for name, expected in STEM13_EXPECTED.items():
        prefix = "Artifact " + name + ".zip successfully finalized. Artifact ID "
        ids = [line[len(prefix):] for line in lines if line.startswith(prefix)]
        if len(ids) != 1 or not re.fullmatch("[1-9][0-9]*", ids[0]):
            raise ValueError("missing or repeated receipt " + name)
        path = root / (ids[0] + ".zip")
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        if lines.count("SHA256 digest of uploaded artifact zip is " + digest) != 1:
            raise ValueError("wrong digest " + name)
        with zipfile.ZipFile(path) as z:
            file = name[:-2] + ".json"
            if z.namelist() != [file] or z.getinfo(file).file_size > 2000000:
                raise ValueError("unexpected archive " + name)
            data = json.loads(z.read(file))
        if data.pop("checkout") != heads[0] or hashlib.sha256(json.dumps(
                stem13_payload(name, data), sort_keys=True, ensure_ascii=False, separators=(",", ":"),
                allow_nan=False).encode()).hexdigest() != expected:
            raise ValueError("different browser result " + name)
        result["artifacts"][name] = dict(id=int(ids[0]), sha256=digest, records=len(data["records"]))
    return result


def assess_stem13_observation(obs):
    """Static STEM-13 scope/lineage control contrast; never authenticates E1 or product acceptance."""
    required={"scope_selector":"SCOPE_SELECTOR_MISSING",
              "same_decision_tests_and_receipts":"CELL_SCOPE_DECISION_DRIFT",
              "lineage_identity":"LINEAGE_BINDING_MISSING",
              "trusted_publication":"TRUSTED_PUBLICATION_GUARD_MISSING",
              "artifact_consumer_binding":"ARTIFACT_CONSUMER_BINDING_MISSING",
              "native_tests":"STEM13_NATIVE_TESTS_MISSING",
              "ci_invocation":"STEM13_RUNNER_NOT_IN_CI",
              "no_pass_guard":"STEM13_PASS_GUARD_MISSING"}
    findings=[]
    if obs.get("checkout_incomplete"):
        findings.append({"id":"CHECKOUT_INCOMPLETE","detail":"faltan instrumentos nativos STEM-13 en el checkout"})
    for key,code in required.items():
        if not obs.get(key): findings.append({"id":code,"detail":key})
    if obs.get("branch_name_gate"):
        findings.append({"id":"BRANCH_NAME_GATE","detail":"compuertas por nombre de rama histórico: " + ", ".join(obs.get("branch_gate_files") or ["no listadas"])})
    if obs.get("dependency_graph_complete") is False:
        findings.append({"id":"DEPENDENCY_GRAPH_INCOMPLETE","detail":"snapshot conservador incompleto; REUSE selectivo permanece bloqueado"})
    return {"mechanism":"STEM-13",
            "implementation_observed":None if obs.get("checkout_incomplete") else all(obs.get(k) for k in required),
            "evidence_validity":"NO_VERIFICADO" if obs.get("checkout_incomplete") else "REVALIDACION_PENDIENTE",
            "product_acceptance":"NOT_GRANTED","findings":findings}


def observe_paa_stem13(root):
    root=Path(root)
    paths=[".github/workflows/deploy.yml",".github/workflows/r54-bilateral.yml",
           ".github/workflows/pages-docente.yml","scripts/qa-module.mjs",
           "tests/stem-10-cell-scope.test.js","tests/stem-adm-mechanisms.test.js",
           "scripts/publish-cell-exclusive-pending.mjs","package.json",
           "qa/certification/criterion-impact.mjs"]
    if any(not (root/p).is_file() for p in paths):
        return assess_stem13_observation({"checkout_incomplete":True})
    deploy,r54,pages,module,scope_tests,mechanism_tests,publish,pkg,planner=[(root/p).read_text(encoding="utf-8") for p in paths]
    workflows=root/".github/workflows"
    branch_gate_files=sorted(p.name for p in workflows.glob("*.yml")
                             if "head_ref ==" in p.read_text(encoding="utf-8"))
    return assess_stem13_observation({
        "scope_selector":all(x in module for x in ("cellCandidateScope","resolveCellCandidateScope","README_EDITORIAL_ONLY","LINEAGE_MISMATCH","DIFF_INCOMPLETE","SUBSTANTIVE_OR_MIXED_CHANGE","--cell-scope")),
        "same_decision_tests_and_receipts":deploy.count("steps.cell_scope.outputs.required == 'true'")>=4 and all(x in deploy for x in ("audit-cell-repaired-exclusive-browser.mjs","audit-cell-study-repaired-browser.mjs","adm-cell-repaired-exclusive-browser-h","adm-cell-repaired-study-browser-h")),
        "lineage_identity":all(x in module for x in ("SHA40","headSha!==githubSha||firstParentSha!==baseSha","--no-renames","GITHUB_EVENT_NAME")) and "unknown base, wrong checkout lineage" in scope_tests,
        "trusted_publication":all(x in pages for x in ("workflow_run","head_branch == 'main'","head_repository.full_name == github.repository","conclusion == 'success'","wait-exact-ci.mjs")),
        "artifact_consumer_binding":all(x in publish for x in ("ADM-cell-current-pair-equivalence.json","stale pair dependency","prepareCellPublication","artifact_digest","EXECUTED_CURRENT_PAIR_EQUIVALENCE_NO_PASS")),
        "native_tests":all(x in scope_tests for x in ("README_EDITORIAL_ONLY","firstParentSha","resolveCellCandidateScope")) and "STEM-06 PAA: branch/SHA wait keeps attempt" in mechanism_tests,
        "ci_invocation":("node scripts/qa-module.mjs --cell-scope" in deploy and "npm run qa:m0" in deploy and '"test": "node --test tests/*.test.js"' in pkg),
        "no_pass_guard":all(x in publish for x in ("new_pass:0","EXECUTED_CURRENT_PAIR_EQUIVALENCE_NO_PASS","full_exam_enabled:false")),
        "branch_name_gate":bool(branch_gate_files),
        "branch_gate_files":branch_gate_files,
        "dependency_graph_complete":False if "graph_complete:false" in planner else None,
    })


def format_stem13_observation(obs):
    lines=["### Observación local STEM-13",
           f"Implementación observada: **{obs['implementation_observed']}**. Vigencia: **{obs['evidence_validity']}**. Aceptación: **{obs['product_acceptance']}**.",
           "La selección por alcance y el linaje en código/pruebas no conceden evidencia ni autorizan omitir controles."]
    lines += [f"- {x['id']}: {x['detail']}" for x in obs["findings"]]
    lines += ["Límite: no ejecuta workflows ni verifica ramas remotas; el grafo incompleto conserva fallback amplio; E1/E2 se cotejan por separado."]
    return lines

def assess_stem14_observation(obs):
    required = {
        "profile_contract": "PROFILE_CONTRACT_MISSING",
        "uni_review": "UNI_REVIEW_MISSING",
        "validated_profile_consumption": "VALIDATED_PROFILE_CONSUMPTION_MISSING",
        "native_tests": "STEM14_NATIVE_TESTS_MISSING",
        "trusted_publication": "TRUSTED_PUBLICATION_GUARD_MISSING",
        "ci_invocation": "STEM14_RUNNER_NOT_IN_CI",
    }
    findings = []
    if obs.get("checkout_incomplete"):
        findings.append({"id":"CHECKOUT_INCOMPLETE","detail":"faltan instrumentos nativos STEM-14 en el checkout"})
    for key, code in required.items():
        if not obs.get(key):
            findings.append({"id":code,"detail":key})
    if obs.get("branch_name_gate"):
        findings.append({"id":"BRANCH_NAME_GATE","detail":"compuertas por nombre de rama histórico: " + ", ".join(obs.get("branch_gate_files") or ["no listadas"])})
    return {"mechanism":"STEM-14",
            "implementation_observed":None if obs.get("checkout_incomplete") else all(obs.get(k) for k in required),
            "evidence_validity":"NO_VERIFICADO" if obs.get("checkout_incomplete") else "REVALIDACION_PENDIENTE",
            "product_acceptance":"NOT_GRANTED","findings":findings}

STEM14_INPUTS = (
    "scripts/adm-cell-ce03-study-g.mjs",
    ".github/workflows/adm-cell-ce03-study-g.yml",
    "qa/certification/cell-current-parity.mjs",
    "scripts/adm-cell-current-route.mjs",
    "scripts/phuma-pair-baseline.mjs",
    "tests/adm-arithmetic-rank-pc-pf.test.js",
    "tests/adm-cell-c09-adjudication.test.js",
    ".github/workflows/deploy.yml",
    "tests/stem-adm-mechanisms.test.js",
    ".github/workflows/pages-docente.yml",
)

def stem14_bound(root):
    try:
        record = json.loads((root / "qa/certification/stem-adm-matrix-2026-12-16.json").read_text())["stem14_profiles"]
        pins = record["source_blobs"]
        return (record["repository"] == REPO and record["new_pass"] == 0
                and set(pins) == set(STEM14_INPUTS)
                and all(stem09_blob(root, p) == pins[p] for p in STEM14_INPUTS))
    except (OSError, KeyError, ValueError, TypeError, subprocess.CalledProcessError):
        return False

def observe_paa_stem14(root):
    root=Path(root)
    paths = [root / p for p in (
        "qa/certification/cell-current-parity.mjs", "scripts/phuma-pair-baseline.mjs",
        ".github/workflows/deploy.yml", ".github/workflows/pages-docente.yml",
        "tests/stem-adm-mechanisms.test.js", ".github/workflows/stem-audit.yml")]
    if not all(p.is_file() for p in paths):
        return assess_stem14_observation({"checkout_incomplete": True})
    trace, baseline, deploy, pages, tests, audit = (p.read_text(encoding="utf-8") for p in paths)
    workflows=root/".github/workflows"
    branch_gate_files=sorted(p.name for p in workflows.glob("*.yml")
                             if "head_ref ==" in p.read_text(encoding="utf-8"))
    return assess_stem14_observation({
        "profile_contract": all(k in trace for k in (
            "tracePlayProfiles(route,read)", "NATURALES-01", "MAT-ARIT-01",
            "contract_sha256", "plan_sha256", "dispatcher_sha256", "validator revision drift")),
        "uni_review": all(k in trace for k in (
            "r.uni[0].status,'PASS_STRUCTURAL'", "r.uni[0].profiles,count", "status:'REVIEW'")),
        "validated_profile_consumption": stem14_bound(root) and  all(k in baseline for k in (
            "continuity.uni_profile_observation", "tracePlayProfiles(routeReceipt,readPlay)",
            "PLAY_UNI_PROFILE_RECEIPT_MISSING", "OBSERVATION_ONLY_NO_PASS_NO_REUSE")),
        "native_tests": all(k in tests for k in (
            "tracePlayProfiles(route,readPlay)", "validator revision drift", "stale profile",
            "route dispatch drift", "foreign Play revision")),
        "trusted_publication":all(x in pages for x in ("workflow_run","conclusion == 'success'","event == 'push'","head_branch == 'main'","head_repository.full_name == github.repository")),
        "ci_invocation": "test_stem_audit" in audit and all(k in deploy for k in (
            "adm-cell-current-route.mjs", "ADM_PLAY_PROFILE_REPORT", "npm run qa:m0",
            "node scripts/phuma-pair-baseline.mjs")),
        "branch_name_gate":bool(branch_gate_files),
        "branch_gate_files":branch_gate_files,
    })

def format_stem14_observation(obs):
    lines=["### Observación local STEM-14",
           f"Implementación observada: **{obs['implementation_observed']}**. Vigencia: **{obs['evidence_validity']}**. Aceptación: **{obs['product_acceptance']}**.",
           "El perfil validado y su consumo en PAA no conceden promoción pedagógica ni aceptación."]
    lines += [f"- {x['id']}: {x['detail']}" for x in obs["findings"]]
    lines += ["Límite: no ejecuta el validador real ni verifica rutas remotas; E1/E2 se cotejan por separado."]
    return lines

def assess_stem15_observation(obs):
    required = {
        "pace_measurement": "PACE_MEASUREMENT_MISSING",
        "sac_signals": "SAC_SIGNALS_MISSING",
        "productivity_view": "PRODUCTIVITY_VIEW_MISSING",
        "native_tests": "STEM15_NATIVE_TESTS_MISSING",
        "ci_invocation": "STEM15_RUNNER_NOT_IN_CI",
        "no_pass_guard": "STEM15_PASS_GUARD_MISSING",
    }
    findings = []
    if obs.get("checkout_incomplete"):
        findings.append({"id":"CHECKOUT_INCOMPLETE","detail":"faltan instrumentos nativos STEM-15 en el checkout"})
    for key, code in required.items():
        if not obs.get(key):
            findings.append({"id":code,"detail":key})
    return {"mechanism":"STEM-15",
            "implementation_observed":None if obs.get("checkout_incomplete") else all(obs.get(k) for k in required),
            "evidence_validity":"NO_VERIFICADO" if obs.get("checkout_incomplete") else "REVALIDACION_PENDIENTE",
            "product_acceptance":"NOT_GRANTED","findings":findings}

STEM15_INPUTS = ('qa/certification/macro-coverage.mjs', 'scripts/phuma-pair-baseline.mjs', 'tests/phuma-pair-certification.test.js', '.github/workflows/deploy.yml', 'qa/certification/current-continuity-cursor.mjs')


def stem15_bound(root):
    try:
        ref = json.loads((root / "qa/certification/stem-adm-matrix-2026-12-16.json").read_text())["stem15_performance"]
        import hashlib
        pins = ref["source_blobs"]
        observed = hashlib.sha256(json.dumps(ref["projection"], sort_keys=True).encode()).hexdigest()
        return (observed == "0cdc73fd46473146ba08aab51bc95f49434ccf3c1b4d9a23d3ec355020dbf7dc" and ref["repository"] == REPO and ref["new_pass"] == 0
                and ref["projection"]["window"]["after_sha"] == ref["observed_sha"]
                and set(pins) == set(STEM15_INPUTS)
                and all(stem09_blob(root, p) == pins[p] for p in STEM15_INPUTS))
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return False


def observe_bm_e1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["bm_c09_e1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "dc6567566ecef4773a3da940ecf2891e52af149bfdbb63837a86c65703d6c4be":
            return "REVIEW"
        payload = stem09_bytes(root, ref["receipt"])
        if hashlib.sha256(payload).hexdigest() != ref["sha256"] or any(
                hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in av_successor(root, ref["sources"]).items()):
            return "REVIEW"
        e = json.loads(payload)
        return "MATCHED" if (e["pages"]["marker"] == e["checkout"] == e["ci"]["checkout"] and
            len(e["study_rows"]) == 150 and len(e["rows"]) == 18 and not e["full_exam_enabled"]) else "REVIEW"
    except (OSError, KeyError, ValueError, TypeError, subprocess.CalledProcessError):
        return "REVIEW"


def gi_m1_pins(pins, blobs=False):
    changes = {'qa/certification/native-admission-segment-current.mjs': ('4d444ee92a703c36bcfa27ba17599353fd5ce7b4', 'ecea9751b0a6c8565a1f6b96300261fb147fe350'), 'scripts/audit-teacher-pages.py': ('28b20787524b628dd02771bbbb55bf287e8029a6', '47541d16f920fd39601e6d4bdeb2628c2985f85d'), 'scripts/publish-proportions-exam.mjs': ('7fb44debebb4aab070d5bc14a34808bfc3cfbdf1', '440d38751be3a9701aa61f0a8b6d3de939b43de1'), 'src/revision-docente.js': ('2bea6ce91ca6c280d4056d7c58cabdea549a45db', '3509b74bc47745fcdcd50ead0b39a980185458e7')} if blobs else {'qa/certification/native-admission-segment-current.mjs': ('8f8d78909e9caf3f8c63eb05ffd69ffb1b98e05b9dfa29063b94dbc5e54e095c', '1276e1cdcc9c02d9ea8bf7f5337432e4d58651c162d48a851304fc29b3a6f223'), 'scripts/audit-teacher-pages.py': ('2012d670e196b6620957a4715baa6d3a730c644d49d77f8b7033bf591635a893', '5c9f1a7c26d91b963efbe4f9b96a2485f6e72ec9d1540e1395659eea92240656'), 'scripts/publish-proportions-exam.mjs': ('24f399d74aa2783448afcbd9d0e4bd8d856c61fc0266d0f948ea6fea69abd865', '26ba454b275bf3a6a87f2de62b8fac120b520063ed4b3009a6bdfa158299790e'), 'src/revision-docente.js': ('9ce5308b219df856f42522c86a2e9851bcfcce9b9f5d2b4bb2cc57494f7f5cca', 'fa4d05d414b41fe1d226aeb136c3cde41ce8f9dc66fb74023851b5304de6b959')}
    result = dict(pins)
    for path, (previous, current) in changes.items():
        if result.get(path) == previous:
            result[path] = current
    return gi_e1_pins(result, blobs)


def observe_gi_m1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["gi_m1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "093b5092956e3215cfdebcd0a8bf3b25eb87525112d0cea167ec8fd7b8df81ed":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in gi_e1_pins(ref["sources"]).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def observe_hy_pages(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["hy_pages"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "1a1e3f1b6e91c3ee3460ca585e01466935ea09770efa16543b48d76d24bd6309":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in hy_m1_pins(ref["sources"]).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def observe_hy_e1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["hy_e1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "af7a6b0df62a2750be8306e4473d6e89846de24035b6c9444e78697e8ec4fe88":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in hy_m1_pins(ref["sources"]).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def observe_ar_e1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["ar_e1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "c6ab0cc0f58918493d7a1010f4a33b24465525ac801a1fa31035869448308e77":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in ref["sources"].items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def observe_ar_m1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["ar_m1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "15e899a913fb97a4d05fa467e3064922b58bdefd886deb98dbb6ec52d096bb3e":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in ref["sources"].items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def hy_m1_pins(pins, blobs=False):
    changes = {'qa/certification/native-admission-segment-current.mjs': ('7d08b340a4f854eb3e80c4675d64558f19ff0e62', '6425b4d4ead38281455026154e99dd6a6715730f'), 'scripts/audit-teacher-pages.py': ('a756a0ad7eed1b161ee60577bf1a8318ce0403f0', 'd9cba3e8d18c10f8d6c58232f73bcb6f6c9e0cfa'), 'scripts/publish-proportions-exam.mjs': ('1f62fd61d8e3ff49ed2efd21dffa072bbaf297e5', 'a4c9a2bb42bb58f15080e0a96462fca3649c9604'), 'src/revision-docente.js': ('434fb72babbffe136fb6a017c650297fa045dbf1', '52e1b23be9608e92eb4fb89a2f861b09826e8902')} if blobs else {'qa/certification/native-admission-segment-current.mjs': ('fa110190b43f1ce65546cff38db5841646091902a10af79b3a94218c5efb3f9e', 'a3cf193750fb3748b3249e4b6af806872b7d72ce2cbb0db1cf5d457f04f3243b'), 'scripts/audit-teacher-pages.py': ('2bb56f7f2e2d0b13ef11390ad802b851cbc330c2f5c1b78d5ca5f1da9840e4ee', 'fd5a27c974e1f6954cb4a02d7aeed32d10c787bda743b442a8279e4537317374'), 'scripts/publish-proportions-exam.mjs': ('49f9d35aeb580b84b21764fdfb2e01ecb4106c9263056a8632917e9c246477d5', '8030b66cba5fa8da1af57ff98ad5ab859c8f10021991344a2a5b85fb3f9d25e4'), 'src/revision-docente.js': ('53afa99e5951897e417c87c5f6b06658acc567cee863e4729acfb974336c2a55', '967b42e9a2cfa120dc2b8b31e10f2e3dcd6a007bac52ea4e67219f8e076223a1')}
    return {k:changes[k][1] if k in changes and changes[k][0]==v else v for k,v in prior_ar_m1_pins(pins,blobs).items()}

def prior_ar_m1_pins(pins, blobs=False):
    changes = {'scripts/publish-hy-pages.mjs': ('31caa568f06bbcf9a34c2e663b105418083d7977', 'a87b50be3fa899ac0ba91173496fbdea84e36a90')} if blobs else {'scripts/publish-hy-pages.mjs': ('dc7aee2a8142624548b0f3bf8be85e6120ca97fe1f15a26ec0f8e3deda265493', '989f9c9c3ad52829647cf4c7153c48bb78dfddc3486a3679e47cd61a77b2153b')}
    return {k:changes[k][1] if k in changes and changes[k][0]==v else v for k,v in prior_hy_pins(pins,blobs).items()}

def prior_hy_pins(pins, blobs=False):
    changes = {'qa/certification/native-admission-segment-current.mjs': ('d23536a8e880acc775cd98fe058be3d8ff8ecef0', '7d08b340a4f854eb3e80c4675d64558f19ff0e62'), 'scripts/audit-teacher-pages.py': ('f760133f6026e5339e26fe05ff7af987886c649a', 'a756a0ad7eed1b161ee60577bf1a8318ce0403f0'), 'scripts/publish-proportions-exam.mjs': ('c56b33e616b8080f9065c3d1b6dcf1f296b0808c', '1f62fd61d8e3ff49ed2efd21dffa072bbaf297e5'), 'src/revision-docente.js': ('569d047f131c9e179c4d2e432bf149229c940457', '434fb72babbffe136fb6a017c650297fa045dbf1')} if blobs else {'qa/certification/native-admission-segment-current.mjs': ('9447d86e4fca7bc3ca8d04e0afffb6406b6b198e1023984d2f2f80a3e7a5693d', 'fa110190b43f1ce65546cff38db5841646091902a10af79b3a94218c5efb3f9e'), 'scripts/audit-teacher-pages.py': ('a3b6a96056e76225698232947fbfb8b41366701b9191c5cf108a6953b38a8d72', '2bb56f7f2e2d0b13ef11390ad802b851cbc330c2f5c1b78d5ca5f1da9840e4ee'), 'scripts/publish-proportions-exam.mjs': ('b8b41268f6edd99a913f1d8656577efab04255cabd75c3de29779b2a8f2f68d4', '49f9d35aeb580b84b21764fdfb2e01ecb4106c9263056a8632917e9c246477d5'), 'src/revision-docente.js': ('c55f27607ae0b7a4fa5887ebcb9edf9fbd9514e2cf38d3d14d8a609000517df8', '53afa99e5951897e417c87c5f6b06658acc567cee863e4729acfb974336c2a55')}
    result = dict(pins)
    for path, (previous, current) in changes.items():
        if result.get(path) == previous:
            result[path] = current
    return result


def observe_hy_m1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["hy_m1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "b6623937f5e9bb45fedb7228387a2ac7efe64380b20c129e359b6ec5c52b134a":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in hy_m1_pins(ref["sources"]).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def hp_e1_pins(pins, blobs=False):
    changes = {'scripts/publish-hp-pages.mjs': ('bf6138c2b3516e79fad71ca6647d0cacb3b0d999', 'b8ff5cfc80c58493d484b832c8a7be5d491cc39f')} if blobs else {'scripts/publish-hp-pages.mjs': ['f2f2d96534fc3764fa9fa08c15034f67600c92414a8633829b983ccedc087eaf', '96d3d6ef6915e919739e53527d755ee12e99803a51485d4cb8796e666c5be8b5']}
    result = dict(pins)
    for path, (previous, current) in changes.items():
        if result.get(path) == previous:
            result[path] = current
    return hy_m1_pins(result, blobs)


def observe_hp_e1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["hp_e1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "21e5ad6fdb1a6d52c45c8635da84d4c6e50c7552a8ed05e16f4d378749cc0a4e":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in hy_m1_pins(ref["sources"]).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def hp_m1_pins(pins, blobs=False):
    changes = {'qa/certification/native-admission-segment-current.mjs': ('b1d349f900cb776726e8daa03b8e455beebca8d9', 'd23536a8e880acc775cd98fe058be3d8ff8ecef0'), 'scripts/audit-teacher-pages.py': ('1de9fbe4cdb0691873fc2f8d8534247c2469bc6a', 'f760133f6026e5339e26fe05ff7af987886c649a'), 'scripts/publish-proportions-exam.mjs': ('c1dcdfdf1afd61e655432402f8bf020432ce863b', 'c56b33e616b8080f9065c3d1b6dcf1f296b0808c'), 'src/revision-docente.js': ('765d0e93166f8c449d21dcfb6da0fdf0f4335b92', '569d047f131c9e179c4d2e432bf149229c940457')} if blobs else {'qa/certification/native-admission-segment-current.mjs': ['b09f9304b10578308fbb8ff896d13ce29b44d9bd3f01cc1eb8e2b1f78a482d6c', '9447d86e4fca7bc3ca8d04e0afffb6406b6b198e1023984d2f2f80a3e7a5693d'], 'scripts/audit-teacher-pages.py': ['c91ce04b5aa697fbde3074724fa6632194f6c7ec8f1c9299f57f7b6940dba152', 'a3b6a96056e76225698232947fbfb8b41366701b9191c5cf108a6953b38a8d72'], 'scripts/publish-proportions-exam.mjs': ['5c0050224623cb6cf760dc75b7316b0b2baa29041f98185d34a1c5f709a98ae7', 'b8b41268f6edd99a913f1d8656577efab04255cabd75c3de29779b2a8f2f68d4'], 'src/revision-docente.js': ['2c5d15243b9bb056b5b8b5eccc4f0f3dd1e34a42a6981b8de63ee782b62133af', 'c55f27607ae0b7a4fa5887ebcb9edf9fbd9514e2cf38d3d14d8a609000517df8']}
    result = dict(pins)
    for path, (previous, current) in changes.items():
        if result.get(path) == previous:
            result[path] = current
    return hp_e1_pins(result, blobs)


def observe_hp_m1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["hp_m1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "8560f4ad34415a014501c5b0a2983fcf0c42db0e0208c4ff13558d8a42e3e86e":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in hp_e1_pins(ref["sources"]).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def mf_e1_pins(pins, blobs=False):
    changes = {'scripts/publish-mf-pages.mjs': ('cc37efd079814a55a141f72467e6f852eb95118b', '80bd677199af75d34b7801f97657a62b3fe71217')} if blobs else {'scripts/publish-mf-pages.mjs': ('d4658553986fad2d5f92f004aecdd374798a1cd5c3556a160f7b1952afd9df1c', 'd4316ce9d95485aec50f539f213dfa69742d1af4c9053628303fe80d337a1b2e')}
    result = dict(pins)
    for path, (previous, current) in changes.items():
        if result.get(path) == previous:
            result[path] = current
    return hp_m1_pins(result, blobs)


def observe_mf_e1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["mf_e1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "143fb6a7abc1f01dfeca1b8b8f4be6b87642958d70bb9489e9f2d6e1e8ed3b92":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in hp_m1_pins(ref["sources"]).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def mf_m1_pins(pins, blobs=False):
    changes = {'qa/certification/native-admission-segment-current.mjs': ('c6129e03f1bcad292dd18c223f5148f95f8bae58', 'b1d349f900cb776726e8daa03b8e455beebca8d9'), 'scripts/audit-teacher-pages.py': ('b109363d885c19bcbea5c7a2bbb2580a60a0c4b5', '1de9fbe4cdb0691873fc2f8d8534247c2469bc6a'), 'scripts/publish-proportions-exam.mjs': ('aa086c90e5d178f0cf81639bf5c9dcb0f846d471', 'c1dcdfdf1afd61e655432402f8bf020432ce863b'), 'src/revision-docente.js': ('c191e87b47e03586cbe42a250c2589d7bb50f1c0', '765d0e93166f8c449d21dcfb6da0fdf0f4335b92')} if blobs else {'qa/certification/native-admission-segment-current.mjs': ('81ed1798abe73cabdfd530cf5a0cae62308aea062a5c060d98dda616fd7d3200', 'b09f9304b10578308fbb8ff896d13ce29b44d9bd3f01cc1eb8e2b1f78a482d6c'), 'scripts/audit-teacher-pages.py': ('88260081c014681a793470669b01d642b4ec19765464678ae5a1ad616e8070e9', 'c91ce04b5aa697fbde3074724fa6632194f6c7ec8f1c9299f57f7b6940dba152'), 'scripts/publish-proportions-exam.mjs': ('c89f057351b30ae3bb48bc348fc858a7a8daab375df9aaa5db7088675ad8705b', '5c0050224623cb6cf760dc75b7316b0b2baa29041f98185d34a1c5f709a98ae7'), 'src/revision-docente.js': ('6c0ab7030246c8532a8dd27b613b8c435419543fdd2ddec136ed33a90d226763', '2c5d15243b9bb056b5b8b5eccc4f0f3dd1e34a42a6981b8de63ee782b62133af')}
    result = dict(pins)
    for path, (previous, current) in changes.items():
        if result.get(path) == previous:
            result[path] = current
    return mf_e1_pins(result, blobs)


def observe_mf_m1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["mf_m1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "0823ce4bc3d4f1ecfcc9ebe1ae65680926fdf6f507b65035003963f142f9194e":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in mf_e1_pins(ref["sources"]).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def ch_e1_pins(pins, blobs=False):
    changes = {'scripts/publish-ch-pages.mjs': ('605c9f1c6dc0093993e4b7860440188b56ca92bc', '6496e31c265a51307d75f6b3caefa6fce3627bf3')} if blobs else {'scripts/publish-ch-pages.mjs': ('ecd6bc20fce964891728627d1c2aa02dc9d21d2a2a3715ffcbce35d072fd60b4', '4d15bed5db5f003c5205962d955962b3ba2e44b0838373ea4a50046725f3802b')}
    result = dict(pins)
    for path, (previous, current) in changes.items():
        if result.get(path) == previous:
            result[path] = current
    return mf_m1_pins(result, blobs)


def observe_ch_e1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["ch_e1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "fa66a4fa74cfe53ce0c9fcc446cf248611c9d6c7050b8e0ae921a1b194d4f3a4":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in mf_m1_pins(ref["sources"]).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def ch_m1_pins(pins, blobs=False):
    changes = {'qa/certification/native-admission-segment-current.mjs': ('8491a99ab9b67ddbe1f05e34ecd33e9f86027823', 'c6129e03f1bcad292dd18c223f5148f95f8bae58'), 'scripts/audit-teacher-pages.py': ('c74c4efa3481e7d37d8d22a8c71a3b5205a34d3e', 'b109363d885c19bcbea5c7a2bbb2580a60a0c4b5'), 'scripts/publish-proportions-exam.mjs': ('8fc8659557d42f1c6a7e6065a420dc2a9f28f910', 'aa086c90e5d178f0cf81639bf5c9dcb0f846d471'), 'src/revision-docente.js': ('161d6ce94afc1f39974aa63b4bdcf1cdc6cf40c3', 'c191e87b47e03586cbe42a250c2589d7bb50f1c0')} if blobs else {'qa/certification/native-admission-segment-current.mjs': ('42de7195618a42b24e9c4ae15be283891e503e703f176f7b6a363b82fd46c615', '81ed1798abe73cabdfd530cf5a0cae62308aea062a5c060d98dda616fd7d3200'), 'scripts/audit-teacher-pages.py': ('9d8aba93932add496267e808bd261d240cae180e0da97d7daa26ce0eef5903f1', '88260081c014681a793470669b01d642b4ec19765464678ae5a1ad616e8070e9'), 'scripts/publish-proportions-exam.mjs': ('d6d8089b48ec3df1b4db44aa97bf7292ed12a795f5dc7511010de0567260b5f0', 'c89f057351b30ae3bb48bc348fc858a7a8daab375df9aaa5db7088675ad8705b'), 'src/revision-docente.js': ('0a9b586505e0008bddf060abd72576080ec2e1fac2c1588791688d3ae1ccff4b', '6c0ab7030246c8532a8dd27b613b8c435419543fdd2ddec136ed33a90d226763')}
    result = dict(pins)
    for path, (previous, current) in changes.items():
        if result.get(path) == previous:
            result[path] = current
    return ch_e1_pins(result, blobs)


def observe_ch_m1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["ch_m1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "67e94069bde6ec1b090cdf681a4b22fac6f320eb19d4766544f05994f0c7b331":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in ch_e1_pins(ref["sources"]).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def sy_e1_pins(pins, blobs=False):
    changes = {'scripts/publish-sy-pages.mjs': ('3024807c0900f01ec23f60b76b43d87818d23d72', '2ae80a5d2e43f5c3b73624a393cebe29875ce51b')} if blobs else {'scripts/publish-sy-pages.mjs': ('35d35979702ad83bc2608fc37bab5d416c2d6bebf96dcd57a2f7629606d1acf7', 'dc4d81da1e9ec84bdc6d9c0c43a6008084eaf3b084ac8dbb79d95c44e2e513b1')}
    result = dict(pins)
    for path, (previous, current) in changes.items():
        if result.get(path) == previous:
            result[path] = current
    return ch_m1_pins(result, blobs)


def observe_sy_e1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["sy_e1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "b2691bff17251de3436396b67ba3819026809b5339312f2bc55cc7e9baba9ad4":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in ch_m1_pins(ref["sources"]).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def sy_m1_pins(pins, blobs=False):
    changes = {'qa/certification/native-admission-segment-current.mjs': ('a845197701ad7f11146108ae29a5ced03946ebd4', '8491a99ab9b67ddbe1f05e34ecd33e9f86027823'), 'scripts/audit-teacher-pages.py': ('a6e2051adc0c6637bd2a9b6739c375804ef990d3', 'c74c4efa3481e7d37d8d22a8c71a3b5205a34d3e'), 'scripts/publish-proportions-exam.mjs': ('4f5eab1ff73ff2c851540287f16fb0a1f03c2e3c', '8fc8659557d42f1c6a7e6065a420dc2a9f28f910'), 'src/revision-docente.js': ('d6c620e20e259ea0085cab03a9a80ec090b92d6d', '161d6ce94afc1f39974aa63b4bdcf1cdc6cf40c3')} if blobs else {'qa/certification/native-admission-segment-current.mjs': ('9ac6b3919f89319d0c69966a7cc8790fde774a1019f485f137e313bf28d1e366', '42de7195618a42b24e9c4ae15be283891e503e703f176f7b6a363b82fd46c615'), 'scripts/audit-teacher-pages.py': ('9ce17623346f9eb3352b407fefade03708b7556939d7477cdd78610d560b4b5e', '9d8aba93932add496267e808bd261d240cae180e0da97d7daa26ce0eef5903f1'), 'scripts/publish-proportions-exam.mjs': ('d9add3b3baaf62d75cb0d3d1bcf95c2e934171f1ebe11b569075bd9cb6d6112d', 'd6d8089b48ec3df1b4db44aa97bf7292ed12a795f5dc7511010de0567260b5f0'), 'src/revision-docente.js': ('e6fa5e48bd97cbaac8ff8a45185a8d59310fb49b6a326ae22478d625f770bb32', '0a9b586505e0008bddf060abd72576080ec2e1fac2c1588791688d3ae1ccff4b')}
    result = dict(pins)
    for path, (previous, current) in changes.items():
        if result.get(path) == previous:
            result[path] = current
    return sy_e1_pins(result, blobs)


def observe_sy_m1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["sy_m1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "65691ff24c4ad109dffd7a7db84b19510254a0587f93655e56b01e75aa920600":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in sy_e1_pins(ref["sources"]).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def cg_e1_pins(pins, blobs=False):
    changes = {'scripts/publish-cg-pages.mjs': ('f5cfcbc71606a2033bdb5e329b6acf12875facef', 'b6265b0d6a8502cef946737404d5191bb573737b')} if blobs else {'scripts/publish-cg-pages.mjs': ('2609356ee38542c441063df379f1fea05bfa38062d21837870233f2ea4484c68', '128998aac4ba3fc0dfa9cfa8d61177504d11f5ca9e803fb67b352c4426655d6d')}
    result = dict(pins)
    for path, (previous, current) in changes.items():
        if result.get(path) == previous:
            result[path] = current
    return sy_m1_pins(result, blobs)


def observe_cg_e1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["cg_e1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "21443e20695ae301ddd7facacd1408d2fe9a7195779301d556f0f2c14c0ad2a1":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in sy_m1_pins(ref["sources"]).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def cg_m1_pins(pins, blobs=False):
    changes = {'qa/certification/native-admission-segment-current.mjs': ('b07cd5da528bf415ac68f2c2cee0e68a1fde235e', 'a845197701ad7f11146108ae29a5ced03946ebd4'), 'scripts/audit-teacher-pages.py': ('e6e3ef661aeba2f89b9819de343b81d1b21472a8', 'a6e2051adc0c6637bd2a9b6739c375804ef990d3'), 'scripts/publish-proportions-exam.mjs': ('359091d6f492a8352b300b6e6abba93da8ed4876', '4f5eab1ff73ff2c851540287f16fb0a1f03c2e3c'), 'src/revision-docente.js': ('264efa24ac78c6716d7a3615c742807a984ee122', 'd6c620e20e259ea0085cab03a9a80ec090b92d6d')} if blobs else {'qa/certification/native-admission-segment-current.mjs': ('a75ba26b65100f4e0dbdc18f7b2b0f2719be1d13bcf9ea7ccaffcb38a9427eb2', '9ac6b3919f89319d0c69966a7cc8790fde774a1019f485f137e313bf28d1e366'), 'scripts/audit-teacher-pages.py': ('84eea39a2d1e742e954434b54e87d4b890b949fd5a740dfb2832dd78320a5c28', '9ce17623346f9eb3352b407fefade03708b7556939d7477cdd78610d560b4b5e'), 'scripts/publish-proportions-exam.mjs': ('01d36e7f416c4470fcef8a83026fcf71838cb938bb746bcfc3253176aa58258a', 'd9add3b3baaf62d75cb0d3d1bcf95c2e934171f1ebe11b569075bd9cb6d6112d'), 'src/revision-docente.js': ('fa204e49c483c2c07ff6eee9b1f3c139d0fbb913e5cbe59283d5d344e322e47f', 'e6fa5e48bd97cbaac8ff8a45185a8d59310fb49b6a326ae22478d625f770bb32')}
    result = dict(pins)
    for path, (previous, current) in changes.items():
        if result.get(path) == previous:
            result[path] = current
    return cg_e1_pins(result, blobs)


def observe_cg_m1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["cg_m1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "3ebdb2b00c72398487a905dce563cd2f2c4e7f04ee4012abf083d3af5f08e7f5":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in cg_e1_pins(ref["sources"]).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def ax_e1_pins(pins, blobs=False):
    changes = {'scripts/publish-ax-pages.mjs': ('7ae81ab3bcf9db21854aebfde1cfca6fc4891a51', '015c15c2363f9f29c7f77315f55b223e90abecf8')} if blobs else {'scripts/publish-ax-pages.mjs': ('4b78ea1e945347317208c6a82578c7d079d3e48fe8f285175583523b313bc8cc', 'daac9a1484aa9a4601f17db3997537087c3710dfe51480afc5bf453f2d3f83c2')}
    result = dict(pins)
    for key, (old, new) in changes.items():
        if result.get(key) == old:
            result[key] = new
    return cg_m1_pins(result, blobs)


def observe_ax_e1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["ax_e1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "a4a2a74987b9e56dd3fef3e678524b3e11db6c0a2799fccfe16fcd7db5162da4":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in cg_m1_pins(ref["sources"]).items()):
            return "REVIEW"
        e = json.loads(stem09_bytes(root, ref["receipt"]))
        return "MATCHED" if (e["pages"]["marker"] == e["checkout"] == e["ci"]["checkout"] and len(e["study_rows"]) == 150 and len(e["rows"]) == 27 and not e["full_exam_enabled"]) else "REVIEW"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def ax_m1_pins(pins, blobs=False):
    changes = {'qa/certification/native-admission-segment-current.mjs': ('343bcd270bde9322b6a7b557a8f7a9f05c638150', 'b07cd5da528bf415ac68f2c2cee0e68a1fde235e'), 'scripts/audit-teacher-pages.py': ('e3daf6ef0c4aaa92413a40a2fe4f225423b7c222', 'e6e3ef661aeba2f89b9819de343b81d1b21472a8'), 'scripts/publish-proportions-exam.mjs': ('0fa18693bb2a19d1c13006ffcdf5d3d732d9b06d', '359091d6f492a8352b300b6e6abba93da8ed4876'), 'src/revision-docente.js': ('7917c6e8e9eb3d578314f44ae8da34a4544df2ba', '264efa24ac78c6716d7a3615c742807a984ee122')} if blobs else {'qa/certification/native-admission-segment-current.mjs': ('77a434e81c4620e8fd170dfc60346f63754f99f3087338c42ec7409501fde47a', 'a75ba26b65100f4e0dbdc18f7b2b0f2719be1d13bcf9ea7ccaffcb38a9427eb2'), 'scripts/audit-teacher-pages.py': ('57d569ecfcc84c177bd386768972ce1f800320ff9239552563996bd453191c52', '84eea39a2d1e742e954434b54e87d4b890b949fd5a740dfb2832dd78320a5c28'), 'scripts/publish-proportions-exam.mjs': ('0b4fd21fa71b86df890301710c542fe6dcbacc90088ba5b00d14e2683bd3d91a', '01d36e7f416c4470fcef8a83026fcf71838cb938bb746bcfc3253176aa58258a'), 'src/revision-docente.js': ('7bd132b8458fbd0843e484126cca63e491b63c1a87417f84e44d0c5449db3f73', 'fa204e49c483c2c07ff6eee9b1f3c139d0fbb913e5cbe59283d5d344e322e47f')}
    result = dict(pins)
    for path, (previous, current) in changes.items():
        if result.get(path) == previous:
            result[path] = current
    return ax_e1_pins(result, blobs)


def observe_ax_m1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["ax_m1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "45ce6216a584295532c9f01c6f81f7b7ef88863bf8a35b8f06850a417e38406c":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in ax_e1_pins(ref["sources"]).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def cm_e1_pins(pins, blobs=False):
    changes = {'scripts/publish-cm-pages.mjs': ('384d4492444c86d565357f18a539bbb31e72dedf', '8d43024b66cc94d871ddd6e30409cb2c39794d24')} if blobs else {'scripts/publish-cm-pages.mjs': ('5789e59395c4aff3425875bb5f106c508e0632d09e601120d6467e4a8f8e67c5', 'fd223672fee7caac00c68922626e5c0e53854e4bb17944055db044ce39e2d421')}
    result = dict(pins)
    for path, (previous, current) in changes.items():
        if result.get(path) == previous:
            result[path] = current
    return ax_m1_pins(result, blobs)


def observe_cm_e1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["cm_e1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "977954763fd680ff24fefe487d2368a2f6166de4534889d30b0468cbcaf10d16":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in ax_m1_pins(ref["sources"]).items()):
            return "REVIEW"
        e = json.loads(stem09_bytes(root, ref["receipt"]))
        return "MATCHED" if (e["pages"]["marker"] == e["checkout"] == e["ci"]["checkout"] and len(e["study_rows"]) == 150 and len(e["rows"]) == 27 and not e["full_exam_enabled"]) else "REVIEW"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def cm_m1_pins(pins, blobs=False):
    changes = {'qa/certification/native-admission-segment-current.mjs': ('753739fea4e9d9bfdceb493615e44f0ce9c43191', '343bcd270bde9322b6a7b557a8f7a9f05c638150'), 'scripts/audit-teacher-pages.py': ('77e8c6f94fba181c76c73e3e6fe2b612524c33cd', 'e3daf6ef0c4aaa92413a40a2fe4f225423b7c222'), 'scripts/publish-proportions-exam.mjs': ('807511cf6690a58b498b36128f1c425ebcfe8fa7', '0fa18693bb2a19d1c13006ffcdf5d3d732d9b06d'), 'src/revision-docente.js': ('88ae57c323128fed8b7e0e48d3efdc7cb4d8dd35', '7917c6e8e9eb3d578314f44ae8da34a4544df2ba')} if blobs else {'qa/certification/native-admission-segment-current.mjs': ('54482f9f6e2e38bdeb1b04944a46d8e9fa49a19dd291011c473166d05f33eadd', '77a434e81c4620e8fd170dfc60346f63754f99f3087338c42ec7409501fde47a'), 'scripts/audit-teacher-pages.py': ('5faaf026ea7c58e468e78377d26a8580d40959f61e5ddce27a8304800af7860b', '57d569ecfcc84c177bd386768972ce1f800320ff9239552563996bd453191c52'), 'scripts/publish-proportions-exam.mjs': ('a176848585bc11a369691dd7013f9cc41701f7f97093404515335f1d277ceabd', '0b4fd21fa71b86df890301710c542fe6dcbacc90088ba5b00d14e2683bd3d91a'), 'src/revision-docente.js': ('dc5e6b56372d5e1f8ce3a67a3b02abae90ffaa5e959c4bf41c7e5cb847c1a466', '7bd132b8458fbd0843e484126cca63e491b63c1a87417f84e44d0c5449db3f73')}
    result = dict(pins)
    for path, (previous, current) in changes.items():
        if result.get(path) == previous:
            result[path] = current
    return cm_e1_pins(result, blobs)


def observe_cm_m1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["cm_m1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "314a8acb1b0620bb746b614d2f3ec9979a7c969e3a833c040b24db5bf53dffe4":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in cm_e1_pins(ref["sources"]).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def lf_e1_pins(pins, blobs=False):
    changes = {'scripts/publish-lf-pages.mjs': ('1a5ad0136167689cec1947ab44d2d0452611f226', '9c9336c80c74475e40531fe3c860376b42be93ef')} if blobs else {'scripts/publish-lf-pages.mjs': ('ea640820803139292497a4e0dc211eec32df7341ec7d35b828251d5b897b944a', 'f4d430189e8727131341995d846b6beab9af26b3f20d6996e7d48ed2f839bf4c')}
    result = dict(pins)
    for path, (previous, current) in changes.items():
        if result.get(path) == previous:
            result[path] = current
    return cm_m1_pins(result, blobs)


def observe_lf_e1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["lf_e1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "cbdcff43c2ef1681c7f4131a4d0fbbacac8d6480380b48de3e93a04d908c37f9":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in cm_m1_pins(ref["sources"]).items()):
            return "REVIEW"
        e = json.loads(stem09_bytes(root, ref["receipt"]))
        return "MATCHED" if (e["pages"]["marker"] == e["checkout"] == e["ci"]["checkout"] and len(e["study_rows"]) == 150 and len(e["rows"]) == 18 and not e["full_exam_enabled"]) else "REVIEW"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def lf_m1_pins(pins, blobs=False):
    changes = {'qa/certification/native-admission-segment-current.mjs': ('ecea9751b0a6c8565a1f6b96300261fb147fe350', '753739fea4e9d9bfdceb493615e44f0ce9c43191'), 'scripts/audit-teacher-pages.py': ('47541d16f920fd39601e6d4bdeb2628c2985f85d', '77e8c6f94fba181c76c73e3e6fe2b612524c33cd'), 'scripts/publish-proportions-exam.mjs': ('440d38751be3a9701aa61f0a8b6d3de939b43de1', '807511cf6690a58b498b36128f1c425ebcfe8fa7'), 'src/revision-docente.js': ('3509b74bc47745fcdcd50ead0b39a980185458e7', '88ae57c323128fed8b7e0e48d3efdc7cb4d8dd35')} if blobs else {'qa/certification/native-admission-segment-current.mjs': ('1276e1cdcc9c02d9ea8bf7f5337432e4d58651c162d48a851304fc29b3a6f223', '54482f9f6e2e38bdeb1b04944a46d8e9fa49a19dd291011c473166d05f33eadd'), 'scripts/audit-teacher-pages.py': ('5c9f1a7c26d91b963efbe4f9b96a2485f6e72ec9d1540e1395659eea92240656', '5faaf026ea7c58e468e78377d26a8580d40959f61e5ddce27a8304800af7860b'), 'scripts/publish-proportions-exam.mjs': ('26ba454b275bf3a6a87f2de62b8fac120b520063ed4b3009a6bdfa158299790e', 'a176848585bc11a369691dd7013f9cc41701f7f97093404515335f1d277ceabd'), 'src/revision-docente.js': ('fa4d05d414b41fe1d226aeb136c3cde41ce8f9dc66fb74023851b5304de6b959', 'dc5e6b56372d5e1f8ce3a67a3b02abae90ffaa5e959c4bf41c7e5cb847c1a466')}
    result = dict(pins)
    for path, (previous, current) in changes.items():
        if result.get(path) == previous:
            result[path] = current
    return lf_e1_pins(result, blobs)


def observe_lf_m1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["lf_m1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "749e3e9381e723bc1a5c97398b389d885760dbe5b15d1b83244baa3fa62761cd":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in lf_e1_pins(ref["sources"]).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def gi_e1_pins(pins, blobs=False):
    changes = {'scripts/publish-gi-pages.mjs': ('d9b61c364742340d998883aa67fa88c5470c8594', '3e03c6ace7e51e055bf1097cb6136d14a2a87356')} if blobs else {'scripts/publish-gi-pages.mjs': ('44ee3038f390887d39800832325b273f41c082f40282df428db10b9d280df875', '4fb6c3c35f745b721c461ef6dced2cea9be79ade2fb22883ccf05ba82b0252b3')}
    result = dict(pins)
    for path, (previous, current) in changes.items():
        if result.get(path) == previous:
            result[path] = current
    return lf_m1_pins(result, blobs)


def observe_gi_e1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["gi_e1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "2e4a14af2bf85819fc5e4562fcbd8f04892944dc275fda681c30ea33732dc327":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in gi_m1_pins(ref["sources"]).items()):
            return "REVIEW"
        e = json.loads(stem09_bytes(root, ref["receipt"]))
        return "MATCHED" if (e["pages"]["marker"] == e["checkout"] == e["ci"]["checkout"] and len(e["study_rows"]) == 150 and len(e["rows"]) == 27 and not e["full_exam_enabled"]) else "REVIEW"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def observe_ea_e1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["ea_e1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "bafba580eaebcdbe2f09249f6c601a80cfe51a3f0419d335a36315114c297645":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in gi_m1_pins(ref["sources"]).items()):
            return "REVIEW"
        e = json.loads(stem09_bytes(root, ref["receipt"]))
        return "MATCHED" if (e["pages"]["marker"] == e["checkout"] == e["ci"]["checkout"] and len(e["study_rows"]) == 150 and len(e["rows"]) == 18 and not e["full_exam_enabled"]) else "REVIEW"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def ea_m1_pins(pins, blobs=False):
    changes = {'qa/certification/native-admission-segment-current.mjs': ('369a11a98f6ee0ad6635dbaa6570f8abb16a3403', '4d444ee92a703c36bcfa27ba17599353fd5ce7b4'), 'scripts/audit-teacher-pages.py': ('2ecf870402d9fd0153b533ab5bb656c1f562b3e5', '28b20787524b628dd02771bbbb55bf287e8029a6'), 'scripts/publish-proportions-exam.mjs': ('d13116719b5615e2580d2e4e7ec1c9b300561147', '7fb44debebb4aab070d5bc14a34808bfc3cfbdf1'), 'src/revision-docente.js': ('93ec1a15da9bc0666c5bcf2bc4b0847c0b909dce', '2bea6ce91ca6c280d4056d7c58cabdea549a45db')} if blobs else {'qa/certification/native-admission-segment-current.mjs': ('f450cd4d1c95082d4eb72594263c581a5e3c905a09bbad1d484633a6ae3f4d0a', '8f8d78909e9caf3f8c63eb05ffd69ffb1b98e05b9dfa29063b94dbc5e54e095c'), 'scripts/audit-teacher-pages.py': ('d4eab8876057ff0312ff59c638a3228db41dd1078d6cfb297af2c6a2340d3081', '2012d670e196b6620957a4715baa6d3a730c644d49d77f8b7033bf591635a893'), 'scripts/publish-proportions-exam.mjs': ('7c9ea7476f93c64b24bfa72449cc726deee4f96a5991fcf9e863902c41db5b1c', '24f399d74aa2783448afcbd9d0e4bd8d856c61fc0266d0f948ea6fea69abd865'), 'src/revision-docente.js': ('3f3774cc94c90ddd427212f18063b11430dc4d127b6c338b52b1b9794c7a2fd6', '9ce5308b219df856f42522c86a2e9851bcfcce9b9f5d2b4bb2cc57494f7f5cca')}
    result = dict(pins)
    for path, (previous, current) in changes.items():
        if result.get(path) == previous:
            result[path] = current
    return ea_e1_pins(result, blobs)


def ea_e1_pins(pins, blobs=False):
    changes = {'scripts/publish-ea-pages.mjs': ('a8e68ebde71a78fa5342243469a798d842968a18', 'dc6028b4171e31dd89be7a9571af491fbdd8f809')} if blobs else {'scripts/publish-ea-pages.mjs': ('999efbd553edba5400819c90f655e4a92f7ac5e6adfd691f8f74f189b5f754a3', 'e4e86ebc4e7a5c2c3ebea3686ae18570d07dfdfbacf3e6f9d5beb8372747a663')}
    result = dict(pins)
    for path, (previous, current) in changes.items():
        if result.get(path) == previous:
            result[path] = current
    return gi_m1_pins(result, blobs)


def observe_ea_m1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["ea_m1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "c2654dd0d962f0f9fe2e1092223b12a09859f2b2d23973f4dbadd341215ed545":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in ea_e1_pins(ref["sources"]).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def ot_e1_pins(pins, blobs=False):
    changes = {'qa/certification/ot-c09.mjs': ('7aa7f45d2673c991eaeb7e1b58d60142ac033504', '778da357b8554f7808d0229047d23933ba00d554'), 'scripts/publish-ot-pages.mjs': ('8441ac4b0311fbbaa47d0df7b872574cdb6b4f85', 'aef3384830f03c552320290603c56ddf13a4c655'), 'tests/adm-ot-c09.test.js': ('a37dd97087093cc34ae4ac78b7e22a99009b8562', '10e9f9b15163bccd38ac5d7347675920fc0451df')} if blobs else {'qa/certification/ot-c09.mjs': ('f7e667e007420f5bab1f88fae5cc382657feee7440a7fbc0c336174bc9edd363', '8d451e41d1b5defd4e26a779f02060f1844d132f238d2976abc79aa6beb67dfb'), 'scripts/publish-ot-pages.mjs': ('8c1d5dd291df0f9dc4b4ab5f2b2417876a368632cdf975e84f4ba1e383a1e85d', '80ad699e4ec6ec4f7d1286b7b62687e6644189b6cb1fa9032ea354c97852417e'), 'tests/adm-ot-c09.test.js': ('74e79c176aec123a15fdf65c927b1ed58bc2b6717ae305702e04d43bf75fad5a', 'ab3576522db192f986ef79551bcb7d95730db65c87ba2e14eba8012cd56ba14e')}
    result = dict(pins)
    for path, (previous, current) in changes.items():
        if result.get(path) == previous:
            result[path] = current
    return ea_m1_pins(result, blobs)


def observe_ot_e1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["ot_e1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "47ac0896ce96de007a5c2ec5b198e21cdef1517b0954bb617c94a30348bef126":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in ea_m1_pins(ref["sources"]).items()):
            return "REVIEW"
        e = json.loads(stem09_bytes(root, ref["receipt"]))
        return "MATCHED" if (e["pages"]["marker"] == e["checkout"] == e["ci"]["checkout"] and len(e["study_rows"]) == 150 and len(e["rows"]) == 27 and not e["full_exam_enabled"]) else "REVIEW"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def ot_m1_pins(pins, blobs=False):
    changes = {'qa/certification/native-admission-segment-current.mjs': ('299371ffd629e4d4fcb90b9d893fdf68a27995f9', '369a11a98f6ee0ad6635dbaa6570f8abb16a3403'), 'scripts/audit-teacher-pages.py': ('d9f9f3fb8f6f1bcc3973c8e1f257179f2c03d969', '2ecf870402d9fd0153b533ab5bb656c1f562b3e5'), 'scripts/publish-proportions-exam.mjs': ('71c86b8c78b53ed224fb3571d02d93bd7dc3182e', 'd13116719b5615e2580d2e4e7ec1c9b300561147'), 'src/revision-docente.js': ('5690ce3bb3d18c91a633b40e152ba908272493e6', '93ec1a15da9bc0666c5bcf2bc4b0847c0b909dce')} if blobs else {'qa/certification/native-admission-segment-current.mjs': ('25c896b80d83e9a18eb2d5228ea7c4a3b9b77919e49e796f68b0327874ef1c71', 'f450cd4d1c95082d4eb72594263c581a5e3c905a09bbad1d484633a6ae3f4d0a'), 'scripts/audit-teacher-pages.py': ('3871c25d6a81afa8c4d06ba4b4937cefe18829a0ff25d0f36026ffa2df2b9dcf', 'd4eab8876057ff0312ff59c638a3228db41dd1078d6cfb297af2c6a2340d3081'), 'scripts/publish-proportions-exam.mjs': ('77aa5c7e3f104c1e917121a01324aeece0addc20790dc17fc7bd45d552429196', '7c9ea7476f93c64b24bfa72449cc726deee4f96a5991fcf9e863902c41db5b1c'), 'src/revision-docente.js': ('41d082abb074e5ad2b56d54a77c5c90f493606f77a5860b7f34bf567e90b3e94', '3f3774cc94c90ddd427212f18063b11430dc4d127b6c338b52b1b9794c7a2fd6')}
    result = dict(pins)
    for path, (previous, current) in changes.items():
        if result.get(path) == previous:
            result[path] = current
    return ot_e1_pins(result, blobs)


def observe_ot_m1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["ot_m1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "d5207d3eeed6406eb6a216ffe9a3c96b15faeeb283184069fde79160413db082":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in ot_e1_pins(ref["sources"]).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def mc_e1_pins(pins, blobs=False):
    changes = {'scripts/publish-mc-pages.mjs': ('aa12fc952e43e7dbef104b22d7145837d04288f4', '04420c31f982f3e5cc31d263cfe20693fbd548eb')} if blobs else {'scripts/publish-mc-pages.mjs': ('17cf4af01ddcdf52ef0df9f5414de1a2722d40ffdc93637aa346cdfc2f388c9c', 'b1ba9794545bea5c1a645360651d9a33c3c110a6b73a1118dece117c54f5581b')}
    result = dict(pins)
    for path, (previous, current) in changes.items():
        if result.get(path) == previous:
            result[path] = current
    return ot_m1_pins(result, blobs)


def observe_mc_e1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["mc_e1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "62c807327e35c6b38ca7bb9c5b0dfa7e7341eb286716939aa1e04ca222be4f65":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in ot_m1_pins(ref["sources"]).items()):
            return "REVIEW"
        e = json.loads(stem09_bytes(root, ref["receipt"]))
        return "MATCHED" if (e["pages"]["marker"] == e["checkout"] == e["ci"]["checkout"] and
            len(e["study_rows"]) == 150 and len(e["rows"]) == 15 and not e["full_exam_enabled"]) else "REVIEW"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def mc_m1_pins(pins, blobs=False):
    changes = {'qa/certification/native-admission-segment-current.mjs': ('7fe94db3314791e143911c0b8a75786f039daf17', '299371ffd629e4d4fcb90b9d893fdf68a27995f9'), 'scripts/audit-teacher-pages.py': ('c45f72beaeed57b5e0a88981cccc68e2d9e4270d', 'd9f9f3fb8f6f1bcc3973c8e1f257179f2c03d969'), 'scripts/publish-proportions-exam.mjs': ('b38bff827ce94cb79a950ce2f9fe6492f79208db', '71c86b8c78b53ed224fb3571d02d93bd7dc3182e'), 'src/revision-docente.js': ('1602068083af6feb12f56a405745411371297b79', '5690ce3bb3d18c91a633b40e152ba908272493e6')} if blobs else {'qa/certification/native-admission-segment-current.mjs': ('dd742db818abd958c87b90bac461d8e9691a5ac9dbb81f81918bc2291af8614f', '25c896b80d83e9a18eb2d5228ea7c4a3b9b77919e49e796f68b0327874ef1c71'), 'scripts/audit-teacher-pages.py': ('29ab84d5cbf764d9bcd19192e946ca8ea54dd83cac9f1d8777a40348eb96ca1c', '3871c25d6a81afa8c4d06ba4b4937cefe18829a0ff25d0f36026ffa2df2b9dcf'), 'scripts/publish-proportions-exam.mjs': ('7b03e0cb507f9e062f13fad1a3922044bcc4d2473f733ee6a21d7918ccbb42b3', '77aa5c7e3f104c1e917121a01324aeece0addc20790dc17fc7bd45d552429196'), 'src/revision-docente.js': ('02ab032222cba714c9b054fbc6a77d7a1baf7f6eaa647a03af355a4fcbfb0165', '41d082abb074e5ad2b56d54a77c5c90f493606f77a5860b7f34bf567e90b3e94')}
    result = dict(pins)
    for path, (previous, current) in changes.items():
        if result.get(path) == previous:
            result[path] = current
    return mc_e1_pins(result, blobs)


def observe_mc_review(root):
    """Reconcile MC publication evidence without granting admission."""
    try:
        evidence = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["mc_review"]
        if hashlib.sha256(json.dumps(evidence, sort_keys=True).encode()).hexdigest() != "87fa733102de5e11ecef2f19c41962c708827244ba68be43677d424edf3751e0":
            return "REVIEW"
        if observe_mc_m1(root) != "MATCHED" or evidence["new_pass"] != 0:
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def observe_mc_m1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["mc_m1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "6e1ceb30c505507d9f19f39dbf44d2e22517e0e0fcc0c000b48b46e691e88c37":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in mc_e1_pins(ref["sources"]).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def pt_e1_pins(pins, blobs=False):
    changes = {'scripts/publish-pt-pages.mjs': ('ae911a027ba21ca5067817a133335eabc79470f2', '94d9db2abf8ef1a8fa42a9178387a11709b6cedd')} if blobs else {'scripts/publish-pt-pages.mjs': ('e012e13cef9a52a9bd13262a6ff84d9d1756a816d926bb97b7447ede3123287b', '6f13e2d0d8bac3d895583773b0d7add9d7077c0817dfe5900ccf86b55f37badd')}
    result = dict(pins)
    for path, (previous, current) in changes.items():
        if result.get(path) == previous:
            result[path] = current
    return mc_m1_pins(result, blobs)


def observe_pt_e1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["pt_e1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "f2356dcdb925f541e1946589c5612bdf2c14cb5590c5da07f2e4c44561bdecb8":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in mc_m1_pins(ref["sources"]).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def pt_m1_pins(pins, blobs=False):
    changes = {'qa/certification/native-admission-segment-current.mjs': ('cefce2dd52bae1bde061d1f8294eaccb79088cd6', '7fe94db3314791e143911c0b8a75786f039daf17'), 'scripts/audit-teacher-pages.py': ('0ae86f61d2aa8f5dfa1250a62492e9e51884c51b', 'c45f72beaeed57b5e0a88981cccc68e2d9e4270d'), 'scripts/publish-proportions-exam.mjs': ('6063b0f99af612727072856d8204523ca2867c66', 'b38bff827ce94cb79a950ce2f9fe6492f79208db'), 'src/revision-docente.js': ('f3c91a5b8b8c5678a543603568153ad0b4042b08', '1602068083af6feb12f56a405745411371297b79')} if blobs else {'qa/certification/native-admission-segment-current.mjs': ('be34dd93a0f1c66f2ba19968bcfdcaba7e5ce7910a93a7de22fa199c8525557b', 'dd742db818abd958c87b90bac461d8e9691a5ac9dbb81f81918bc2291af8614f'), 'scripts/audit-teacher-pages.py': ('1b0b2a9574028df26ff3016b47bf51a7d3bc43ad0117c08094ada401733c75c6', '29ab84d5cbf764d9bcd19192e946ca8ea54dd83cac9f1d8777a40348eb96ca1c'), 'scripts/publish-proportions-exam.mjs': ('5a05dde23ff935b757b12fdd5fdb47edcdd6887865b1bf65b592378df7dfcff7', '7b03e0cb507f9e062f13fad1a3922044bcc4d2473f733ee6a21d7918ccbb42b3'), 'src/revision-docente.js': ('8b2d7d48761a9081ffda7bdef27b7912a9e0b58793a672c368ae42749636fdb7', '02ab032222cba714c9b054fbc6a77d7a1baf7f6eaa647a03af355a4fcbfb0165')}
    result = dict(pins)
    for path, (previous, current) in changes.items():
        if result.get(path) == previous:
            result[path] = current
    return pt_e1_pins(result, blobs)


def observe_pt_m1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["pt_m1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "cd175ed54512fad369910c4f3464e867bdd107ae2cd976800d8ebaa704de9aa5":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in pt_e1_pins(ref["sources"]).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def tg_e1_pins(pins, blobs=False):
    changes = {'scripts/publish-tg-pages.mjs': ('5cda889bc1253e995d91e6a91101dd8366b6b7f3', '6052d8bb14e4a5f4ebbcd7f88ab281736c4ac41b')} if blobs else {'scripts/publish-tg-pages.mjs': ('247fc67e1d15361be96575bba2046d373370254828c0cea2bf4f71d8adaa6726', 'dba047dad6f36b0b8c6f5211d1611ced9166ffb7dff359aac7ae3fee405e415d')}
    result = dict(pins)
    for path, (previous, current) in changes.items():
        if result.get(path) == previous:
            result[path] = current
    return pt_m1_pins(result, blobs)


def observe_tg_e1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["tg_e1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "196e9e192ff94b97206fc5a2023f99f5ade4179a1e0dbebcdafcd5edf5dc2fc4":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in pt_m1_pins(ref["sources"]).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def tg_m1_pins(pins, blobs=False):
    changes = {'qa/certification/native-admission-segment-current.mjs': ('a04881c21f47feb6e6ad92c1e0b1fb3d08e18a97', 'cefce2dd52bae1bde061d1f8294eaccb79088cd6'), 'scripts/audit-teacher-pages.py': ('2ef458856e6f52656feed0c562ede8d2bd4ae476', '0ae86f61d2aa8f5dfa1250a62492e9e51884c51b'), 'scripts/publish-proportions-exam.mjs': ('3a8c4800af67c7aedf66499208d5a546f80980dd', '6063b0f99af612727072856d8204523ca2867c66'), 'src/revision-docente.js': ('4018327070e70d898becb7847618c1f1d1ad2f8a', 'f3c91a5b8b8c5678a543603568153ad0b4042b08')} if blobs else {'qa/certification/native-admission-segment-current.mjs': ('21d220ff5efa6b96cc7d131ff5f2fe4616a8a16dddaa30b534b99dcfb2e50558', 'be34dd93a0f1c66f2ba19968bcfdcaba7e5ce7910a93a7de22fa199c8525557b'), 'scripts/audit-teacher-pages.py': ('526de147a23358a33eee5e3cd8c9dcf7157ee49126ebfa0bfb8d9cc551ca700b', '1b0b2a9574028df26ff3016b47bf51a7d3bc43ad0117c08094ada401733c75c6'), 'scripts/publish-proportions-exam.mjs': ('6069219dfe27bcb1a485a8214c92b92cef45198e8d741807d93457624405306c', '5a05dde23ff935b757b12fdd5fdb47edcdd6887865b1bf65b592378df7dfcff7'), 'src/revision-docente.js': ('7536950c7ebf9ed9a7593d276b2a96ffe3982d7f3b175dd0944de866a04412da', '8b2d7d48761a9081ffda7bdef27b7912a9e0b58793a672c368ae42749636fdb7')}
    result = dict(pins)
    for path, (previous, current) in changes.items():
        if result.get(path) == previous:
            result[path] = current
    return tg_e1_pins(result, blobs)


def observe_tg_m1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["tg_m1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "996d95276ef147fc5748e85a2dfb77a79dc2ae5823f64b92f710657b642f6336":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in tg_e1_pins(ref["sources"]).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def dd_e1_pins(pins, blobs=False):
    changes = {'scripts/publish-dd-pages.mjs': ('1b022437953813d4af4d677ea2b57d85918a9066', '39d09eb98c204dd6f7f00850d573d83b81a91647')} if blobs else {'scripts/publish-dd-pages.mjs': ('4a2beca0ac7c4d6982593620f2c17f465e0c379b343b259cda1c90e5f5c22262', '99d05c751f5c2e0afacc7dee224c98f5222c66c7d48b3d821e0c1fb5be923d3f')}
    result = dict(pins)
    for path, (previous, current) in changes.items():
        if result.get(path) == previous:
            result[path] = current
    return tg_m1_pins(result, blobs)


def observe_dd_e1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["dd_e1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "06eb3ebbb73b78c48a4a6eaed2c49b77bd3fd7b8f0bc82521915999c9d054446":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in tg_m1_pins(ref["sources"]).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def dd_m1_pins(pins, blobs=False):
    changes = {'qa/certification/native-admission-segment-current.mjs': ('40338611741229390e2d03888388b6dc8e4b2fca', 'a04881c21f47feb6e6ad92c1e0b1fb3d08e18a97'), 'scripts/audit-teacher-pages.py': ('55909d7493edd2d151f3142acc4905b310ed8c91', '2ef458856e6f52656feed0c562ede8d2bd4ae476'), 'scripts/publish-proportions-exam.mjs': ('7932a5e2a4638d71b886804ca1784cb2aec4d948', '3a8c4800af67c7aedf66499208d5a546f80980dd'), 'src/revision-docente.js': ('5b90a0884a4d6dd040e3f442104f5e8d94b3fce8', '4018327070e70d898becb7847618c1f1d1ad2f8a')} if blobs else {'qa/certification/native-admission-segment-current.mjs': ('c73c998dad0f55cd8f8887dedc10bde1f4d2d179e6133b2f75ff19a848e8fc87', '21d220ff5efa6b96cc7d131ff5f2fe4616a8a16dddaa30b534b99dcfb2e50558'), 'scripts/audit-teacher-pages.py': ('88d40cc09739e19c3fae13aeb9cf5a2d4580fcb9d41887f0efdc6dbe0e4c3807', '526de147a23358a33eee5e3cd8c9dcf7157ee49126ebfa0bfb8d9cc551ca700b'), 'scripts/publish-proportions-exam.mjs': ('faacde16126be873eab4e80f75c4cd6e93abe23473ad1b54ee288902bd3eb744', '6069219dfe27bcb1a485a8214c92b92cef45198e8d741807d93457624405306c'), 'src/revision-docente.js': ('74cebb0a68c9524b606e4f0d75e8b9e95b6a5e8204a0c4aa18a3e5d8145b9eb5', '7536950c7ebf9ed9a7593d276b2a96ffe3982d7f3b175dd0944de866a04412da')}
    result = dict(pins)
    for path, (previous, current) in changes.items():
        if result.get(path) == previous:
            result[path] = current
    return dd_e1_pins(result, blobs)


def observe_dd_m1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["dd_m1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "09dbecf17d484e82b92a93c5fe7aeaa74292ead7c38c4a9a2f8b35cf0a9e7304":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in dd_e1_pins(ref["sources"]).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def pb_e1_pins(pins, blobs=False):
    changes = {'scripts/publish-pb-pages.mjs': ('beb7b6c74c5e8c963719764e007c54e82e9d15b1', '7b261f00bf508f1698a44d51e47da9058ce44078')} if blobs else {'scripts/publish-pb-pages.mjs': ('d6af79fc4930040799b9acde30d759b61f1799e78e7eff581a932b0df53f70bf', '1b861ee2ff40a18874f738a4a7d4c64ff95d3d1025790fdf163985e33d538518')}
    result = dict(pins)
    for path, (previous, current) in changes.items():
        if result.get(path) == previous:
            result[path] = current
    return dd_m1_pins(result, blobs)


def observe_pb_e1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["pb_e1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "3611fe829aa8bc60ec1750fda149058a2a6bf39d0dad7bdbdbedaa8f0d31e743":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in dd_m1_pins(ref["sources"]).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def pb_m1_pins(pins, blobs=False):
    changes = {'qa/certification/native-admission-segment-current.mjs': ('e1f884b8797e695d8d543eed8af7ee375e055ee6', '40338611741229390e2d03888388b6dc8e4b2fca'), 'scripts/audit-teacher-pages.py': ('c3ccb2894e363f8ab90f659ea9ad54e689823f61', '55909d7493edd2d151f3142acc4905b310ed8c91'), 'scripts/publish-proportions-exam.mjs': ('16b7990127b1ed18886b9973856d6bba77afe0ce', '7932a5e2a4638d71b886804ca1784cb2aec4d948'), 'src/revision-docente.js': ('56b930b81d1fdefa2020f540c1d78c7dd6136e13', '5b90a0884a4d6dd040e3f442104f5e8d94b3fce8')} if blobs else {'qa/certification/native-admission-segment-current.mjs': ('9ef68e9957bc70769a19a3415227467fddbbd4ab348d45346f893a69e9da6dc9', 'c73c998dad0f55cd8f8887dedc10bde1f4d2d179e6133b2f75ff19a848e8fc87'), 'scripts/audit-teacher-pages.py': ('b5e2b649155255fe81912d15571b5477dfebb08bcbfe2d8decf2fa46ab6588c5', '88d40cc09739e19c3fae13aeb9cf5a2d4580fcb9d41887f0efdc6dbe0e4c3807'), 'scripts/publish-proportions-exam.mjs': ('593d6ef792c83ebf55a74865d54aec8342ef7b3d6fa559406c6c4266faaafe14', 'faacde16126be873eab4e80f75c4cd6e93abe23473ad1b54ee288902bd3eb744'), 'src/revision-docente.js': ('5aa50054ee07327cdf1ca4fa5826540c4ba9d1fb67f6048cfc5b15c85a04f5b7', '74cebb0a68c9524b606e4f0d75e8b9e95b6a5e8204a0c4aa18a3e5d8145b9eb5')}
    result = dict(pins)
    for path, (previous, current) in changes.items():
        if result.get(path) == previous:
            result[path] = current
    return pb_e1_pins(result, blobs)


def observe_pb_m1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["pb_m1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "9b5c7f2030c5447df414ccc62dc3732fa4d2cff417d6c1c4c9954f227457e522":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in pb_e1_pins(ref["sources"]).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def av_e1_pins(pins, blobs=False):
    changes = {'scripts/publish-av-pages.mjs': ('7ee7734a4aa5cd973d0adfda3d8117e5af367fa1', 'e91894896d86866769371ddbb39a7a979cb1cad3')} if blobs else {'scripts/publish-av-pages.mjs': ('45078298b0bbb2dc837848f5cb9781fafab29a7e75edb6f256b06229f5bfcc0a', '62bc9f5704b40ad710073307c9a372f8579d702e154db1d2bb1e486bbebb6d7a')}
    result = dict(pins)
    for k, (old, new) in changes.items():
        if result.get(k) == old:
            result[k] = new
    return pb_m1_pins(result, blobs)


def observe_av_e1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["av_c09_e1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "161ce134f09bd4be6b2495ab1778c58b03930adbefefc302595c96ed67cf06b8":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in pb_m1_pins(ref["sources"]).items()):
            return "REVIEW"
        e = json.loads(stem09_bytes(root, ref["receipt"]))
        return "MATCHED" if (e["pages"]["marker"] == e["checkout"] == e["ci"]["checkout"] and
            len(e["study_rows"]) == 150 and len(e["rows"]) == 12 and not e["full_exam_enabled"]) else "REVIEW"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def observe_av_m1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["av_m1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "795e56aa70bb17f812d618e3db5018352f3697f389a502a87d9f51449152e65f":
            return "REVIEW"
        delta = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["av_g_repair"]
        if hashlib.sha256(json.dumps(delta, sort_keys=True).encode()).hexdigest() != "ff891cda3629be337ebd66475dff4feeaa650b3e761580b61b07d1a0c2f66945":
            return "REVIEW"
        ref["sources"].update(delta["sources"])
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in av_e1_pins(ref["sources"]).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def av_successor(root, pins, blobs=False):
    changes = {'qa/certification/native-admission-segment-current.mjs': ('e0ddaa16dde4885fcbf346fd5513c70144bc894c', 'e1f884b8797e695d8d543eed8af7ee375e055ee6'), 'scripts/audit-teacher-pages.py': ('e288125e51351b09b964e31915544b6abcf6e9db', 'c3ccb2894e363f8ab90f659ea9ad54e689823f61'), 'scripts/publish-proportions-exam.mjs': ('1988077e3c8ea3ed7bcb47db1aaf4577704c99bd', '16b7990127b1ed18886b9973856d6bba77afe0ce'), 'src/revision-docente.js': ('515b3d640536b1063618129ca370f517dd06359c', '56b930b81d1fdefa2020f540c1d78c7dd6136e13')} if blobs else {'qa/certification/native-admission-segment-current.mjs': ('d62f8f0fb8c5426d50f9c1573fb8e30620b055704db2a4bd07fda911edb30696', '9ef68e9957bc70769a19a3415227467fddbbd4ab348d45346f893a69e9da6dc9'), 'scripts/audit-teacher-pages.py': ('2bebc173de2d4897f52159985efc6e89aed63561b941c40a43a4f23b714424d2', 'b5e2b649155255fe81912d15571b5477dfebb08bcbfe2d8decf2fa46ab6588c5'), 'scripts/publish-proportions-exam.mjs': ('90b2331efba27ecceaa4f33baff35303c75235aaa8b50ff60c429069fc0826ed', '593d6ef792c83ebf55a74865d54aec8342ef7b3d6fa559406c6c4266faaafe14'), 'src/revision-docente.js': ('24e8ebd2ae0364d1dcff5fff104fdb648d83f3686f921fe04bd3e1bb3412fd79', '5aa50054ee07327cdf1ca4fa5826540c4ba9d1fb67f6048cfc5b15c85a04f5b7')}
    if not any(pins.get(k) == old for k, (old, new) in changes.items()) or observe_av_m1(root) != "MATCHED":
        return av_e1_pins(pins, blobs)
    result = dict(pins)
    for name, (old, new) in changes.items():
        if result.get(name) == old:
            result[name] = new
    return av_e1_pins(result, blobs)


def observe_bm_m1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["bm_m1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != 'aa2c1f8a3030c0357bd18deba11daf071309085c255a7199e27d30e49594a993':
            return "REVIEW"
        sources = dict(ref["sources"])
        if observe_bm_e1(root) == "MATCHED":
            sources["scripts/publish-bm-pages.mjs"] = "11d698360b523e9618c7994ddd4ec5ed092baf5065b1e3c2e2730b46588c9a27"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in av_successor(root, sources).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def bm_successor(root, pins, blobs=False):
    changes = {'qa/certification/native-admission-segment-current.mjs': ('17eb44b599004d330866f81117778d7df782e616', 'e0ddaa16dde4885fcbf346fd5513c70144bc894c'), 'scripts/audit-teacher-pages.py': ('5d99c5579445d9009663c7e71d043cea71ea4222', 'e288125e51351b09b964e31915544b6abcf6e9db'), 'scripts/publish-proportions-exam.mjs': ('9734e8cc5619e7bfc33215d56679504d3f403d57', '1988077e3c8ea3ed7bcb47db1aaf4577704c99bd'), 'src/revision-docente.js': ('78e46c8b82713182eb92c6d55ec4d25feb92a429', '515b3d640536b1063618129ca370f517dd06359c')} if blobs else {'qa/certification/native-admission-segment-current.mjs': ('040bd326a71f775a024a2cb4e8b951275eaaf2f04f4b055c7afa7d83c73bbf4c', 'd62f8f0fb8c5426d50f9c1573fb8e30620b055704db2a4bd07fda911edb30696'), 'scripts/audit-teacher-pages.py': ('163bc9e294f8e849d04be59ed857f61d19039e3e5e9654f25b95b6a8ba63190c', '2bebc173de2d4897f52159985efc6e89aed63561b941c40a43a4f23b714424d2'), 'scripts/publish-proportions-exam.mjs': ('c160ef35af9e27a389c5d91a8ce4fb3b2eb671e67270ec93bd6716e0410838fb', '90b2331efba27ecceaa4f33baff35303c75235aaa8b50ff60c429069fc0826ed'), 'src/revision-docente.js': ('fa7659f0493bd82e3db7ef21402d764a77b8815ef4c9844630a087b7bb4d1b6a', '24e8ebd2ae0364d1dcff5fff104fdb648d83f3686f921fe04bd3e1bb3412fd79')}
    if not blobs:
        changes["scripts/publish-bm-pages.mjs"] = ("b76ee499de73986b365f4f605c1b58c9a18d8291c30099c731cb80763117e2bf", "11d698360b523e9618c7994ddd4ec5ed092baf5065b1e3c2e2730b46588c9a27")
    if blobs:
        changes["scripts/publish-bm-pages.mjs"] = ("3e4cf36680304bacfa444e19e6f06b525a86d464", "914988b4e36b05650d7e675a88408fe528d6df4e")
    if observe_bm_m1(root) != "MATCHED":
        return pins
    result = dict(pins)
    for name, (old, new) in changes.items():
        if result.get(name) == old:
            result[name] = new
    return av_successor(root, result, blobs)


def observe_co_m1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["co_m1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != 'b75f72b60336243539ef0c66d2ecce2146f0db761923fea6105d1ffd3ad9966e':
            return "REVIEW"
        pins = dict(ref["sources"])
        for key, (before, after) in {'scripts/publish-co-pages.mjs': ('7e335e17c2d859463881a55e173e01d9c95a480d03282a6c35d9526f1b922660', '871674a03b6a29fde9fa5dd81f8529e73c4fb7288c4b67006141d98a85ad2e2d')}.items():
            if pins.get(key) == before and hashlib.sha256(stem09_bytes(root, key)).hexdigest() == after:
                pins[key] = after
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in bm_successor(root, pins).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def co_successor(root, pins, blobs=False):
    changes = {'qa/certification/native-admission-segment-current.mjs': ('04a516afa6991a6fa607be121207c2aa479baf48', '17eb44b599004d330866f81117778d7df782e616'), 'scripts/audit-teacher-pages.py': ('58671cc85a831a4ab0513705a21b32a7a96a6de1', '5d99c5579445d9009663c7e71d043cea71ea4222'), 'scripts/publish-proportions-exam.mjs': ('bb51e3a7ac71f7c5864fd1a0c4f536054127eb9f', '9734e8cc5619e7bfc33215d56679504d3f403d57'), 'src/revision-docente.js': ('bf63026d18e2321f30084505e2faf74a78583ad3', '78e46c8b82713182eb92c6d55ec4d25feb92a429')} if blobs else {'qa/certification/native-admission-segment-current.mjs': ('590b647f4a748c1d88b370dd3b9ea5b08f0e198d1d56e39c5cb5bf72194d9131', '040bd326a71f775a024a2cb4e8b951275eaaf2f04f4b055c7afa7d83c73bbf4c'), 'scripts/audit-teacher-pages.py': ('0864f3d0c4d481507d02a4519a7c9ec91c64f9b8e1801793b8a125fc36a590f7', '163bc9e294f8e849d04be59ed857f61d19039e3e5e9654f25b95b6a8ba63190c'), 'scripts/publish-proportions-exam.mjs': ('9e7f715322659a7dd48c5bef4ef75eb10084c08ee036d88bdf4aaa92b8eaa7fe', 'c160ef35af9e27a389c5d91a8ce4fb3b2eb671e67270ec93bd6716e0410838fb'), 'src/revision-docente.js': ('116cd70ce48c5ce71cfb6edf80be993591bd5e1fb6703c66f031751f37b492db', 'fa7659f0493bd82e3db7ef21402d764a77b8815ef4c9844630a087b7bb4d1b6a')}
    if observe_co_m1(root) != "MATCHED":
        return pins
    result = dict(pins)
    for name, (old, new) in changes.items():
        if result.get(name) == old:
            result[name] = new
    successor = {'scripts/publish-co-pages.mjs': ('8a562983b6545ecd340ae386f1f90c050df42f07', '0c0231a91d06fa72c99c55e77b57f5084c932a49')} if blobs else {'scripts/publish-co-pages.mjs': ('7e335e17c2d859463881a55e173e01d9c95a480d03282a6c35d9526f1b922660', '871674a03b6a29fde9fa5dd81f8529e73c4fb7288c4b67006141d98a85ad2e2d')}
    for name, (old, new) in successor.items():
        if result.get(name) == old:
            result[name] = new
    return bm_successor(root, result, blobs)


def observe_cn_m1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["cn_m1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "2043ca49c9b85e4d03572f8c7d2f69421ed1347c6055d767174d55e1ae6e7ac9":
            return "REVIEW"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in co_successor(root, ref["sources"]).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def cn_successor(root, pins, blobs=False):
    changes = {'qa/certification/native-admission-segment-current.mjs': ('9611bffcec49b9d2ac3fc8276ded61381d245ad9', '04a516afa6991a6fa607be121207c2aa479baf48'), 'scripts/audit-teacher-pages.py': ('06e2000f95b90d1bf4fe083fec47231c21141dde', '58671cc85a831a4ab0513705a21b32a7a96a6de1'), 'scripts/publish-proportions-exam.mjs': ('ef8cced93a4c53c4d417a4160e7b0b5344b89ac0', 'bb51e3a7ac71f7c5864fd1a0c4f536054127eb9f'), 'src/revision-docente.js': ('11c125b23f2d0e852728e50c97a7811044ff2544', 'bf63026d18e2321f30084505e2faf74a78583ad3')} if blobs else {'qa/certification/native-admission-segment-current.mjs': ('82cb55d5ca7d8aeba4e2a41e6c62bd4fe4f60a80a00d242a1840dd1cb7ed45ad', '590b647f4a748c1d88b370dd3b9ea5b08f0e198d1d56e39c5cb5bf72194d9131'), 'scripts/audit-teacher-pages.py': ('e75d7756a09158dadc47d92dda2d21dc8c263d65657bfc75e0ad2af40df756d3', '0864f3d0c4d481507d02a4519a7c9ec91c64f9b8e1801793b8a125fc36a590f7'), 'scripts/publish-proportions-exam.mjs': ('7003f49acac5b796f9b86fd14c5e11ba6db13bf8db4d7912926f4254c69b10bd', '9e7f715322659a7dd48c5bef4ef75eb10084c08ee036d88bdf4aaa92b8eaa7fe'), 'src/revision-docente.js': ('610f1cff244eb3e1939050cc784116ff7fe827d2f5793c481b7855c5bf9ada99', '116cd70ce48c5ce71cfb6edf80be993591bd5e1fb6703c66f031751f37b492db')}
    changes.update({'scripts/publish-cn-pages.mjs': ('8db1c3a315dbc01aca3df96993b6f79c63c7248d', 'bbee9ea81d4c6ec9a53dc9f0fb679c99e29348e5')} if blobs else {'scripts/publish-cn-pages.mjs': ('a771fd059fe4c7d41df016bf2643a4017398bb2e6c607539aeebe40ff08829a5', 'cf12fd993e102a8aa32d3583ada4eb83c4458dde1d56a14aedcbbc6dd06ee338')})
    if observe_cn_m1(root) != "MATCHED":
        return pins
    result = dict(pins)
    for name, (old, new) in changes.items():
        if result.get(name) == old:
            result[name] = new
    return co_successor(root, result, blobs)


def observe_ih_m1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["ih_m1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != '86a8f851974b6e3d9f37b0bf698bc00399b5d49d41920754fb2e40b4a23e210c':
            return "REVIEW"
        delta = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["ih_g_repair"]
        if hashlib.sha256(json.dumps(delta, sort_keys=True).encode()).hexdigest() != "c61a21ad62ba5aa2dea33192b051dde9fa0e7c2484e71e1baf962213a5fb6982":
            return "REVIEW"
        ref["sources"].update(delta["sources"])
        if ref["sources"].get("scripts/publish-ih-pages.mjs") == "3e6adc7d31cf7aa2a68738b0876b2e1f02f236040aa57607f48f8edecd049edf" and observe_ih_e1(root) == "MATCHED":
            ref["sources"]["scripts/publish-ih-pages.mjs"] = "4bf3fff23b6d0144de571cd8cc150409c88b279b90641e43a767c555ad4fa902"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in cn_successor(root, ref["sources"]).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def ih_successor(root, pins, blobs=False):
    changes = {'qa/certification/native-admission-segment-current.mjs': ('faf98c170a8f1f1fd1fcd77f9fa32a7ba2e89b7f', '9611bffcec49b9d2ac3fc8276ded61381d245ad9'), 'scripts/audit-teacher-pages.py': ('125ed63e00257a36ca803928ff8338d954f62421', '06e2000f95b90d1bf4fe083fec47231c21141dde'), 'scripts/publish-proportions-exam.mjs': ('7304751bea872229a50aa8c9637b8e6b503afe99', 'ef8cced93a4c53c4d417a4160e7b0b5344b89ac0'), 'src/revision-docente.js': ('19f950399435de750d239c9f18b6400817a2b5dd', '11c125b23f2d0e852728e50c97a7811044ff2544')} if blobs else {'qa/certification/native-admission-segment-current.mjs': ('bb10ff3c70041021bc7d449edbe3354ee0c6f14799e39ee06304f6d12da547eb', '82cb55d5ca7d8aeba4e2a41e6c62bd4fe4f60a80a00d242a1840dd1cb7ed45ad'), 'scripts/audit-teacher-pages.py': ('35c65fcb9a6b88c59c2d6e892f2ed039d3b898a4d355e9d594d24bb2c9955495', 'e75d7756a09158dadc47d92dda2d21dc8c263d65657bfc75e0ad2af40df756d3'), 'scripts/publish-proportions-exam.mjs': ('5595fb075c4b8828c1f7a739a8508d635450eb206720a5516e87264f6ba09a74', '7003f49acac5b796f9b86fd14c5e11ba6db13bf8db4d7912926f4254c69b10bd'), 'src/revision-docente.js': ('cc7c36dc915d1a97413767b43771575feff7a76008463b824c15beeefe6038a1', '610f1cff244eb3e1939050cc784116ff7fe827d2f5793c481b7855c5bf9ada99')}
    if observe_ih_m1(root) != "MATCHED":
        return pins
    result = dict(pins)
    for name, (old, new) in changes.items():
        if result.get(name) == old:
            result[name] = new
    return cn_successor(root, result, blobs)


def observe_ge_m1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["ge_m1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != '612e9511a079c59c391d949517f8d6d4cefe581e3f7c453197e1fe4cb6c6957f':
            return "REVIEW"
        pins = dict(ref["sources"])
        for key, (before, after) in {'scripts/publish-ge-pages.mjs': ('bf14256eb6a1665a858fdeb34db5c8d60e63a38ac53fc0241bb3b28964fa8a70', '726a12a4c1c024030258a105d3168f16e647cb723b7f5e2b300da14c6c4a703c')}.items():
            if pins.get(key) == before and hashlib.sha256(stem09_bytes(root, key)).hexdigest() == after:
                pins[key] = after
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in ih_successor(root, pins).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def ge_successor(root, pins, blobs=False):
    changes = {'qa/certification/native-admission-segment-current.mjs': ('026f6f25631f3c7f81c1cad8adb0e9113a3d8d7e', 'faf98c170a8f1f1fd1fcd77f9fa32a7ba2e89b7f'), 'scripts/audit-teacher-pages.py': ('a0d29bf8844ca89e0b8e9af31f0ace07e3254560', '125ed63e00257a36ca803928ff8338d954f62421'), 'scripts/publish-proportions-exam.mjs': ('f30d83b481288d55e123cfc1d8f26e82ade5e536', '7304751bea872229a50aa8c9637b8e6b503afe99'), 'src/revision-docente.js': ('fd091a005f9f02312912b54ef283ce1033d7edcd', '19f950399435de750d239c9f18b6400817a2b5dd')} if blobs else {'qa/certification/native-admission-segment-current.mjs': ('16e219e69cdc096bb90a7845b8e884e8d5de932a522c4841355e25b56398f90a', 'bb10ff3c70041021bc7d449edbe3354ee0c6f14799e39ee06304f6d12da547eb'), 'scripts/audit-teacher-pages.py': ('ce60e2e8ab07244e72e0f3f259081852b9a9e37574d105adf123344f1627b733', '35c65fcb9a6b88c59c2d6e892f2ed039d3b898a4d355e9d594d24bb2c9955495'), 'scripts/publish-proportions-exam.mjs': ('5efe14ca398f037258eea1acc56221466fa7ab9215e7601f206849bbd7596cb4', '5595fb075c4b8828c1f7a739a8508d635450eb206720a5516e87264f6ba09a74'), 'src/revision-docente.js': ('68d08dc8c5324992a40810e2ff33fd3dd4141dccf0ea903347ef2c3c4cbdff53', 'cc7c36dc915d1a97413767b43771575feff7a76008463b824c15beeefe6038a1')}
    if observe_ge_m1(root) != "MATCHED":
        return pins
    result = dict(pins)
    for name, (old, new) in changes.items():
        if result.get(name) == old:
            result[name] = new
    successor = {'scripts/publish-ge-pages.mjs': ('232a03433e0ee9445c66f1429df1dcb64acdf47a', '442cdd527eb001199365f26d6cf70666e10b1d60')} if blobs else {'scripts/publish-ge-pages.mjs': ('bf14256eb6a1665a858fdeb34db5c8d60e63a38ac53fc0241bb3b28964fa8a70', '726a12a4c1c024030258a105d3168f16e647cb723b7f5e2b300da14c6c4a703c')}
    for name, (old, new) in successor.items():
        if result.get(name) == old:
            result[name] = new
    return ih_successor(root, result, blobs)


def observe_lc_m1(root):
    """Local evidence only. No inference of product acceptance."""
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["lc_m1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "122627d58bfb21bdcb4700897c5492fe7ec3f590283c6f39a7e4f9f4fd1c5717":
            return "REVIEW"
        pins = dict(ref["sources"])
        if pins.get("scripts/publish-lc-pages.mjs") == "054f7d357428a7b942805e3f6437a778b11c257da03d6636e2aeb6f0a7e72cbc" and hashlib.sha256(stem09_bytes(root, "scripts/publish-lc-pages.mjs")).hexdigest() == "af2c23df995ab47cc9227600ba94c2acd96ebe918c8ee3473d3fd3312c4098bd":
            pins["scripts/publish-lc-pages.mjs"] = "af2c23df995ab47cc9227600ba94c2acd96ebe918c8ee3473d3fd3312c4098bd"
        if any(hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in ge_successor(root, pins).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return "REVIEW"


def lc_compatible(root, pins, blobs=False):
    # Exact LC-only delta. Historical receipts and pins remain unchanged.
    changes = {'src/revision-docente.js': ('43abdb91fab533658bd8b524745c9e59be2a348d', 'fd091a005f9f02312912b54ef283ce1033d7edcd')} if blobs else {'src/revision-docente.js': ('188b33ab00d5c1356c9187399e080411e16754b4d7c12c0d8b8e88c3b709c1a1', '68d08dc8c5324992a40810e2ff33fd3dd4141dccf0ea903347ef2c3c4cbdff53')}
    changes.update({'qa/certification/lc-bank.mjs': ('43735a44e44f8d58d723958c05d188f1a63d0314', 'f723c30adb45cbf7a79c7102da52e40ed5b794e4'), 'qa/certification/lc-oracle.mjs': ('5313a7830addb363aa957395441161fa78e4d202', 'f4640d78f04fe3c308a8b7261d053777072c98e4'), 'scripts/publish-proportions-exam.mjs': ('044d1d54c41e624217d29c5867bd32f43b456317', 'f30d83b481288d55e123cfc1d8f26e82ade5e536'), 'scripts/audit-teacher-pages.py': ('3f929d1e53cc0afd2584c372e71ca0eda9e87ee2', 'a0d29bf8844ca89e0b8e9af31f0ace07e3254560'), 'qa/certification/native-admission-segment-current.mjs': ('26778e63c4df103444d057485b696d550e1a2d12', '026f6f25631f3c7f81c1cad8adb0e9113a3d8d7e'), 'tests/adm-lc-bank.test.js': ('08779fe262ff28c5c68d5188f658c079fad4cc77', '6612461546690c9ae0638e310422ca2b77c53c3d')} if blobs else {'qa/certification/lc-bank.mjs': ('d4d59a88c9db93097aca428ff96b1ad45bbd75a3d031fcac877bcde77f7b9252', 'ff9902d23cc94bb88586952e3299eb7455d02f45b207c48d938f5e541281964c'), 'qa/certification/lc-oracle.mjs': ('6b8c58ab078026dea1ca32e03c6e8a051e2bf3ad386e201d0df743cf7291b734', '10f0a8c60447f42864d22ec8753f65470d1a7142f1871f543be031954785ffe9'), 'scripts/publish-proportions-exam.mjs': ('27af43936e1356c3617bdeb64e5b51220e82616284cfe373f5fd6713b417949f', '5efe14ca398f037258eea1acc56221466fa7ab9215e7601f206849bbd7596cb4'), 'scripts/audit-teacher-pages.py': ('6e171fa9ca3b81702e8cca4e064f0bb009eb5bbfbbe10dce26bffbedd48287b4', 'ce60e2e8ab07244e72e0f3f259081852b9a9e37574d105adf123344f1627b733'), 'qa/certification/native-admission-segment-current.mjs': ('84df2a749ff64e07e4db9092931ba5c13aa850180082c4bea1d61e000214aa67', '16e219e69cdc096bb90a7845b8e884e8d5de932a522c4841355e25b56398f90a'), 'tests/adm-lc-bank.test.js': ('d059a7a846b8dd526bed056eea2d8998d99550492849368342cee284905e866c', '6b1cc74b4f906fd1d84758f820d52c8455470e136384397233bae2d51129da9f')})
    if observe_lc_m1(root) != "MATCHED":
        return pins
    current = dict(pins)
    for name, (old, new) in changes.items():
        if pins.get(name) == old:
            current[name] = new
    return ge_successor(root, current, blobs)


def observe_inference_m1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["stem15_sac_20261228"]["inference_m1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "a2cb074ca034ad606dcc21066c3c041b7a47cffb8e637333e4d1ea0770c92f59":
            return "REVIEW"
        sources = dict(ref["sources"])
        if observe_in_e1(root) == "MATCHED":
            sources["scripts/publish-in-pages.mjs"] = "ba2e49ac9351228ae9f04e76baa41f11c8db1d79ca7588eee4f126c3e4a07331"
        if any(hashlib.sha256(stem09_bytes(root,k)).hexdigest()!=v for k,v in lc_compatible(root, sources).items()):
            return "REVIEW"
        return "MATCHED"
    except (OSError, KeyError, ValueError, TypeError, subprocess.CalledProcessError):
        return "REVIEW"


def observe_cn_e1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["cn_c09_e1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "1b3df1a1402903711fc574df306095262ed3ffb76a58fef45345fea077683966":
            return "REVIEW"
        payload = stem09_bytes(root, ref["receipt"])
        if hashlib.sha256(payload).hexdigest() != ref["sha256"] or any(
                hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in cn_successor(root, ref["sources"]).items()):
            return "REVIEW"
        e = json.loads(payload)
        return "MATCHED" if (e["pages"]["marker"] == e["checkout"] == e["ci"]["checkout"] and
            e["ci"]["conclusion"] == e["pages"]["conclusion"] == "success" and
            e["play"]["checkout"] == e["play"]["marker"] and len(e["play"]["identities"]) == 450 and
            len(e["study_rows"]) == 150 and len(e["rows"]) == 18 and not e["full_exam_enabled"]) else "REVIEW"
    except (OSError, KeyError, ValueError, TypeError, subprocess.CalledProcessError):
        return "REVIEW"


def observe_ih_e1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["ih_c09_e1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "63d12255dbf96e47de75c350a13a497a216401f2385135b8b8de538990266e1a":
            return "REVIEW"
        payload = stem09_bytes(root, ref["receipt"])
        if hashlib.sha256(payload).hexdigest() != ref["sha256"] or any(
                hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in cn_successor(root, ref["sources"]).items()):
            return "REVIEW"
        e = json.loads(payload)
        return "MATCHED" if (e["pages"]["marker"] == e["checkout"] == e["ci"]["checkout"] and
            len(e["study_rows"]) == 150 and len(e["rows"]) == 12 and not e["full_exam_enabled"]) else "REVIEW"
    except (OSError, KeyError, ValueError, TypeError, subprocess.CalledProcessError):
        return "REVIEW"


def observe_co_e1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["co_c09_e1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "b8dd6b1fbc7e42466a051071f5f5f0c21ff7d443cfee050a6e0620f26915385b":
            return "REVIEW"
        payload = stem09_bytes(root, ref["receipt"])
        if hashlib.sha256(payload).hexdigest() != ref["sha256"] or any(
                hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in lc_compatible(root, ref["sources"]).items()):
            return "REVIEW"
        e = json.loads(payload)
        return "MATCHED" if (e["pages"]["marker"] == e["checkout"] == e["ci"]["checkout"] and
            len(e["study_rows"]) == 150 and len(e["rows"]) == 27 and not e["full_exam_enabled"]) else "REVIEW"
    except (OSError, KeyError, ValueError, TypeError, subprocess.CalledProcessError):
        return "REVIEW"


def observe_ge_e1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["ge_c09_e1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "180aa36c6f5531b6016c75caeda788e83eaf838d1b9d9f20addb3fc8df39ee6a":
            return "REVIEW"
        payload = stem09_bytes(root, ref["receipt"])
        if hashlib.sha256(payload).hexdigest() != ref["sha256"] or any(
                hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in lc_compatible(root, ref["sources"]).items()):
            return "REVIEW"
        e = json.loads(payload)
        return "MATCHED" if (e["pages"]["marker"] == e["checkout"] == e["ci"]["checkout"] and
            len(e["study_rows"]) == 150 and len(e["rows"]) == 18 and not e["full_exam_enabled"]) else "REVIEW"
    except (OSError, KeyError, ValueError, TypeError, subprocess.CalledProcessError):
        return "REVIEW"


def observe_lc_e1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["lc_c09_e1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "645ea52b41a2a0caa5fd9599109524383318dbb9fcfadb7d07630fbaffa2cba5":
            return "REVIEW"
        payload = stem09_bytes(root, ref["receipt"])
        if hashlib.sha256(payload).hexdigest() != ref["sha256"] or any(
                hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in lc_compatible(root, ref["sources"]).items()):
            return "REVIEW"
        e = json.loads(payload)
        return "MATCHED" if (e["pages"]["marker"] == e["checkout"] == e["ci"]["checkout"] and
            len(e["study_rows"]) == 150 and len(e["rows"]) == 27 and not e["full_exam_enabled"]) else "REVIEW"
    except (OSError, KeyError, ValueError, TypeError, subprocess.CalledProcessError):
        return "REVIEW"


def observe_in_e1(root):
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["stem15_sac_20261228"]["in_c09_e1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "494fee18431db4e8f581b01cc547c8c3f83b08389fcb8c13e759780a78b5a86c":
            return "REVIEW"
        payload = stem09_bytes(root, ref["receipt"])
        if hashlib.sha256(payload).hexdigest() != ref["sha256"] or any(
                hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in lc_compatible(root, ref["sources"]).items()):
            return "REVIEW"
        e = json.loads(payload)
        return "MATCHED" if (e["pages"]["marker"] == e["checkout"] == e["ci"]["checkout"] and
            len(e["study_rows"]) == 150 and len(e["rows"]) == 27 and not e["full_exam_enabled"]) else "REVIEW"
    except (OSError, KeyError, ValueError, TypeError, subprocess.CalledProcessError):
        return "REVIEW"


def observe_vc_e1(root):
    """Join VC E1 and its current consumer. This observation cannot grant PASS."""
    try:
        ref = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))["stem15_sac_20261228"]["vc_c09_e1"]
        if hashlib.sha256(json.dumps(ref, sort_keys=True).encode()).hexdigest() != "237858d78fae023cc27fba89ce95e1a77ec1d8e471eed5d2ea77a00dc3c80b5c":
            return "REVIEW"
        payload = stem09_bytes(root, ref["receipt"])
        sources = dict(ref["sources"])
        if observe_inference_m1(root) == "MATCHED":
            for name, (before, after) in {'scripts/publish-proportions-exam.mjs': ['8ab5f3f34776eb6e20627ac67ec7156b0ebcc211dde73be3560d793a1e3eeecc', '27af43936e1356c3617bdeb64e5b51220e82616284cfe373f5fd6713b417949f'], 'scripts/audit-teacher-pages.py': ['458a087479c2d54760897125396bd487f8b702d9d1ec02fc7008c1b37a8f87c4', '6e171fa9ca3b81702e8cca4e064f0bb009eb5bbfbbe10dce26bffbedd48287b4'], 'src/revision-docente.js': ['98bdfda11a59a0a6ef32b9cfe9f21549e83aca58f82b1f932051272b9d70eb4c', '188b33ab00d5c1356c9187399e080411e16754b4d7c12c0d8b8e88c3b709c1a1'], 'qa/certification/native-admission-segment-current.mjs': ['e017d93d558b27f6d6f404467393161578d3f625e9a91582fa8d088f7ea3fec5', '84df2a749ff64e07e4db9092931ba5c13aa850180082c4bea1d61e000214aa67']}.items():
                if sources.get(name) != before:
                    return "REVIEW"
                sources[name] = after
        if hashlib.sha256(payload).hexdigest() != ref["sha256"] or any(
                hashlib.sha256(stem09_bytes(root, k)).hexdigest() != v for k, v in lc_compatible(root, sources).items()):
            return "REVIEW"
        e = json.loads(payload)
        return "MATCHED" if (e["pages"]["marker"] == e["checkout"] == e["ci"]["checkout"] and
            len(e["study_rows"]) == 150 and len(e["rows"]) == 18 and not e["full_exam_enabled"]) else "REVIEW"
    except (OSError, KeyError, ValueError, TypeError, subprocess.CalledProcessError):
        return "REVIEW"


def observe_ip_receipt(root):
    """AA-15 continuity only. Preserve sparse and historical checkout semantics."""
    import hashlib
    try:
        matrix = json.loads(stem09_bytes(root, "qa/certification/stem-adm-matrix-2026-12-16.json"))
    except (OSError, ValueError, subprocess.CalledProcessError):
        return "NO_VERIFICADO"
    try:
        ref = matrix.get("stem15_sac_20261228", {}).get("ip_pages_5fce7ea3")
        if ref is None:
            return "NO_VERIFICADO"
        receipt = "qa/certification/evidence/ADM-ESPANOL-01-ip-pages-review.json"
        if ref["receipt"] != receipt or ref["new_pass"] != 0 or ref["eligible"] != {"study": 6, "exam": 27}:
            return "REVIEW"
        data = stem09_bytes(root, receipt)
        x = json.loads(data)
        pins = dict(ref["source_blobs"])
        current = matrix["stem15_sac_20261228"].get("ip_study_8e2bfc7f")
        if current is not None:
            payload = stem09_bytes(root, "qa/certification/evidence/ADM-ESPANOL-01-ip-177.json")
            study = json.loads(payload)
            if (current["sha256"] != hashlib.sha256(payload).hexdigest() or current["new_pass"] != 0 or
                    current["play"] != study["play"] or len(study["records"]) != 177 or
                    len(study["cases"]) != 150 or any(len(case) != 7 for case in study["cases"]) or
                    current["eligible"] != {"study": 150, "exam": 27} or len(current["source_blobs"]) != 8):
                return "REVIEW"
            # The reviewed Pages hook extends the six revisions after #423.
            pins.update(current["source_blobs"])
            cut = matrix["stem15_sac_20261228"].get("ip_c09_e1")
            if cut is not None:
                raw = stem09_bytes(root, "qa/certification/evidence/ADM-ESPANOL-01-ip-c09-pages-e1.json")
                e = json.loads(raw)
                records = e["study_rows"] + e["rows"]
                if (hashlib.sha256(raw).hexdigest() != cut["sha256"] or
                        e["checkout"] != cut["observed_sha"] or e["pages"]["marker"] != e["checkout"] or
                        e["ci"]["checkout"] != e["checkout"] or e["play"]["checkout"] != study["play"] or
                        e["pages"]["conclusion"] != "success" or e["ci"]["conclusion"] != "success" or
                        e["full_exam_enabled"] is not False or e["decision"] != "PASS" or
                        len(e["study_rows"]) != 150 or len(e["rows"]) != 27 or
                        len({r["id"] for r in records}) != 177 or
                        {r["id"]: r["reviewed_content_hash"] for r in records} !=
                        {r["id"]: r["hash"] for r in study["records"]}):
                    return "REVIEW"
                pins.update(cut["source_blobs"])

        # VC extends four shared producers. Only reconcile the historical IP
        # receipt when both endpoints match the reviewed overlay, including the
        # projection hook. Runtime publication is verified separately.
        overlay=matrix.get('stem15_sac_20261228',{}).get('vc_m1_c9838134',{}).get('ip_overlay')
        if overlay is not None:
            pairs={'scripts/publish-proportions-exam.mjs': ['eb722783c7ea28c6f24ced4ecbb169b5d644daa6', '0508960930835a15e329df3db36f4ff220bccd92'], 'scripts/audit-teacher-pages.py': ['ea7da09cf96ca56d094d9e46b5b96612a252fefb', '06d2a21d8524c1747cce3a76ee4d77a1e5d47030'], 'src/revision-docente.js': ['36f53ac402eb49c462d31c8d705ca53915c1e863', 'ec1b0589380f8ac6ddb50fb509be44b056ab0ddd'], 'qa/certification/native-admission-segment-current.mjs': ['eb0c86576fd5ce85ad2b5ddf051110b91e9cf1bc', '32afc1c49e37333ace7427dc37403cd3eb0a139e']}
            if (overlay != pairs or any(pins.get(k)!=v[0] for k,v in pairs.items()) or
                    stem09_blob(root,'scripts/publish-vc-pages.mjs') not in ('596a492151b7f7fb72ee6c2177068143e67c4214','55549f646840591b6e7c2593d80af2fc0dd46ca0')):
                return 'REVIEW'
            pins.update({k:v[1] for k,v in pairs.items()})
            if observe_inference_m1(root) == "MATCHED":
                for name,(before,after) in {'scripts/publish-proportions-exam.mjs': ['0508960930835a15e329df3db36f4ff220bccd92', '044d1d54c41e624217d29c5867bd32f43b456317'], 'scripts/audit-teacher-pages.py': ['06d2a21d8524c1747cce3a76ee4d77a1e5d47030', '3f929d1e53cc0afd2584c372e71ca0eda9e87ee2'], 'src/revision-docente.js': ['ec1b0589380f8ac6ddb50fb509be44b056ab0ddd', '43abdb91fab533658bd8b524745c9e59be2a348d'], 'qa/certification/native-admission-segment-current.mjs': ['32afc1c49e37333ace7427dc37403cd3eb0a139e', '26778e63c4df103444d057485b696d550e1a2d12']}.items():
                    if pins.get(name) != before:
                        return "REVIEW"
                    pins[name] = after
        if (hashlib.sha256(data).hexdigest() != ref["sha256"] or
                x["pair"]["paa"] != ref["observed_sha"] or x["pair"]["play"] != ref["play"] or
                len(ref["source_blobs"]) != 9 or any(stem09_blob(root, k) != v for k,v in lc_compatible(root, pins, blobs=True).items()) or
                len(x["pair"]["observed"]) != 35 or x["pair"]["count"] != 450 or
                sum(r["paths"] for r in x["studyH"]["records"]) != 96 or
                sum(r["paths"] for r in x["examH"]["records"]) != 162):
            return "REVIEW"
        return "MATCHED"
    except (OSError, ValueError, KeyError, TypeError, AttributeError, subprocess.CalledProcessError):
        return "REVIEW"


def observe_paa_stem15(root):
    """Observe the native producer and caller. A rate field is not a measured window."""
    root = Path(root)
    inputs = (root / "qa/certification/macro-coverage.mjs", root / "scripts/phuma-pair-baseline.mjs",
              root / "tests/phuma-pair-certification.test.js", root / ".github/workflows/deploy.yml",
              root / "tests/stem-adm-mechanisms.test.js")
    if not all(p.is_file() for p in inputs):
        return assess_stem15_observation({"checkout_incomplete": True})
    producer, caller, tests, workflow, mechanisms = (p.read_text(encoding="utf-8") for p in inputs)
    linked = "productivityReview(" in caller and ".productivity_observations)" in caller
    linked = linked and "stem15=paceSelection(" in caller and stem15_bound(root)
    obs = assess_stem15_observation({
        "pace_measurement": linked and all(k in producer for k in
            ("net_pass_per_active_hour", "prior_positive_median", "MEASURE_AND_CONTINUE")),
        "sac_signals": linked and "cellPaceAction(" in caller and
            "intervention_required:status==='INTERVENTION_REQUIRED'" in producer,
        "productivity_view": linked and all(k in producer for k in
            ("net_semantic_pass", "eligible_to_admitted", "integrated:", "published:", "eligible_to_published")),
        "native_tests": all(k in tests for k in
            ("productivityReview(", "assert.equal(report.intervention_required,true)", "Invalid productivity"))
            and "assert.equal(intervention.status,'INTERVENTION_REQUIRED')" in mechanisms,
        "ci_invocation": "node scripts/phuma-pair-baseline.mjs" in workflow,
        "no_pass_guard": all(k in producer for k in
            ("PRODUCTIVITY_OBSERVATION_ONLY_NO_PASS", "candidates_included_in_pass:false",
             "ci_green_included_in_pass:false", "new_pass:0")),
    })
    # The static inputs establish capability only. Neither a browser timer
    # nor the presence of a producer authenticates a comparable SAC window.
    obs["findings"].append({"id": "SAC_WINDOW_REVIEW",
                            "detail": "contrastar ventanas, cohorte, criterio y SHA con el recibo nativo y pace.py"})
    return obs


def format_stem15_observation(obs):
    lines=["### Observación local STEM-15",
           f"Implementación observada: **{obs['implementation_observed']}**. Vigencia: **{obs['evidence_validity']}**. Aceptación: **{obs['product_acceptance']}**.",
           "La medición de rendimiento y SAC no concede PASS, REUSE ni aceptación de producto."]
    lines += [f"- {x['id']}: {x['detail']}" for x in obs["findings"]]
    lines += ["Límite: no mide tiempos reales ni verifica SAC efectivo; E1/E2 se cotejan por separado."]
    return lines


# STEM-01 checks the consumer surface only. A matching tree cannot grant reuse.
STEM01_REPO = "c2melendez/academia-paa-phuma"
STEM01_RECEIPT = {
    "repository": STEM01_REPO, "head_sha": "3cf5fd09dac2c673f0544f500c70cb14afaf97ec",
    "run_id": 52052020756, "job_id": 160945067250, "artifact_id": 17953025855,
    "artifact_name": "m0-verification",
    "declared_sha256": "b28978be0a948e0dc13476819401bb09c94ccaf3ee5ea3e20afaf00c55b6f61e",
}
STEM01_PATHS = (
    "PROMPT_EJECUTOR_REPOSITORIO.md",
    ".github/workflows/stem-audit.yml",
    "scripts/phuma-pair-baseline.mjs",
    "qa/certification/current-continuity-cursor.mjs",
    "qa/certification/criterion-impact.mjs",
    "qa/certification/incremental-index.mjs",
    ".github/workflows/deploy.yml",
    "qa/certification/adjudication-current.mjs",
    "tests/adm-adjudication.test.js",
    "tests/adm-operational-dispatch.test.js",
    "scripts/qa-module.mjs",
)


def stem01_delta(repository, receipts, sources, tree):
    """Compare one pinned producer with the current Git tree, including sparse checkouts."""
    pin = STEM01_RECEIPT
    matches = [r for r in receipts if r["stem_id"] == "01" and r["artifact_id"] == pin["artifact_id"]]
    if (repository != STEM01_REPO or len(matches) != 1
            or any(matches[0].get(k) != v for k, v in pin.items())
            or matches[0].get("status") != "VERIFIED_METADATA"
            or matches[0].get("event") != "push" or matches[0].get("head_branch") != "main"):
        return ["autoridad o productor E1 incompatible"]
    rows = [s for s in sources if s["stem_id"] == "01" and s.get("e1_artifact") == pin["artifact_id"]]
    by_path = {s["path"]: s for s in rows}
    if len(rows) != len(by_path) or set(by_path) != set(STEM01_PATHS):
        return ["inventario E2 incompleto, duplicado o ajeno"]
    return [p for p, s in by_path.items() if s.get("status") != "VERIFIED_SOURCE"
            or s.get("checkout") != pin["head_sha"] or not tree.get(p)
            or s.get("actual_sha") != tree[p]]


def stem01_report(receipts, sources):
    try:
        raw = subprocess.check_output(
            ["git", "ls-tree", "-r", "-z", "HEAD", "--", *STEM01_PATHS], text=True)
        tree = {}
        for row in raw.split("\0"):
            if row:
                meta, path = row.split("\t", 1)
                mode, kind, oid = meta.split()
                if kind == "blob" and mode in ("100644", "100755"):
                    tree[path] = oid
        delta = stem01_delta(REPO, receipts, sources, tree)
    except (OSError, subprocess.CalledProcessError, ValueError) as exc:
        delta = [type(exc).__name__]
    result = ("REVIEW · " + ", ".join(delta) if delta else
              f"{len(STEM01_PATHS)} rutas coincidentes con E1 {STEM01_RECEIPT['artifact_id']}")
    return f"STEM-01 · {result}. Alcance local, sin equivalencia transitiva, PASS ni REUSE."


def audit_stem_receipts():
    """Read existing STEM fichas and verify their linked run/job/artifact metadata."""
    records = []
    source_records = []
    malformed = {}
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
            elif stem_id in LOCAL_E1_IDS and RECEIPT_RUN_RE.search(line) and "/artifacts/" in line:
                malformed[stem_id] = malformed.get(stem_id, 0) + 1
            source = parse_stem_source_line(line, stem_id)
            if source:
                source_records.append(source)

    if not records:
        return ["### Recibos STEM-" + "/".join(STEM_RECEIPT_IDS), "REVIEW: no se encontraron recibos enlazados en las fichas."]

    cache = {}
    results = []
    for record in records:
        key = (record["repository"], record["run_id"])
        if key not in cache:
            repo, run_id = key
            run = gh(f"repos/{repo}/actions/runs/{run_id}")
            jobs = collection(
                f"repos/{repo}/actions/runs/{run_id}/attempts/{run.get('run_attempt', 1)}/jobs",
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

    # Resolve each E2 source against a same-repository E1 receipt and its exact checkout.
    source_results = []
    for source in source_records:
        checkout = source_checkout(source, results)
        if not checkout:
            source_results.append(assess_stem_source(
                source, error="missing or ambiguous E1 checkout for this mechanism"))
            continue
        source = dict(source, checkout=checkout)
        try:
            payload = gh(f"repos/{REPO}/contents/{source['path']}?ref={checkout}")
            source_results.append(assess_stem_source(source, payload))
        except Exception as exc:
            source_results.append(assess_stem_source(
                source, error=f"GitHub source lookup failed: {exc}"))

    verified_sources = sum(r["status"] == "VERIFIED_SOURCE" for r in source_results)
    lines = [
        "### Recibos STEM-" + "/".join(STEM_RECEIPT_IDS),
        f"Metadatos verificados: **{verified}/{len(results)}**. Esta comprobación no concede PASS, REUSE ni integración.",
        "",
        "| Mecanismo | Recibo | Run / job | Artefacto | SHA checkout | Estado |",
        "|---|---|---:|---:|---|---|",
    ]
    for sid, count in sorted(malformed.items()):
        lines.insert(1, f"REVIEW STEM-{sid} · vínculos incompatibles de trabajo y artefacto ({count})")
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
            f"[{result['run_id']}]({result['run_url']}) / {result['job_id']} | "
            f"{result['artifact_name'] or result['artifact_id']} | {chr(96)}{sha}{chr(96)} | {status} |"
        )
    lines += [
        "",
        "### Huellas E2 del checkout E1",
        f"Blobs verificados: **{verified_sources}/{len(source_results)}**. La verificación de fuente no concede PASS ni REUSE.",
        "",
        "| Mecanismo | Ruta | SHA declarado | SHA real en checkout | Estado |",
        "|---|---|---|---|---|",
    ]
    for result in source_results:
        actual = (result.get("actual_sha") or "UNKNOWN")[:12]
        status = result["status"]
        if result["errors"]:
            status += ": " + "; ".join(result["errors"])
        if result.get("checkout"):
            status += " @" + result["checkout"][:12]
        lines.append(
            f"| STEM-{result['stem_id']} | `{result['path']}` | "
            f"`{result['declared_sha'][:12]}` | `{actual}` | {status} |"
        )
    lines += ["", stem01_report(results, source_results)]
    scope_notes = stem_audit_scope_notes(r["stem_id"] for r in records)
    if scope_notes:
        lines += ["", "### Alcance y límites del auditor", *[f"- {note}" for note in scope_notes]]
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
    stem02_lines = format_stem02_observation(observe_paa_stem02(Path(".")))
    observation03 = observe_paa_stem03(Path("."))
    stem03_lines = format_stem03_observation(observation03)
    if not observation03["findings"]:
        try:
            stem03_lines.append(stem03_overlap(runs_raw, os.getenv("GITHUB_SHA")))
        except (ValueError, OSError, subprocess.SubprocessError) as error:
            stem03_lines.append("REVIEW · " + type(error).__name__)
    stem04_lines = format_stem04_observation(observe_paa_stem04(Path(".")))
    stem05_lines = format_stem05_observation(observe_paa_stem05(Path(".")))
    stem06_lines = format_stem06_observation(observe_paa_stem06(Path(".")))
    stem07_lines = format_stem07_observation(observe_paa_stem07(Path(".")))
    stem08_lines = format_stem08_observation(observe_paa_stem08(Path(".")))
    stem09_lines = format_stem09_observation(observe_paa_stem09(Path(".")))
    stem10_lines = format_stem10_observation(observe_paa_stem10(Path(".")))
    stem11_lines = format_stem11_observation(observe_paa_stem11(Path(".")))
    stem12_lines = format_stem12_observation(observe_paa_stem12(Path(".")))
    stem12_lines.extend(stem12_summary(Path(".")))
    stem13_lines = format_stem13_observation(observe_paa_stem13(Path(".")))
    stem13_lines.append(stem13_summary(Path(".")))
    stem14_lines = format_stem14_observation(observe_paa_stem14(Path(".")))
    stem15_lines = format_stem15_observation(observe_paa_stem15(Path(".")))
    stem15_lines.append("H15-03 · Probabilidad m1 · " + observe_pb_m1(Path(".")) + " · trazabilidad.")
    stem15_lines.append("H15-03 · Potencias m1 · " + observe_pt_m1(Path(".")) + " · trazabilidad.")
    stem15_lines.append("H15-03 · Potencias e1 · " + observe_pt_e1(Path(".")) + " · trazabilidad.")
    stem15_lines.append("H15-03 · MCD y MCM · corte previo a C09 · recibo " + observe_mc_review(Path(".")))
    stem15_lines.append("H15-03 · MCD y MCM m1 · " + observe_mc_m1(Path(".")) + " · trazabilidad.")
    stem15_lines.append("H15-03 · Tablas y gráficas e1 · " + observe_tg_e1(Path(".")) + " · trazabilidad.")
    stem15_lines.append("H15-03 · Tablas y gráficas m1 · " + observe_tg_m1(Path(".")) + " · trazabilidad.")
    stem15_lines.append("H15-03 · Dispersión de datos e1 · " + observe_dd_e1(Path(".")) + " · trazabilidad.")
    stem15_lines.append("H15-03 · Dispersión de datos m1 · " + observe_dd_m1(Path(".")) + " · trazabilidad.")
    stem15_lines.append("H15-03 · MCD y MCM e1 · " + observe_mc_e1(Path(".")) + " · trazabilidad.")
    stem15_lines.append("H15-03 · Generalización e integración m1 · " + observe_gi_m1(Path(".")) + " · trazabilidad.")
    stem15_lines.append("H15-03 · Generalización e integración e1 · " + observe_gi_e1(Path(".")) + " · trazabilidad.")
    stem15_lines.append("H15-03 · Elisión y adición E1 · " + observe_ea_e1(Path(".")) + " · trazabilidad.")
    stem15_lines.append("H15-03 · Elisión y adición m1 · " + observe_ea_m1(Path(".")) + " · trazabilidad.")
    stem15_lines.append("H15-03 · Organización textual e1 · " + observe_ot_e1(Path(".")) + " · trazabilidad.")
    stem15_lines.append("H15-03 · Organización textual m1 · " + observe_ot_m1(Path(".")) + " · trazabilidad.")
    stem15_lines.append("H15-03 · Análisis de textos m1 · " + observe_ax_m1(Path(".")) + " · trazabilidad.")
    stem15_lines.append("H15-03 · Categorías gramaticales m1 · " + observe_cg_m1(Path(".")) + " · trazabilidad.")
    stem15_lines.append("H15-03 · Categorías gramaticales e1 · " + observe_cg_e1(Path(".")) + " · trazabilidad.")
    stem15_lines.append("H15-03 · Sinónimos y antónimos m1 · " + observe_sy_m1(Path(".")) + " · trazabilidad.")
    stem15_lines.append("H15-03 · Sinónimos y antónimos e1 · " + observe_sy_e1(Path(".")) + " · trazabilidad.")
    stem15_lines.append("H15-03 · Cohesión y coherencia m1 · " + observe_ch_m1(Path(".")) + " · trazabilidad.")
    stem15_lines.append("H15-03 · Cohesión y coherencia e1 · " + observe_ch_e1(Path(".")) + " · trazabilidad.")
    stem15_lines.append("H15-03 · Hiperonimia M1 · " + observe_hy_m1(Path(".")))
    stem15_lines.append("H15-03 · Adecuación y referente M1 · " + observe_ar_m1(Path(".")))
    stem15_lines.append("H15-03 · Adecuación y referente E1 · " + observe_ar_e1(Path(".")))
    stem15_lines.append("H15-03 · Hiperonimia E1 · " + observe_hy_e1(Path(".")))
    stem15_lines.append("H15-03 · Hiperonimia hy_pages · " + observe_hy_pages(Path(".")))
    stem15_lines.append("H15-03 · Homonimia y polisemia m1 · " + observe_hp_m1(Path(".")) + " · trazabilidad.")
    stem15_lines.append("H15-03 · Homonimia y polisemia e1 · " + observe_hp_e1(Path(".")) + " · trazabilidad.")
    stem15_lines.append("H15-03 · Morfosintaxis m1 · " + observe_mf_m1(Path(".")) + " · trazabilidad.")
    stem15_lines.append("H15-03 · Morfosintaxis e1 · " + observe_mf_e1(Path(".")) + " · trazabilidad.")
    stem15_lines.append("H15-03 · Análisis de textos e1 · " + observe_ax_e1(Path(".")) + " · trazabilidad.")
    stem15_lines.append("H15-03 · Lectura comparada e1 · " + observe_cm_e1(Path(".")) + " · trazabilidad.")
    stem15_lines.append("H15-03 · Lectura comparada m1 · " + observe_cm_m1(Path(".")) + " · trazabilidad.")
    stem15_lines.append("H15-03 · Lenguaje figurado e1 · " + observe_lf_e1(Path(".")) + " · trazabilidad.")
    stem15_lines.append("H15-03 · Lenguaje figurado m1 · " + observe_lf_m1(Path(".")) + " · trazabilidad.")
    stem15_lines.append("H15-03 · Probabilidad e1 · " + observe_pb_e1(Path(".")) + " · trazabilidad.")
    stem15_lines.append("H15-03 · Promedios E1 · " + observe_av_e1(Path(".")) + " · trazabilidad.")
    stem15_lines.append("H15-03 · Promedios M1 · " + observe_av_m1(Path(".")) + " · sin dictamen.")
    stem15_lines.append("H15-03 · Biomoléculas E1 · " + observe_bm_e1(Path(".")) + " · solo trazabilidad.")
    stem15_lines.append("H15-03 · Biomoléculas M1 · " + observe_bm_m1(Path(".")) + " · sin dictamen.")
    stem15_lines.append("H15-03 · Corrección E1 · " + observe_co_e1(Path(".")) + " · solo trazabilidad.")
    stem15_lines.append("H15-03 · Corrección M1 · " + observe_co_m1(Path(".")) + " · sin dictamen.")
    stem15_lines.append("H15-03 · Conectores E1 · " + observe_cn_e1(Path(".")) + " · trazabilidad sin despacho.")
    stem15_lines.append("H15-03 · Conectores M1 · " + observe_cn_m1(Path(".")) + " · sin dictamen.")
    stem15_lines.append("H15-03 · Independencia E1 · " + observe_ih_e1(Path(".")) + " · solo trazabilidad.")
    stem15_lines.append("H15-03 · Independencia M1 · " + observe_ih_m1(Path(".")) + " · sin dictamen.")
    stem15_lines.append("H15-03 · Genética E1 · " + observe_ge_e1(Path(".")) + " · solo trazabilidad.")
    stem15_lines.append("H15-03 · Genética M1 · " + observe_ge_m1(Path(".")) + " · sin dictamen.")
    stem15_lines.append("H15-03 · Lectura crítica M1 · " + observe_lc_m1(Path(".")) + " · sin dictamen.")
    stem15_lines.append("H15-03 · Lectura crítica E1 · " + observe_lc_e1(Path(".")) + " · solo trazabilidad.")
    stem15_lines.append("H15-03 · Inferencias 177 · " + observe_inference_m1(Path(".")) + " · sin dictamen.")
    stem15_lines.append("H15-03 · Inferencias E1 · " + observe_in_e1(Path(".")) + " · solo trazabilidad.")
    stem15_lines.append("H15-03 · VC E1 · " + observe_vc_e1(Path(".")) + " · trazabilidad sin adjudicación.")
    stem15_lines.append("H15-03 · ESPANOL-01 · recibos 5fce7ea3, 8e2bfc7f y E1 si consta · " + observe_ip_receipt(Path(".")) + " · solo trazabilidad, sin PASS ni cierre C09.")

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
    body = "\n".join(L + [""] + receipt_lines + [""] + stem02_lines + [""] + stem03_lines + [""] + stem04_lines + [""] + stem05_lines + [""] + stem06_lines + [""] + stem07_lines + [""] + stem08_lines + [""] + stem09_lines + [""] + stem10_lines + [""] + stem11_lines + [""] + stem12_lines + [""] + stem13_lines + [""] + stem14_lines + [""] + stem15_lines)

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
        if len(sys.argv) == 3 and sys.argv[1] == "--stem13-dir":
            print(json.dumps(stem13_recover(stem13_review(Path(".")), sys.argv[2])))
            sys.exit(0)
        if len(sys.argv) == 3 and sys.argv[1] == "--stem12-dir":
            report = stem12_archives(stem12_source_review(Path(".")), sys.argv[2])
            print(json.dumps(report))
            sys.exit(0 if report["complete"] else 1)
        main()
    except Exception as exc:  # una auditoría que falla debe verse en rojo
        print(f"ERROR de auditoría: {exc}", file=sys.stderr)
        sys.exit(1)
