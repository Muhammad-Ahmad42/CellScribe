from dataclasses import dataclass
from datetime import UTC, datetime
from zoneinfo import ZoneInfo

from cellscribe.modules.delivery.emails import approval_words as words
from cellscribe.modules.workflow.service import Waiting


@dataclass(frozen=True)
class Frame:
    workspace_id: str
    workspace_name: str
    web: str
    zone: ZoneInfo
    reminder: bool


def stamp(moment: datetime, zone: ZoneInfo) -> str:
    local = moment.astimezone(zone)
    return f"{local.day} {local:%b %Y} · {local:%H:%M}"


def zone_line(zone: ZoneInfo) -> str:
    offset = datetime.now(UTC).astimezone(zone).strftime("%z")
    return f"Times in {zone.key} · UTC{offset[:3]}:{offset[3:]}"


def waited(moment: datetime) -> str:
    minutes = max(1, int((datetime.now(UTC) - moment).total_seconds() // 60))
    if minutes < 60:
        return f"{minutes} minute{'s' if minutes != 1 else ''}"
    hours = round(minutes / 60)
    return f"{hours} hour{'s' if hours != 1 else ''}"


def path_of(item: Waiting, frame: Frame) -> str:
    template = words.words_for(item.subject_type)[4]
    base = f"{frame.web}/w/{frame.workspace_id}/"
    try:
        return base + template.format(**item.info.target_params)
    except KeyError:
        return base + "approvals"


def check_text(item: Waiting) -> str | None:
    check = item.info.number_check
    if check is None:
        return None
    text = f"{check.matched} of {check.total} figures match"
    if check.held_back:
        noun = "figure" if check.held_back == 1 else "figures"
        text += f" · {check.held_back} {noun} held back"
    return text


def facts(item: Waiting, frame: Frame) -> list[tuple[str, str]]:
    info = item.info
    rows = [(words.words_for(item.subject_type)[2], info.title)]
    rows += [("Severity", info.severity.capitalize())] if info.severity else []
    rows += [("Impact", info.detail)] if info.detail and item.subject_type == "note" else []
    rows += [("Number check", check)] if (check := check_text(item)) else []
    rows += [("Why it waits", info.why)] if info.why else []
    rows.append(("Waiting since", stamp(item.requested_at, frame.zone)))
    rows += [("Expires", stamp(item.expires_at, frame.zone))] if item.expires_at else []
    return rows


def why_line(item: Waiting, frame: Frame) -> str:
    plural = words.words_for(item.subject_type)[1]
    template = words.REASONS[item.reason]
    return "You get this because " + template.format(types=plural, workspace=frame.workspace_name) + "."


def single(item: Waiting, frame: Frame) -> dict[str, object]:
    article, _, _, button, _ = words.words_for(item.subject_type)
    lead = f"It has waited {waited(item.requested_at)}. " if frame.reminder else ""
    heading = (
        f"{article} still waits for your approval" if frame.reminder else f"{article} waits for your approval"
    )
    subject = f"Reminder: {article.lower()} waits for your approval" if frame.reminder else heading
    return {
        "subject": f"{subject}: {item.info.title}",
        "heading": heading,
        "paragraph": lead + words.PARAGRAPHS.get(item.subject_type, words.GENERIC),
        "decide": words.DECIDE,
        "rows": facts(item, frame),
        "digest": [],
        "more": 0,
        "button": button,
        "url": path_of(item, frame),
        "why": why_line(item, frame),
    }


def noun(item: Waiting) -> str:
    return words.words_for(item.subject_type)[0].split(" ", 1)[1].capitalize()


def digest(items: list[Waiting], frame: Frame) -> dict[str, object]:
    shown = items[: words.MAX_DIGEST]
    lines = [
        {
            "title": f"{noun(each)} · {each.info.title}",
            "detail": f"waiting since {stamp(each.requested_at, frame.zone)}",
            "url": path_of(each, frame),
            "button": words.words_for(each.subject_type)[3],
        }
        for each in shown
    ]
    heading = f"{len(items)} items wait for your approval"
    prefix = "Reminder: " if frame.reminder else ""
    return {
        "subject": prefix + heading,
        "heading": heading,
        "paragraph": words.DIGEST,
        "decide": "",
        "rows": [],
        "digest": lines,
        "more": len(items) - len(shown),
        "button": "Open approvals",
        "url": f"{frame.web}/w/{frame.workspace_id}/approvals",
        "why": why_line(items[0], frame),
    }


def view(items: list[Waiting], frame: Frame) -> dict[str, object]:
    body = single(items[0], frame) if len(items) == 1 else digest(items, frame)
    prefs = f"{frame.web}/account/notification-preferences?workspace={frame.workspace_id}"
    return {
        **body,
        "zone": zone_line(frame.zone),
        "workspace": frame.workspace_name,
        "preferences": prefs,
    }


# M8's values: one approval in the single form, two or more as a digest of up to 20, with a reminder's lead.
