import importlib.util
import io
import resource
import sys
import zipfile
from pathlib import Path
from types import ModuleType

from docx import Document
from pypdf import PdfReader, overwrite_configuration


def load_limits() -> ModuleType:
    spec = importlib.util.spec_from_file_location("document_limits", Path(__file__).with_name("limits.py"))
    if spec is None or spec.loader is None:
        raise ImportError("limits")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


limits = load_limits()


class RefusedError(Exception):
    pass


def limit_resources() -> None:
    resource.setrlimit(resource.RLIMIT_AS, (limits.CHILD_MEMORY_BYTES, limits.CHILD_MEMORY_BYTES))
    resource.setrlimit(resource.RLIMIT_CPU, (limits.CHILD_CPU_SECONDS, limits.CHILD_CPU_SECONDS))


def lower_pdf_limits() -> None:
    stream = limits.MAX_STREAM_BYTES
    overwrite_configuration(
        maximum_declared_stream_length=stream,
        array_based_stream_maximum_output_length=stream,
        jbig2_maximum_output_length=stream,
        lzw_maximum_output_length=stream,
        run_length_maximum_output_length=stream,
        zlib_maximum_output_length=stream,
        brotli_maximum_output_length=stream,
        image_maximum_buffer_size=stream,
        stream_decoding_work_maximum_length=limits.MAX_DECODING_WORK_BYTES,
    )


def accumulate(parts: list[str], room: int, text: str) -> int:
    parts.append(text[:room])
    return room - len(parts[-1])


def read_pdf(data: bytes) -> str:
    lower_pdf_limits()
    reader = PdfReader(io.BytesIO(data))
    if reader.is_encrypted or len(reader.pages) > limits.MAX_PAGES:
        raise RefusedError("encrypted or too long")
    parts: list[str] = []
    room = limits.MAX_TEXT_CHARS
    for page in reader.pages:
        room = accumulate(parts, room, (page.extract_text() or "") + "\n\n")
        if room <= 0:
            break
    return "".join(parts)


def read_docx(data: bytes) -> str:
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        if sum(each.file_size for each in archive.infolist()) > limits.MAX_UNPACKED_BYTES:
            raise RefusedError("too large when unpacked")
    document = Document(io.BytesIO(data))
    lines = [each.text for each in document.paragraphs]
    for table in document.tables:
        lines.extend(" | ".join(cell.text for cell in row.cells) for row in table.rows)
    return "\n\n".join(lines)


def main() -> int:
    limit_resources()
    data = sys.stdin.buffer.read()
    try:
        found = read_pdf(data) if sys.argv[1] == "pdf" else read_docx(data)
    except RefusedError as error:
        sys.stderr.write(str(error))
        return 2
    except Exception:
        sys.stderr.write("could not be read")
        return 2
    sys.stdout.buffer.write(found.encode("utf-8", "replace"))
    return 0


if __name__ == "__main__":
    sys.exit(main())


# The document reader, run as a child under python -I with memory and CPU limits and lowered stream limits.
