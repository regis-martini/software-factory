"""Minimal YAML-subset parser (stdlib only) for pipeline.yaml / factory.yaml.

Supports: nested mappings by indentation, lists (- item / - key: value),
scalars (str/int/float/bool/null), quoted strings, comments. Enough for the
factory's own config files; not a general YAML implementation.
"""
from __future__ import annotations

def _scalar(v: str):
    v = v.strip()
    if v in ("", "~", "null", "Null", "NULL"): return None
    if (v.startswith('"') and v.endswith('"')) or (v.startswith("'") and v.endswith("'")):
        return v[1:-1]
    if v.lower() in ("true", "yes"): return True
    if v.lower() in ("false", "no"): return False
    try: return int(v)
    except ValueError: pass
    try: return float(v)
    except ValueError: pass
    return v

def _lines(text: str):
    out = []
    for raw in text.splitlines():
        if not raw.strip() or raw.strip().startswith("#"): continue
        stripped = raw.lstrip(" ")
        indent = len(raw) - len(stripped)
        out.append((indent, stripped.rstrip()))
    return out

def parse(text: str):
    lines = _lines(text)
    if not lines: return {}
    val, _ = _parse_block(lines, 0, lines[0][0])
    return val

def _parse_block(lines, i, indent):
    if i >= len(lines): return None, i
    if lines[i][1].startswith("- ") or lines[i][1] == "-":
        return _parse_list(lines, i, indent)
    return _parse_map(lines, i, indent)

def _parse_list(lines, i, indent):
    out = []
    while i < len(lines) and lines[i][0] == indent and (lines[i][1].startswith("- ") or lines[i][1] == "-"):
        content = lines[i][1][1:].strip()
        if not content:  # nested block on following lines
            if i + 1 < len(lines) and lines[i + 1][0] > indent:
                val, i = _parse_block(lines, i + 1, lines[i + 1][0]); out.append(val)
            else:
                out.append(None); i += 1
        elif ":" in content and not content.startswith(('"', "'")):
            # inline first key of a mapping item; following deeper-indented keys belong to it
            key, _, rest = content.partition(":")
            item = {}
            if rest.strip():
                item[key.strip()] = _scalar(rest)
                i += 1
            else:
                if i + 1 < len(lines) and lines[i + 1][0] > indent:
                    val, ni = _parse_block(lines, i + 1, lines[i + 1][0]); item[key.strip()] = val; i = ni
                else:
                    item[key.strip()] = None; i += 1
            # subsequent keys of same item are indented deeper than the dash
            while i < len(lines) and lines[i][0] > indent and not (lines[i][1].startswith("- ") and lines[i][0] == indent):
                sub_indent = lines[i][0]
                more, i = _parse_map(lines, i, sub_indent)
                item.update(more)
                # _parse_map consumed all deeper/equal keys; stop (next dash is at `indent`)
                if i < len(lines) and lines[i][0] <= indent: break
            out.append(item)
        else:
            out.append(_scalar(content)); i += 1
    return out, i

def _parse_map(lines, i, indent):
    out = {}
    while i < len(lines) and lines[i][0] == indent and not lines[i][1].startswith("- "):
        key, _, rest = lines[i][1].partition(":")
        key = key.strip()
        if rest.strip():
            out[key] = _scalar(rest); i += 1
        elif i + 1 < len(lines) and lines[i + 1][0] > indent:
            val, i = _parse_block(lines, i + 1, lines[i + 1][0]); out[key] = val
        else:
            out[key] = None; i += 1
    return out, i
