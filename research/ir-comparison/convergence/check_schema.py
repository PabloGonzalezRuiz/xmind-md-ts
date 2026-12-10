import json
from pathlib import Path
from jsonschema import Draft202012Validator
root=Path.cwd()
load=lambda p: json.loads((root/p).read_text(encoding="utf-8"))
schema=load("research/ir-comparison/convergence/topology.schema.json")
Draft202012Validator.check_schema(schema)
v=Draft202012Validator(schema)
results=load("convergence-topology-results.json")
for key, path, original in [
    ("python","baselines/python/docs/ir-schema.json","baselines/python/examples/ir/tree_table.json"),
    ("typescript","baselines/typescript/spec/ir-v1.schema.json","baselines/typescript/spec/fixtures/ir-v1-minimal.json"),
]:
    Draft202012Validator(load(path)).validate(load(original))
    v.validate(results[key])
    assert results[key]["legacySource"] == load(original)
print("Candidate topology schema and source preservation: both fixtures verified")
