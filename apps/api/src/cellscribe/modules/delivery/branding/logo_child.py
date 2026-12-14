import io
import json
import resource
import sys

from PIL import Image

MAX_SIDE = 2000
MIN_HEIGHT = 80
MASTER_HEIGHT = 512
MAIL_BYTES = 20_000
FORMATS = {"PNG": "image/png", "JPEG": "image/jpeg"}
COLOUR_STEPS = (256, 64, 16)


class RefusedError(Exception):
    def __init__(self, code: str) -> None:
        super().__init__(code)
        self.code = code


def limit_resources() -> None:
    resource.setrlimit(resource.RLIMIT_AS, (1 << 30, 1 << 30))
    resource.setrlimit(resource.RLIMIT_CPU, (8, 8))


def opened(data: bytes) -> Image.Image:
    Image.MAX_IMAGE_PIXELS = MAX_SIDE * MAX_SIDE
    try:
        image = Image.open(io.BytesIO(data), formats=list(FORMATS))
    except (OSError, ValueError, Image.DecompressionBombError) as error:
        raise RefusedError("type") from error
    width, height = image.size
    if width < 1 or height < MIN_HEIGHT or width > MAX_SIDE or height > MAX_SIDE:
        raise RefusedError("dimensions")
    return image


def clean(image: Image.Image) -> Image.Image:
    try:
        image.load()
    except (OSError, ValueError, Image.DecompressionBombError) as error:
        raise RefusedError("undecodable") from error
    mode = "RGBA" if image.mode in ("RGBA", "LA", "PA") or "transparency" in image.info else "RGB"
    pixels = image.convert(mode)
    return Image.frombytes(mode, pixels.size, pixels.tobytes())


def scaled(image: Image.Image, height: int, *, shrink_only: bool = False) -> Image.Image:
    if image.height == height or (shrink_only and image.height < height):
        return image
    width = max(1, round(image.width * height / image.height))
    return image.resize((width, height), Image.Resampling.LANCZOS)


def png_bytes(image: Image.Image) -> bytes:
    out = io.BytesIO()
    image.save(out, format="PNG", optimize=True)
    return out.getvalue()


def mail_copy(image: Image.Image) -> bytes:
    small = scaled(image, MIN_HEIGHT)
    found = png_bytes(small)
    for colours in COLOUR_STEPS:
        if len(found) <= MAIL_BYTES:
            return found
        found = png_bytes(small.quantize(colours, method=Image.Quantize.FASTOCTREE))
    if len(found) > MAIL_BYTES:
        raise RefusedError("undecodable")
    return found


def run(data: bytes) -> bytes:
    source = opened(data)
    kind = FORMATS[str(source.format)]
    width, height = source.size
    image = clean(source)
    master = png_bytes(scaled(image, MASTER_HEIGHT, shrink_only=True))
    mail = mail_copy(image)
    head = {"media_type": kind, "width": width, "height": height, "master": len(master), "mail": len(mail)}
    return json.dumps(head).encode() + b"\n" + master + mail


def main() -> int:
    limit_resources()
    try:
        sys.stdout.buffer.write(run(sys.stdin.buffer.read()))
    except RefusedError as error:
        sys.stderr.write(error.code)
        return 2
    except (MemoryError, ValueError, OSError):
        sys.stderr.write("undecodable")
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())


# The logo decoder, run as a child under python -I with memory and CPU limits: validate, clean, re-encode.
