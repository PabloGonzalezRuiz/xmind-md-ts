import json
from pathlib import Path
from jsonschema import Draft202012Validator
root=Path.cwd()
load=lambda p: json.loads((root/p).read_text(encoding="utf-8"))
schema=load("research/ir-comparison/convergence/content.schema.json")
Draft202012Validator.check_schema(schema)
v=Draft202012Validator(schema)
results=load("convergence-content-results.json")
for key,path in [("python","baselines/python/docs/ir-schema.json"),("typescript","baselines/typescript/spec/ir-v1.schema.json")]:
    Draft202012Validator(load(path)).validate(results[key]["legacySource"])
    v.validate(results[key])
print("Content projection and enriched source fixtures validated")
