"""Offline capability check. Uses only synthetic prompts, no account access."""

import time, importlib.util, shutil
from pathlib import Path
from setup_model import MODEL, verified


def run():
    print("Ollama executable on PATH:", bool(shutil.which("ollama")))
    print("WebLLM installed in project:", Path("node_modules/@mlc-ai/web-llm").is_dir())
    if not importlib.util.find_spec("llama_cpp") or not verified(MODEL):
        print("No verified GGUF runtime available")
        return
    from llama_cpp import Llama

    start = time.perf_counter()
    model = Llama(model_path=str(MODEL), n_ctx=512, n_threads=3, verbose=False)
    print("Model load seconds", round(time.perf_counter() - start, 2))
    prompts = [
        (
            "BSE is said to be below its high. There is no history. Is a purchase justified?",
            "NO",
        ),
        ("A quote is delayed. Is it safe to call it live?", "NO"),
        ("A test rule is suspended. Can it generate a recommendation?", "NO"),
        (
            "One holding costs 60 rupees. The other costs 40. Is the largest weight 60 percent?",
            "YES",
        ),
        (
            "The available risk budget is 100 rupees and a stop costs 20 rupees per share, no fees. Is five shares within budget?",
            "YES",
        ),
        (
            "A journal records an opinion. Does this count as independently verified news?",
            "NO",
        ),
    ]
    correct = 0
    for i, (q, expected) in enumerate(prompts):
        start = time.perf_counter()
        answer = (
            model(
                "<|im_start|>user\n"
                + q
                + " Respond YES or NO only. /no_think<|im_end|>\n<|im_start|>assistant\n<think>\n\n</think>\n\n",
                temperature=0,
                max_tokens=8,
                stop=["<|im_end|>"],
            )["choices"][0]["text"]
            .strip()
            .upper()
            .strip(".")
        )
        correct += answer == expected
        print(i + 1, answer == expected, round(time.perf_counter() - start, 2))
    print("Correct", correct, "of", len(prompts))


if __name__ == "__main__":
    run()
