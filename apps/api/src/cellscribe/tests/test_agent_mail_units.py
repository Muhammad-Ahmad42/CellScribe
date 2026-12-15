from datetime import UTC, datetime

from cellscribe.modules.agent.classify import Classification, parse_classification
from cellscribe.modules.agent.mailer import Threaded, chain
from cellscribe.modules.agent.question import Ask, pattern_of, sentence
from cellscribe.modules.agent.reply_mail import why_line
from cellscribe.modules.delivery.emails.render import Rendered
from cellscribe.modules.delivery.outside import agent_mail

RECEIVED = datetime(2026, 11, 18, 4, 50, tzinfo=UTC)


def reply(
    body: str, link: str | None = None, why: str = "You get this because you sent the email it answers."
) -> Rendered:
    return agent_mail.render_reply(
        agent_mail.ReplyValues("Re: Re: Worst cells", body, "North region", why, link)
    )


def test_m6_subject_has_re_once() -> None:
    assert reply("Hello").subject == "Re: Worst cells"
    assert agent_mail.reply_subject("Worst cells") == "Re: Worst cells"


def test_m6_text_keeps_the_signature_delimiter_and_one_line_of_cellscribe() -> None:
    shown = reply("First line\nsecond line\n\n- one\n- two", "https://app.example/w/1/email-agent/emails/2")
    assert (
        "\n\n-- \nSent by CellScribe for North region.\nYou get this because you sent the email it answers.\n"
        in shown.text
    )
    assert "Details in CellScribe: https://app.example/w/1/email-agent/emails/2" in shown.text
    assert "- one\n- two" in shown.text
    assert "<ul><li>one</li><li>two</li></ul>" in shown.html
    assert "first line" not in shown.text


def test_m6_without_a_link_has_no_link_line() -> None:
    shown = reply("Hello")
    assert "Details in CellScribe" not in shown.text
    assert "Details in CellScribe" not in shown.html


def test_m6_never_renders_html_from_the_draft() -> None:
    shown = reply("<script>alert(1)</script> & <b>bold</b>")
    assert "<script>" not in shown.html
    assert "&lt;script&gt;" in shown.html


def test_m6_why_line_names_the_list_when_one_is_copied() -> None:
    assert "on the Optimisation team list" in why_line(("Optimisation team",))
    assert why_line(()).endswith("the email it answers.")


def test_m7_one_type_uses_the_fixed_words() -> None:
    ask = Ask("one_type", "analysis_request", None)
    shown = agent_mail.render_question(
        agent_mail.QuestionValues(
            "Can you check the north cluster?",
            RECEIVED,
            sentence(ask, "North region"),
            datetime(2026, 11, 19, 4, 51, tzinfo=UTC),
            "North region",
            "Asia/Riyadh",
        )
    )
    assert shown.subject == "Re: Can you check the north cluster?"
    assert "email of 18 Nov 2026 · 07:50, so it has done nothing" in shown.text
    assert 'for example "check NR_0412_2, last 7 days".' in shown.text
    assert "there's no answer by 19 Nov 2026 · 07:51, a person in North region picks it up." in shown.text
    assert "Times in Asia/Riyadh · UTC+03:00" in shown.text
    assert shown.text.endswith("You get this because you sent the email it asks about.\n")
    assert "-- \nSent by CellScribe for North region." in shown.text
    assert "See what CellScribe did" not in shown.text


def test_m7_two_types_reads_with_or() -> None:
    ask = Ask("two_types", "kpi_report", "management_request")
    assert sentence(ask, "North region") == (
        "Do you want CellScribe to load the attached file as a KPI report and reply with the summary, "
        "or to pass your request for figures to a person in North region? Reply with the one you need."
    )


def test_the_second_type_counts_only_when_close_and_at_least_30() -> None:
    close = Classification(
        email_type="kpi_report", confidence_pct=48, second_type="complaint", second_confidence_pct=40
    )
    far = close.model_copy(update={"second_confidence_pct": 20})
    behind = close.model_copy(update={"confidence_pct": 45, "second_confidence_pct": 30})
    assert pattern_of(close).pattern == "two_types"
    assert pattern_of(far) == Ask("one_type", "kpi_report", None)
    assert pattern_of(behind).pattern == "two_types"
    assert pattern_of(close.model_copy(update={"confidence_pct": 60})).pattern == "one_type"
    assert pattern_of(close.model_copy(update={"second_type": "unknown"})).pattern == "one_type"


def test_a_classification_without_a_second_type_still_parses() -> None:
    found = parse_classification('{"email_type": "complaint", "confidence_pct": 55}')
    assert found.second_type is None
    assert parse_classification('{"email_type": "x", "confidence_pct": 55}').email_type == "unknown"


def test_the_thread_headers_chain_the_references_once() -> None:
    thread = Threaded("a@x", "s", "t", "<2@x>", "<1@x> <2@x>")
    assert chain(thread) == "<1@x> <2@x>"


# Unit tests for M6 and M7: their words and layout, the pattern rule and the thread headers.
