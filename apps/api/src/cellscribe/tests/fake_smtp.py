import socketserver
import threading
from collections.abc import Iterator
from contextlib import contextmanager


class Handler(socketserver.StreamRequestHandler):
    server: "Server"

    def reply(self, line: str) -> None:
        self.wfile.write(line.encode() + b"\r\n")

    def handle(self) -> None:
        self.reply("220 fake ready")
        refuse = self.server.refuse
        while line := self.rfile.readline().decode().strip():
            word = line.split(" ", 1)[0].upper()
            if word in ("EHLO", "HELO", "MAIL"):
                self.reply("250 ok")
            elif word == "RCPT":
                self.reply(refuse or "250 ok")
            elif word == "DATA":
                self.reply("354 go")
                self.server.messages.append(self.read_data())
                self.reply("250 queued")
            elif word == "QUIT":
                self.reply("221 bye")
                return
            else:
                self.reply("250 ok")

    def read_data(self) -> str:
        lines = []
        while (line := self.rfile.readline().decode()) != ".\r\n":
            lines.append(line)
        return "".join(lines)


class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True
    messages: list[str]
    refuse: str


@contextmanager
def fake_smtp(refuse: str = "") -> Iterator[Server]:
    server = Server(("127.0.0.1", 0), Handler)
    server.messages, server.refuse = [], refuse
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        yield server
    finally:
        server.shutdown()
        server.server_close()


# A tiny SMTP server for tests: keeps each message's data, and can refuse every recipient with a code.
