"""Compare observations, without treating unsupported features as successful conversions."""
import json, os, zipfile
from pathlib import Path
root=Path.cwd()
p=json.loads((root/"python-runtime.json").read_text())
t=json.loads((root/"typescript-runtime.json").read_text())
def native(prefix):
    results=[]
    for n in (1,2):
        path=root/f"{prefix}-{n}.xmind"
        if not path.exists(): return None
        with zipfile.ZipFile(path) as z:
            data=json.loads(z.read("content.json"))
        def tree(node):
            return {"id":node.get("id"),"title":node.get("title"),"children":[tree(c) for c in node.get("children",{}).get("attached",[])]}
        results.append(tree(data[0]["rootTopic"]))
    return {"first":results[0],"second":results[1],"stable_native_ids":results[0]==results[1]}
report={"python":p,"typescript":t,"native":{"python":native("python"),"typescript":native("typescript")}}
(root/"runtime-comparison.json").write_text(json.dumps(report,indent=2,ensure_ascii=False))
assert set(p)==set(t)
for k in p:
    if k=="C06-pmd-tree-table" or k=="C08-rich":
        print(k,"Python:",p[k]["status"],"TS:",t[k]["status"])
    else:
        print(k,json.dumps({"python":p[k],"typescript":t[k]},ensure_ascii=False))

for k in ("C01-tree","C03-repeat","C03-explicit-id","C10-image-dedup","C16-export"):
    print(k,json.dumps({"python":p[k],"typescript":t[k]},ensure_ascii=False))
print("NATIVE",json.dumps(report["native"],ensure_ascii=False))
for k in ("C01-tree","C03-repeat","C03-explicit-id","C16-export"):
    assert p[k]["status"]==t[k]["status"]=="returned",k
    assert p[k]["value"]==t[k]["value"],k
assert p["C03-repeat"]["value"] is True
assert p["C03-explicit-id"]["value"]=="explicit"
assert p["C16-export"]["value"] is True
assert all(report["native"].values())
def titles(node):
    return [node["title"],[titles(c) for c in node["children"]]]
for engine in report["native"].values():
    for key in ("first","second"):
        assert titles(engine[key])==["Root",[["Alpha",[["Nested",[]]]]]]
# A returned diagnostic object is not acceptance.
assert p["C03-duplicate"]["status"]=="raised"
assert t["C03-duplicate"]["value"]["valid"] is False
assert p["C10-missing-resource"]["status"]=="raised"
assert t["C10-missing-resource"]["value"]["valid"] is False
assert p["C11-groups"]["status"]==t["C11-groups"]["status"]=="returned"
assert p["C11-groups"]["value"]==t["C11-groups"]["value"]

