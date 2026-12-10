import json
from pathlib import Path
from xmind_md.ir_parser import parse_pmd_markdown

cases = json.loads(Path("research/pmd-comparison/cases.json").read_text(encoding="utf-8"))
rows = []
for case in cases:
    try:
        value = parse_pmd_markdown(case["source"], source_path="maps/shared.pmd.md").to_dict()
        rows.append({"id": case["id"], "accepted": True, "ir": value})
    except Exception as exc:
        rows.append({"id": case["id"], "accepted": False, "error": type(exc).__name__, "message": str(exc)})
Path("pmd-python.json").write_text(json.dumps(rows, ensure_ascii=False, indent=2), encoding="utf-8")
