"""Point-in-time checks for completed observations in actual system history.

Passing this check says nothing about freshness, accuracy or trade eligibility.
"""

from datetime import datetime, timezone


def timing_blocks(
    *,
    observed_at: datetime,
    available_at: datetime | None,
    received_at: datetime,
    cutoff: datetime,
) -> tuple[str, ...]:
    """Check one revision using its own publication and first receipt times."""
    times = (observed_at, available_at, received_at, cutoff)
    if any(t is None for t in times):
        return ("missing_timestamp",)
    if any(not isinstance(t, datetime) or t.utcoffset() is None for t in times):
        return ("invalid_timestamp",)
    observed, available, received, decision = (
        t.astimezone(timezone.utc) for t in times
    )
    if not observed <= available <= received:
        return ("inconsistent_chronology",)
    return tuple(
        reason
        for instant, reason in (
            (observed, "observation_incomplete"),
            (available, "not_yet_available"),
            (received, "not_yet_received"),
        )
        if instant > decision
    )
