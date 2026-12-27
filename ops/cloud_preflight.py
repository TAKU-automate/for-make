"""Read-only public checks. No credentials, response bodies or session data are logged."""
import re
import subprocess
import sys
from urllib.error import HTTPError
from urllib.request import HTTPRedirectHandler, build_opener


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def probe(path, marker):
    try:
        with build_opener(NoRedirect).open("https://make.fun/" + path, timeout=15) as response:
            body = response.read(2_000_000).lower()
            ok = response.status == 200 and marker in body
            return ok, f"HTTP {response.status}, marker={ok}"
    except HTTPError as error:
        return False, f"HTTP {error.code}"
    except OSError as error:
        return False, type(error).__name__


def main():
    passed = True
    for command in (["node", "--version"], ["git", "--version"]):
        try:
            version = subprocess.check_output(command, stderr=subprocess.DEVNULL,
                                              text=True, timeout=5).strip()
            print(version)
            if command[0] == "node":
                match = re.fullmatch(r"v(\d+)\.(\d+)\.\d+", version)
                passed &= bool(match and tuple(map(int, match.groups())) >= (22, 18))
        except (OSError, subprocess.SubprocessError):
            print(command[0], "unavailable")
            passed = False
    print("Python", sys.version.split()[0])
    for path, marker in (("skill.md", b"make.fun"), ("terms", b"terms")):
        ok, result = probe(path, marker)
        print(path, result)
        passed &= ok
    print("Public checks only. Authentication, rules and entry eligibility require separate verification.")
    return 0 if passed else 1


if __name__ == "__main__":
    sys.exit(main())
