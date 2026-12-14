import argparse
import base64
import json
import sys
from datetime import UTC, datetime
from pathlib import Path

from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey


def b64(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).decode("ascii").rstrip("=")


def canonical(payload: dict) -> bytes:
    return json.dumps(
        payload, sort_keys=True, separators=(",", ":"), ensure_ascii=False
    ).encode("utf-8")


def generate_keys(directory: Path) -> None:
    key = Ed25519PrivateKey.generate()
    private = key.private_bytes(
        serialization.Encoding.Raw,
        serialization.PrivateFormat.Raw,
        serialization.NoEncryption(),
    )
    public = key.public_key().public_bytes(
        serialization.Encoding.Raw, serialization.PublicFormat.Raw
    )
    directory.mkdir(parents=True, exist_ok=True)
    private_path = directory / "licence-signing.key"
    private_path.write_text(b64(private) + "\n")
    private_path.chmod(0o600)
    (directory / "licence-public.key").write_text(b64(public) + "\n")
    print(
        f"Wrote {private_path} (keep it offline) and {directory / 'licence-public.key'}"
    )


def parse_when(value: str) -> str:
    moment = datetime.fromisoformat(value)
    if moment.tzinfo is None:
        moment = moment.replace(tzinfo=UTC)
    return moment.isoformat()


def sign(args: argparse.Namespace) -> None:
    seed = Path(args.key).read_text().strip()
    key = Ed25519PrivateKey.from_private_bytes(
        base64.urlsafe_b64decode(seed + "=" * (-len(seed) % 4))
    )
    limits = {
        name: int(value) for name, value in (item.split("=", 1) for item in args.limit)
    }
    payload = {
        "licence_id": args.licence_id,
        "customer": args.customer,
        "issued_at": parse_when(args.issued_at)
        if args.issued_at
        else datetime.now(UTC).isoformat(),
        "expires_at": parse_when(args.expires_at),
        "limits": limits,
        "features": list(args.feature),
    }
    document = {"payload": payload, "signature": b64(key.sign(canonical(payload)))}
    Path(args.out).write_text(json.dumps(document, indent=2, sort_keys=True) + "\n")
    print(f"Wrote {args.out}")


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Create an Ed25519 key pair or sign a CellScribe licence."
    )
    sub = parser.add_subparsers(dest="command", required=True)
    keys = sub.add_parser("keygen", help="write a new key pair")
    keys.add_argument("--dir", required=True)
    signer = sub.add_parser("sign", help="sign a licence file")
    signer.add_argument("--key", required=True, help="path of the private key file")
    signer.add_argument("--licence-id", required=True)
    signer.add_argument("--customer", required=True)
    signer.add_argument("--expires-at", required=True, help="ISO 8601 date or time")
    signer.add_argument("--issued-at")
    signer.add_argument(
        "--limit", action="append", default=[], help="name=number, repeatable"
    )
    signer.add_argument("--feature", action="append", default=[])
    signer.add_argument("--out", required=True)
    args = parser.parse_args()
    if args.command == "keygen":
        generate_keys(Path(args.dir))
    else:
        sign(args)
    return 0


if __name__ == "__main__":
    sys.exit(main())
# Writes an Ed25519 key pair and signs a licence file whose payload the API verifies.
