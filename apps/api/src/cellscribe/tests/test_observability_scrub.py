from cellscribe.core.observability.scrub import drop_breadcrumb, path_only, scrub_event

EVENT: dict[str, object] = {
    "event_id": "abc",
    "level": "error",
    "message": "email from jo@example.com: the sector is down",
    "logentry": {"message": "note text %s", "params": ["secret"]},
    "user": {"email": "jo@example.com"},
    "breadcrumbs": {"values": [{"message": "select * from note"}]},
    "extra": {"body": "kpi note"},
    "tags": {"token": "Bearer abc"},
    "server_name": "host-1",
    "request": {
        "method": "POST",
        "url": "https://api.example.com/v1/notes?token=abc&q=text",
        "query_string": "token=abc",
        "data": {"note": "text"},
        "cookies": {"session": "x"},
        "headers": {"Authorization": "Bearer abc"},
    },
    "exception": {
        "values": [
            {
                "type": "ValueError",
                "value": "bad email body jo@example.com",
                "stacktrace": {"frames": [{"filename": "a.py", "lineno": 3, "vars": {"body": "x"}}]},
            }
        ]
    },
}


def test_request_keeps_method_and_path_only() -> None:
    request = scrub_event(EVENT)["request"]
    assert request == {"method": "POST", "url": "https://api.example.com/v1/notes"}


def test_exception_keeps_type_and_frames_without_text_or_variables() -> None:
    exception = scrub_event(EVENT)["exception"]
    assert isinstance(exception, dict)
    value = exception["values"][0]
    assert value["type"] == "ValueError"
    assert value["value"] == ""
    assert value["stacktrace"]["frames"] == [{"filename": "a.py", "lineno": 3}]


def test_free_text_user_and_tokens_are_dropped() -> None:
    cleaned = scrub_event(EVENT)
    for key in ("message", "logentry", "user", "breadcrumbs", "extra", "tags", "server_name"):
        assert key not in cleaned
    assert "jo@example.com" not in str(cleaned)
    assert "Bearer" not in str(cleaned)
    assert "token=abc" not in str(cleaned)


def test_the_original_event_is_not_changed() -> None:
    scrub_event(EVENT)
    assert "message" in EVENT


def test_event_without_request_gets_an_empty_one() -> None:
    assert scrub_event({"level": "error"})["request"] == {}


def test_breadcrumbs_are_dropped() -> None:
    assert drop_breadcrumb({"message": "x"}) is None


def test_path_only_handles_relative_and_odd_values() -> None:
    assert path_only("/v1/x?y=1") == "/v1/x"
    assert path_only(None) is None


# Covers the error-report scrubber: no bodies, text, tokens, queries, users or variables survive.
