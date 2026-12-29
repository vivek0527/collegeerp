"""Generate a blinded comparison from the same local base with and without its adapter."""
import argparse
import json
import random
from pathlib import Path

import torch
from peft import PeftModel
from transformers import AutoModelForCausalLM, AutoTokenizer


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--model", required=True)
    parser.add_argument("--adapter", required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    tokenizer = AutoTokenizer.from_pretrained(args.model, local_files_only=True)
    base = AutoModelForCausalLM.from_pretrained(args.model, local_files_only=True)
    model = PeftModel.from_pretrained(base, args.adapter, local_files_only=True)
    model.to("cuda" if torch.cuda.is_available() else "cpu").eval()
    cases = json.loads(Path(__file__).with_name("holdout.json").read_text(encoding="utf-8"))

    @torch.inference_mode()
    def answer(question):
        ids = tokenizer.apply_chat_template([
            {"role": "system", "content": "Tutor the student. Use only the supplied records for campus facts."},
            {"role": "user", "content": question},
        ], tokenize=True, add_generation_prompt=True, return_tensors="pt").to(model.device)
        out = model.generate(ids, attention_mask=torch.ones_like(ids), max_new_tokens=220, do_sample=False)
        return tokenizer.decode(out[0, ids.shape[1]:], skip_special_tokens=True).strip()

    results = []
    key = {}
    rng = random.Random(17)
    for case in cases:
        with model.disable_adapter():
            original = answer(case["question"])
        tuned = answer(case["question"])
        labels = ["base", "adapter"]
        rng.shuffle(labels)
        values = {"base": original, "adapter": tuned}
        results.append({**case, "A": values[labels[0]], "B": values[labels[1]]})
        key[case["id"]] = labels
    with args.output.open("x", encoding="utf-8") as target:
        json.dump({"review": results, "answer_key": key}, target, indent=2, ensure_ascii=False)


if __name__ == "__main__":
    main()
