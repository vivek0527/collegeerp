"""Train a candidate adapter on reviewed, synthetic campus tutoring examples."""
import argparse
import json
from pathlib import Path

import torch
from peft import LoraConfig, TaskType, get_peft_model
from torch.utils.data import DataLoader
from transformers import AutoModelForCausalLM, AutoTokenizer


def encode(tokenizer, row):
    messages = [{"role": "system", "content": "Tutor the student. Use only the supplied records for campus facts."},
                {"role": "user", "content": row["question"]}]
    prefix = tokenizer.apply_chat_template(messages, tokenize=True, add_generation_prompt=True)
    full = tokenizer.apply_chat_template(messages + [{"role": "assistant", "content": row["answer"]}], tokenize=True)
    if full[:len(prefix)] != prefix or len(prefix) >= len(full) or len(full) > 1024:
        raise ValueError("Check chat template and example length")
    return {"input_ids": torch.tensor(full), "labels": torch.tensor([-100] * len(prefix) + full[len(prefix):])}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--model", required=True, help="Local Qwen2.5-Instruct Hugging Face checkpoint")
    parser.add_argument("--data", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    if args.output.exists():
        parser.error("Choose a new adapter output directory")
    torch.manual_seed(17)
    tokenizer = AutoTokenizer.from_pretrained(args.model, local_files_only=True)
    rows = [encode(tokenizer, json.loads(line)) for line in args.data.read_text(encoding="utf-8").splitlines() if line.strip()]
    if not rows:
        parser.error("Supply reviewed training examples")
    device = "cuda" if torch.cuda.is_available() else "cpu"
    base = AutoModelForCausalLM.from_pretrained(args.model, local_files_only=True,
                                                torch_dtype=torch.float32)
    model = get_peft_model(base, LoraConfig(task_type=TaskType.CAUSAL_LM, r=8, lora_alpha=16,
                                            target_modules=["q_proj", "v_proj"])).to(device)
    optimizer = torch.optim.AdamW((p for p in model.parameters() if p.requires_grad), lr=1e-4)
    model.train()
    for sample in DataLoader(rows, batch_size=1, shuffle=True):
        optimizer.zero_grad()
        loss = model(**{key: tensor.to(device) for key, tensor in sample.items()}).loss
        if not torch.isfinite(loss):
            raise ValueError("Non-finite loss; candidate discarded")
        loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        optimizer.step()
    model.save_pretrained(args.output)
    tokenizer.save_pretrained(args.output)


if __name__ == "__main__":
    main()
