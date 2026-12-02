"""Run the pinned Python reference, without changing its code or fixtures."""
import json
import sys
from pathlib import Path
from xmind_md.ir_parser import parse_pmd_markdown

base = Path(sys.argv[1])
cases = json.loads(Path("research/pmd-comparison/cases.json").read_text(encoding="utf-8"))
cases = [{**c, "python": c["accept"], "typescript": c["accept"]} for c in cases]
cases += json.loads(Path("research/pmd-comparison/differential-cases.json").read_text(encoding="utf-8"))
for name in ("constitucion-estructura", "tabla-arbol-tema1"):
    path = f"examples/pmd/{name}.pmd.md"
    cases.append({"id": name, "group": "reference", "python": True, "typescript": True,
                  "path": path, "source": (base / path).read_text(encoding="utf-8")})
for case in cases:
    case.setdefault("path", "maps/shared.pmd.md")
rows = []
for case in cases:
    try:
        value = parse_pmd_markdown(case["source"], source_path=case["path"]).to_dict()
        again = parse_pmd_markdown(case["source"], source_path=case["path"]).to_dict()
        rows.append({"id": case["id"], "accepted": True, "ir": value, "deterministic": value == again})
    except Exception as exc:
        rows.append({"id": case["id"], "accepted": False, "error": type(exc).__name__, "message": str(exc)})
Path("pmd-differential-input.json").write_text(json.dumps(cases, ensure_ascii=False, indent=2), encoding="utf-8")
Path("pmd-differential-python.json").write_text(json.dumps(rows, ensure_ascii=False, indent=2), encoding="utf-8")
