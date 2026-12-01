"""Regenerates digest-vectors.json. Canonical strings are written by hand
(not with json.dumps, which sorts by code point); only the digest is computed.
Run: python make-vectors.py"""
import hashlib
import json
import os

Q = '"'
BS = '\\'
vectors = [
    ('mixed', [{'z': 'Grüße "q" \\', 'a': -3, 'm': [], 'k': {'b': None, 'a': True}}],
     '[{"a":-3,"k":{"a":true,"b":null},"m":[],"z":"Grüße ' + BS + Q + 'q' + BS + Q + ' ' + BS + BS + '"}]'),
    ('control-chars-lowercase-hex', [{'s': '\u0001\u001a\u001f'}],
     '[{"s":"' + BS + 'u0001' + BS + 'u001a' + BS + 'u001f"}]'),
    ('short-escapes', [{'s': '\b\f\n\r\t\u000b'}],
     '[{"s":"' + BS + 'b' + BS + 'f' + BS + 'n' + BS + 'r' + BS + 't' + BS + 'u000b"}]'),
    ('literal-del-and-slash', [{'s': 'a/b\u007f'}], '[{"s":"a/b\u007f"}]'),
    ('literal-line-separators', [{'s': '\u2028\u2029'}], '[{"s":"\u2028\u2029"}]'),
    ('astral-value', [{'s': '\U0001F600'}], '[{"s":"\U0001F600"}]'),
    ('key-order-utf16-not-codepoint', [{'\ufb01': 1, '\U0001F600': 2}],
     '[{"\U0001F600":2,"\ufb01":1}]'),
    ('empty-and-nested', [{}, [[], [1, [2]]], {'a': {}}], '[{},[[],[1,[2]]],{"a":{}}]'),
    ('integer-limits', [9007199254740991, -9007199254740991], '[9007199254740991,-9007199254740991]'),
]
out = [
    {'name': n, 'input': i, 'canonical': c, 'digest': hashlib.sha256(c.encode('utf-8')).hexdigest()}
    for n, i, c in vectors
]
path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'digest-vectors.json')
with open(path, 'w', encoding='utf-8', newline='\n') as f:
    json.dump(out, f, indent=2, ensure_ascii=True)
    f.write('\n')
