"""Independent schema-only probes. Expectations are hypotheses, not scores."""
import copy
import json
import os
from pathlib import Path
from jsonschema import Draft202012Validator, FormatChecker

ROOT = Path(__file__).resolve().parents[2]
PY = ROOT / "baselines/python"
TS = ROOT / "baselines/typescript"

def load(path):
    return json.loads(path.read_text(encoding="utf-8"))

p = load(PY / "examples/ir/tree_table.json")
t = load(TS / "spec/fixtures/ir-v1-minimal.json")
schemas = [load(PY / "docs/ir-schema.json"), load(TS / "spec/ir-v1.schema.json")]
for schema in schemas:
    Draft202012Validator.check_schema(schema)
validators = [Draft202012Validator(s, format_checker=FormatChecker()) for s in schemas]
rows = []

def probe(name, idx, mutate, expected):
    doc = copy.deepcopy([p, t][idx])
    root = doc["sheet"]["root_topic" if idx == 0 else "rootTopic"]
    mutate(doc, root)
    errors = list(validators[idx].iter_errors(doc))
    rows.append(dict(case=name, model=["Python", "TypeScript"][idx],
                     valid=not errors, expected=expected,
                     diagnostics=[dict(path=list(e.absolute_path), message=e.message) for e in errors]))

for i in range(2):
    probe("C01-baseline", i, lambda d,r: None, True)
    probe("C02-invalid-version", i, lambda d,r: d.update({"ir_version" if i == 0 else "irVersion":"99.0.0"}), False)
    probe("C02-unknown-topic-field", i, lambda d,r: r.update(unknownField=True), False)
    probe("C03-id-slash", i, lambda d,r: r.update(id="topic:root/1"), i == 1)
    probe("C03-duplicate-id-schema-only", i, lambda d,r: r["children"][0].update(id=r["id"]), True)
    probe("C07-multiple-sheets", i, lambda d,r: d.update(sheets=[]), False)
probe("C06-tree-table", 0, lambda d,r: None, True)
probe("C06-tree-table", 1, lambda d,r: r.update(structure=p["sheet"]["root_topic"]["structure"]), False)
probe("C06-empty-tree-table", 0, lambda d,r: r["structure"].update(rows=[]), False)
probe("C06-dangling-cell-schema-only", 0, lambda d,r: r["structure"]["rows"][0]["cells"][0].update(topic_id="missing"), True)
probe("C08-equation", 0, lambda d,r: r["content"].append(dict(type="equation", expression="x^2")), True)
probe("C08-equation", 1, lambda d,r: r["content"].append(dict(type="equation", expression="x^2")), False)
probe("C08-list-start", 0, lambda d,r: r["content"].append(dict(type="list", ordered=True, items=[], start=5)), True)
probe("C08-list-start", 1, lambda d,r: r["content"].append(dict(type="list", ordered=True, items=[dict(blocks=[dict(type="paragraph",runs=[dict(text="item")])])], start=5)), True)
probe("C09-task", 0, lambda d,r: r["annotations"].update(task=dict(progress=50)), True)
probe("C09-task", 1, lambda d,r: r.update(task=dict(progress=50)), False)
probe("C10-asset-hash", 0, lambda d,r: d["assets"].update(a=dict(kind="audio",path="a.wav",sha256="a"*64)), True)
probe("C10-asset-hash", 1, lambda d,r: d["assets"].append(dict(id="a",uri="a.wav",sha256="a"*64)), False)
probe("C12-source-columns", 0, lambda d,r: r["source"].update(startColumn=2), True)
probe("C12-source-columns", 1, lambda d,r: r.update(sourcePosition=dict(startColumn=2)), True)
probe("C13-extension", 0, lambda d,r: r["extensions"].update(native=dict(value=1)), True)
probe("C13-extension", 1, lambda d,r: r.update(extensions=dict(native=dict(value=1))), True)
report = dict(scope="schema only; acceptance does not demonstrate parser/exporter support",
              python_revision="29dd4712948b2db6d0a01bb767f017fcd6ea8cbd", typescript_revision="c78563382133e22b050607fbbebb51de0f367d97", cases=rows)
(ROOT / "ir-comparison.json").write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding="utf-8")
for row in rows:
    print(row["case"], row["model"], "accepted" if row["valid"] else "rejected", "expected" if row["valid"] == row["expected"] else "UNEXPECTED")
summary = os.environ.get("GITHUB_STEP_SUMMARY")
if summary:
    with open(summary,"a",encoding="utf-8") as f:
        f.write("## Schema probes (not runtime conformance)\n\n| Case | Model | Accepted | Expected |\n|---|---|---|---|\n")
        for r in rows:
            f.write(f"| {r['case']} | {r['model']} | {r['valid']} | {r['expected']} |\n")
assert all(r["valid"] == r["expected"] for r in rows), "Unexpected schema behavior; inspect evidence"
