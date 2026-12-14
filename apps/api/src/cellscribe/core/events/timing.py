from dataclasses import dataclass


@dataclass(frozen=True)
class EventTiming:
    heartbeat_seconds: float = 15.0
    membership_check_seconds: float = 60.0
    poll_seconds: float = 2.0
    replay_window_seconds: int = 300
    queue_size: int = 100
    streams_per_user: int = 5
    read_batch: int = 500
    reconnect_ms: int = 3000
    listen_retry_seconds: float = 5.0


# The stream's values: heartbeat, membership check, poll, replay window, queue size and per-user limit.
