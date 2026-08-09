#!/usr/bin/env python3
import argparse
import base64
import json
import os
import urllib.error
import urllib.request
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
LOADED_ENV_FILES = []


def load_env_file(path: Path) -> None:
    if not path.is_file():
        return
    LOADED_ENV_FILES.append(str(path))
    for raw_line in path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        if key and key not in os.environ:
            os.environ[key] = value


def load_env() -> None:
    for candidate in [
        os.environ.get("PHOTOCONNECT_ENV_FILE", ""),
        "/volume1/Important_Private_Tokens/.env",
        str(ROOT / "php_api" / ".env"),
        str(ROOT / ".env"),
    ]:
        if candidate:
            load_env_file(Path(candidate))


def request_json(method: str, url: str, api_key: str, api_secret: str, payload: dict | None = None) -> tuple[int, str]:
    body = None if payload is None else json.dumps(payload).encode("utf-8")
    request = urllib.request.Request(url, data=body, method=method)
    request.add_header("Authorization", "Basic " + base64.b64encode(f"{api_key}:{api_secret}".encode()).decode())
    request.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(request, timeout=45) as response:
            return response.status, response.read().decode("utf-8", errors="replace")
    except urllib.error.HTTPError as error:
        return error.code, error.read().decode("utf-8", errors="replace")


def main() -> None:
    parser = argparse.ArgumentParser(description="Send a Mailjet API test email and print the API response.")
    parser.add_argument("--to", default="shanmuksaisrinivas27@gmail.com")
    parser.add_argument("--subject", default="Mailjet API test")
    parser.add_argument("--text", default="hello user")
    args = parser.parse_args()

    load_env()
    api_key = os.environ.get("SMTP_USERNAME", "")
    api_secret = os.environ.get("SMTP_PASSWORD", "")
    from_email = os.environ.get("SMTP_FROM_EMAIL", "")
    from_name = os.environ.get("SMTP_FROM_NAME", "")

    if not api_key or not api_secret:
        raise SystemExit("Missing SMTP_USERNAME or SMTP_PASSWORD in env.")
    if not from_email:
        raise SystemExit("Missing SMTP_FROM_EMAIL in env.")

    payload = {
        "Messages": [
            {
                "From": {"Email": from_email, "Name": from_name or from_email},
                "To": [{"Email": args.to}],
                "Subject": args.subject,
                "TextPart": args.text,
            }
        ]
    }

    if LOADED_ENV_FILES:
        print("Loaded env file(s): " + ", ".join(LOADED_ENV_FILES))
    print(f"Sending API test from {from_email} to {args.to}")

    status, text = request_json("POST", "https://api.mailjet.com/v3.1/send", api_key, api_secret, payload)
    print(f"HTTP status: {status}")
    try:
        parsed = json.loads(text)
        print(json.dumps(parsed, indent=2))
    except json.JSONDecodeError:
        print(text)


if __name__ == "__main__":
    main()
