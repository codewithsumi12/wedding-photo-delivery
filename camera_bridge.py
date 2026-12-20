#!/usr/bin/env python3
"""
Camera Bridge — Wedding Photo Delivery (Live Camera FTP)

Camera seedha website se connect nahi hota. Flow ye hai:

    Camera --Wi-Fi/hotspot FTP--> Laptop Bridge --internet--> Website gallery

Ye script photographer ke Windows/Mac/Linux laptop par chalti hai aur do
tareeke se photos leti hai:

  1. FTP mode   : Camera Auto FTP Transfer se JPEG is laptop par bhejta hai.
                  (pyftpdlib chahiye:  pip install -r requirements.txt)
  2. Watch mode : Ek folder watch hota hai. Us folder me photo dalte hi
                  (card reader / phone se copy karke) auto-upload ho jati hai.
                  Ye bina-FTP camera ke liye fallback hai. Sirf stdlib chahiye.

Har nayi JPEG SITE_API_URL par multipart upload hoti hai. Settings .env se
aati hain (bridge/.env.example dekho). Koi asli password is file me mat likho.
"""

from __future__ import annotations

import argparse
import json
import mimetypes
import os
import socket
import sys
import time
import urllib.request
import uuid
from pathlib import Path

HERE = Path(__file__).resolve().parent
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png"}


def load_env(path: Path) -> dict:
    """Tiny .env loader (stdlib only). Existing environment wins."""
    values = {}
    if path.exists():
        for line in path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            values[key.strip()] = value.strip().strip('"').strip("'")
    for key, value in values.items():
        os.environ.setdefault(key, value)
    return values


def local_ip() -> str:
    """Laptop ka hotspot/Wi-Fi IP — yahi camera me FTP server address dalega."""
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
            sock.connect(("8.8.8.8", 80))
            return sock.getsockname()[0]
    except OSError:
        return "127.0.0.1"


def upload_photo(path: Path, api_url: str, event_code: str, api_token: str) -> bool:
    """Ek JPEG website API par multipart POST karo."""
    if not api_url:
        print(f"[bridge] SITE_API_URL set nahi hai, upload skip: {path.name}")
        print("[bridge] bridge/.env me SITE_API_URL dalo (see .env.example).")
        return False

    boundary = "----bridge" + uuid.uuid4().hex
    mime = mimetypes.guess_type(path.name)[0] or "image/jpeg"
    body = b"".join(
        [
            f"--{boundary}\r\n".encode(),
            f'Content-Disposition: form-data; name="event_code"\r\n\r\n{event_code}\r\n'.encode(),
            f"--{boundary}\r\n".encode(),
            (
                f'Content-Disposition: form-data; name="photo"; '
                f'filename="{path.name}"\r\nContent-Type: {mime}\r\n\r\n'
            ).encode(),
            path.read_bytes(),
            f"\r\n--{boundary}--\r\n".encode(),
        ]
    )
    request = urllib.request.Request(api_url, data=body, method="POST")
    request.add_header("Content-Type", f"multipart/form-data; boundary={boundary}")
    if api_token:
        request.add_header("Authorization", f"Bearer {api_token}")
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            print(f"[bridge] Upload ho gayi: {path.name} (HTTP {response.status})")
            return True
    except Exception as exc:  # network/API error — photo folder me rehti hai
        print(f"[bridge] Upload fail: {path.name} — {exc}")
        return False


def watch_folder(folder: Path, api_url: str, event_code: str, api_token: str,
                 interval: float = 2.0) -> None:
    """Folder-watch fallback: nayi photo aate hi upload karo."""
    folder.mkdir(parents=True, exist_ok=True)
    seen = {p.resolve() for p in folder.iterdir() if p.suffix.lower() in IMAGE_EXTENSIONS}
    print(f"[bridge] Folder watch ON: {folder}")
    print("[bridge] Is folder me JPEG dalo, auto-upload ho jayegi. Band karne ke liye Ctrl+C.")
    try:
        while True:
            for path in sorted(folder.iterdir()):
                if path.suffix.lower() not in IMAGE_EXTENSIONS:
                    continue
                resolved = path.resolve()
                if resolved in seen:
                    continue
                # File copy complete hone do (size stable ho jaye).
                size = path.stat().st_size
                time.sleep(0.5)
                if path.stat().st_size != size:
                    continue
                seen.add(resolved)
                upload_photo(path, api_url, event_code, api_token)
            time.sleep(interval)
    except KeyboardInterrupt:
        print("\n[bridge] Band kar diya.")


def run_ftp_server(folder: Path, host: str, port: int, username: str,
                   password: str, api_url: str, event_code: str,
                   api_token: str) -> None:
    """Camera se FTP par JPEG lo, aate hi website par upload karo."""
    try:
        from pyftpdlib.authorizers import DummyAuthorizer
        from pyftpdlib.handlers import FTPHandler
        from pyftpdlib.servers import FTPServer
    except ImportError:
        print("[bridge] FTP mode ke liye pyftpdlib chahiye.")
        print("[bridge] Chalao:  pip install -r requirements.txt")
        print("[bridge] Tab tak folder-watch mode use kar sakte ho: --mode watch")
        sys.exit(1)

    folder.mkdir(parents=True, exist_ok=True)

    class BridgeHandler(FTPHandler):
        def on_file_received(self, file_path):  # camera ne photo bhej di
            path = Path(file_path)
            if path.suffix.lower() in IMAGE_EXTENSIONS:
                print(f"[bridge] Camera se photo aayi: {path.name}")
                upload_photo(path, api_url, event_code, api_token)

    authorizer = DummyAuthorizer()
    authorizer.add_user(username, password, str(folder), perm="elradfmw")
    handler = BridgeHandler
    handler.authorizer = authorizer
    handler.banner = "Wedding Photo Delivery camera bridge ready hai."

    server = FTPServer((host, port), handler)
    print("[bridge] FTP server ON hai. Camera me ye dalo:")
    print(f"         Server   : {local_ip()}")
    print(f"         Port     : {port}")
    print(f"         Username : {username}")
    print("         Password : .env wala FTP_PASSWORD")
    print("[bridge] Camera aur laptop ek hi hotspot/Wi-Fi par rakho.")
    print("[bridge] Band karne ke liye Ctrl+C.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n[bridge] Band kar diya.")


def main() -> None:
    load_env(HERE / ".env")

    parser = argparse.ArgumentParser(description="Wedding Photo Delivery camera bridge")
    parser.add_argument("--mode", choices=["ftp", "watch"], default="ftp",
                        help="ftp = camera se live, watch = folder-watch fallback")
    parser.add_argument("--watch-dir", default=os.getenv("WATCH_DIR", str(HERE / "incoming")),
                        help="Folder jahan photos aayengi")
    parser.add_argument("--host", default="0.0.0.0")
    parser.add_argument("--port", type=int, default=int(os.getenv("FTP_PORT", "2121")))
    args = parser.parse_args()

    api_url = os.getenv("SITE_API_URL", "")
    event_code = os.getenv("EVENT_CODE", "")
    api_token = os.getenv("SITE_API_TOKEN", "")
    folder = Path(args.watch_dir)

    if args.mode == "watch":
        watch_folder(folder, api_url, event_code, api_token)
    else:
        username = os.getenv("FTP_USERNAME", "wedding-live")
        password = os.getenv("FTP_PASSWORD", "")
        if not password:
            print("[bridge] .env me FTP_PASSWORD set karo (koi strong password rakho).")
            print("[bridge] Example ke liye bridge/.env.example dekho.")
            sys.exit(1)
        run_ftp_server(folder, args.host, args.port, username, password,
                       api_url, event_code, api_token)


if __name__ == "__main__":
    main()
