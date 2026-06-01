from datetime import datetime, timedelta, timezone

next_reset_time: datetime = None
reset_interval_hours: int = 4


def init_timer(interval_hours: int):
    global next_reset_time, reset_interval_hours
    reset_interval_hours = interval_hours
    next_reset_time = datetime.now(timezone.utc) + timedelta(hours=interval_hours)


def reset_timer():
    global next_reset_time
    next_reset_time = datetime.now(timezone.utc) + timedelta(hours=reset_interval_hours)


def get_timer_info() -> dict:
    now = datetime.now(timezone.utc)
    seconds_remaining = max(0, int((next_reset_time - now).total_seconds()))
    return {
        "next_reset_utc": next_reset_time.isoformat(),
        "next_reset": next_reset_time.isoformat(),
        "seconds_remaining": seconds_remaining,
        "seconds_until_reset": seconds_remaining,
        "reset_interval_hours": reset_interval_hours,
    }
