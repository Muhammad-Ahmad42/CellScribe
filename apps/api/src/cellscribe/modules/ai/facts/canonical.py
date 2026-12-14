import hashlib
import json

from cellscribe.modules.ai.types import Packet

SCHEMA_VERSION = 1


def canonical_json(packet: Packet) -> str:
    body = packet.model_dump(mode="json", exclude={"hash"})
    return json.dumps(body, sort_keys=True, separators=(",", ":"), ensure_ascii=False)


def packet_hash(packet: Packet) -> str:
    return hashlib.sha256(canonical_json(packet).encode("utf-8")).hexdigest()


def packet_from_json(body: object, digest: str) -> Packet:
    return Packet.model_validate({**(body if isinstance(body, dict) else {}), "hash": digest})


# Canonical JSON of a packet (sorted keys, no spaces) and its SHA-256, so the same facts always hash the same.
