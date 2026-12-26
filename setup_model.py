"""Explicit one-time installation. Inference itself is offline."""

import hashlib
from pathlib import Path
import shutil
from urllib.request import urlopen

MODEL = Path.home() / ".golden-egg" / "models" / "Qwen3-0.6B-Q4_0.gguf"
SHA = "da2572f16c06133561ce56accaa822216f2391ef4d37fba427801cd6736417d4"
URL = (
    "https://huggingface.co/ggml-org/Qwen3-0.6B-GGUF/resolve/afe8ad3577aa22500b3cd1c880f153b3b0e1cae8/"
    + MODEL.name
)


def verified(path):
    if not path.is_file() or path.stat().st_size != 428970080:
        return False
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest() == SHA


if __name__ == "__main__":
    MODEL.parent.mkdir(parents=True, exist_ok=True)
    if not verified(MODEL):
        tmp = MODEL.with_suffix(".part")
        with urlopen(URL, timeout=100) as r, tmp.open("wb") as f:
            shutil.copyfileobj(r, f, 1024 * 1024)
        if not verified(tmp):
            raise ValueError("Model checksum mismatch")
        tmp.replace(MODEL)
    print("Verified", MODEL.name)
