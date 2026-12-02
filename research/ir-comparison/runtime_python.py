"""Runtime characterization of the pinned Python implementation."""
import json
from pathlib import Path
from xmind_md.ir import validate_mind_map
from xmind_md.ir_parser import parse_markdown_ir, parse_pmd_file
from xmind_md.styles import resolve_ir_styles
from xmind_md.adapters.xmind_adapter import write_xmind

ROOT = Path.cwd()
rows = {}
def probe(name, fn):
    try:
        rows[name] = {"status": "returned", "value": fn()}
    except Exception as exc:
        rows[name] = {"status": "raised", "error": type(exc).__name__, "message": str(exc)}

def parse(s):
    return parse_markdown_ir(s, source_path="maps/shared.md")

def tree(t):
    return [t.title, [tree(c) for c in t.children]]

def ids(t):
    return [t.id, [ids(c) for c in t.children]]

source = "# Root\n\n## Alpha\n\nText.\n\n### Nested\n\n## Beta\n"
probe("C01-tree", lambda: tree(parse(source).sheet.root_topic))
probe("C03-repeat", lambda: ids(parse(source).sheet.root_topic) == ids(parse(source).sheet.root_topic))
probe("C03-reorder-stability", lambda: {c.title:c.id for c in parse(source).sheet.root_topic.children} == {c.title:c.id for c in parse("# Root\n\n## Beta\n\n## Alpha\n\n### Nested\n").sheet.root_topic.children})
probe("C03-explicit-id", lambda: parse("# Root\n:::xmind\nid: explicit\n:::\n## Child\n").sheet.root_topic.children[0].id)
def invalid(mutate):
    d = parse(source)
    mutate(d)
    validate_mind_map(d)
    return True
probe("C03-duplicate", lambda: invalid(lambda d: setattr(d.sheet.root_topic.children[0],"id",d.sheet.root_topic.id)))
probe("C04-dangling-link", lambda: invalid(lambda d: d.sheet.root_topic.links.append(dict(id="link",kind="topic",target="missing"))))
probe("C04-heading-gap", lambda: tree(parse("# Root\n\n#### Gap").sheet.root_topic))
def styles(reset=False):
    d = parse(source)
    d.style_sets = {"base":{"topic":{"text":{"color":"#333333","font_size":16}},"styles":{"focus":{"topic":{"text":{"color":"#666666"}}}}}}
    r=d.sheet.root_topic
    r.style.style_set="base"
    r.style.ref="focus"
    r.style.overrides={"text":{"color":None if reset else "#888888"}}
    resolve_ir_styles(d)
    return {"root":r.style.resolved["text"],"child":r.children[0].style.resolved["text"]}
probe("C05-cascade", styles)
probe("C05-null", lambda: styles(True))
probe("C06-pmd-tree-table", lambda: parse_pmd_file(ROOT/"baselines/python/examples/pmd/tabla-arbol-tema1.pmd.md").to_dict())
rich="# Root\n\n**bold** *italic* ~~strike~~ `code` [link](https://example.com)\n\n5. first\n6. second\n\n| A | B |\n|:--|--:|\n| x | y |\n\n> quoted\n"
probe("C08-rich", lambda: parse(rich).to_dict()["sheet"]["root_topic"]["content"])
probe("C10-image-dedup", lambda: len(parse("# Root\n\n![A](images/a.png)\n\n![B](images/a.png)").assets))
probe("C12-source", lambda: parse(source).to_dict()["sheet"]["root_topic"]["children"][0]["source"])
probe("C14-duplicate-yaml", lambda: parse("---\ntitle: First\ntitle: Second\n---\n# Root").to_dict())
def export():
    d=parse("# Root\n\n## Alpha\n\n### Nested\n")
    for n in (1,2):
        write_xmind(d,ROOT/f"python-{n}.xmind")
    return True
probe("C16-export",export)
def groups():
    d=parse("# Root\n:::xmind\nid: a\n:::\n## A\n:::xmind\nid: b\n:::\n## B\n:::xmind-relationship\nid: r1\nsource: a\ntarget: b\n:::\n:::xmind-boundary\nid: bd1\ntopics: [a, b]\n:::\n:::xmind-summary\nid: sm1\ntopics: [a, b]\n:::\n")
    validate_mind_map(d)
    return {"relationship":[d.sheet.relationships[0].source_topic,d.sheet.relationships[0].target_topic],"boundary":d.sheet.boundaries[0].topic_ids,"summary":d.sheet.summaries[0].topic_ids}
probe("C11-groups",groups)
def annotations():
    d=parse("# Root\n:::xmind\nlabels: [IMPORTANT]\nmarkers:\n  - group: priority\n    value: 1\ntask:\n  progress: 25\n:::\n## A\n")
    return d.to_dict()["sheet"]["root_topic"]["children"][0]["annotations"]
probe("C09-annotations",annotations)
def resource():
    d=parse("# Root\n![A](images/a.png)\n")
    d.sheet.root_topic.resources.images=["missing"]
    validate_mind_map(d)
    return True
probe("C10-missing-resource",resource)
def extension():
    d=parse("# Root\n")
    d.sheet.root_topic.extensions={"native":{"unknown":True}}
    validate_mind_map(d)
    return d.to_dict()["sheet"]["root_topic"]["extensions"]
probe("C13-extension",extension)
(ROOT/"python-runtime.json").write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding="utf-8")
