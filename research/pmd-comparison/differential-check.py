"""Compare authored semantics, not raw JSON serialization or version numbers.

Every intentional divergence is explicitly labelled in the evidence. Neither
the Python snapshot nor a TypeScript snapshot is used as a parity oracle alone.
"""
import json
from collections import Counter
from pathlib import Path

def load(name):
    return json.loads(Path(name).read_text(encoding="utf-8"))

cases = load("pmd-differential-input.json")
python = load("pmd-differential-python.json")
typescript = load("pmd-differential-typescript.json")
assert [c["id"] for c in cases] == [r["id"] for r in python] == [r["id"] for r in typescript]
checks = []

def same(p, t):
    if isinstance(p, bool) or isinstance(t, bool):
        return type(p) is type(t) and p == t
    if isinstance(p, dict) and isinstance(t, dict):
        return p.keys() == t.keys() and all(same(v, t[k]) for k, v in p.items())
    if isinstance(p, list) and isinstance(t, list):
        return len(p) == len(t) and all(same(a, b) for a, b in zip(p, t))
    return p == t

def check(path, p, t, divergence=None):
    equal = same(p, t)
    checks.append({"case": case["id"], "path": path, "python": p, "typescript": t,
                   "status": "equal" if equal else "documented" if divergence else "mismatch",
                   **({"reason": divergence} if not equal and divergence else {})})

def assertion(path, condition):
    check(path, True, bool(condition))

def pairs(path, p, t):
    check(path + ".length", len(p), len(t))
    return [(f"{path}[{i}]", a, b) for i, (a, b) in enumerate(zip(p, t))]

def identifier(path, p, t, explicit):
    if explicit:
        check(path, p, t)
    else:
        assertion(path + ".nonempty", isinstance(p, str) and bool(p) and isinstance(t, str) and bool(t))
        check(path, p, t, "Generated entity identity uses independent deterministic algorithms; explicit IDs are checked exactly.")

def runs(block, py):
    result = []
    for r in block["runs"]:
        if py:
            styles = r.get("style", {})
            names = {"bold": "strong", "italic": "emphasis", "code": "inlineCode", "strike": "strike"}
            marks = sorted(names.get(k, k) for k, v in styles.items() if v)
        else:
            marks = sorted(r.get("marks", []))
        link = r.get("link")
        if link and link.get("kind") in {"web", "uri"}:
            link = {**link, "kind": "uri"}
        result.append({"text": r["text"], "marks": marks, "link": link})
    return result

def plain(blocks, py):
    return "\n\n".join("".join(r["text"] for r in runs(b, py)) for b in blocks)

def source(path, p, t):
    if p.get("source"):
        a = p["source"]
        b = t.get("sourcePosition", {})
        check(path + ".source.file", a.get("file"), b.get("file"))
        check(path + ".source.start", a.get("line_start"), b.get("startLine"))
        check(path + ".source.end", a.get("line_end"), b.get("endLine"))

def list_items(path, p, t):
    for q, a, b in pairs(path, p, t):
        nested = [x for x in b["blocks"] if x["type"] == "list"]
        ordinary = [x for x in b["blocks"] if x["type"] != "list"]
        blocks(q + ".content", a["content"], ordinary)
        assertion(q + ".nestedGroups", len(nested) <= 1)
        list_items(q + ".children", a["children"], nested[0]["items"] if nested else [])
        if nested:
            check(q + ".nestedListKind", None, nested[0]["ordered"], "Python does not retain nested-list ordering kind; TypeScript preserves it.")

def blocks(path, p, t):
    for q, a, b in pairs(path, p, t):
        kind = "thematicBreak" if a["type"] == "divider" else a["type"]
        check(q + ".type", kind, b["type"])
        if kind != b["type"]:
            continue
        source(q, a, b)
        if kind == "paragraph":
            check(q + ".runs", runs(a, True), runs(b, False))
        elif kind == "code":
            check(q + ".value", a["code"], b["value"])
            check(q + ".language", a.get("language"), b.get("language"))
        elif kind == "image":
            check(q + ".assetId", a["asset_id"], b["assetId"])
            check(q + ".alt", a.get("alt"), b.get("alt"))
        elif kind == "list":
            check(q + ".ordered", a["ordered"], b["ordered"])
            if b["ordered"]:
                check(q + ".start", a.get("start"), b.get("start"), "TypeScript retains Markdown numbering start that Python omits.")
            list_items(q + ".items", a["items"], b["items"])
        elif kind == "table":
            for r, ar, br in pairs(q + ".rows", a["rows"], b["rows"]):
                check(r + ".header", ar["header"], r.endswith("[0]"))
                for c, ac, bc in pairs(r + ".cells", ar["cells"], br["cells"]):
                    blocks(c, ac["content"], bc["blocks"])
            check(q + ".alignments", a.get("alignments"), b.get("alignments"), "TypeScript retains Markdown alignment; Python does not expose it.")
        elif kind == "quote":
            check(q + ".text", a["text"], plain(b["blocks"], False))
            check(q + ".formatting", None, b["blocks"], "Python quote is flat text; TypeScript retains the rich blocks and inline formatting.")
        elif kind != "thematicBreak":
            assertion(q + ".supportedComparison", False)

def compare_style(path, p, t):
    check(path + ".ref", p.get("ref"), t.get("styleRef", t.get("ref")))
    check(path + ".overrides", p.get("overrides", {}), t.get("overrides", {}))
    check(path + ".legacyStyleSet", p.get("style_set"), None)
    check(path + ".legacyResolved", p.get("resolved", {}), {})

def compare_topic(path, p, t):
    for field in ("id", "title", "kind"):
        check(path + "." + field, p[field], t[field])
    check(path + ".role", p.get("semantic_role"), t.get("semanticRole"))
    check(path + ".layout", p.get("layout", {}), t.get("layout", {}))
    check(path + ".extensions", p.get("extensions", {}), t.get("extensions", {}))
    if "structure" in p:
        check(path + ".treeTable", [[c["topic_id"] for c in r["cells"]] for r in p["structure"]["rows"]], t.get("structure", {}).get("rows"))
        check(path + ".treeTable.type", "treeTable", t.get("structure", {}).get("type"))
    else:
        check(path + ".treeTable", None, t.get("structure"))
    compare_style(path + ".style", p["style"], t["style"])
    check(path + ".source.file", p["source"]["file"], t["source"]["file"])
    check(path + ".source.line", p["source"]["line_start"], t["source"]["startLine"])
    blocks(path + ".content", p["content"], t["content"])
    a, b = p["annotations"], t["annotations"]
    declared = syntax_by_id[t["id"]]["properties"]
    for q, x, y in pairs(path + ".labels", a["labels"], b["labels"]):
        identifier(q + ".id", x["id"], y["id"], False)
        check(q + ".text", x["text"], y["text"])
    for i, (q, x, y) in enumerate(pairs(path + ".markers", a["markers"], b["markers"])):
        identifier(q + ".id", x["id"], y["id"], "id" in declared["markers"][i])
        check(q + ".group", x["group"], y["group"])
        check(q + ".value", x["value"], y["value"])
    for q, x, y in pairs(path + ".notes", a["notes"], b["notes"]):
        identifier(q + ".id", x["id"], y["id"], False)
        if case["id"] == "D06":
            check(q + ".text", plain(x["content"], True), plain(y["blocks"], False))
            check(q + ".paragraphCount", len(x["content"]), len(y["blocks"]), "TypeScript preserves separate note paragraphs; Python flattens them into one run.")
            check(q + ".separateParagraphs", 2, len(y["blocks"]))
        else:
            blocks(q + ".blocks", x["content"], y["blocks"])
        compare_style(q + ".style", x.get("style", {}), y.get("style", {}))
    task = a.get("task")
    if isinstance(task, dict):
        task = { {"start_date": "startDate", "due_date": "dueDate"}.get(k, k): v for k, v in task.items()}
    check(path + ".task", task, b.get("task"))
    for i, (q, x, y) in enumerate(pairs(path + ".links", p["links"], t["links"])):
        identifier(q + ".id", x["id"], y["id"], "id" in declared["links"][i])
        for field in ("kind", "target", "title"):
            check(q + "." + field, x.get(field), y.get(field))
    check(path + ".resources", p["resources"], t["resources"])
    for q, x, y in pairs(path + ".children", p["children"], t["children"]):
        compare_topic(q, x, y)

for case, p, t in zip(cases, python, typescript):
    check("accept.python", case["python"], p["accepted"])
    check("accept.typescript", case["typescript"], t["accepted"])
    if not p["accepted"] or not t["accepted"]:
        if not t["accepted"]:
            assertion("diagnostic.located", isinstance(t.get("code"), str) and isinstance(t.get("line"), int) and t["line"] > 0)
        if p["accepted"] and not t["accepted"]:
            check("accept.divergence", True, False, case.get("divergence", "Explicit unsupported-content diagnostic; no silent projection of unsupported metadata."))
            assertion("diagnostic.explicit", t.get("code") == case.get("diagnostic", "PMD_MARKDOWN_UNSUPPORTED") and isinstance(t.get("line"), int))
        if not p["accepted"] and t["accepted"]:
            check("accept.divergence", False, True, case.get("divergence"))
            assertion("deterministic.typescript", t["deterministic"])
            if case["id"] == "D12":
                check("numericFontWeight", 700, t["draft"]["effectiveStyles"][0]["values"]["topic.text.font_weight"])
        continue
    assertion("deterministic.python", p["deterministic"])
    assertion("deterministic.typescript", t["deterministic"])
    ir, draft = p["ir"], t["draft"]
    doc = draft["normalized"]
    raw = draft["syntax"]["metadata"]
    syntax_by_id = {node["id"]: node for node in draft["syntax"]["topics"]}
    identifier("document.id", ir["id"], doc["document"]["id"], "id" in raw)
    check("document.declarations", raw, doc["document"]["declarations"])
    check("document.title", ir["title"], doc["document"]["title"])
    check("document.source", ir["metadata"]["source_file"], doc["document"]["source"])
    for key in ("author", "description", "catalog", "pmd_version"):
        check("document." + key, ir["metadata"].get(key), raw.get(key))
    check("document.userMetadata", ir["metadata"].get("pmd_metadata", {}), raw.get("metadata", {}))
    check("document.extensions", {k: v for k, v in ir["metadata"].get("extensions", {}).items() if k != "pmd"}, raw.get("extensions", {}))
    check("document.inheritance", ir["metadata"]["inheritance"].get("mode", "catalog"), doc["inheritance"])
    identifier("sheet.id", ir["sheet"]["id"], doc["sheet"]["id"], False)
    check("sheet.title", ir["sheet"]["title"], doc["sheet"]["title"])
    default_layout = {"structure": "mind_map", "direction": "balanced"}
    check("sheet.layout", ir["sheet"].get("layout"), doc["sheet"].get("layout"), "Implicit legacy sheet layout default is not an authored PMD field; native layout will be materialized by the codec." if ir["sheet"].get("layout") == default_layout and doc["sheet"].get("layout") is None else None)
    compare_topic("root", ir["sheet"]["root_topic"], doc["sheet"]["root"])
    if case["id"] == "D04":
        content = doc["sheet"]["root"]["content"]
        check("enhancement.listStart", 3, content[1].get("start"))
        check("enhancement.nestedListKind", False, content[1]["items"][0]["blocks"][1]["ordered"])
        check("enhancement.tableAlignment", ["left", "right"], content[2].get("alignments"))
        check("enhancement.richQuote", ["strong"], content[3]["blocks"][0]["runs"][1].get("marks"))
    for key in ("relationships", "boundaries", "summaries"):
        for q, a, b in pairs(key, ir["sheet"][key], doc["sheet"][key]):
            check(q + ".id", a["id"], b["id"])
            check(q + ".label", a.get("title"), b.get("label"))
            check(q + ".extensions", a.get("extensions", {}), b.get("extensions", {}))
            compare_style(q + ".style", a.get("style", {}), b.get("style", {}))
            if key == "relationships":
                check(q + ".source", a["source_topic"], b["sourceTopicId"])
                check(q + ".target", a["target_topic"], b["targetTopicId"])
            else:
                check(q + ".members", a["topic_ids"], b["topicIds"])
    actual_assets = {a["id"]: a for a in doc["assets"]}
    check("assets.ids", sorted(ir["assets"]), sorted(actual_assets))
    for asset_id, a in ir["assets"].items():
        b = actual_assets.get(asset_id, {})
        check("assets." + asset_id + ".uri", a["path"], b.get("uri"))
        check("assets." + asset_id + ".kind", a["kind"], b.get("kind"))
        check("assets." + asset_id + ".alt", a.get("metadata", {}).get("alt"), b.get("alt"))
        check("assets." + asset_id + ".additionalMetadata", {}, {k:v for k,v in a.get("metadata", {}).items() if k != "alt"})
        check("assets." + asset_id + ".nameDerived", a.get("name"), a["path"].replace("\\", "/").split("/")[-1])
        check("assets." + asset_id + ".mimeType", a.get("mime_type"), b.get("mediaType"))
        check("assets." + asset_id + ".size", a.get("size"), b.get("size"))
        check("assets." + asset_id + ".hash", a.get("sha256"), b.get("sha256"))

counts = Counter(c["status"] for c in checks)
report = {"cases": len(cases), "counts": dict(counts), "checks": checks}
Path("pmd-differential-report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
for item in checks:
    if item["status"] == "mismatch":
        print(item)
print(f"{len(cases)} cases, {dict(counts)}")
assert not counts["mismatch"], "Unclassified differential failures"
