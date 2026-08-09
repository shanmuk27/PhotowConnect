#!/usr/bin/env python3
import argparse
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


def integration_html() -> str:
    return """<!DOCTYPE html>
<html>
<body>
    <h2>Integration Successful</h2>
    <p>Hi there,</p>
    <p>If you are reading this message, your Resend API integration and Cloudflare DNS records are configured correctly and working as expected.</p>
    <p>Best regards,<br>The Supriya Digitals Team</p>
</body>
</html>
"""


def integration_text() -> str:
    return (
        "Integration Successful\n\n"
        "Hi there,\n\n"
        "If you are reading this message, your Resend API integration and Cloudflare DNS records "
        "are configured correctly and working as expected.\n\n"
        "Best regards,\n"
        "The Supriya Digitals Team"
    )


def send_email(args: argparse.Namespace) -> None:
    load_env()
    api_key = args.api_key or os.environ.get("RESEND_API_KEY", "")
    api_url = args.api_url or os.environ.get("RESEND_API_URL", "https://api.resend.com/emails")
    from_email = (
        args.from_email
        or os.environ.get("EMAIL_FROM_EMAIL", "")
        or os.environ.get("SMTP_FROM_EMAIL", "onboarding@supriyadigitals.store")
    )
    from_name = (
        args.from_name
        or os.environ.get("EMAIL_FROM_NAME", "")
        or os.environ.get("SMTP_FROM_NAME", "Supriya Digitals")
    )
    reply_to = args.reply_to or os.environ.get("EMAIL_REPLY_TO", from_email)

    if not api_key:
        raise SystemExit("Missing RESEND_API_KEY in env.")
    if not from_email:
        raise SystemExit("Missing sender email. Set EMAIL_FROM_EMAIL or pass --from-email.")

    payload = {
        "from": f"{from_name} <{from_email}>" if from_name else from_email,
        "to": [args.to],
        "reply_to": reply_to,
        "subject": args.subject,
        "html": integration_html(),
        "text": integration_text(),
    }

    print(f"Sending Resend API email from {payload['from']} to {args.to}")
    if LOADED_ENV_FILES:
        print("Loaded env file(s): " + ", ".join(LOADED_ENV_FILES))

    request = urllib.request.Request(
        api_url,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        },
        method="POST",
    )

    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            body = response.read().decode("utf-8", errors="replace")
            print("Email sent successfully.")
            if body:
                print(body)
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", errors="replace")
        raise SystemExit(f"Resend API failed with HTTP {exc.code}: {body}") from exc
    except urllib.error.URLError as exc:
        raise SystemExit(f"Resend API request failed: {exc.reason}") from exc


def main() -> None:
    parser = argparse.ArgumentParser(description="Send a Resend API test email.")
    parser.add_argument("--to", default="shanmuksaisrinivas27@gmail.com")
    parser.add_argument("--from-email", default="")
    parser.add_argument("--from-name", default="")
    parser.add_argument("--reply-to", default="")
    parser.add_argument("--subject", default="Your Integration Status Update")
    parser.add_argument("--api-key", default="")
    parser.add_argument("--api-url", default="")
    send_email(parser.parse_args())


if __name__ == "__main__":
    main()
