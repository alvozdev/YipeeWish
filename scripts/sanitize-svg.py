"""Re-serialize sticker SVGs keeping only vector-drawing elements and attributes (allowlist)."""
import sys, os, re, xml.etree.ElementTree as ET
SRC, DST = sys.argv[1], sys.argv[2]
NS = '{http://www.w3.org/2000/svg}'
TAGS = {'svg','g','path','circle','ellipse','rect','polygon','polyline','line','defs','linearGradient','radialGradient','stop','clipPath','mask','filter','feGaussianBlur','feOffset','feColorMatrix','feBlend','feFlood','feComposite','feMorphology','feMerge','feMergeNode','use'}
ATTR = re.compile(r'^(id|d|x|y|x1|x2|y1|y2|cx|cy|r|rx|ry|fx|fy|fr|width|height|points|viewBox|fill|fill-opacity|fill-rule|clip-rule|stroke|stroke-width|stroke-linecap|stroke-linejoin|stroke-miterlimit|stroke-opacity|opacity|transform|gradientUnits|gradientTransform|spreadMethod|offset|stop-color|stop-opacity|clip-path|mask|filter|maskUnits|maskContentUnits|clipPathUnits|filterUnits|primitiveUnits|color-interpolation-filters|stdDeviation|dx|dy|in|in2|result|values|type|mode|operator|k1|k2|k3|k4|radius|flood-color|flood-opacity|preserveAspectRatio|href)$')
ET.register_namespace('', 'http://www.w3.org/2000/svg')
dropped = {}
def clean(el):
    for ch in list(el):
        tag = ch.tag.replace(NS, '')
        if tag not in TAGS:
            dropped[tag] = dropped.get(tag, 0) + 1; el.remove(ch); continue
        clean(ch)
    for k in list(el.attrib):
        name = k.split('}')[-1]
        v = el.attrib[k]
        ok = ATTR.match(name) and not re.search(r'javascript:|data:|https?:|@import|expression\(', v, re.I)
        if name == 'href' and not v.startswith('#'): ok = False
        if name == 'style' and v.strip().rstrip(';') in ('mask-type:alpha', 'mix-blend-mode:multiply'): ok = True
        if ok and name in ('fill','stroke','clip-path','mask','filter') and 'url(' in v and not re.fullmatch(r'url\(#[\w.-]+\)', v): ok = False
        if not ok:
            dropped['@' + name] = dropped.get('@' + name, 0) + 1; del el.attrib[k]
            continue
        if k != name:
            el.attrib[name] = v; del el.attrib[k]
    el.text = None if el.tag.replace(NS,'') not in ('style',) else el.text
    el.tail = None
os.makedirs(DST, exist_ok=True)
n = 0
for f in sorted(os.listdir(SRC)):
    if not f.endswith('.svg'): continue
    root = ET.parse(os.path.join(SRC, f)).getroot()
    if root.tag.replace(NS, '') != 'svg': raise SystemExit('not svg: ' + f)
    clean(root)
    ET.ElementTree(root).write(os.path.join(DST, f), encoding='unicode', xml_declaration=False)
    n += 1
print(n, 'svgs written; dropped:', dropped)
