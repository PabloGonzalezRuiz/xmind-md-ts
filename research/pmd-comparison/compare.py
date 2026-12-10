import json
from pathlib import Path

cases = json.loads(Path("research/pmd-comparison/cases.json").read_text())
py = json.loads(Path("pmd-python.json").read_text())
ts = json.loads(Path("pmd-typescript.json").read_text())
assert [r["id"] for r in py] == [r["id"] for r in ts] == [c["id"] for c in cases]
rows = []
for c, p, t in zip(cases, py, ts):
    row = {"id": c["id"], "group": c["group"], "expected": c["accept"], "python": p["accepted"], "typescript_legacy": t["accepted"]}
    rows.append(row)
    print(row)
Path("pmd-comparison.json").write_text(json.dumps(rows, indent=2))
assert all(r["expected"] == r["python"] for r in rows), "Python baseline differs from expected acceptance"
print(f"{len(rows)} cases; TypeScript legacy observations only, not PMD conformance")
