import json
import os
import unittest
from unittest.mock import patch

with patch.dict(os.environ, {"GITHUB_REPOSITORY": "example/test"}):
    import stem_audit as audit


START = "2026-12-11T05:00:00Z"
AT = "2026-12-11T05:30:00Z"
END = "2026-12-11T06:00:00Z"
LATE = "2026-12-11T06:00:01Z"
SHA = "a" * 40
OTHER = "b" * 40


def run(**changes):
    return {
        "id": 1,
        "head_sha": SHA,
        "run_attempt": 1,
        "status": "completed",
        "conclusion": "success",
        "created_at": AT,
        "updated_at": END,
        **changes,
    }


class PaginationTests(unittest.TestCase):
    @staticmethod
    def response(body, next_path=None):
        headers = "HTTP/2.0 200 OK"
        if next_path is not None:
            headers += f'\nLink: <https://api.github.com/{next_path}>; rel="next"'
        return headers + "\n\n" + json.dumps(body)

    def test_plain_array_pages_are_all_read(self):
        next_path = "repositories/123/pulls?cursor=abc"
        pages = [self.response([{"id": 1}], next_path), self.response([{"id": 2}])]
        with patch.object(audit, "gh_output", side_effect=pages) as call:
            self.assertEqual(audit.collection("repos/example/test/pulls?state=closed"),
                             [{"id": 1}, {"id": 2}])
        self.assertEqual(call.call_args_list[0].args,
                         ("--include", "repos/example/test/pulls?state=closed&per_page=100"))
        self.assertEqual(call.call_args_list[1].args, ("--include", next_path))

    def test_object_pages_are_all_read(self):
        pages = [{"total_count": 2, "workflow_runs": [{"id": i}]} for i in (1, 2)]
        with patch.object(audit, "gh_output", side_effect=[
            self.response(pages[0], "repositories/123/actions/runs?page=2"),
            self.response(pages[1]),
        ]):
            self.assertEqual(audit.collection("runs", "workflow_runs", count_key="total_count"),
                             [{"id": 1}, {"id": 2}])

    def test_incomplete_or_duplicate_results_fail_closed(self):
        for data in ('{"total_count":2,"jobs":[{"id":1}]}',
                     '{"total_count":2,"jobs":[{"id":1},{"id":1}]}'):
            with self.subTest(data=data), patch.object(audit, "gh_output",
                                                      return_value=self.response(json.loads(data))):
                with self.assertRaisesRegex(ValueError, "Inventario incompleto o duplicado"):
                    audit.collection("jobs", "jobs", count_key="total_count")

    def test_empty_page_is_valid_and_missing_response_is_not(self):
        with patch.object(audit, "gh_output", return_value=self.response([])):
            self.assertEqual(audit.collection("comments"), [])
        with patch.object(audit, "gh_output", return_value=""):
            with self.assertRaisesRegex(ValueError, "Respuesta sin cabeceras"):
                audit.collection("comments")

    def test_descending_history_stops_only_after_window_boundary(self):
        pages = [
            self.response([{"id": 1, "date": START}], "activity?after=newer"),
            self.response([{"id": 2, "date": "2026-12-11T04:59:59Z"}], "activity?after=older"),
        ]
        with patch.object(audit, "gh_output", side_effect=pages) as call:
            rows = audit.collection("activity", older_than=lambda row: row["date"] < START)
        self.assertEqual([r["id"] for r in rows], [1, 2])
        self.assertEqual(call.call_count, 2)


class CommentTests(unittest.TestCase):
    def test_both_comment_channels_use_creation_window(self):
        def fixture(path):
            def comment(suffix, created, login="contributor"):
                return {"id": path + suffix, "created_at": created, "updated_at": AT,
                        "user": {"login": login}}
            return [comment("/before", "2026-12-11T04:59:59Z"),
                    comment("/start", START), comment("/end", END),
                    comment("/late", LATE), comment("/bot", AT, "github-actions[bot]")]

        with patch.object(audit, "collection", side_effect=fixture):
            result = audit.comments_in_window(audit.parse(START), audit.parse(END))
        self.assertEqual([c["created_at"] for c in result], [START] * 2)
        self.assertEqual(len({c["id"] for c in result}), 2)


class WindowTests(unittest.TestCase):
    def test_adjacent_windows_count_boundary_once(self):
        start, end, late = map(audit.parse, (START, END, LATE))
        self.assertTrue(audit.inside(START, start, end))
        self.assertFalse(audit.inside(END, start, end))
        self.assertTrue(audit.inside(END, end, late))

    def test_manual_window_requires_both_ordered_bounds(self):
        for since, until in ((START, ""), ("", END), (END, START), (END, END)):
            with self.subTest(since=since, until=until), patch.dict(
                os.environ, {"AUDIT_SINCE": since, "AUDIT_UNTIL": until}
            ):
                with self.assertRaises(ValueError):
                    audit.window()
        with patch.dict(os.environ, {"AUDIT_SINCE": START, "AUDIT_UNTIL": END}):
            self.assertEqual(audit.window(), (audit.parse(START), audit.parse(END)))

    def test_pushes_exclude_upper_boundary(self):
        rows = [{"timestamp": timestamp, "activity_type": "push",
                 "ref": "refs/heads/main", "after": SHA}
                for timestamp in (START, AT, END)]
        with patch.object(audit, "collection", return_value=rows):
            self.assertEqual(audit.pushes(audit.parse(START), audit.parse(END)), rows[:2])


class VerdictTests(unittest.TestCase):
    def setUp(self):
        self.end = audit.parse(END)
        self.job = {"id": 25, "head_sha": SHA, "run_id": 1, "run_attempt": 1, "status": "completed",
                    "conclusion": "success", "started_at": AT, "completed_at": END}

    def verdict(self, runs, shas=None):
        return audit.window_verdict({SHA} if shas is None else shas, runs, [], self.end)

    def test_no_run_or_wrong_sha_stays_unverified(self):
        self.assertEqual(self.verdict([]), audit.UNVERIFIED)
        self.assertEqual(self.verdict([run(head_sha=OTHER)]), audit.UNVERIFIED)

    def test_failed_and_pending_ci_have_different_verdicts(self):
        for result in ("failure", "cancelled", "timed_out"):
            with self.subTest(result=result):
                self.assertEqual(self.verdict([run(conclusion=result)]), audit.FAILED)
        self.assertEqual(self.verdict([run(status="in_progress", conclusion=None)]), audit.PENDING)
        self.assertEqual(self.verdict([run(updated_at=LATE)]), audit.PENDING)

    def test_success_requires_a_successful_job_on_the_first_attempt_before_cutoff(self):
        with patch.object(audit, "collection", return_value=[self.job]) as jobs:
            self.assertEqual(self.verdict([run()]), audit.PASS)
            jobs.assert_called_once_with("repos/example/test/actions/runs/1/attempts/1/jobs",
                                         "jobs", count_key="total_count")
        for change in ({"conclusion": "skipped"}, {"completed_at": LATE}):
            with self.subTest(change=change), patch.object(audit, "collection", return_value=[self.job | change]):
                self.assertEqual(self.verdict([run()]), audit.UNVERIFIED)
        with patch.object(audit, "collection", return_value=[self.job | {"run_id": 2}]):
            with self.assertRaisesRegex(ValueError, "Jobs de otro run o intento"):
                self.verdict([run()])
        failed = self.job | {"id": 26, "conclusion": "failure"}
        with patch.object(audit, "collection", return_value=[self.job, failed]):
            self.assertEqual(self.verdict([run()]), audit.FAILED)

    def test_foreign_or_missing_job_sha_never_confirms_a_run(self):
        for value in (OTHER, None):
            job = self.job | {"id": 26, "head_sha": value}
            with self.subTest(value=value), patch.object(audit, "collection", return_value=[self.job, job]):
                with self.assertRaisesRegex(ValueError, "SHA"):
                    self.verdict([run()])

    def test_job_after_run_update_is_not_evidence_at_cutoff(self):
        with patch.object(audit, "collection", return_value=[self.job]):
            self.assertEqual(self.verdict([run(updated_at=AT)]), audit.UNVERIFIED)

    def test_rerun_does_not_replace_original_result(self):
        with patch.object(audit, "gh", return_value=run(conclusion="failure")) as first:
            self.assertEqual(self.verdict([run(run_attempt=2, updated_at=LATE)]), audit.FAILED)
        first.assert_called_once_with("repos/example/test/actions/runs/1/attempts/1")
        with patch.object(audit, "gh", return_value=run(head_sha=OTHER)):
            with self.assertRaisesRegex(ValueError, "Identidad del primer intento"):
                self.verdict([run(run_attempt=2)])

    def test_green_on_one_sha_does_not_hide_other_shas_or_a_failing_run(self):
        with patch.object(audit, "collection", return_value=[self.job]):
            self.assertEqual(self.verdict([run()], {SHA, OTHER}), audit.UNVERIFIED)
            self.assertEqual(self.verdict([run(), run(id=2, conclusion="failure")]), audit.FAILED)
            self.assertEqual(self.verdict([], set()), audit.IDLE)
            self.assertEqual(self.verdict([run()], set()), audit.OLD_RUNS)



class StemReceiptParserTests(unittest.TestCase):
    def test_parses_only_matching_run_job_and_artifact(self):
        line = (
            "- [m0-verification](https://github.com/acme/paa/actions/runs/101/job/202) "
            "· [ZIP](https://github.com/acme/paa/actions/runs/101/artifacts/303) "
            "· SHA-256 " + chr(96) + "a" * 64 + chr(96)
        )
        parsed = audit.parse_stem_receipt_line(line, "01")
        self.assertEqual(parsed["repository"], "acme/paa")
        self.assertEqual(parsed["run_id"], 101)
        self.assertEqual(parsed["job_id"], 202)
        self.assertEqual(parsed["artifact_id"], 303)
        self.assertEqual(parsed["declared_sha256"], "a" * 64)

    def test_rejects_receipt_links_from_different_runs_or_repositories(self):
        lines = [
            "https://github.com/acme/paa/actions/runs/101/job/202 "
            "https://github.com/acme/paa/actions/runs/102/artifacts/303",
            "https://github.com/acme/paa/actions/runs/101/job/202 "
            "https://github.com/acme/other/actions/runs/101/artifacts/303",
        ]
        for line in lines:
            with self.subTest(line=line):
                self.assertIsNone(audit.parse_stem_receipt_line(line, "03"))

    def test_receipt_metadata_requires_successful_run_job_and_artifact(self):
        record = {"stem_id":"03","label":"bilateral","repository":"acme/paa",
                  "run_id":101,"job_id":202,"artifact_id":303,"declared_sha256":"a"*64}
        run = {"id":101,"status":"completed","conclusion":"success",
               "head_sha":"b"*40,"event":"pull_request","html_url":"https://example/run"}
        jobs = [{"id":202,"run_id":101,"run_attempt":1,"status":"completed",
                 "conclusion":"success","head_sha":"b"*40}]
        artifacts = [{"id":303,"name":"stem03","expired":False}]
        good = audit.assess_stem_receipt(record, run, jobs, artifacts)
        self.assertEqual(good["status"], "VERIFIED_METADATA")
        self.assertEqual(good["event"], "pull_request")
        bad = audit.assess_stem_receipt(
            record, run | {"conclusion":"failure"},
            jobs, [{"id":303,"name":"stem03","expired":True}],
        )
        self.assertEqual(bad["status"], "REVIEW")
        self.assertTrue(any("run not successful" in x for x in bad["errors"]))
        self.assertTrue(any("artifact expired" in x for x in bad["errors"]))



    def test_checkout_and_artifact_digest_mismatches_are_review(self):
        record = {"stem_id":"05","label":"baseline","repository":"acme/paa",
                  "run_id":101,"job_id":202,"artifact_id":303,"declared_sha256":"a"*64}
        run = {"id":101,"status":"completed","conclusion":"success",
               "head_sha":"b"*40,"event":"push","html_url":"https://example/run"}
        jobs = [{"id":202,"run_id":101,"run_attempt":1,"status":"completed",
                 "conclusion":"success","head_sha":"c"*40}]
        artifacts = [{"id":303,"name":"stem05","expired":False,"digest":"sha256:"+"d"*64}]
        result = audit.assess_stem_receipt(record, run, jobs, artifacts)
        self.assertEqual(result["status"], "REVIEW")
        self.assertTrue(any("checkout SHA" in x for x in result["errors"]))
        self.assertTrue(any("SHA-256 differs" in x for x in result["errors"]))


class Stem06ReceiptScopeTests(unittest.TestCase):
    def test_stem_06_is_in_audited_receipt_scope(self):
        self.assertIn("06", audit.STEM_RECEIPT_IDS)

    def test_stem_06_bilateral_run_job_artifact_line_is_parseable(self):
        line = (
            "- [verify 159085897850](https://github.com/c2melendez/desafio-gramatical/"
            "actions/runs/51478703304/job/159085897850) · "
            "[artifact 17725040947](https://github.com/c2melendez/desafio-gramatical/"
            "actions/runs/51478703304/artifacts/17725040947) · SHA-256 "
            "`72bfbff8a3d682b6007dff54a5456fd32664ebff04aa64fc0ee9e345d582d09b`"
        )
        record = audit.parse_stem_receipt_line(line, "06")
        self.assertIsNotNone(record)
        self.assertEqual(record["repository"], "c2melendez/desafio-gramatical")
        self.assertEqual(record["run_id"], 51478703304)
        self.assertEqual(record["job_id"], 159085897850)
        self.assertEqual(record["artifact_id"], 17725040947)
        self.assertEqual(record["declared_sha256"],
                         "72bfbff8a3d682b6007dff54a5456fd32664ebff04aa64fc0ee9e345d582d09b")


class StemSourceHashTests(unittest.TestCase):
    def test_parses_native_source_path_and_blob_sha(self):
        line = "| `qa/certification/continuity-cas.mjs` | `dc2368b9702d9e386dd4bb5dd3d8875d76990644` |"
        parsed = audit.parse_stem_source_line(line, "06")
        self.assertEqual(parsed, {
            "stem_id": "06",
            "path": "qa/certification/continuity-cas.mjs",
            "declared_sha": "dc2368b9702d9e386dd4bb5dd3d8875d76990644",
        })

    def test_matching_checkout_blob_is_verified_and_mismatch_is_review(self):
        record = {"stem_id": "06", "path": "qa/certification/continuity-cas.mjs",
                  "declared_sha": SHA}
        self.assertEqual(
            audit.assess_stem_source(record, {"sha": SHA})["status"],
            "VERIFIED_SOURCE",
        )
        mismatch = audit.assess_stem_source(record, {"sha": OTHER})
        self.assertEqual(mismatch["status"], "REVIEW")
        self.assertIn("declared blob SHA differs", mismatch["errors"][0])

    def test_missing_checkout_blob_or_lookup_error_is_review(self):
        record = {"stem_id": "06", "path": "missing.mjs", "declared_sha": SHA}
        self.assertEqual(audit.assess_stem_source(record)["status"], "REVIEW")
        failed = audit.assess_stem_source(record, error="API unavailable")
        self.assertEqual(failed["status"], "REVIEW")
        self.assertIn("API unavailable", failed["errors"])





class Stem02ReceiptScopeTests(unittest.TestCase):
    def test_stem_02_is_in_audited_receipt_scope(self):
        self.assertIn("02", audit.STEM_RECEIPT_IDS)

    def test_stem_02_receipt_line_is_parseable(self):
        line = (
            "- [verify 159000000002](https://github.com/c2melendez/academia-paa-phuma/"
            "actions/runs/51500000002/job/159000000002) · "
            "[artifact 17730000002](https://github.com/c2melendez/academia-paa-phuma/"
            "actions/runs/51500000002/artifacts/17730000002) · SHA-256 "
            "`bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb`"
        )
        record = audit.parse_stem_receipt_line(line, "02")
        self.assertIsNotNone(record)
        self.assertEqual(record["stem_id"], "02")
        self.assertEqual(record["run_id"], 51500000002)

 
class Stem09ReceiptScopeTests(unittest.TestCase):
    def test_stem_09_is_in_audited_receipt_scope(self):
        self.assertIn("09", audit.STEM_RECEIPT_IDS)

    def test_stem_09_receipt_line_is_parseable(self):
        line = (
            "- [verify 159000000009](https://github.com/c2melendez/academia-paa-phuma/"
            "actions/runs/51500000009/job/159000000009) · "
            "[artifact 17730000009](https://github.com/c2melendez/academia-paa-phuma/"
            "actions/runs/51500000009/artifacts/17730000009) · SHA-256 "
            "`bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb`"
        )
        record = audit.parse_stem_receipt_line(line, "09")
        self.assertIsNotNone(record)
        self.assertEqual(record["stem_id"], "09")
        self.assertEqual(record["run_id"], 51500000009)
        self.assertEqual(record["job_id"], 159000000009)
        self.assertEqual(record["artifact_id"], 17730000009)

    def test_stem_09_source_fingerprint_is_parseable(self):
        line = "| `qa/example.mjs` | `cccccccccccccccccccccccccccccccccccccccc` |"
        record = audit.parse_stem_source_line(line, "09")
        self.assertIsNotNone(record)
        self.assertEqual(record["stem_id"], "09")
        self.assertEqual(record["path"], "qa/example.mjs")




class Stem10ReceiptScopeTests(unittest.TestCase):
    def test_stem_10_is_in_audited_receipt_scope(self):
        self.assertIn("10", audit.STEM_RECEIPT_IDS)

    def test_stem_10_receipt_line_is_parseable(self):
        line = (
            "- [validate 159000000010](https://github.com/c2melendez/academia-paa-phuma/"
            "actions/runs/51500000010/job/159000000010) · "
            "[artifact 17730000010](https://github.com/c2melendez/academia-paa-phuma/"
            "actions/runs/51500000010/artifacts/17730000010) · SHA-256 "
            "`bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb`"
        )
        record = audit.parse_stem_receipt_line(line, "10")
        self.assertIsNotNone(record)
        self.assertEqual(record["stem_id"], "10")
        self.assertEqual(record["run_id"], 51500000010)
        self.assertEqual(record["job_id"], 159000000010)
        self.assertEqual(record["artifact_id"], 17730000010)

    def test_stem_10_source_fingerprint_is_parseable(self):
        line = "| `scripts/qa-module.mjs` | `cccccccccccccccccccccccccccccccccccccccc` |"
        record = audit.parse_stem_source_line(line, "10")
        self.assertIsNotNone(record)
        self.assertEqual(record["stem_id"], "10")
        self.assertEqual(record["path"], "scripts/qa-module.mjs")


class Stem01AuditScopeTests(unittest.TestCase):
    def test_stem01_local_artifact_provenance(self):
        self.check_local_artifact_provenance("01")

    def test_stem02_local_artifact_provenance(self):
        self.check_local_artifact_provenance("02")

    def test_stem02_historical_and_current_producers_do_not_mix(self):
        rows = [dict(repository=audit.REPO, stem_id="02", artifact_id=k,
                     head_sha=h, status="VERIFIED_METADATA") for k, h in ((1, SHA), (2, OTHER))]
        line = "| `oracle.mjs` | `" + SHA + "` |"
        for suffix, expected in [("", None), (" E1=2 |", OTHER), (" E1=1 |", SHA),
                                 (" E1=1 | E1=2 |", None), (" E1=3 |", None)]:
            source = audit.parse_stem_source_line(line + suffix, "02")
            self.assertEqual(audit.source_checkout(source, rows), expected)
        rows[1]["status"] = "REVIEW"
        self.assertIsNone(audit.source_checkout(audit.parse_stem_source_line(line + " E1=2 |", "02"), rows))

    def check_local_artifact_provenance(self, stem_id):
        sha = "a" * 40
        record = dict(stem_id=stem_id, repository=audit.REPO, run_id=1, job_id=2,
                      artifact_id=3, declared_sha256="b" * 64)
        run = dict(id=1, head_sha=sha, status="completed", conclusion="success",
                   repository={"full_name": audit.REPO, "id": 4})
        job = dict(run, id=2, run_id=1, run_attempt=1)
        origin = dict(id=1, head_sha=sha, repository_id=4)
        artifact = dict(id=3, digest="sha256:" + "b" * 64, expired=False, workflow_run=origin)

        def status(r=record, a=artifact):
            return audit.assess_stem_receipt(r, run, [job], [a])["status"]

        self.assertEqual(status(), "VERIFIED_METADATA")
        for change in (dict(head_sha="f"*40), dict(id=9), dict(repository_id=5)):
            with self.subTest(change=change):
                self.assertEqual(status(a=dict(artifact, workflow_run=dict(origin, **change))), "REVIEW")
        self.assertEqual(status(a=dict(artifact, digest=None)), "REVIEW")
        self.assertEqual(status(a=dict(artifact, workflow_run=None)), "REVIEW")
        self.assertEqual(status(dict(record, repository="other/project")), "REVIEW")
        self.assertEqual(status(dict(record, declared_sha256=None)), "REVIEW")

    def test_stem05_planner_requires_real_consumer_links(self):
        from pathlib import Path
        from tempfile import TemporaryDirectory
        with TemporaryDirectory() as name:
            root = Path(name)
            for rel in ("qa/certification/incremental-index.mjs",
                        "tests/stem-adm-mechanisms.test.js", ".github/workflows/deploy.yml",
                        ".github/workflows/stem-audit.yml", "scripts/phuma-pair-baseline.mjs",
                        "qa/certification/criterion-impact.mjs"):
                path = root / rel
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text("STEM-05 incremental")
            path.write_text("if(actual!==row.source_sha256) reject()\nexport function planStem05Review( cache.get(p)===h REVIEW_FULL_NATIVE_SCOPE")
            baseline = root / "scripts/phuma-pair-baseline.mjs"
            calls = ("continuity.stem05=planStem05Review(checkout,[continuity])\nattachCriterionEvidence(continuity.entries,BANK,criterionOptions)\n"
                     "planAgainstReviewedIndex(criterionEntries,criterionBaseline,criterionOptions)")
            def findings():
                return {f["id"] for f in audit.observe_paa_stem05(root)["findings"]}
            baseline.write_text(calls)
            self.assertIn("PLANNER_NO_STEM05_BINDING", findings())
            baseline.write_text("reviewedDossierSources(continuity.entries,continuity.adjudication)\n" + calls)
            self.assertNotIn("PLANNER_NO_STEM05_BINDING", findings())

    def test_stem05_local_artifact_provenance(self):
        sha = "a" * 40
        record = dict(stem_id="05", repository=audit.REPO, run_id=1, job_id=2,
                      artifact_id=3, declared_sha256="b" * 64)
        run = dict(id=1, head_sha=sha, status="completed", conclusion="success",
                   repository={"full_name": audit.REPO, "id": 4})
        job = dict(run, id=2, run_id=1, run_attempt=1)
        origin = dict(id=1, head_sha=sha, repository_id=4)
        artifact = dict(id=3, digest="sha256:" + "b" * 64, expired=False, workflow_run=origin)

        def status(r=record, a=artifact):
            return audit.assess_stem_receipt(r, run, [job], [a])["status"]

        self.assertEqual(status(), "VERIFIED_METADATA")
        for change in (dict(head_sha="f"*40), dict(id=9), dict(repository_id=5)):
            with self.subTest(change=change):
                self.assertEqual(status(a=dict(artifact, workflow_run=dict(origin, **change))), "REVIEW")
        self.assertEqual(status(a=dict(artifact, digest=None)), "REVIEW")
        self.assertEqual(status(a=dict(artifact, workflow_run=None)), "REVIEW")
        self.assertEqual(status(dict(record, repository="other/project")), "REVIEW")
        self.assertEqual(status(dict(record, declared_sha256=None)), "REVIEW")

    def test_stem_01_scope_is_audited_and_limits_are_explicit(self):
        self.assertIn("01", audit.STEM_RECEIPT_IDS)
        notes = audit.stem_audit_scope_notes(["01"])
        self.assertEqual(len(notes), 1)
        self.assertIn("grafo transitivo", notes[0])
        self.assertIn("autoridad del consumidor", notes[0])
        self.assertIn("cambios pertinentes/ajenos", notes[0])
        self.assertIn("no concede PASS, REUSE", notes[0])

    def test_scope_notes_are_deduplicated_and_unknown_ids_omitted(self):
        self.assertEqual(audit.stem_audit_scope_notes(["01", "01", "unknown"]),
                         audit.stem_audit_scope_notes(["01"]))
        self.assertEqual(audit.stem_audit_scope_notes(["unknown"]), [])


class Stem02AuditTests(unittest.TestCase):
    def test_stem_02_scope_denies_product_acceptance(self):
        self.assertIn("02", audit.STEM_RECEIPT_IDS)
        notes = audit.stem_audit_scope_notes(["02"])
        self.assertIn("no concede PASS, REUSE", notes[0])
        self.assertIn("graph_complete=false", notes[0])

    def test_incomplete_graph_and_self_oracle_are_detected(self):
        obs = audit.assess_stem02_observation({
            "graph_complete": False,
            "oracle_roles": [
                {"name": "fractions-r208-oracle.mjs", "role": "INDEPENDENT_FROM_STIMULUS"},
                {"name": "scoring.test.js", "role": "SELF_ORACLE"},
            ],
        })
        ids = {item["id"] for item in obs["findings"]}
        self.assertIn("DEPENDENCY_GRAPH_INCOMPLETE", ids)
        self.assertIn("SELF_ORACLE", ids)
        self.assertEqual(obs["product_acceptance"], "NOT_GRANTED")
        self.assertEqual(obs["evidence_validity"], "REVALIDACION_PENDIENTE")
        self.assertTrue(obs["implementation_observed"])

    def test_independent_reference_is_not_a_self_oracle(self):
        text = "import {evaluarAprobacion} from '../src/scoring/models.js';\nfunction posteriorScore(){}\nfunction reference(){}\n"
        self.assertEqual(audit.classify_scoring_oracle(text), "INDEPENDENT_REFERENCE")
        self.assertEqual(audit.classify_scoring_oracle("import {evaluarAprobacion} from '../src/scoring/models.js';\n"), "SELF_ORACLE")
        obs = audit.assess_stem02_observation({
            "graph_complete": True,
            "oracle_roles": [{"name": "stem-scoring-oracle.test.js", "role": "INDEPENDENT_REFERENCE"}],
        })
        self.assertEqual(obs["findings"], [])
        self.assertEqual(obs["product_acceptance"], "NOT_GRANTED")

    def test_generator_import_is_not_confused_with_a_comment(self):
        self.assertEqual(
            audit.classify_oracle_text("exam.mjs", "// No generator inputs or stored key.\nIndependent oracle\n"),
            "INDEPENDENT_FROM_STIMULUS",
        )
        self.assertEqual(
            audit.classify_oracle_text("bad.mjs", "import {makeItem} from './exam-generator.mjs';\n"),
            "IMPORTS_GENERATOR",
        )

    def test_incomplete_checkout_does_not_invent_a_clean_result(self):
        obs = audit.observe_paa_stem02("/tmp/stem02-absent-paa")
        self.assertEqual(obs["evidence_validity"], "NO_VERIFICADO")
        self.assertIn("CHECKOUT_INCOMPLETE", {item["id"] for item in obs["findings"]})
        self.assertEqual(obs["product_acceptance"], "NOT_GRANTED")


class Stem03AuditTests(unittest.TestCase):
    RECEIPT = (
        "- [stem03-bilateral-identity · ejecución 51444068094, trabajo 158968610860]"
        "(https://github.com/c2melendez/academia-paa-phuma/actions/runs/51444068094/job/158968610860) · "
        "[ZIP 17709891019](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51444068094/artifacts/17709891019) · "
        "SHA-256 `79b1c20dca4d620c0110ef188c378129f652284435e34b3d4ca29c59caa611d0`"
    )

    def _assess(self, **changes):
        record = audit.parse_stem_receipt_line(self.RECEIPT, "03")
        run = {"id": 51444068094, "status": "completed", "conclusion": "success",
               "head_sha": SHA, "html_url": "https://example/run", "event": "pull_request"}
        job = {"id": 158968610860, "run_id": 51444068094, "run_attempt": 1,
               "status": "completed", "conclusion": "success", "head_sha": SHA}
        artifact = {"id": 17709891019, "expired": False, "name": "stem03-bilateral-identity",
                    "digest": "sha256:79b1c20dca4d620c0110ef188c378129f652284435e34b3d4ca29c59caa611d0"}
        run.update(changes.get("run", {}))
        job.update(changes.get("job", {}))
        artifact.update(changes.get("artifact", {}))
        return audit.assess_stem_receipt(record, run, [job], [artifact])

    def test_stem_03_scope_denies_product_acceptance(self):
        self.assertIn("03", audit.STEM_RECEIPT_IDS)
        notes = audit.stem_audit_scope_notes(["03"])
        self.assertEqual(len(notes), 1)
        self.assertIn("no concede PASS, REUSE", notes[0])
        self.assertIn("solapamiento", notes[0])
        self.assertIn("identidad", notes[0])

    def test_missing_identity_and_overlap_controls_are_detected(self):
        obs = audit.assess_stem03_observation({
            "identity_index_present": False, "identity_consumer": False,
            "identity_test": False, "planner_binds_stem03": False,
            "overlap_observer": False,
        })
        ids = {item["id"] for item in obs["findings"]}
        self.assertEqual(ids, {
            "IDENTITY_INDEX_MISSING", "IDENTITY_CONSUMER_MISSING",
            "IDENTITY_TEST_MISSING", "PLANNER_NO_STEM03_BINDING",
            "NO_CI_OVERLAP_OBSERVER",
        })
        self.assertFalse(obs["implementation_observed"])
        self.assertEqual(obs["evidence_validity"], "REVALIDACION_PENDIENTE")
        self.assertEqual(obs["product_acceptance"], "NOT_GRANTED")

    def test_complete_observation_has_no_finding_but_never_accepts(self):
        obs = audit.assess_stem03_observation({
            "identity_index_present": True, "identity_consumer": True,
            "identity_test": True, "planner_binds_stem03": True,
            "overlap_observer": True,
        })
        self.assertEqual(obs["findings"], [])
        self.assertTrue(obs["implementation_observed"])
        self.assertEqual(obs["product_acceptance"], "NOT_GRANTED")

    def test_incomplete_checkout_does_not_invent_a_clean_result(self):
        obs = audit.observe_paa_stem03("/tmp/stem03-absent-paa")
        self.assertEqual(obs["evidence_validity"], "NO_VERIFICADO")
        self.assertIn("CHECKOUT_INCOMPLETE", {item["id"] for item in obs["findings"]})
        self.assertEqual(obs["product_acceptance"], "NOT_GRANTED")

    def test_stem_03_receipt_detects_digest_and_checkout_mismatch(self):
        ok = self._assess()
        self.assertEqual(ok["status"], "VERIFIED_METADATA")
        self.assertEqual(ok["event"], "pull_request")
        self.assertEqual(self._assess(artifact={"digest": "sha256:" + "c" * 64})["status"], "REVIEW")
        self.assertEqual(self._assess(job={"head_sha": OTHER})["status"], "REVIEW")
        self.assertEqual(self._assess(run={"conclusion": "failure"})["status"], "REVIEW")


class Stem04AuditTests(unittest.TestCase):
    def test_stem_04_scope_denies_product_acceptance(self):
        self.assertIn("04", audit.STEM_RECEIPT_IDS)
        notes = audit.stem_audit_scope_notes(["04"])
        self.assertEqual(len(notes), 1)
        self.assertIn("no concede PASS, REUSE", notes[0])
        self.assertIn("planificador 7.11", notes[0])

    def test_missing_m0_controls_are_detected(self):
        obs = audit.assess_paa_stem04_observation({
            "runner": False, "seven_stages": False, "single_syntax_guard": False,
            "ci_invocation": False, "package_entry": False, "native_tests": False,
            "planner_binds_stem04": False, "dependency_graph_complete": False,
        })
        ids = {item["id"] for item in obs["findings"]}
        self.assertEqual(ids, {
            "M0_RUNNER_MISSING", "SEVEN_STAGE_COVERAGE_MISSING",
            "SINGLE_SYNTAX_REUSE_NOT_GUARDED", "NATIVE_RUNNER_NOT_IN_CI",
            "QA_M0_ENTRY_MISSING", "STEM04_NATIVE_TESTS_MISSING",
            "PLANNER_NO_STEM04_BINDING", "DEPENDENCY_GRAPH_INCOMPLETE",
        })
        self.assertFalse(obs["implementation_observed"])
        self.assertEqual(obs["evidence_validity"], "REVALIDACION_PENDIENTE")
        self.assertEqual(obs["product_acceptance"], "NOT_GRANTED")

    def test_complete_observation_has_no_finding_but_never_accepts(self):
        obs = audit.assess_paa_stem04_observation({
            "runner": True, "seven_stages": True, "single_syntax_guard": True,
            "ci_invocation": True, "package_entry": True, "native_tests": True,
            "planner_binds_stem04": True, "dependency_graph_complete": True,
        })
        self.assertEqual(obs["findings"], [])
        self.assertTrue(obs["implementation_observed"])
        self.assertEqual(obs["product_acceptance"], "NOT_GRANTED")

    def test_incomplete_checkout_does_not_invent_a_clean_result(self):
        obs = audit.observe_paa_stem04("/tmp/stem04-absent-paa")
        self.assertIsNone(obs["implementation_observed"])
        self.assertEqual(obs["evidence_validity"], "NO_VERIFICADO")
        self.assertIn("CHECKOUT_INCOMPLETE", {item["id"] for item in obs["findings"]})
        self.assertEqual(obs["product_acceptance"], "NOT_GRANTED")


class Stem10ObservationTests(unittest.TestCase):
    def test_stem10_observation_has_no_finding_but_never_accepts(self):
        obs = audit.assess_paa_stem10_observation({
            "cell_scope": True, "native_tests": True, "ci_invocation": True,
            "no_pass_guard": True, "planner_binds_stem10": True,
        })
        self.assertEqual(obs["mechanism"], "STEM-10")
        self.assertEqual(obs["findings"], [])
        self.assertTrue(obs["implementation_observed"])
        self.assertEqual(obs["evidence_validity"], "REVALIDACION_PENDIENTE")
        self.assertEqual(obs["product_acceptance"], "NOT_GRANTED")

    def test_stem10_detects_missing_controls_and_planner_binding(self):
        obs = audit.assess_paa_stem10_observation({
            "cell_scope": False, "native_tests": False, "ci_invocation": False,
            "no_pass_guard": False, "planner_binds_stem10": False,
        })
        ids = {item["id"] for item in obs["findings"]}
        self.assertEqual(ids, {
            "STEM10_SELECTOR_MISSING", "STEM10_NATIVE_TESTS_MISSING",
            "STEM10_RUNNER_NOT_IN_CI", "STEM10_PASS_GUARD_MISSING",
            "PLANNER_NO_STEM10_BINDING",
        })
        self.assertFalse(obs["implementation_observed"])
        self.assertEqual(obs["product_acceptance"], "NOT_GRANTED")

    def test_stem10_incomplete_checkout_is_unknown_not_clean(self):
        obs = audit.observe_paa_stem10("/tmp/stem10-absent-paa")
        self.assertIsNone(obs["implementation_observed"])
        self.assertEqual(obs["evidence_validity"], "NO_VERIFICADO")
        self.assertIn("CHECKOUT_INCOMPLETE", {item["id"] for item in obs["findings"]})
        self.assertEqual(obs["product_acceptance"], "NOT_GRANTED")


class Stem11ObservationTests(unittest.TestCase):
    def test_stem11_observation_and_scope(self):
        self.assertIn("11", audit.STEM_RECEIPT_IDS)
        self.assertIn("No concede PASS", audit.stem_audit_scope_notes(["11"])[0])
        obs=audit.assess_stem11_observation({"batching":True,"indexing":True,"continuity":True,
             "cas":True,"planner":True,"tests":True,"no_pass_guard":True,
             "dependency_graph_complete":False})
        self.assertTrue(obs["implementation_observed"])
        self.assertEqual(obs["product_acceptance"],"NOT_GRANTED")
        self.assertIn("DEPENDENCY_GRAPH_INCOMPLETE",{x["id"] for x in obs["findings"]})

    def test_stem11_detects_missing_batch_and_cursor_cas_tests(self):
        obs=audit.assess_stem11_observation({"batching":False,"indexing":True,"continuity":True,
             "cas":False,"planner":True,"tests":False,"no_pass_guard":True})
        ids={x["id"] for x in obs["findings"]}
        self.assertTrue({"BATCH_PLANNER_MISSING","CAS_WRITER_GUARD_MISSING",
                         "STEM11_NATIVE_TESTS_MISSING"}.issubset(ids))
        self.assertFalse(obs["implementation_observed"])

    def test_stem11_incomplete_checkout_is_unknown_not_clean(self):
        obs=audit.observe_paa_stem11("/tmp/stem11-absent-paa")
        self.assertIsNone(obs["implementation_observed"])
        self.assertEqual(obs["evidence_validity"],"NO_VERIFICADO")
        self.assertIn("CHECKOUT_INCOMPLETE",{x["id"] for x in obs["findings"]})

    def test_stem11_detects_missing_ci_invocation(self):
        obs=audit.assess_stem11_observation({"batching":True,"indexing":True,"continuity":True,
             "cas":True,"planner":True,"tests":True,"no_pass_guard":True,
             "ci_invocation":False})
        ids={x["id"] for x in obs["findings"]}
        self.assertIn("STEM11_RUNNER_NOT_IN_CI", ids)

    def test_receipt_assessor_uses_actual_run_attempt(self):
        record={"run_id":10,"job_id":20,"artifact_id":30}
        run={"id":10,"run_attempt":2,"status":"completed","conclusion":"success","head_sha":SHA}
        job={"id":20,"run_id":10,"run_attempt":2,"status":"completed","conclusion":"success","head_sha":SHA}
        artifact={"id":30,"expired":False,"name":"stem11","digest":None}
        self.assertEqual(audit.assess_stem_receipt(record,run,[job],[artifact])["status"],"VERIFIED_METADATA")
        self.assertEqual(audit.assess_stem_receipt(record,run,[{**job,"run_attempt":1}],[artifact])["status"],"REVIEW")


class Stem12ObservationTests(unittest.TestCase):
    def test_stem12_observation_and_scope(self):
        self.assertIn("12", audit.STEM_RECEIPT_IDS)
        self.assertIn("No concede PASS", audit.stem_audit_scope_notes(["12"])[0])
        obs=audit.assess_stem12_observation({"cohort_isolation":True,"output_lock":True,
             "bounded_workers":True,"fail_closed_aggregation":True,"receipt_binding":True,
             "native_tests":True,"ci_invocation":True,"no_pass_guard":True,
             "dependency_graph_complete":False})
        self.assertTrue(obs["implementation_observed"])
        self.assertEqual(obs["evidence_validity"],"REVALIDACION_PENDIENTE")
        self.assertEqual(obs["product_acceptance"],"NOT_GRANTED")
        self.assertIn("DEPENDENCY_GRAPH_INCOMPLETE",{x["id"] for x in obs["findings"]})

    def test_stem12_detects_missing_controls(self):
        obs=audit.assess_stem12_observation({"cohort_isolation":False,"output_lock":False,
             "bounded_workers":True,"fail_closed_aggregation":False,"receipt_binding":False,
             "native_tests":False,"ci_invocation":True,"no_pass_guard":True})
        ids={x["id"] for x in obs["findings"]}
        self.assertTrue({"COHORT_ISOLATION_MISSING","OUTPUT_LOCK_MISSING",
                         "FAIL_CLOSED_AGGREGATOR_MISSING","RECEIPT_BINDING_MISSING",
                         "STEM12_NATIVE_TESTS_MISSING"}.issubset(ids))
        self.assertFalse(obs["implementation_observed"])

    def test_stem12_incomplete_checkout_is_unknown_not_clean(self):
        obs=audit.observe_paa_stem12("/tmp/stem12-absent-paa")
        self.assertIsNone(obs["implementation_observed"])
        self.assertEqual(obs["evidence_validity"],"NO_VERIFICADO")
        self.assertIn("CHECKOUT_INCOMPLETE",{x["id"] for x in obs["findings"]})

    def test_stem12_detects_missing_ci_invocation_and_pass_guard(self):
        obs=audit.assess_stem12_observation({"cohort_isolation":True,"output_lock":True,
             "bounded_workers":True,"fail_closed_aggregation":True,"receipt_binding":True,
             "native_tests":True,"ci_invocation":False,"no_pass_guard":False})
        ids={x["id"] for x in obs["findings"]}
        self.assertIn("STEM12_RUNNER_NOT_IN_CI", ids)
        self.assertIn("BROWSER_PASS_GUARD_MISSING", ids)


class Stem13ObservationTests(unittest.TestCase):
    def test_stem13_observation_and_scope(self):
        self.assertIn("13", audit.STEM_RECEIPT_IDS)
        self.assertIn("No concede PASS", audit.stem_audit_scope_notes(["13"])[0])
        obs=audit.assess_stem13_observation({"scope_selector":True,
             "same_decision_tests_and_receipts":True,"lineage_identity":True,
             "trusted_publication":True,"artifact_consumer_binding":True,
             "native_tests":True,"ci_invocation":True,"no_pass_guard":True,
             "branch_name_gate":False,"dependency_graph_complete":False})
        self.assertTrue(obs["implementation_observed"])
        self.assertEqual(obs["evidence_validity"],"REVALIDACION_PENDIENTE")
        self.assertEqual(obs["product_acceptance"],"NOT_GRANTED")
        self.assertIn("DEPENDENCY_GRAPH_INCOMPLETE",{x["id"] for x in obs["findings"]})

    def test_stem13_detects_missing_controls(self):
        obs=audit.assess_stem13_observation({"scope_selector":False,
             "same_decision_tests_and_receipts":False,"lineage_identity":False,
             "trusted_publication":False,"artifact_consumer_binding":False,
             "native_tests":False,"ci_invocation":False,"no_pass_guard":False})
        ids={x["id"] for x in obs["findings"]}
        self.assertTrue({"SCOPE_SELECTOR_MISSING","CELL_SCOPE_DECISION_DRIFT",
                         "LINEAGE_BINDING_MISSING","TRUSTED_PUBLICATION_GUARD_MISSING",
                         "ARTIFACT_CONSUMER_BINDING_MISSING","STEM13_NATIVE_TESTS_MISSING",
                         "STEM13_RUNNER_NOT_IN_CI","STEM13_PASS_GUARD_MISSING"}.issubset(ids))
        self.assertFalse(obs["implementation_observed"])

    def test_stem13_incomplete_checkout_is_unknown_not_clean(self):
        obs=audit.observe_paa_stem13("/tmp/stem13-absent-paa")
        self.assertIsNone(obs["implementation_observed"])
        self.assertEqual(obs["evidence_validity"],"NO_VERIFICADO")
        self.assertIn("CHECKOUT_INCOMPLETE",{x["id"] for x in obs["findings"]})

    def test_stem13_detects_branch_name_gate(self):
        obs=audit.assess_stem13_observation({"scope_selector":True,
             "same_decision_tests_and_receipts":True,"lineage_identity":True,
             "trusted_publication":True,"artifact_consumer_binding":True,
             "native_tests":True,"ci_invocation":True,"no_pass_guard":True,
             "branch_name_gate":True,"branch_gate_files":["legacy.yml"]})
        self.assertIn("BRANCH_NAME_GATE",{x["id"] for x in obs["findings"]})


class Stem14ObservationTests(unittest.TestCase):
    def test_stem14_observation_and_scope(self):
        self.assertIn("14", audit.STEM_RECEIPT_IDS)
        obs=audit.assess_stem14_observation({"profile_contract":True,"uni_review":True,
             "validated_profile_consumption":True,"native_tests":True,
             "trusted_publication":True,"ci_invocation":True,"branch_name_gate":False})
        self.assertTrue(obs["implementation_observed"])
        self.assertEqual(obs["evidence_validity"],"REVALIDACION_PENDIENTE")
        self.assertEqual(obs["product_acceptance"],"NOT_GRANTED")
        self.assertEqual(obs["findings"],[])

    def test_stem14_detects_missing_controls(self):
        obs=audit.assess_stem14_observation({"profile_contract":False,"uni_review":False,
             "validated_profile_consumption":False,"native_tests":False,
             "trusted_publication":False,"ci_invocation":False})
        ids={x["id"] for x in obs["findings"]}
        self.assertTrue({"PROFILE_CONTRACT_MISSING","UNI_REVIEW_MISSING",
                         "VALIDATED_PROFILE_CONSUMPTION_MISSING","STEM14_NATIVE_TESTS_MISSING",
                         "TRUSTED_PUBLICATION_GUARD_MISSING","STEM14_RUNNER_NOT_IN_CI"}.issubset(ids))
        self.assertFalse(obs["implementation_observed"])

    def test_stem14_distinguishes_tracing_from_acceptance(self):
        from pathlib import Path
        files = {
            "cell-current-parity.mjs": "tracePlayProfiles(route,read) NATURALES-01 MAT-ARIT-01 "
                "contract_sha256 plan_sha256 dispatcher_sha256 validator revision drift "
                "r.uni[0].status,'PASS_STRUCTURAL' r.uni[0].profiles,count status:'REVIEW'",
            "phuma-pair-baseline.mjs": "continuity.uni_profile_observation "
                "tracePlayProfiles(routeReceipt,readPlay) PLAY_UNI_PROFILE_RECEIPT_MISSING "
                "OBSERVATION_ONLY_NO_PASS_NO_REUSE",
            "deploy.yml": "adm-cell-current-route.mjs ADM_PLAY_PROFILE_REPORT npm run qa:m0 "
                "node scripts/phuma-pair-baseline.mjs",
            "pages-docente.yml": "workflow_run conclusion == 'success' event == 'push' "
                "head_branch == 'main' head_repository.full_name == github.repository",
            "stem-adm-mechanisms.test.js": "tracePlayProfiles(route,readPlay) validator revision drift "
                "stale profile route dispatch drift foreign Play revision",
            "stem-audit.yml": "test_stem_audit",
        }
        with patch.object(Path, "is_file", return_value=True), patch.object(
                Path, "read_text", lambda p, **kw: files.get(p.name, "")), patch.object(audit, "stem14_bound", return_value=True):
            obs = audit.observe_paa_stem14("/fixture")
            self.assertTrue(obs["implementation_observed"])
            self.assertEqual(obs["product_acceptance"], "NOT_GRANTED")
            files["phuma-pair-baseline.mjs"] = "cell_scope"
            self.assertIn("VALIDATED_PROFILE_CONSUMPTION_MISSING", {
                f["id"] for f in audit.observe_paa_stem14("/fixture")["findings"]})

    def test_stem14_reviewed_sources(self):
        from pathlib import Path
        from unittest.mock import patch
        root = Path(__file__).resolve().parents[2]
        record = {"repository": audit.REPO, "new_pass": 0,
                  "source_blobs": dict.fromkeys(audit.STEM14_INPUTS, "a" * 40)}
        with patch.object(Path, "read_text", return_value=json.dumps({"stem14_profiles": record})), \
                patch.object(audit, "stem09_blob", return_value="a" * 40) as blob:
            self.assertTrue(audit.stem14_bound(root))
            blob.return_value = "0" * 40
            self.assertFalse(audit.stem14_bound(root))

    def test_stem14_incomplete_checkout_is_unknown_not_clean(self):
        obs=audit.observe_paa_stem14("/tmp/stem14-absent-paa")
        self.assertIsNone(obs["implementation_observed"])
        self.assertEqual(obs["evidence_validity"],"NO_VERIFICADO")
        self.assertIn("CHECKOUT_INCOMPLETE",{x["id"] for x in obs["findings"]})

class Stem15ObservationTests(unittest.TestCase):
    def test_ip_receipt(self):
        import tempfile
        from pathlib import Path
        root = Path(__file__).resolve().parents[2]
        with tempfile.TemporaryDirectory() as d:
            self.assertEqual(audit.observe_ip_receipt(Path(d)), "NO_VERIFICADO")
        if not (root / "qa/certification/evidence/ADM-ESPANOL-01-ip-pages-review.json").exists():
            self.skipTest("sparse checkout")
        self.assertEqual(audit.observe_ip_receipt(root), "MATCHED")
        with patch.object(audit, "stem09_blob", return_value="stale"):
            self.assertEqual(audit.observe_ip_receipt(root), "REVIEW")

    def test_stem15_observation_and_scope(self):
        self.assertIn("15", audit.STEM_RECEIPT_IDS)
        obs=audit.assess_stem15_observation({"pace_measurement":True,"sac_signals":True,
             "productivity_view":True,"native_tests":True,
             "ci_invocation":True,"no_pass_guard":True})
        self.assertTrue(obs["implementation_observed"])
        self.assertEqual(obs["evidence_validity"],"REVALIDACION_PENDIENTE")
        self.assertEqual(obs["product_acceptance"],"NOT_GRANTED")
        self.assertEqual(obs["findings"],[])

    def test_stem15_detects_missing_controls(self):
        obs=audit.assess_stem15_observation({"pace_measurement":False,"sac_signals":False,
             "productivity_view":False,"native_tests":False,
             "ci_invocation":False,"no_pass_guard":False})
        ids={x["id"] for x in obs["findings"]}
        self.assertTrue({"PACE_MEASUREMENT_MISSING","SAC_SIGNALS_MISSING",
                         "PRODUCTIVITY_VIEW_MISSING","STEM15_NATIVE_TESTS_MISSING",
                         "STEM15_RUNNER_NOT_IN_CI","STEM15_PASS_GUARD_MISSING"}.issubset(ids))
        self.assertFalse(obs["implementation_observed"])

    def test_stem15_checks_native_consumer_and_denies_unwired_metrics(self):
        from pathlib import Path
        inputs = {
            "qa/certification/macro-coverage.mjs": "net_pass_per_active_hour prior_positive_median MEASURE_AND_CONTINUE "
                "intervention_required:status==='INTERVENTION_REQUIRED' net_semantic_pass "
                "eligible_to_admitted integrated: published: eligible_to_published "
                "PRODUCTIVITY_OBSERVATION_ONLY_NO_PASS candidates_included_in_pass:false "
                "ci_green_included_in_pass:false new_pass:0",
            "tests/phuma-pair-certification.test.js": "productivityReview( assert.equal(report.intervention_required,true) Invalid productivity",
            "tests/stem-adm-mechanisms.test.js": "assert.equal(intervention.status,'INTERVENTION_REQUIRED')",
            ".github/workflows/deploy.yml": "node scripts/phuma-pair-baseline.mjs",
        }
        with patch.object(Path, "is_file", return_value=True), patch.object(
                Path, "read_text", lambda p, **kw: inputs.get(str(p), "")), patch.object(audit, "stem15_bound", return_value=True) as bound:
            missing = audit.observe_paa_stem15(".")
            self.assertFalse(missing["implementation_observed"])
            inputs["scripts/phuma-pair-baseline.mjs"] = inputs.get("scripts/phuma-pair-baseline.mjs", "") + (
                " stem15=paceSelection( productivityReview(input.productivity_observations) cellPaceAction(")
            observed = audit.observe_paa_stem15(".")
            self.assertTrue(observed["implementation_observed"])
            self.assertEqual(observed["evidence_validity"], "REVALIDACION_PENDIENTE")
            self.assertEqual(observed["product_acceptance"], "NOT_GRANTED")

            for path in ("tests/phuma-pair-certification.test.js", "tests/stem-adm-mechanisms.test.js"):
                with self.subTest(path=path), patch.dict(inputs, {path: "productivityReview( Invalid productivity"}):
                    broken = audit.observe_paa_stem15(".")
                    self.assertFalse(broken["implementation_observed"])
                    self.assertIn("STEM15_NATIVE_TESTS_MISSING", {x["id"] for x in broken["findings"]})
            bound.return_value = False
            self.assertFalse(audit.observe_paa_stem15(".")["implementation_observed"])

    def test_stem15_incomplete_checkout_is_unknown_not_clean(self):
        obs=audit.observe_paa_stem15("/tmp/stem15-absent-paa")
        self.assertIsNone(obs["implementation_observed"])
        self.assertEqual(obs["evidence_validity"],"NO_VERIFICADO")
        self.assertIn("CHECKOUT_INCOMPLETE",{x["id"] for x in obs["findings"]})

    def test_stem15_no_pass_guard_inspects_real_content(self):
        obs=audit.assess_stem15_observation({"pace_measurement":True,"sac_signals":True,
             "productivity_view":True,"native_tests":True,
             "ci_invocation":True,"no_pass_guard":False})
        self.assertIn("STEM15_PASS_GUARD_MISSING",{x["id"] for x in obs["findings"]})

class Stem05SourceBindingTests(unittest.TestCase):
    def report(self, suffix, second_sha=OTHER, invalid=False):
        import base64
        def receipt(n):
            root = f"https://github.com/{audit.REPO}/actions/runs/{n}"
            return f"[job]({root}/job/{n+10}) [zip]({root}/artifacts/{n+20}) SHA-256 " + "d"*64

        ficha = "\n".join([receipt(1), receipt(2), f"| `plan.mjs` | `{SHA}` |{suffix}"])
        lookups = []

        def api(path):
            if "/contents/qa/stem/" in path:
                return dict(encoding="base64", content=base64.b64encode(ficha.encode()).decode())
            if "/contents/" in path:
                lookups.append(path.split("?ref=")[1])
                return {"sha": SHA}
            n = int(path.split("/runs/")[1].split("/")[0])
            sha = SHA if n == 1 else second_sha
            return dict(id=n, status="completed", conclusion="success", head_sha=sha,
                        repository=dict(full_name=audit.REPO, id=5), run_attempt=1)

        def collect(path, *args, **kwargs):
            run = api(path)
            n = run["id"]
            if path.endswith("/jobs"):
                return [dict(run, id=n+10, run_id=n)]
            return [dict(id=n+20, expired=invalid and n == 2, digest="sha256:"+"d"*64,
                         workflow_run=dict(id=n, repository_id=5, head_sha=run["head_sha"]))]

        with patch.object(audit, "STEM_RECEIPT_IDS", ("05",)), patch.object(
                audit, "gh", api), patch.object(audit, "collection", collect):
            report = "\n".join(audit.audit_stem_receipts())
        return lookups, report

    def test_explicit_binding_beats_order(self):
        self.assertEqual(self.report(" E1=22 |")[0], [OTHER])

    def test_unresolved_binding_never_falls_back(self):
        for suffix, invalid in [("", False), (" E1=23 |", False), (" E1=22 |", True),
                                (" E1=? |", False), (" E1=21 | E1=22 |", False)]:
            with self.subTest(suffix=suffix):
                calls, report = self.report(suffix, invalid=invalid)
                self.assertEqual(calls, [])
                self.assertIn("REVIEW", report)

    def test_legacy_shared_checkout(self):
        self.assertEqual(self.report("", second_sha=SHA)[0], [SHA])




class Stem01ConsumerTests(unittest.TestCase):
    def setUp(self):
        self.receipt = dict(audit.STEM01_RECEIPT, stem_id="01", status="VERIFIED_METADATA",
                            event="push", head_branch="main")
        self.tree = dict.fromkeys(audit.STEM01_PATHS, SHA)
        self.sources = [audit.assess_stem_source(
            dict(path=p, stem_id="01", checkout=self.receipt["head_sha"],
                 e1_artifact=self.receipt["artifact_id"], declared_sha=SHA), {"sha": SHA})
            for p in self.tree]

    def check(self, **changes):
        return audit.stem01_delta(audit.STEM01_REPO, [dict(self.receipt, **changes)], self.sources, self.tree)

    def test_scoped_delta(self):
        self.tree["unrelated.md"] = OTHER
        self.assertEqual(self.check(), [])
        for path in audit.STEM01_PATHS:
            self.tree[path] = OTHER
            self.assertEqual(self.check(), [path])
            self.tree[path] = SHA

    def test_reject_wrong_origin(self):
        for key, value in dict(repository="foreign/test", head_sha=OTHER, event="pull_request",
                               job_id=0, head_branch="other", declared_sha256="b"*64).items():
            self.assertTrue(self.check(**{key: value}))

    def test_source_scope(self):
        self.sources.append(self.sources[0])
        self.assertTrue(self.check())
        self.sources.pop()
        self.sources[0]["checkout"] = OTHER
        self.assertTrue(self.check())
        self.sources.pop()
        self.assertTrue(self.check())


class Stem03WorkflowTests(unittest.TestCase):
    def test_paired_steps_fail_closed(self):
        sha = "a" * 40
        runs, jobs = [], {}
        for n, (workflow, event, job, title) in enumerate(audit.STEM03_PAIR, 1):
            runs.append(dict(id=n, event=event, path=f".github/workflows/{workflow}.yml",
                             head_sha=sha, head_branch="main", run_attempt=1))
            jobs[n] = dict(id=n, run_id=n, name=job, run_attempt=1, head_sha=sha,
                           steps=[dict(name=title, number=4, conclusion="success")])

        def fetch(path, *args, **kwargs):
            return [jobs[int(path.split("/")[-4])]]

        def observe():
            return audit.stem03_overlap(runs, sha, fetch)

        self.assertIn("KEEP_DISTINCT_OBLIGATIONS", observe())
        for row, field, value in [(runs[0], "head_sha", "b"*40), (jobs[2], "run_attempt", 2),
                                  (jobs[1]["steps"][0], "conclusion", "skipped"),
                                  (jobs[2], "steps", jobs[2]["steps"]*2)]:
            old = row[field]
            row[field] = value
            self.assertIn("REVIEW", observe())
            row[field] = old



class Native04Tests(unittest.TestCase):
    def test_stem04_requires_producer_and_planner(self):
        planner = "export function observeNativeM0(checkout,read){read('reports/qa-m0.json');return 'REVIEW_FULL_NATIVE_SCOPE'}"
        call = "continuity.stem04=observeNativeM0(checkout)"
        self.assertTrue(audit.stem04_binding(planner, call))
        self.assertFalse(audit.stem04_binding("// STEM-04", call))
        self.assertFalse(audit.stem04_binding(planner, ""))

    def test_stem04_receipts_never_pick_the_first_checkout(self):
        rows = [dict(stem_id="04", repository=audit.REPO, status="VERIFIED_METADATA",
                     artifact_id=n, head_sha=str(n)*40) for n in (1, 2)]
        line = "| `runner` | `" + "a"*40 + "` |"
        for suffix, expected in [("", None), (" E1=2 |", "2"*40), (" E1=3 |", None)]:
            src = audit.parse_stem_source_line(line + suffix, "04")
            self.assertEqual(audit.source_checkout(src, rows), expected)


    def test_native05_consumer(self):
        planner = "export function planStem05Review( cache.get(p)===h REVIEW_FULL_NATIVE_SCOPE"
        call = "continuity.stem05=planStem05Review(checkout,[continuity])"
        self.assertTrue(audit.stem05_binding(planner, call))
        self.assertFalse(audit.stem05_binding("STEM-05", call))
        self.assertFalse(audit.stem05_binding(planner, "incremental"))
        self.assertFalse(audit.stem05_binding(planner.replace("===h", "!==h"), call))

    def test_native04_wrong_producer(self):
        row = dict(stem_id="04", repository=audit.REPO, run_id=1, job_id=2,
                   artifact_id=3, declared_sha256="a"*64)
        run = dict(id=1, repository=dict(id=5, full_name=audit.REPO), head_sha=SHA,
                   head_branch="main", event="push", status="completed", conclusion="success")
        job = dict(id=2, name="validate", run_id=1, run_attempt=1, head_sha=SHA,
                   status="completed", conclusion="success")
        artifact = dict(id=3, name="m0-verification", digest="sha256:"+"a"*64,
                        workflow_run=dict(repository_id=5, id=1, head_sha=SHA))
        check = lambda: audit.assess_stem_receipt(row, run, [job], [artifact])["status"]
        self.assertEqual(check(), "VERIFIED_METADATA")
        for obj, key, value in [(artifact, "name", "other"), (job, "name", "other"),
                                (run, "event", "pull_request"), (artifact, "digest", "sha256:"+"b"*64)]:
            old = obj[key]
            obj[key] = value
            self.assertEqual(check(), "REVIEW")
            obj[key] = old




class Stem06BindingTest(unittest.TestCase):
    def test_native_continuity_requires_exact_binding(self):
        from pathlib import Path
        from tempfile import TemporaryDirectory
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            observe = audit.observe_paa_stem06
            self.assertIsNone(observe(root)["implementation_observed"])
            def put(name, text):
                p = root / name
                p.parent.mkdir(parents=True, exist_ok=True)
                p.write_text(text, encoding="utf-8")
            prefix = "qa/certification/"
            put(prefix + "continuity-cas.mjs", "readSharedAttempt publishCas casClaimWriter claimRdgWriter claimCurrentBatch CAS_REJECTED expectHead")
            put(prefix + "production-batches.mjs", "validAttempt createContinuityAttempt observeContinuity recordMoment claimWriter M1 M2 CONTINUITY_ATTEMPT_ONLY_NO_PASS")
            put(prefix + "incremental-index.mjs", "")
            put(prefix + "current-continuity-cursor.mjs", "currentContinuityCursor assertContinuitySnapshot")
            put("tests/stem-adm-mechanisms.test.js", "STEM-06 CAS:")
            put("tests/adm-current-continuity-cursor.test.js", "STEM-06 DC: native continuity snapshot")
            put(".github/workflows/deploy.yml", "node scripts/phuma-pair-baseline.mjs")
            put(".github/workflows/stem-audit.yml", "continuity-cas.mjs current-continuity-cursor.mjs")
            name = "scripts/phuma-pair-baseline.mjs"
            calls = ["continuity.continuity_attempt=observeContinuity(priorAttempt,{});",
                     "continuity.next=currentContinuityCursor(continuity.production_batches);",
                     "assertContinuitySnapshot(snapshot,observeSnapshot());"]
            put(name, "\n".join(calls))
            self.assertTrue(observe(root)["implementation_observed"])
            for bad in (calls[1:], calls[:2], calls[::-1], [calls[0], "//" + calls[1], calls[2]]):
                put(name, "\n".join(bad))
                self.assertFalse(observe(root)["implementation_observed"])

class Stem07ScopeTests(unittest.TestCase):
    def test_exact_provider_and_planner_scope(self):
        import hashlib
        parity = ("const providerDigest='" + audit.STEM07_PROVIDER + "';\n"
                  "digest('hex')!==providerDigest;matchCellProvider(JSON.parse(bytes),records)")
        lines = ["const cellStudy=recoverCurrentCellStudyCohort({includeBridge:true});",
                 "continuity.play_cell_provider=await observePlayCellProvider(fetch,cellStudy.records);"]
        consumer = "\n".join(lines)
        self.assertTrue(audit.stem07_consumer_matches(parity, consumer))
        for bad in ("//" + consumer, "\n".join(lines[::-1]), consumer.replace("cellStudy.records", "[]")):
            self.assertFalse(audit.stem07_consumer_matches(parity, bad))
        self.assertFalse(audit.stem07_consumer_matches(parity.replace(audit.STEM07_PROVIDER, "0" * 64), consumer))
        raw = b"REVIEW_FULL_NATIVE_SCOPE reuse_authorized:false"
        with patch.object(audit, "STEM07_PLANNER", hashlib.sha256(raw).hexdigest()):
            self.assertTrue(audit.stem07_exclusion(raw))
            self.assertFalse(audit.stem07_exclusion(raw + b" changed"))
        assess = audit.assess_paa_stem07_observation
        observed = assess(dict(planner_binds_stem07=False, reviewed_exclusion=False))
        self.assertIn("PLANNER_NO_STEM07_BINDING", [f["id"] for f in observed["findings"]])
        self.assertEqual("NOT_GRANTED", observed["product_acceptance"])



class Stem08ReceiptScopeTests(unittest.TestCase):
    def test_stem_08_is_in_audited_receipt_scope(self):
        self.assertIn("08", audit.STEM_RECEIPT_IDS)

    def test_stem_08_productivity_artifact_line_is_parseable(self):
        line = (
            "- [verificar 159115338016](https://github.com/c2melendez/desafio-gramatical/"
            "actions/runs/51487541602/job/159115338016) · "
            "[phuma-rdg-incremental-work-queue 17728268099](https://github.com/c2melendez/"
            "desafio-gramatical/actions/runs/51487541602/artifacts/17728268099) · SHA-256 "
            "`ade4eea46fa4114486ec17db15f7cdeaa2237a63e93a633628f7ea97e692e5ba`"
        )
        record = audit.parse_stem_receipt_line(line, "08")
        self.assertIsNotNone(record)
        self.assertEqual(record["stem_id"], "08")
        self.assertEqual(record["run_id"], 51487541602)
        self.assertEqual(record["job_id"], 159115338016)
        self.assertEqual(record["artifact_id"], 17728268099)

    def test_stem_08_cross_run_artifact_is_rejected(self):
        line = (
            "[validate 159115526625](https://github.com/c2melendez/academia-paa-phuma/"
            "actions/runs/51487711829/job/159115526625) "
            "[github-pages 17728871076](https://github.com/c2melendez/academia-paa-phuma/"
            "actions/runs/51489345121/artifacts/17728871076)"
        )
        self.assertIsNone(audit.parse_stem_receipt_line(line, "08"))



class Stem08ConsumerTests(unittest.TestCase):
    def test_only_the_ordered_native_sac_chain_is_observed(self):
        calls = audit.STEM08_CALLS
        self.assertTrue(audit.stem08_binding("\n".join(calls)))
        for bad in (calls[:2], calls[::-1], calls + calls[-1:], ("//" + calls[0], *calls[1:])):
            self.assertFalse(audit.stem08_binding("\n".join(bad)))

    def test_sparse_checkout_does_not_hide_deletion(self):
        from pathlib import Path
        from tempfile import TemporaryDirectory
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / ".git").mkdir()
            with patch.object(audit.subprocess, "check_output", return_value="H scripts/policy_sentinel.py"):
                self.assertIsNone(audit.stem08_sentinel(root))
            with patch.object(audit.subprocess, "check_output", side_effect=["S scripts/policy_sentinel.py", "source"]):
                self.assertEqual("source", audit.stem08_sentinel(root))



class Stem09ConsumptionTests(unittest.TestCase):
    def test_reviewed_producer_and_consumer_are_both_required(self):
        from pathlib import Path
        from tempfile import TemporaryDirectory
        with TemporaryDirectory() as tmp:
            path = Path(tmp, "qa/certification/stem-adm-matrix-2026-12-16.json")
            path.parent.mkdir(parents=True)
            for name in audit.STEM09_SOURCES:
                f = Path(tmp, name)
                f.parent.mkdir(parents=True, exist_ok=True)
                f.write_bytes(b"reviewed")
            pins = {p: audit.stem09_blob(Path(tmp), p) for p in audit.STEM09_SOURCES}
            ref = dict(source_blobs=pins, repository="c2melendez/academia-paa-phuma", new_pass=0, reuse_authorized=False)
            path.write_text(json.dumps({"stem_revalidation_20261227_09": ref}))
            read = lambda: audit.observe_paa_stem09(tmp)
            self.assertTrue(read()["implementation_observed"])
            path.write_text(json.dumps({"stem_revalidation_20261227_09": ref,
                                        "stem_revalidation_20261228_09": dict(ref, new_pass=1)}))
            self.assertIsNone(read()["implementation_observed"])
            path.write_text(json.dumps({"stem_revalidation_20261228_09": ref}))
            self.assertTrue(read()["implementation_observed"])
            for name in pins:
                f = Path(tmp, name)
                f.write_bytes(b"changed")
                self.assertFalse(read()["implementation_observed"], name)
                self.assertEqual(read()["product_acceptance"], "NOT_GRANTED")
                f.write_bytes(b"reviewed")
            del pins[audit.STEM09_SOURCES[1]]
            path.write_text(json.dumps({"stem_revalidation_20261227_09": ref}))
            self.assertIsNone(read()["implementation_observed"])


class Stem10ConsumptionTests(unittest.TestCase):
    def test_reviewed_producer_and_consumer_are_both_required(self):
        from pathlib import Path
        from tempfile import TemporaryDirectory
        with TemporaryDirectory() as tmp:
            path = Path(tmp, "qa/certification/stem-adm-matrix-2026-12-16.json")
            path.parent.mkdir(parents=True)
            for name in audit.STEM10_SOURCES:
                f = Path(tmp, name)
                f.parent.mkdir(parents=True, exist_ok=True)
                f.write_bytes(b"reviewed")
            pins = {p: audit.stem09_blob(Path(tmp), p) for p in audit.STEM10_SOURCES}
            ref = dict(mechanism="STEM-10", publication_authorized=False, source_blobs=pins, repository="c2melendez/academia-paa-phuma", new_pass=0, reuse_authorized=False)
            path.write_text(json.dumps({"stem_revalidation_20261227_10": ref}))
            read = lambda: audit.observe_paa_stem10(tmp)
            self.assertTrue(read()["implementation_observed"])
            for name in pins:
                f = Path(tmp, name)
                f.write_bytes(b"# --plan changed full cellCandidateScope resolveCellCandidateScope STEM-10")
                self.assertFalse(read()["implementation_observed"], name)
                self.assertEqual(read()["product_acceptance"], "NOT_GRANTED")
                f.write_bytes(b"reviewed")
            del pins[audit.STEM10_SOURCES[1]]
            path.write_text(json.dumps({"stem_revalidation_20261227_10": ref}))
            self.assertIsNone(read()["implementation_observed"])


class Stem11Pins(unittest.TestCase):
    def test_missing_or_stale_work_input(self):
        from pathlib import Path
        from tempfile import TemporaryDirectory
        with TemporaryDirectory() as d:
            root = Path(d)
            for p in audit.STEM11_SOURCES:
                (root/p).parent.mkdir(parents=True, exist_ok=True)
                (root/p).write_text("reviewed")
            pins = {p: audit.stem09_blob(root,p) for p in audit.STEM11_SOURCES}
            ref = dict(repository="c2melendez/academia-paa-phuma",mechanism="STEM-11",criteria_revision="7.11",
                       new_pass=0,publication_authorized=False,reuse_authorized=False,source_blobs=pins)
            path = root/"qa/certification/stem-adm-matrix-2026-12-16.json"
            path.write_text(json.dumps({"stem_revalidation_20261227_11":ref}))
            self.assertTrue(audit.stem11_sources(root))
            for name in pins:
                (root/name).write_text("changed")
                self.assertFalse(audit.stem11_sources(root),name)
                (root/name).write_text("reviewed")
            del pins[audit.STEM11_SOURCES[0]]
            path.write_text(json.dumps({"stem_revalidation_20261227_11":ref}))
            self.assertFalse(audit.stem11_sources(root))


class Stem12RecoveryTests(unittest.TestCase):
    def test_serial_equivalence_and_missing_worker(self):
        import hashlib
        def pin(x):
            return [1, 1, hashlib.sha256(json.dumps([x]).encode()).hexdigest()]
        plan = {"one": pin(1), "two": pin(2)}
        serial = [("one", [1]), ("two", [2])]
        result = audit.stem12_reduce(plan, serial)
        self.assertTrue(result["complete"])
        self.assertEqual(result, audit.stem12_reduce(plan, reversed(serial)))
        partial = audit.stem12_reduce(plan, serial[:1])
        self.assertEqual(partial["pending"], ["two"])
        self.assertFalse(partial["complete"])
        for bad in (serial[:1]*2, [("one", [2])], [("two", [])], [("other", [1])]):
            with self.assertRaises(ValueError):
                audit.stem12_reduce(plan, bad)

    def test_refuse_unverified_zip(self):
        import tempfile
        from pathlib import Path
        with tempfile.TemporaryDirectory() as folder:
            ref = dict(archives=[dict(id=7, digest="sha256:"+"a"*64)], partitions={"test": [7]})
            self.assertFalse(audit.stem12_archives(ref, folder)["complete"])
            Path(folder, "7.zip").write_bytes(b"worker failed")
            with self.assertRaisesRegex(ValueError, "wrong Actions ZIP"):
                audit.stem12_archives(ref, folder)


class Stem13RecoveryTests(unittest.TestCase):
    def test_study_order_is_not_identity(self):
        rows = [dict(id=str(i), correct_path=True) for i in range(150)]
        def payload(items):
            return audit.stem13_payload("adm-cell-repaired-study-browser-h", dict(records=items))
        self.assertEqual(payload(rows), payload(rows[::-1]))
        self.assertNotEqual(payload(rows), payload([dict(rows[0], correct_path=False)] + rows[1:]))
        for other in (rows[:-1], rows[1:] + [rows[1]]):
            with self.assertRaises(ValueError):
                payload(other)


    def test_successor_log_requires_exact_lineage_and_every_output(self):
        import tempfile
        from pathlib import Path
        sha, base, head = "a"*40, "b"*40, "c"*40
        lines = ["Syncing repository: " + audit.REPO, "HEAD is now at aaaaaaa Merge " + head + " into " + base,
                 "git log -1 --format=%H", sha, "BASE_SHA: " + base, audit.STEM13_CONTROL]
        with tempfile.TemporaryDirectory() as d:
            def read(values):
                (Path(d) / "job.log").write_text("\n".join(values))
                return audit.stem13_recover({"observed_head":base}, d)
            if audit.STEM13_EXPECTED:
                with self.assertRaises(ValueError):
                    read(lines)
            with patch.object(audit, "STEM13_EXPECTED", {}):
                self.assertEqual(read(lines)["checkout"], sha)
                for changed in (lines[:-1], lines + lines[-1:], ["Syncing repository: fork"] + lines[1:],
                                lines[:3] + [base] + lines[4:], lines[:1] + ["adm/celula-m2-witness-visible-binding"] + lines[2:]):
                    with self.assertRaises(ValueError):
                        read(changed)


class CriticalReadingEvidence(unittest.TestCase):
    def test_lc_and_prior_reading_receipts(self):
        from pathlib import Path
        root = Path(__file__).resolve().parents[2]
        self.assertEqual(audit.observe_lc_m1(root), "MATCHED")
        self.assertEqual(audit.observe_in_e1(root), "MATCHED")
        self.assertEqual(audit.observe_vc_e1(root), "MATCHED")
        read = audit.stem09_bytes
        matrix = "qa/certification/stem-adm-matrix-2026-12-16.json"
        for path in [matrix, *json.loads(read(root, matrix))["lc_m1"]["sources"]]:
            with self.subTest(path=path), patch.object(
                    audit, "stem09_bytes", lambda r, k: read(r, k) + (b"x" if k == path else b"")):
                self.assertEqual(audit.observe_lc_m1(root), "REVIEW")


class ConnectorReceiptTest(unittest.TestCase):
    def test_cn_e1_and_receipt_drift(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        self.assertEqual(subject.observe_cn_e1(root), "MATCHED")
        read = subject.stem09_bytes
        for path in ['qa/certification/evidence/ADM-ESPANOL-03-cn-c09-pages-e1.json', 'qa/certification/cn-c09.mjs', 'tests/adm-cn-c09.test.js', 'qa/certification/public-c09.mjs', 'qa/certification/native-dossier-gate-current.mjs', 'qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json', 'tests/adm-cn.test.js']:
            with self.subTest(path=path), patch.object(subject, "stem09_bytes", lambda r, k: read(r, k) + (b"x" if k == path else b"")):
                self.assertNotEqual(subject.observe_cn_e1(root), "MATCHED")

    def test_cn_dependency_drift(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        read = subject.stem09_bytes
        for check in (subject.observe_cn_m1, subject.observe_ih_m1, subject.observe_ih_e1):
            self.assertEqual(check(root), "MATCHED", check.__name__)
        for path in ['qa/certification/cn-bank.mjs', 'qa/certification/native-admission-segment-current.mjs', 'scripts/audit-teacher-pages.py', 'scripts/publish-cn-pages.mjs', 'scripts/publish-proportions-exam.mjs', 'src/revision-docente.js', 'tests/adm-cn.test.js', 'qa/certification/stem-adm-matrix-2026-12-16.json']:
            with self.subTest(path=path), patch.object(subject, "stem09_bytes", lambda r, p: read(r,p) + (b"x" if str(p)==path else b"")):
                self.assertEqual(subject.observe_cn_m1(root), "REVIEW")


class AverageReceiptTest(unittest.TestCase):
    def test_average_publication_drift(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        read = subject.stem09_bytes
        self.assertEqual(subject.observe_av_e1(root), "MATCHED")
        for path in ['qa/certification/av-c09.mjs', 'qa/certification/evidence/ADM-MATEMATICAS-04-av-c09-pages-e1.json', 'scripts/publish-av-pages.mjs', 'tests/adm-av-c09.test.js', 'qa/certification/stem-adm-matrix-2026-12-16.json']:
            with self.subTest(path=path), patch.object(subject, "stem09_bytes", lambda r, p: read(r,p) + (b"x" if str(p)==path else b"")):
                self.assertEqual(subject.observe_av_e1(root), "REVIEW")

    def test_av_dependency_drift(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        read = subject.stem09_bytes
        for check in (subject.observe_av_m1, subject.observe_bm_m1, subject.observe_bm_e1):
            self.assertEqual(check(root), "MATCHED", check.__name__)
        for path in ['qa/certification/av-bank.mjs', 'qa/certification/native-admission-segment-current.mjs', 'scripts/audit-teacher-pages.py', 'scripts/publish-av-pages.mjs', 'scripts/publish-proportions-exam.mjs', 'src/revision-docente.js', 'tests/adm-av-bank.test.js', 'qa/certification/stem-adm-matrix-2026-12-16.json']:
            with self.subTest(path=path), patch.object(subject, "stem09_bytes", lambda r, p: read(r,p) + (b"x" if str(p)==path else b"")):
                self.assertEqual(subject.observe_av_m1(root), "REVIEW")


if __name__ == "__main__":
    unittest.main()

class CriticalReceiptTest(unittest.TestCase):
    def test_lc_integrity_and_prior(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        for check in (subject.observe_lc_m1, subject.observe_in_e1, subject.observe_vc_e1, subject.observe_lc_e1):
            self.assertEqual(check(root), "MATCHED", check.__name__)
        original = subject.stem09_bytes
        def altered(root, path):
            return b"{}" if str(path).endswith("lc-bank.mjs") or str(path).endswith("lc-review.mjs") else original(root, path)
        with patch.object(subject, "stem09_bytes", altered):
            self.assertEqual(subject.observe_lc_e1(root), "REVIEW")

class GeneticsReceiptTest(unittest.TestCase):
    def test_ge_scope(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        self.assertEqual(subject.observe_ge_m1(root), "MATCHED")
        self.assertEqual(subject.observe_lc_e1(root), "MATCHED")
        original = subject.stem09_bytes
        with patch.object(subject, "stem09_bytes", lambda r, p: b"{}" if str(p).endswith('qa/certification/ge-bank.mjs') else original(r, p)):
            self.assertEqual(subject.observe_ge_m1(root), "REVIEW")

class GeneticsE1Test(unittest.TestCase):
    def test_ge_receipt(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        for check in (subject.observe_ge_m1,subject.observe_ge_e1,subject.observe_lc_e1,subject.observe_in_e1,subject.observe_vc_e1):
            self.assertEqual(check(root), "MATCHED", check.__name__)
        original = subject.stem09_bytes
        with patch.object(subject, "stem09_bytes", lambda r, p: b"{}" if str(p).endswith(('ge-admission.mjs','ge-c09.mjs')) else original(r, p)):
            self.assertEqual(subject.observe_ge_e1(root), "REVIEW")

class IndependenceReceiptTest(unittest.TestCase):
    def test_ih_scope(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        self.assertEqual(subject.observe_ih_m1(root), "MATCHED")
        self.assertEqual(subject.observe_ge_e1(root), "MATCHED")
        original = subject.stem09_bytes
        with patch.object(subject, "stem09_bytes", lambda r, p: b"{}" if str(p).endswith('qa/certification/ih-bank.mjs') else original(r, p)):
            self.assertEqual(subject.observe_ih_m1(root), "REVIEW")

class CorrectionReceiptTest(unittest.TestCase):
    def test_co_scope(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        self.assertEqual(subject.observe_co_m1(root), "MATCHED")
        self.assertEqual(subject.observe_cn_e1(root), "MATCHED")
        original = subject.stem09_bytes
        with patch.object(subject, "stem09_bytes", lambda r, p: b"{}" if str(p).endswith('qa/certification/co-bank.mjs') else original(r, p)):
            self.assertEqual(subject.observe_co_m1(root), "REVIEW")

class CorrectionE1Test(unittest.TestCase):
    def test_co_receipt(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        for check in (subject.observe_co_m1,subject.observe_co_e1,subject.observe_cn_e1,subject.observe_ih_e1,subject.observe_ge_e1,subject.observe_lc_e1,subject.observe_vc_e1):
            self.assertEqual(check(root), "MATCHED", check.__name__)
        original = subject.stem09_bytes
        with patch.object(subject, "stem09_bytes", lambda r, p: b"{}" if str(p).endswith(('co-admission.mjs','co-c09.mjs')) else original(r, p)):
            self.assertEqual(subject.observe_co_e1(root), "REVIEW")

class BiomoleculesReceiptTest(unittest.TestCase):
    def test_bm_scope(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        self.assertEqual(subject.observe_bm_m1(root), "MATCHED")
        self.assertEqual(subject.observe_co_e1(root), "MATCHED")
        original = subject.stem09_bytes
        with patch.object(subject, "stem09_bytes", lambda r, p: b"{}" if str(p).endswith('qa/certification/bm-bank.mjs') else original(r, p)):
            self.assertEqual(subject.observe_bm_m1(root), "REVIEW")

class BiomoleculesE1Test(unittest.TestCase):
    def test_bilateral_receipt(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        self.assertEqual(subject.observe_bm_e1(root), "MATCHED")
        self.assertEqual(subject.observe_bm_m1(root), "MATCHED")
        self.assertEqual(subject.observe_co_e1(root), "MATCHED")
        read = subject.stem09_bytes
        with patch.object(subject, "stem09_bytes", side_effect=lambda r,p: b"changed" if str(p) == "qa/certification/evidence/ADM-NATURALES-01-bm-c09-pages-e1.json" else read(r,p)):
            self.assertNotEqual(subject.observe_bm_e1(root), "MATCHED")

class SparseReceiptReadTest(unittest.TestCase):
    def test_sparse_scope_and_invalidation(self):
        from pathlib import Path
        from tempfile import TemporaryDirectory
        from unittest.mock import patch
        import stem_audit as subject
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            git = root / ".git"
            git.mkdir()
            (git / "HEAD").write_text("a" * 40)
            (git / "index").write_bytes(b"one")
            read = subject.stem09_bytes
            with patch.object(subject.subprocess, "check_output",
                              side_effect=["S item", b"a", "S item", b"b", "H item"]) as run:
                self.assertEqual(read(root, "item"), b"a")
                self.assertEqual(read(root, "item"), b"a")
                self.assertEqual(run.call_count, 2)
                (root / "item").write_bytes(b"modified")
                self.assertEqual(read(root, "item"), b"modified")
                (root / "item").unlink()
                (git / "HEAD").write_text("b" * 40)
                self.assertEqual(read(root, "item"), b"b")
                (git / "index").write_bytes(b"materialized")
                with self.assertRaises(ValueError):
                    read(root, "item")


class Probabilitym1Test(unittest.TestCase):
    def test_receipt_and_source_drift(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        read = subject.stem09_bytes
        self.assertEqual(subject.observe_pb_m1(root), "MATCHED")
        self.assertEqual(subject.observe_av_e1(root), "MATCHED")
        for path in ['qa/certification/native-admission-segment-current.mjs', 'qa/certification/pb-bank.mjs', 'scripts/audit-teacher-pages.py', 'scripts/publish-pb-pages.mjs', 'scripts/publish-proportions-exam.mjs', 'src/revision-docente.js', 'tests/adm-pb-bank.test.js', 'qa/certification/stem-adm-matrix-2026-12-16.json']:
            with self.subTest(path=path), patch.object(subject, "stem09_bytes", lambda r, p: read(r,p) + (b"x" if str(p)==path else b"")):
                self.assertEqual(subject.observe_pb_m1(root), "REVIEW")


class Probabilitye1Test(unittest.TestCase):
    def test_receipt_and_source_drift(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        read = subject.stem09_bytes
        self.assertEqual(subject.observe_pb_e1(root), "MATCHED")
        self.assertEqual(subject.observe_av_e1(root), "MATCHED")
        for path in ['qa/certification/evidence/ADM-MATEMATICAS-04-pb-c09-pages-e1.json', 'qa/certification/pb-c09.mjs', 'scripts/publish-pb-pages.mjs', 'tests/adm-pb-c09.test.js', 'qa/certification/stem-adm-matrix-2026-12-16.json']:
            with self.subTest(path=path), patch.object(subject, "stem09_bytes", lambda r, p: read(r,p) + (b"x" if str(p)==path else b"")):
                self.assertEqual(subject.observe_pb_e1(root), "REVIEW")


class Dispersionm1Test(unittest.TestCase):
    def test_receipt_and_source_drift(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        read = subject.stem09_bytes
        self.assertEqual(subject.observe_dd_m1(root), "MATCHED")
        self.assertEqual(subject.observe_pb_e1(root), "MATCHED")
        for path in ['qa/certification/dd-bank.mjs', 'qa/certification/native-admission-segment-current.mjs', 'scripts/audit-teacher-pages.py', 'scripts/publish-dd-pages.mjs', 'scripts/publish-proportions-exam.mjs', 'src/revision-docente.js', 'tests/adm-dd-bank.test.js', 'qa/certification/stem-adm-matrix-2026-12-16.json']:
            with self.subTest(path=path), patch.object(subject, "stem09_bytes", lambda r, p: read(r,p) + (b"x" if str(p)==path else b"")):
                self.assertEqual(subject.observe_dd_m1(root), "REVIEW")


class DispersionE1Test(unittest.TestCase):
    def test_receipt_and_source_drift(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        read = subject.stem09_bytes
        self.assertEqual(subject.observe_dd_e1(root), "MATCHED")
        self.assertEqual(subject.observe_dd_m1(root), "MATCHED")
        for path in ['qa/certification/dd-bank.mjs', 'qa/certification/dd-c09.mjs', 'qa/certification/evidence/ADM-MATEMATICAS-04-dd-c09-pages-e1.json', 'qa/certification/native-admission-segment-current.mjs', 'scripts/audit-teacher-pages.py', 'scripts/publish-dd-pages.mjs', 'scripts/publish-proportions-exam.mjs', 'src/revision-docente.js', 'tests/adm-dd-bank.test.js', 'tests/adm-dd-c09.test.js', 'qa/certification/stem-adm-matrix-2026-12-16.json']:
            with self.subTest(path=path), patch.object(subject, "stem09_bytes", lambda r, p: read(r,p) + (b"x" if str(p)==path else b"")):
                self.assertEqual(subject.observe_dd_e1(root), "REVIEW")



class TablesE1Test(unittest.TestCase):
    def test_receipt_and_source_drift(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        read = subject.stem09_bytes
        self.assertEqual(subject.observe_tg_e1(root), "MATCHED")
        self.assertEqual(subject.observe_tg_m1(root), "MATCHED")
        for path in ['qa/certification/tg-bank.mjs', 'qa/certification/tg-c09.mjs', 'qa/certification/evidence/ADM-MATEMATICAS-04-tg-c09-pages-e1.json', 'qa/certification/native-admission-segment-current.mjs', 'scripts/audit-teacher-pages.py', 'scripts/publish-tg-pages.mjs', 'scripts/publish-proportions-exam.mjs', 'src/revision-docente.js', 'tests/adm-tg-bank.test.js', 'tests/adm-tg-c09.test.js', 'qa/certification/stem-adm-matrix-2026-12-16.json']:
            with self.subTest(path=path), patch.object(subject, "stem09_bytes", lambda r, p: read(r,p) + (b"x" if str(p)==path else b"")):
                self.assertEqual(subject.observe_tg_e1(root), "REVIEW")


class Tablesm1Test(unittest.TestCase):
    def test_receipt_and_source_drift(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        read = subject.stem09_bytes
        self.assertEqual(subject.observe_tg_m1(root), "MATCHED")
        self.assertEqual(subject.observe_dd_e1(root), "MATCHED")
        for path in ['qa/certification/native-admission-segment-current.mjs', 'qa/certification/tg-bank.mjs', 'scripts/audit-teacher-pages.py', 'scripts/publish-proportions-exam.mjs', 'scripts/publish-tg-pages.mjs', 'src/revision-docente.js', 'tests/adm-tg-bank.test.js', 'qa/certification/stem-adm-matrix-2026-12-16.json']:
            with self.subTest(path=path), patch.object(subject, "stem09_bytes", lambda r, p: read(r,p) + (b"x" if str(p)==path else b"")):
                self.assertEqual(subject.observe_tg_m1(root), "REVIEW")


class PowersM1Test(unittest.TestCase):
    def test_pt_m1(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        self.assertEqual(subject.observe_pt_m1(root), "MATCHED")
        self.assertEqual(subject.observe_tg_e1(root), "MATCHED")
        original = subject.stem09_bytes
        for path in ['qa/certification/native-admission-segment-current.mjs', 'qa/certification/pt-bank.mjs', 'scripts/audit-teacher-pages.py', 'scripts/publish-proportions-exam.mjs', 'scripts/publish-pt-pages.mjs', 'src/revision-docente.js', 'tests/adm-pt-bank.test.js', 'qa/certification/current-continuity-cursor.mjs', 'scripts/phuma-pair-baseline.mjs', 'qa/certification/public-c09.mjs']:
            with patch.object(subject, "stem09_bytes", lambda r, p: b"{}" if str(p)==path else original(r, p)):
                self.assertEqual(subject.observe_pt_m1(root), "REVIEW", path)

class PowersE1Test(unittest.TestCase):
    def test_pt_e1(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        self.assertEqual(subject.observe_pt_e1(root), "MATCHED")
        self.assertEqual(subject.observe_pt_m1(root), "MATCHED")
        original = subject.stem09_bytes
        for path in ['qa/certification/evidence/ADM-MATEMATICAS-01-pt-c09-pages-e1.json', 'qa/certification/pt-c09.mjs', 'scripts/publish-pt-pages.mjs', 'tests/adm-pt-c09.test.js', 'qa/certification/current-continuity-cursor.mjs', 'scripts/phuma-pair-baseline.mjs', 'qa/certification/public-c09.mjs']:
            with patch.object(subject, "stem09_bytes", lambda r, p: b"{}" if str(p)==path else original(r, p)):
                self.assertEqual(subject.observe_pt_e1(root), "REVIEW", path)

class FactorsM1Test(unittest.TestCase):
    def test_mc_m1(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        self.assertEqual(subject.observe_mc_m1(root), "MATCHED")
        self.assertEqual(subject.observe_pt_e1(root), "MATCHED")
        original = subject.stem09_bytes
        for path in ['qa/certification/mc-bank.mjs', 'qa/certification/native-admission-segment-current.mjs', 'scripts/audit-teacher-pages.py', 'scripts/publish-mc-pages.mjs', 'scripts/publish-proportions-exam.mjs', 'src/revision-docente.js', 'tests/adm-mc-bank.test.js', 'qa/certification/current-continuity-cursor.mjs', 'scripts/phuma-pair-baseline.mjs', 'qa/certification/public-c09.mjs']:
            with patch.object(subject, "stem09_bytes", lambda r, p: b"{}" if str(p)==path else original(r, p)):
                self.assertEqual(subject.observe_mc_m1(root), "REVIEW", path)

class FactorsReviewTest(unittest.TestCase):
    def test_mc_publication_review(self):
        from pathlib import Path
        root = Path(__file__).resolve().parents[2]
        self.assertEqual(audit.observe_mc_review(root), "MATCHED")
        self.assertEqual(audit.observe_pt_e1(root), "MATCHED")
        path = "qa/certification/stem-adm-matrix-2026-12-16.json"
        original = audit.stem09_bytes
        for key, value in [("new_pass", 1), ("observed_sha", "0" * 40), ("evidence", {})]:
            matrix = json.loads(original(root, path))
            matrix["mc_review"][key] = value
            with patch.object(audit, "stem09_bytes", lambda r,p: json.dumps(matrix).encode() if str(p)==path else original(r,p)):
                self.assertEqual(audit.observe_mc_review(root), "REVIEW", key)


class Factorse1Test(unittest.TestCase):
    def test_receipt_and_source_drift(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        read = subject.stem09_bytes
        self.assertEqual(subject.observe_mc_e1(root), "MATCHED")
        self.assertEqual(subject.observe_pt_e1(root), "MATCHED")
        for path in ['qa/certification/evidence/ADM-MATEMATICAS-01-mc-c09-pages-e1.json', 'qa/certification/mc-c09.mjs', 'scripts/publish-mc-pages.mjs', 'tests/adm-mc-c09.test.js', 'qa/certification/stem-adm-matrix-2026-12-16.json']:
            with self.subTest(path=path), patch.object(subject, "stem09_bytes", lambda r, p: read(r,p) + (b"x" if str(p)==path else b"")):
                self.assertEqual(subject.observe_mc_e1(root), "REVIEW")


class Organizationm1Test(unittest.TestCase):
    def test_receipt_and_source_drift(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        read = subject.stem09_bytes
        self.assertEqual(subject.observe_ot_m1(root), "MATCHED")
        self.assertEqual(subject.observe_mc_e1(root), "MATCHED")
        for path in ['qa/certification/native-admission-segment-current.mjs', 'qa/certification/ot-bank.mjs', 'scripts/audit-teacher-pages.py', 'scripts/publish-ot-pages.mjs', 'scripts/publish-proportions-exam.mjs', 'src/revision-docente.js', 'tests/adm-ot-bank.test.js', 'qa/certification/stem-adm-matrix-2026-12-16.json']:
            with self.subTest(path=path), patch.object(subject, "stem09_bytes", lambda r, p: read(r,p) + (b"x" if str(p)==path else b"")):
                self.assertEqual(subject.observe_ot_m1(root), "REVIEW")


class Organizatione1Test(unittest.TestCase):
    def test_receipt_and_source_drift(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        read = subject.stem09_bytes
        self.assertEqual(subject.observe_ot_e1(root), "MATCHED")
        self.assertEqual(subject.observe_ot_m1(root), "MATCHED")
        for path in ['qa/certification/current-continuity-cursor.mjs', 'qa/certification/evidence/ADM-ESPANOL-03-ot-c09-pages-e1.json', 'qa/certification/native-admission-segment-current.mjs', 'qa/certification/ot-bank.mjs', 'qa/certification/ot-c09.mjs', 'qa/certification/public-c09.mjs', 'scripts/audit-teacher-pages.py', 'scripts/phuma-pair-baseline.mjs', 'scripts/publish-ot-pages.mjs', 'scripts/publish-proportions-exam.mjs', 'src/revision-docente.js', 'tests/adm-ot-bank.test.js', 'tests/adm-ot-c09.test.js', 'qa/certification/stem-adm-matrix-2026-12-16.json']:
            with self.subTest(path=path), patch.object(subject, "stem09_bytes", lambda r, p: read(r,p) + (b"x" if str(p)==path else b"")):
                self.assertEqual(subject.observe_ot_e1(root), "REVIEW")



class Elisionm1Test(unittest.TestCase):
    def test_receipt_and_source_drift(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        read = subject.stem09_bytes
        self.assertEqual(subject.observe_ea_m1(root), "MATCHED")
        self.assertEqual(subject.observe_ot_e1(root), "MATCHED")
        for path in ['qa/certification/ea-bank.mjs', 'qa/certification/native-admission-segment-current.mjs', 'scripts/audit-teacher-pages.py', 'scripts/publish-ea-pages.mjs', 'scripts/publish-proportions-exam.mjs', 'src/revision-docente.js', 'tests/adm-ea-bank.test.js', 'qa/certification/stem-adm-matrix-2026-12-16.json']:
            with self.subTest(path=path), patch.object(subject, "stem09_bytes", lambda r, p: read(r,p) + (b"x" if str(p)==path else b"")):
                self.assertEqual(subject.observe_ea_m1(root), "REVIEW")


class ElisionE1Test(unittest.TestCase):
    def test_receipt_and_source_drift(self):
        from pathlib import Path
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        read = subject.stem09_bytes
        self.assertEqual(subject.observe_ea_e1(root), "MATCHED")
        self.assertEqual(subject.observe_ea_m1(root), "MATCHED")
        self.assertEqual(subject.observe_ot_e1(root), "MATCHED")
        for path in ['qa/certification/stem-adm-matrix-2026-12-16.json', 'qa/certification/evidence/ADM-ESPANOL-03-ea-c09-pages-e1.json', 'qa/certification/ea-bank.mjs', 'scripts/publish-ea-pages.mjs']:
            with self.subTest(path=path), patch.object(subject, "stem09_bytes", lambda r, p: read(r,p) + (b"x" if str(p)==path else b"")):
                self.assertEqual(subject.observe_ea_e1(root), "REVIEW")

class Generalizationm1Test(unittest.TestCase):
    def test_trace(self):
        from pathlib import Path
        root = Path(__file__).resolve().parents[2]
        self.assertEqual(audit.observe_gi_m1(root), "MATCHED")
        self.assertEqual(audit.observe_ea_e1(root), "MATCHED")
        original = audit.stem09_bytes
        for path in ['qa/certification/gi-bank.mjs', 'qa/certification/native-admission-segment-current.mjs', 'scripts/audit-teacher-pages.py', 'scripts/publish-gi-pages.mjs', 'scripts/publish-proportions-exam.mjs', 'src/revision-docente.js', 'tests/adm-gi-bank.test.js']:
            with patch.object(audit, "stem09_bytes", lambda r,p: b"{}" if str(p)==path else original(r,p)):
                self.assertEqual(audit.observe_gi_m1(root), "REVIEW", path)

class Generalizatione1Test(unittest.TestCase):
    def test_trace(self):
        from pathlib import Path
        root = Path(__file__).resolve().parents[2]
        self.assertEqual(audit.observe_gi_e1(root), "MATCHED")
        self.assertEqual(audit.observe_gi_m1(root), "MATCHED")
        original = audit.stem09_bytes
        for path in ['qa/certification/evidence/ADM-ESPANOL-03-gi-c09-pages-e1.json', 'qa/certification/gi-c09.mjs', 'scripts/publish-gi-pages.mjs', 'tests/adm-gi-c09.test.js']:
            with patch.object(audit, "stem09_bytes", lambda r,p: b"{}" if str(p)==path else original(r,p)):
                self.assertEqual(audit.observe_gi_e1(root), "REVIEW", path)


class Figurativem1Test(unittest.TestCase):
    def test_receipt_and_source_drift(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        read = subject.stem09_bytes
        self.assertEqual(subject.observe_lf_m1(root), "MATCHED")
        self.assertEqual(subject.observe_gi_e1(root), "MATCHED")
        for path in ['qa/certification/lf-bank.mjs', 'qa/certification/native-admission-segment-current.mjs', 'scripts/audit-teacher-pages.py', 'scripts/publish-lf-pages.mjs', 'scripts/publish-proportions-exam.mjs', 'src/revision-docente.js', 'tests/adm-lf-bank.test.js', 'qa/certification/stem-adm-matrix-2026-12-16.json']:
            with self.subTest(path=path), patch.object(subject, "stem09_bytes", lambda r, p: read(r,p) + (b"x" if str(p)==path else b"")):
                self.assertEqual(subject.observe_lf_m1(root), "REVIEW")


class Figurativee1Test(unittest.TestCase):
    def test_receipt_and_source_drift(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        read = subject.stem09_bytes
        self.assertEqual(subject.observe_lf_e1(root), "MATCHED")
        self.assertEqual(subject.observe_lf_m1(root), "MATCHED")
        for path in ['qa/certification/current-continuity-cursor.mjs', 'qa/certification/evidence/ADM-ESPANOL-01-lf-c09-pages-e1.json', 'qa/certification/lf-bank.mjs', 'qa/certification/lf-c09.mjs', 'qa/certification/native-admission-segment-current.mjs', 'qa/certification/public-c09.mjs', 'scripts/audit-teacher-pages.py', 'scripts/phuma-pair-baseline.mjs', 'scripts/publish-lf-pages.mjs', 'scripts/publish-proportions-exam.mjs', 'src/revision-docente.js', 'tests/adm-lf-bank.test.js', 'tests/adm-lf-c09.test.js', 'qa/certification/stem-adm-matrix-2026-12-16.json']:
            with self.subTest(path=path), patch.object(subject, "stem09_bytes", lambda r, p: read(r,p) + (b"x" if str(p)==path else b"")):
                self.assertEqual(subject.observe_lf_e1(root), "REVIEW")



class Comparativem1Test(unittest.TestCase):
    def test_receipt_and_source_drift(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        read = subject.stem09_bytes
        self.assertEqual(subject.observe_cm_m1(root), "MATCHED")
        self.assertEqual(subject.observe_lf_e1(root), "MATCHED")
        for path in ['qa/certification/cm-bank.mjs', 'qa/certification/native-admission-segment-current.mjs', 'scripts/audit-teacher-pages.py', 'scripts/publish-cm-pages.mjs', 'scripts/publish-proportions-exam.mjs', 'src/revision-docente.js', 'tests/adm-cm-bank.test.js', 'qa/certification/stem-adm-matrix-2026-12-16.json']:
            with self.subTest(path=path), patch.object(subject, "stem09_bytes", lambda r, p: read(r,p) + (b"x" if str(p)==path else b"")):
                self.assertEqual(subject.observe_cm_m1(root), "REVIEW")



class Comparativee1Test(unittest.TestCase):
    def test_receipt_and_source_drift(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        read = subject.stem09_bytes
        self.assertEqual(subject.observe_cm_e1(root), "MATCHED")
        self.assertEqual(subject.observe_cm_m1(root), "MATCHED")
        for path in ['qa/certification/cm-bank.mjs', 'qa/certification/cm-c09.mjs', 'qa/certification/current-continuity-cursor.mjs', 'qa/certification/evidence/ADM-ESPANOL-01-cm-c09-pages-e1.json', 'qa/certification/native-admission-segment-current.mjs', 'qa/certification/public-c09.mjs', 'scripts/audit-teacher-pages.py', 'scripts/phuma-pair-baseline.mjs', 'scripts/publish-cm-pages.mjs', 'scripts/publish-proportions-exam.mjs', 'src/revision-docente.js', 'tests/adm-cm-bank.test.js', 'tests/adm-cm-c09.test.js', 'qa/certification/stem-adm-matrix-2026-12-16.json']:
            with self.subTest(path=path), patch.object(subject, "stem09_bytes", lambda r, p: read(r,p) + (b"x" if str(p)==path else b"")):
                self.assertEqual(subject.observe_cm_e1(root), "REVIEW")



class TextAnalysism1Test(unittest.TestCase):
    def test_receipt_and_source_drift(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        read = subject.stem09_bytes
        self.assertEqual(subject.observe_ax_m1(root), "MATCHED")
        self.assertEqual(subject.observe_cm_e1(root), "MATCHED")
        for path in ['qa/certification/ax-bank.mjs', 'qa/certification/native-admission-segment-current.mjs', 'scripts/audit-teacher-pages.py', 'scripts/publish-ax-pages.mjs', 'scripts/publish-proportions-exam.mjs', 'src/revision-docente.js', 'tests/adm-ax-bank.test.js', 'qa/certification/stem-adm-matrix-2026-12-16.json']:
            with self.subTest(path=path), patch.object(subject, "stem09_bytes", lambda r, p: read(r,p) + (b"x" if str(p)==path else b"")):
                self.assertEqual(subject.observe_ax_m1(root), "REVIEW")



class TextAnalysisE1Test(unittest.TestCase):
    def test_receipt_and_source_drift(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        read = subject.stem09_bytes
        self.assertEqual(subject.observe_ax_e1(root), "MATCHED")
        self.assertEqual(subject.observe_cm_e1(root), "MATCHED")
        for path in ['qa/certification/ax-bank.mjs', 'qa/certification/native-admission-segment-current.mjs', 'scripts/audit-teacher-pages.py', 'scripts/publish-ax-pages.mjs', 'scripts/publish-proportions-exam.mjs', 'src/revision-docente.js', 'tests/adm-ax-bank.test.js', 'qa/certification/evidence/ADM-ESPANOL-01-ax-c09-pages-e1.json', 'qa/certification/ax-c09.mjs', 'tests/adm-ax-c09.test.js', 'qa/certification/current-continuity-cursor.mjs', 'qa/certification/public-c09.mjs', 'scripts/phuma-pair-baseline.mjs', 'qa/certification/stem-adm-matrix-2026-12-16.json']:
            with self.subTest(path=path), patch.object(subject, "stem09_bytes", lambda r, p: read(r,p) + (b"x" if str(p)==path else b"")):
                self.assertEqual(subject.observe_ax_e1(root), "REVIEW")


class CategoriesM1Test(unittest.TestCase):
    def test_cg_m1(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        self.assertEqual(subject.observe_cg_m1(root), "MATCHED")
        self.assertEqual(subject.observe_ax_e1(root), "MATCHED")
        original = subject.stem09_bytes
        for path in ['qa/certification/cg-bank.mjs', 'qa/certification/native-admission-segment-current.mjs', 'scripts/audit-teacher-pages.py', 'scripts/publish-cg-pages.mjs', 'scripts/publish-proportions-exam.mjs', 'src/revision-docente.js', 'tests/adm-cg-bank.test.js', 'qa/certification/current-continuity-cursor.mjs', 'scripts/phuma-pair-baseline.mjs', 'qa/certification/public-c09.mjs']:
            with patch.object(subject, "stem09_bytes", lambda r, p: b"{}" if str(p)==path else original(r, p)):
                self.assertEqual(subject.observe_cg_m1(root), "REVIEW", path)

class CategoriesE1Test(unittest.TestCase):
    def test_cg_e1(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        self.assertEqual(subject.observe_cg_e1(root), "MATCHED")
        self.assertEqual(subject.observe_cg_m1(root), "MATCHED")
        original = subject.stem09_bytes
        for path in ['qa/certification/cg-c09.mjs', 'qa/certification/evidence/ADM-ESPANOL-02-cg-c09-pages-e1.json', 'scripts/publish-cg-pages.mjs', 'tests/adm-cg-c09.test.js', 'qa/certification/current-continuity-cursor.mjs', 'scripts/phuma-pair-baseline.mjs', 'qa/certification/public-c09.mjs']:
            with patch.object(subject, "stem09_bytes", lambda r, p: b"{}" if str(p)==path else original(r, p)):
                self.assertEqual(subject.observe_cg_e1(root), "REVIEW", path)

class SynonymsM1Test(unittest.TestCase):
    def test_sy_m1(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        self.assertEqual(subject.observe_sy_m1(root), "MATCHED")
        self.assertEqual(subject.observe_cg_e1(root), "MATCHED")
        original = subject.stem09_bytes
        for path in ['qa/certification/native-admission-segment-current.mjs', 'qa/certification/sy-bank.mjs', 'scripts/audit-teacher-pages.py', 'scripts/publish-proportions-exam.mjs', 'scripts/publish-sy-pages.mjs', 'src/revision-docente.js', 'tests/adm-sy-bank.test.js', 'qa/certification/current-continuity-cursor.mjs', 'scripts/phuma-pair-baseline.mjs', 'qa/certification/public-c09.mjs']:
            with patch.object(subject, "stem09_bytes", lambda r, p: b"{}" if str(p)==path else original(r, p)):
                self.assertEqual(subject.observe_sy_m1(root), "REVIEW", path)

class SynonymsE1Test(unittest.TestCase):
    def test_sy_e1(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        self.assertEqual(subject.observe_sy_e1(root), "MATCHED")
        self.assertEqual(subject.observe_sy_m1(root), "MATCHED")
        original = subject.stem09_bytes
        for path in ['qa/certification/evidence/ADM-ESPANOL-02-sy-c09-pages-e1.json', 'qa/certification/sy-c09.mjs', 'scripts/publish-sy-pages.mjs', 'tests/adm-sy-c09.test.js', 'qa/certification/current-continuity-cursor.mjs', 'scripts/phuma-pair-baseline.mjs', 'qa/certification/public-c09.mjs']:
            with patch.object(subject, "stem09_bytes", lambda r, p: b"{}" if str(p)==path else original(r, p)):
                self.assertEqual(subject.observe_sy_e1(root), "REVIEW", path)

class CohesionM1Test(unittest.TestCase):
    def test_ch_m1(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        self.assertEqual(subject.observe_ch_m1(root), "MATCHED")
        self.assertEqual(subject.observe_sy_e1(root), "MATCHED")
        original = subject.stem09_bytes
        for path in ['qa/certification/ch-bank.mjs', 'qa/certification/native-admission-segment-current.mjs', 'scripts/audit-teacher-pages.py', 'scripts/publish-ch-pages.mjs', 'scripts/publish-proportions-exam.mjs', 'src/revision-docente.js', 'tests/adm-ch-bank.test.js', 'qa/certification/current-continuity-cursor.mjs', 'scripts/phuma-pair-baseline.mjs', 'qa/certification/public-c09.mjs']:
            with patch.object(subject, "stem09_bytes", lambda r, p: b"{}" if str(p)==path else original(r, p)):
                self.assertEqual(subject.observe_ch_m1(root), "REVIEW", path)

class CohesionE1Test(unittest.TestCase):
    def test_ch_e1(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        self.assertEqual(subject.observe_ch_e1(root), "MATCHED")
        self.assertEqual(subject.observe_ch_m1(root), "MATCHED")
        original = subject.stem09_bytes
        for path in ['qa/certification/ch-c09.mjs', 'qa/certification/evidence/ADM-ESPANOL-02-ch-c09-pages-e1.json', 'scripts/publish-ch-pages.mjs', 'tests/adm-ch-c09.test.js', 'qa/certification/current-continuity-cursor.mjs', 'scripts/phuma-pair-baseline.mjs', 'qa/certification/public-c09.mjs']:
            with patch.object(subject, "stem09_bytes", lambda r, p: b"{}" if str(p)==path else original(r, p)):
                self.assertEqual(subject.observe_ch_e1(root), "REVIEW", path)

class MorphosyntaxM1Test(unittest.TestCase):
    def test_mf_m1(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        self.assertEqual(subject.observe_mf_m1(root), "MATCHED")
        self.assertEqual(subject.observe_ch_e1(root), "MATCHED")
        original = subject.stem09_bytes
        for path in ['qa/certification/mf-bank.mjs', 'qa/certification/native-admission-segment-current.mjs', 'scripts/audit-teacher-pages.py', 'scripts/publish-mf-pages.mjs', 'scripts/publish-proportions-exam.mjs', 'src/revision-docente.js', 'tests/adm-mf-bank.test.js', 'qa/certification/current-continuity-cursor.mjs', 'scripts/phuma-pair-baseline.mjs', 'qa/certification/public-c09.mjs']:
            with patch.object(subject, "stem09_bytes", lambda r, p: b"{}" if str(p)==path else original(r, p)):
                self.assertEqual(subject.observe_mf_m1(root), "REVIEW", path)

class MorphosyntaxE1Test(unittest.TestCase):
    def test_mf_e1(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        self.assertEqual(subject.observe_mf_e1(root), "MATCHED")
        self.assertEqual(subject.observe_mf_m1(root), "MATCHED")
        original = subject.stem09_bytes
        for path in ['qa/certification/evidence/ADM-ESPANOL-02-mf-c09-pages-e1.json', 'qa/certification/mf-c09.mjs', 'scripts/publish-mf-pages.mjs', 'tests/adm-mf-c09.test.js', 'qa/certification/current-continuity-cursor.mjs', 'scripts/phuma-pair-baseline.mjs', 'qa/certification/public-c09.mjs']:
            with patch.object(subject, "stem09_bytes", lambda r, p: b"{}" if str(p)==path else original(r, p)):
                self.assertEqual(subject.observe_mf_e1(root), "REVIEW", path)

class HomonymyM1Test(unittest.TestCase):
    def test_hy_pages(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        self.assertEqual(subject.observe_hy_pages(root), "MATCHED")
        self.assertEqual(subject.observe_hp_m1(root), "MATCHED")
        original = subject.stem09_bytes
        for path in ['scripts/publish-hy-pages.mjs', 'qa/certification/hy-bank.mjs', 'qa/certification/native-admission-segment-current.mjs', 'scripts/audit-teacher-pages.py', 'scripts/publish-proportions-exam.mjs', 'src/revision-docente.js', 'tests/adm-hy-bank.test.js', 'qa/certification/current-continuity-cursor.mjs', 'scripts/phuma-pair-baseline.mjs', 'qa/certification/public-c09.mjs', 'qa/certification/stem-adm-matrix-2026-12-16.json']:
            with patch.object(subject, "stem09_bytes", lambda r, p: b"{}" if str(p)==path else original(r, p)):
                self.assertEqual(subject.observe_hy_pages(root), "REVIEW", path)

    def test_hy_e1(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        self.assertEqual(subject.observe_hy_e1(root), "MATCHED")
        self.assertEqual(subject.observe_hp_m1(root), "MATCHED")
        original = subject.stem09_bytes
        for path in ['qa/certification/current-continuity-cursor.mjs', 'qa/certification/evidence/ADM-ESPANOL-02-hy-c09-pages-e1.json', 'qa/certification/hy-bank.mjs', 'qa/certification/hy-c09.mjs', 'qa/certification/native-admission-segment-current.mjs', 'qa/certification/public-c09.mjs', 'scripts/audit-teacher-pages.py', 'scripts/phuma-pair-baseline.mjs', 'scripts/publish-hy-pages.mjs', 'scripts/publish-proportions-exam.mjs', 'src/revision-docente.js', 'tests/adm-hy-bank.test.js', 'tests/adm-hy-c09.test.js']+['qa/certification/hy-bank.mjs', 'qa/certification/native-admission-segment-current.mjs', 'scripts/audit-teacher-pages.py', 'scripts/publish-proportions-exam.mjs', 'src/revision-docente.js', 'tests/adm-hy-bank.test.js', 'qa/certification/current-continuity-cursor.mjs', 'scripts/phuma-pair-baseline.mjs', 'qa/certification/public-c09.mjs', 'qa/certification/stem-adm-matrix-2026-12-16.json']:
            with patch.object(subject, "stem09_bytes", lambda r, p: b"{}" if str(p)==path else original(r, p)):
                self.assertEqual(subject.observe_hy_e1(root), "REVIEW", path)

    def test_ar_e1(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        self.assertEqual(subject.observe_ar_e1(root), "MATCHED")
        self.assertEqual(subject.observe_ar_m1(root), "MATCHED")
        original = subject.stem09_bytes
        for path in ['.github/workflows/pages-docente.yml', 'qa/certification/ar-bank.mjs', 'qa/certification/ar-c09.mjs', 'qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json', 'qa/certification/current-continuity-cursor.mjs', 'qa/certification/evidence/ADM-ESPANOL-02-ar-c09-pages-e1.json', 'qa/certification/native-admission-segment-current.mjs', 'qa/certification/public-c09.mjs', 'scripts/audit-teacher-pages.py', 'scripts/phuma-pair-baseline.mjs', 'scripts/publish-ar-pages.mjs', 'scripts/publish-proportions-exam.mjs', 'src/revision-docente.js', 'tests/adm-ar-bank.test.js', 'tests/adm-ar-c09.test.js']:
            with patch.object(subject, "stem09_bytes", lambda r, p: b"{}" if str(p)==path else original(r, p)):
                self.assertEqual(subject.observe_ar_e1(root), "REVIEW", path)

    def test_ar_m1(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        self.assertEqual(subject.observe_ar_m1(root), "MATCHED")
        self.assertEqual(subject.observe_hy_e1(root), "MATCHED")
        original = subject.stem09_bytes
        for path in ['.github/workflows/pages-docente.yml', 'qa/certification/ar-bank.mjs', 'qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json', 'qa/certification/current-continuity-cursor.mjs', 'qa/certification/native-admission-segment-current.mjs', 'qa/certification/public-c09.mjs', 'scripts/audit-teacher-pages.py', 'scripts/phuma-pair-baseline.mjs', 'scripts/publish-ar-pages.mjs', 'scripts/publish-proportions-exam.mjs', 'src/revision-docente.js', 'tests/adm-ar-bank.test.js', 'qa/certification/stem-adm-matrix-2026-12-16.json']:
            with patch.object(subject, "stem09_bytes", lambda r, p: b"{}" if str(p)==path else original(r, p)):
                self.assertEqual(subject.observe_ar_m1(root), "REVIEW", path)

    def test_hy_m1(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        self.assertEqual(subject.observe_hy_m1(root), "MATCHED")
        self.assertEqual(subject.observe_hp_m1(root), "MATCHED")
        original = subject.stem09_bytes
        for path in ['qa/certification/hy-bank.mjs', 'qa/certification/native-admission-segment-current.mjs', 'scripts/audit-teacher-pages.py', 'scripts/publish-proportions-exam.mjs', 'src/revision-docente.js', 'tests/adm-hy-bank.test.js', 'qa/certification/current-continuity-cursor.mjs', 'scripts/phuma-pair-baseline.mjs', 'qa/certification/public-c09.mjs', 'qa/certification/stem-adm-matrix-2026-12-16.json']:
            with patch.object(subject, "stem09_bytes", lambda r, p: b"{}" if str(p)==path else original(r, p)):
                self.assertEqual(subject.observe_hy_m1(root), "REVIEW", path)

    def test_hp_m1(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        self.assertEqual(subject.observe_hp_m1(root), "MATCHED")
        self.assertEqual(subject.observe_mf_e1(root), "MATCHED")
        original = subject.stem09_bytes
        for path in ['qa/certification/hp-bank.mjs', 'qa/certification/native-admission-segment-current.mjs', 'scripts/audit-teacher-pages.py', 'scripts/publish-hp-pages.mjs', 'scripts/publish-proportions-exam.mjs', 'src/revision-docente.js', 'tests/adm-hp-bank.test.js', 'qa/certification/current-continuity-cursor.mjs', 'scripts/phuma-pair-baseline.mjs', 'qa/certification/public-c09.mjs', 'qa/certification/stem-adm-matrix-2026-12-16.json']:
            with patch.object(subject, "stem09_bytes", lambda r, p: b"{}" if str(p)==path else original(r, p)):
                self.assertEqual(subject.observe_hp_m1(root), "REVIEW", path)

class HomonymyE1Test(unittest.TestCase):
    def test_hp_e1(self):
        from pathlib import Path
        from unittest.mock import patch
        import stem_audit as subject
        root = Path(__file__).resolve().parents[2]
        self.assertEqual(subject.observe_hp_e1(root), "MATCHED")
        self.assertEqual(subject.observe_hp_m1(root), "MATCHED")
        original = subject.stem09_bytes
        for path in ['qa/certification/evidence/ADM-ESPANOL-02-hp-c09-pages-e1.json', 'qa/certification/hp-c09.mjs', 'scripts/publish-hp-pages.mjs', 'tests/adm-hp-c09.test.js', 'qa/certification/current-continuity-cursor.mjs', 'scripts/phuma-pair-baseline.mjs', 'qa/certification/public-c09.mjs', 'qa/certification/stem-adm-matrix-2026-12-16.json']:
            with patch.object(subject, "stem09_bytes", lambda r, p: b"{}" if str(p)==path else original(r, p)):
                self.assertEqual(subject.observe_hp_e1(root), "REVIEW", path)
