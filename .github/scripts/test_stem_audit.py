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
    def test_parses_matching_run_job_artifact_attempt_and_checkout(self):
        checkout = "b" * 40
        line = (
            "- [m0-verification](https://github.com/acme/paa/actions/runs/101/job/202) "
            "· [ZIP](https://github.com/acme/paa/actions/runs/101/artifacts/303) "
            "· SHA-256 " + chr(96) + "a" * 64 + chr(96) +
            " attempt=2 checkout=" + checkout
        )
        parsed = audit.parse_stem_receipt_line(line, "09")
        self.assertEqual(parsed["repository"], "acme/paa")
        self.assertEqual(parsed["run_id"], 101)
        self.assertEqual(parsed["job_id"], 202)
        self.assertEqual(parsed["artifact_id"], 303)
        self.assertEqual(parsed["declared_sha256"], "a" * 64)
        self.assertEqual(parsed["run_attempt"], 2)
        self.assertEqual(parsed["checkout_sha"], checkout)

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
                  "run_id":101,"run_attempt":1,"job_id":202,"artifact_id":303,
                  "declared_sha256":"a"*64}
        run = {"id":101,"run_attempt":1,"status":"completed","conclusion":"success",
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

    def test_explicit_second_attempt_is_accepted_when_run_job_and_artifact_match(self):
        checkout = "c" * 40
        record = {"stem_id":"12","label":"M4 browser","repository":"acme/play",
                  "run_id":501,"run_attempt":2,"checkout_sha":checkout,"job_id":502,
                  "artifact_id":503,"declared_sha256":"d"*64}
        run = {"id":501,"run_attempt":2,"status":"completed","conclusion":"success",
               "head_sha":checkout,"event":"push","html_url":"https://example/run"}
        jobs = [{"id":502,"run_id":501,"run_attempt":2,"status":"completed",
                 "conclusion":"success","head_sha":checkout,"name":"M4_real_browser"}]
        artifacts = [{"id":503,"name":"m4-browser","expired":False,
                      "digest":"sha256:"+"d"*64,
                      "workflow_run":{"id":501,"head_sha":checkout}}]
        result = audit.assess_stem_receipt(record, run, jobs, artifacts)
        self.assertEqual(result["status"], "VERIFIED_METADATA")
        self.assertEqual(result["run_attempt"], 2)
        self.assertEqual(result["head_sha"], checkout)

    def test_attempt_checkout_and_artifact_digest_mismatches_are_review(self):
        checkout = "b" * 40
        record = {"stem_id":"15","label":"measurement","repository":"acme/paa",
                  "run_id":101,"run_attempt":2,"checkout_sha":checkout,"job_id":202,
                  "artifact_id":303,"declared_sha256":"a"*64}
        run = {"id":101,"run_attempt":1,"status":"completed","conclusion":"success",
               "head_sha":"c"*40,"event":"push","html_url":"https://example/run"}
        jobs = [{"id":202,"run_id":101,"run_attempt":1,"status":"completed",
                 "conclusion":"success","head_sha":"c"*40}]
        artifacts = [{"id":303,"name":"stem15","expired":False,
                      "digest":"sha256:"+"d"*64,
                      "workflow_run":{"id":101,"head_sha":"c"*40}}]
        result = audit.assess_stem_receipt(record, run, jobs, artifacts)
        self.assertEqual(result["status"], "REVIEW")
        self.assertTrue(any("run attempt mismatch" in x for x in result["errors"]))
        self.assertTrue(any("run checkout SHA mismatch" in x for x in result["errors"]))
        self.assertTrue(any("job run/attempt mismatch" in x for x in result["errors"]))
        self.assertTrue(any("SHA-256 differs" in x for x in result["errors"]))



class StemSourceFingerprintTests(unittest.TestCase):
    def test_parses_source_fingerprint_line(self):
        line = "- SOURCE-FINGERPRINT path=qa/certification/current-continuity-cursor.mjs blob=" + "a"*40
        parsed = audit.parse_stem_source_fingerprint_line(line, "11")
        self.assertEqual(parsed["stem_id"], "11")
        self.assertEqual(parsed["path"], "qa/certification/current-continuity-cursor.mjs")
        self.assertEqual(parsed["expected_blob"], "a"*40)

    def test_source_blob_must_match_exactly(self):
        record = {"stem_id":"13","path":"continuity.json","expected_blob":"a"*40}
        self.assertEqual(audit.assess_stem_source_fingerprint(record, "a"*40)["status"], "VERIFIED_METADATA")
        self.assertEqual(audit.assess_stem_source_fingerprint(record, "b"*40)["status"], "REVIEW")
        self.assertEqual(audit.assess_stem_source_fingerprint(record, None)["status"], "REVIEW")

    def test_incomplete_planner_dependency_snapshot_stays_review(self):
        line = "DEPENDENCY-SNAPSHOT planner_revision=7.11 source_bound=0 source_unbound=8336 dependency_policy_complete=false snapshot_paths=29"
        parsed = audit.parse_stem_dependency_snapshot_line(line, "11")
        self.assertEqual(parsed["planner_revision"], "7.11")
        self.assertEqual(parsed["snapshot_paths"], 29)
        self.assertEqual(audit.assess_stem_dependency_snapshot(parsed)["status"], "REVIEW")

    def test_complete_planner_dependency_snapshot_is_metadata_verified(self):
        line = "DEPENDENCY-SNAPSHOT planner_revision=7.11 source_bound=29 source_unbound=0 dependency_policy_complete=true snapshot_paths=29"
        parsed = audit.parse_stem_dependency_snapshot_line(line, "11")
        self.assertEqual(audit.assess_stem_dependency_snapshot(parsed)["status"], "VERIFIED_METADATA")

    def test_audit_scope_includes_stem_09_through_15(self):
        self.assertTrue({"09","10","11","12","13","14","15"}.issubset(set(audit.STEM_RECEIPT_IDS)))



if __name__ == "__main__":
    unittest.main()
if __name__ == "__main__":
    unittest.main()
