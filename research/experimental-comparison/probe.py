"""Read only synthetic/public archives with a pinned external comparator."""
import json
from pathlib import Path
import sys
from zipfile import ZipFile

sys.path.insert(0, str(Path(sys.argv[1]).resolve()))
import xmindparser

base = Path(__file__).parent
archive = base / 'synthetic.xmind'
with ZipFile(archive) as z:
    raw = json.loads(z.read('content.json'))
    assert z.read('resources/demo.bin') == bytes([0, 1, 255, 128])
    assert json.loads(z.read('opaque/extra.json')) == {'preserve': True}
assert xmindparser.get_xmind_zen_builtin_json(str(archive)) == raw
xmindparser.config.update(showTopicId=True, showRelationship=True)
projected = xmindparser.xmind_to_dict(str(archive))[0]
topic = projected['topic']
law, matrix = topic['topics']
observations = {
    'sheet_id': projected.get('id') == 'sheet-1',
    'attached_ids': [law.get('id'), matrix.get('id')] == ['a', 'c'],
    'nested_id': law['topics'][0].get('id') == 'b',
    'label': law.get('labels') == ['Ley'],
    'marker': law.get('makers') == ['AX.TABLE'],
    'plain_note': law.get('note') == 'Nota',
    'root_structure': projected.get('structure') == raw[0]['rootTopic']['structureClass'],
    'relationship_endpoints': projected['relationships'][0].get('end1Id') == 'a' and projected['relationships'][0].get('end2Id') == 'b',
    'theme': projected.get('theme') == raw[0]['theme'],
    'style': topic.get('style') == raw[0]['rootTopic']['style'],
    'floating': 'floating' in json.dumps(topic),
    'matrix_structure': matrix.get('structureClass') == raw[0]['rootTopic']['children']['attached'][1]['structureClass'],
    'matrix_extension': 'extensions' in matrix,
    'rich_note': 'notes' in law,
    'relationship_geometry': 'controlPoints' in projected['relationships'][0],
}
expected = dict.fromkeys(list(observations)[:8], True) | dict.fromkeys(list(observations)[8:], False)
assert observations == expected, observations
report = {'raw_json_equal': True, 'binary_and_opaque_entries_equal': True, 'projection': observations,
          'retained': sum(observations.values()), 'not_projected': len(observations) - sum(observations.values())}
(base / 'report-python.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
print(json.dumps(report, indent=2))
