"""Run the cactus command line, refusing to start if its telemetry is on.

With NETLOG=file set, every address the Python process looks up or connects to
is appended to that file, so a run can be checked for what it reached.
"""
import os
import sys

if os.environ.get("CACTUS_TELEMETRY") != "0" or not os.environ.get("DO_NOT_TRACK"):
    sys.exit("run this through train/cactus.sh, which turns the package's telemetry off")

log = os.environ.get("NETLOG")
if log:
    def note(event, args):
        if event in ("socket.connect", "socket.getaddrinfo"):
            with open(log, "a", encoding="utf-8") as f:
                f.write(f"{event} {args[1] if event == 'socket.connect' else args[0]}\n")

    sys.addaudithook(note)

from cactus import _telemetry  # noqa: E402

if _telemetry._enabled():
    sys.exit("cactus telemetry reports itself enabled; not running")

from cactus.cli import main  # noqa: E402

sys.argv = ["cactus", *sys.argv[1:]]
sys.exit(main())
