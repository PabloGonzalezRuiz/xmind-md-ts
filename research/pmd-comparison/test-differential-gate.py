"""Prove the comparison gate fails on plausible regressions, without changing evidence."""
import copy
import json
import shutil
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

here = Path(__file__).resolve().parent
source = Path.cwd()
rows = json.loads((source / "pmd-differential-typescript.json").read_text(encoding="utf-8"))

def root(data, case_id):
    return next(row for row in data if row["id"] == case_id)["draft"]["normalized"]["sheet"]["root"]

def verify(name, mutation, expected_path):
    modified = copy.deepcopy(rows)
    mutation(modified)
    with TemporaryDirectory() as tmp:
        directory = Path(tmp)
        for filename in ("pmd-differential-input.json", "pmd-differential-python.json"):
            shutil.copyfile(source / filename, directory / filename)
        (directory / "pmd-differential-typescript.json").write_text(json.dumps(modified), encoding="utf-8")
        result = subprocess.run([sys.executable, str(here / "differential-check.py")], cwd=directory, capture_output=True, text=True)
        assert result.returncode != 0, f"Mutation escaped: {name}"
        report = json.loads((directory / "pmd-differential-report.json").read_text(encoding="utf-8"))
        assert any(c["status"] == "mismatch" and c["path"] == expected_path for c in report["checks"]), name
        print(f"Detected: {name}")

verify("changed topic title", lambda d: root(d, "D01").update(title="Other"), "root.title")
verify("changed explicit marker identity", lambda d: root(d, "D03")["annotations"]["markers"][0].update(id="changed"), "root.markers[0].id")
verify("lost note text", lambda d: root(d, "D03")["annotations"]["notes"][0]["blocks"][0]["runs"][0].update(text=""), "root.notes[0].blocks[0].runs")
verify("lost style override", lambda d: root(d, "D02")["style"].update(overrides={}), "root.style.overrides")
verify("broken image identity", lambda d: root(d, "P21")["content"][0].update(assetId="wrong"), "root.content[0].assetId")
verify("lost table alignment", lambda d: root(d, "D04")["content"][2].update(alignments=[]), "enhancement.tableAlignment")
