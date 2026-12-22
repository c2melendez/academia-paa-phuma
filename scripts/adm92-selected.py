"""Reproduce only the reviewed successors from the immutable ADM driver."""
import json
import sys
from audit_adm92 import (reviewed_alternatives, balanced_cell_exam, cell_reasoning,
                         tray_successor, section_successor, aligned_versions)

def selected(rows):
    first = [q for q in rows if q.get('adm92_review_variant') is True]
    groups = [first, reviewed_alternatives(first), balanced_cell_exam(rows),
              cell_reasoning(first), tray_successor(first), section_successor(first)]
    current = {q['id']: q for group in groups for q in group}
    current.update({q['id']: q for q in aligned_versions(current.values())})
    if len(current) != 41 or not __debug__:
        raise ValueError('Unexpected selection or disabled checks')
    return list(current.values())

if __name__ == '__main__':
    json.dump(selected(json.load(sys.stdin)['rows']), sys.stdout, ensure_ascii=False)
