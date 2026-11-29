import importlib.util
import json
import pathlib
import unittest

spec = importlib.util.spec_from_file_location("deploy_hook", pathlib.Path(__file__).parent.parent / "ops" / "deploy-hook.py")
hook = importlib.util.module_from_spec(spec)
spec.loader.exec_module(hook)

SECRET = b"test-secret"
NOW = 1_800_000_000
BODY = b'{"sha":"abc123"}'


def signed(ts=NOW, body=BODY, secret=SECRET):
    return str(ts), hook.sign(secret, str(ts), body)


class CheckTests(unittest.TestCase):
    def test_valid_request_is_accepted(self):
        ts, sig = signed()
        self.assertEqual(hook.check(SECRET, ts, sig, BODY, NOW, {}), (202, "redeploy queued"))

    def test_missing_signature_is_rejected(self):
        self.assertEqual(hook.check(SECRET, str(NOW), "", BODY, NOW, {})[0], 401)

    def test_wrong_secret_is_rejected(self):
        ts, sig = signed(secret=b"someone-else")
        self.assertEqual(hook.check(SECRET, ts, sig, BODY, NOW, {}), (401, "bad signature"))

    def test_tampered_body_is_rejected(self):
        ts, sig = signed()
        self.assertEqual(hook.check(SECRET, ts, sig, b'{"sha":"evil"}', NOW, {}), (401, "bad signature"))

    def test_stale_and_future_timestamps_are_rejected(self):
        for ts_value in (NOW - 301, NOW + 301):
            ts, sig = signed(ts=ts_value)
            self.assertEqual(hook.check(SECRET, ts, sig, BODY, NOW, {}), (401, "bad timestamp"))

    def test_timestamp_at_the_edge_of_the_window_is_accepted(self):
        ts, sig = signed(ts=NOW - 300)
        self.assertEqual(hook.check(SECRET, ts, sig, BODY, NOW, {})[0], 202)

    def test_non_numeric_timestamp_is_rejected(self):
        self.assertEqual(hook.check(SECRET, "abc", "sha256=00", BODY, NOW, {}), (401, "bad timestamp"))

    def test_replay_is_rejected(self):
        seen = {}
        ts, sig = signed()
        self.assertEqual(hook.check(SECRET, ts, sig, BODY, NOW, seen)[0], 202)
        self.assertEqual(hook.check(SECRET, ts, sig, BODY, NOW + 1, seen), (409, "replay"))

    def test_old_signatures_are_forgotten(self):
        seen = {"sha256=old": NOW - 1000}
        ts, sig = signed()
        hook.check(SECRET, ts, sig, BODY, NOW, seen)
        self.assertNotIn("sha256=old", seen)

    def test_oversized_body_is_rejected(self):
        body = b"x" * (hook.MAX_BODY + 1)
        ts, sig = signed(body=body)
        self.assertEqual(hook.check(SECRET, ts, sig, body, NOW, {}), (413, "too large"))

    def test_signature_matches_the_ci_openssl_recipe(self):
        # Runs the same shell pipeline as the "Tell the NAS to redeploy" step in deploy.yml.
        import shutil, subprocess
        if not shutil.which("openssl"):
            self.skipTest("openssl not installed")
        out = subprocess.run(
            ["bash", "-c", "printf '%s.%s' \"$TS\" \"$BODY\" | openssl dgst -sha256 -hmac \"$SECRET\" -hex | sed 's/^.* //'"],
            env={"TS": str(NOW), "BODY": BODY.decode(), "SECRET": SECRET.decode(), "PATH": "/usr/bin:/bin:/usr/local/bin:/opt/homebrew/bin"},
            capture_output=True, text=True, check=True).stdout.strip()
        self.assertEqual("sha256=" + out, hook.sign(SECRET, str(NOW), BODY))


class StageArgsTests(unittest.TestCase):
    def stage(self, **over):
        body = {"pr": 31, "slug": "app-host", "image": hook.STAGE_IMAGE + "31"}
        body.update(over)
        return json.dumps(body).encode()

    def test_valid_stage(self):
        args, err = hook.stage_args(self.stage())
        self.assertIsNone(err)
        self.assertEqual(args, [hook.STAGE_SCRIPT, "stage", "31", "app-host", hook.STAGE_IMAGE + "31"])

    def test_valid_cleanup(self):
        args, err = hook.stage_args(json.dumps({"pr": 31, "slug": "app-host"}).encode(), cleanup=True)
        self.assertIsNone(err)
        self.assertEqual(args, [hook.STAGE_SCRIPT, "cleanup", "31", "app-host"])

    def test_bad_json(self):
        for body in (b"not json", b"[]", b"null"):
            self.assertEqual(hook.stage_args(body), (None, "bad json"))

    def test_bad_pr(self):
        for pr in ("31", 0, 100000, True, None):
            self.assertEqual(hook.stage_args(self.stage(pr=pr)), (None, "bad pr"), pr)

    def test_bad_slug(self):
        for slug in ("App-Host", "app_host", "-app", "a" * 41, ""):
            self.assertEqual(hook.stage_args(self.stage(slug=slug)), (None, "bad slug"), slug)

    def test_bad_image(self):
        for image in ("ghcr.io/gabrielciolac/gabrielciolac.com:latest",
                      "ghcr.io/gabrielciolac/gabrielciolac.com:pr-32",
                      "ghcr.io/someone/else:pr-31", ""):
            self.assertEqual(hook.stage_args(self.stage(image=image)), (None, "bad image"), image)


if __name__ == "__main__":
    unittest.main()
