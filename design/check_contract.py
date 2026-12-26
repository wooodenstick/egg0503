"""Design examples only. Requires jsonschema with date-time format support."""

import json
from pathlib import Path
from datetime import datetime
from jsonschema import Draft202012Validator, FormatChecker

schema = json.loads(Path(__file__).with_name("decision.schema.json").read_text())
Draft202012Validator.check_schema(schema)
formats = FormatChecker()


@formats.checks("date-time", raises=ValueError)
def aware(value):
    return (
        not isinstance(value, str)
        or datetime.fromisoformat(value).utcoffset() is not None
    )


validator = Draft202012Validator(schema, format_checker=formats)
record = {name: "fixture-" + name for name in schema["properties"]}
for key in ("support", "opposition", "invalidation", "reason_codes", "new_evidence"):
    record[key] = ["test-" + key]
record.update(
    kind="revision",
    created="2026-01-01T01:00:00Z",
    cutoff="2026-01-01T00:00:00Z",
    expires="2026-01-01T02:00:00Z",
    status="actionable",
    origin="system",
    validation="approved",
    risk="pass",
    coverage="complete",
    catalyst="unknown",
    unresolved_blockers=[],
)
cases = [
    ("structural example", True, {}),
    ("missing citation", False, {"support": []}),
    ("incomplete coverage", False, {"coverage": "partial"}),
    ("no invalidation", False, {"invalidation": []}),
    ("unvalidated", False, {"validation": "experimental"}),
    ("suspended", False, {"validation": "suspended"}),
    ("risk veto", False, {"risk": "rejected"}),
    ("unknown exposure", False, {"risk": "blocked"}),
    ("material conflict", False, {"unresolved_blockers": ["conflict"]}),
    ("unknown catalyst exception missing", False, {"stricter_policy_id": None}),
    ("revision missing parent", False, {"parent_id": None}),
    ("revision missing evidence", False, {"new_evidence": []}),
    ("initial with parent", False, {"kind": "initial"}),
    ("no human approval", False, {"approval_id": None}),
    ("no confirmation", False, {"confirmation_id": None}),
    (
        "rejection without explanation",
        False,
        {"status": "rejected", "reason_codes": []},
    ),
    (
        "rejection archived",
        True,
        {"status": "rejected", "risk": "blocked", "coverage": "partial"},
    ),
    ("naive time", False, {"created": "2026-01-01T01:00:00"}),
    ("impossible date", False, {"cutoff": "2026-02-30T00:00:00Z"}),
    ("unrecognised field", False, {"order": "execute"}),
]
for name, expected, change in cases:
    row = {k: v for k, v in (record | change).items() if v is not None}
    if validator.is_valid(row) != expected:
        raise RuntimeError(name)
print(f"{len(cases)} design examples passed. No trading permission evaluated.")
