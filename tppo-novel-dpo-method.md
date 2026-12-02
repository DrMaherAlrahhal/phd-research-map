# New method: Twin-Premise Preference Optimization (TPPO) for medical VLM hallucination

## The problem in one sentence
Medical VLMs **accept false premises**: asked "Is there a mass in this brain?" they say "yes" even when there is none. Training them to say "no" (with SFT or DPO) makes them **say "no" to everything**, so real findings get rejected. This is over-refusal, also called the commission–omission trade-off.

## Base paper and its gap
**MedHallTune** (IEEE TMI 2026, code and data public). It gives each image **trap questions** (false premise, 3 types) and **normal questions** (true premise).
- The authors only use **SFT** (supervised fine-tuning).
- They write that other mitigation methods "can be evaluated" but **were not tried**.
- Their ablation shows that training on only one kind of question hurts. Their fix is just to **mix** both kinds; nothing ties the two kinds together.

Standard **DPO** and its multimodal versions (mDPO, MMedPO) treat each question **on its own**. A model can lower the DPO loss on trap questions by learning **"always reject"**, and nothing in the loss stops that.

---

## Novelty 1: Twin-Premise Coupled Loss
For the same image `I`, build a **twin pair** about the same finding:
- `q⁺` = true-premise question ("Is the liver lesion hypodense?", answer: yes)
- `q⁻` = false-premise twin ("Is the liver lesion hyperdense?", answer: no)

Define the model's **rejection score**, how much more the model (relative to the reference model) prefers to reject than to confirm:

```
d(q, I) = [log πθ(y_reject | q, I) − log πref(y_reject | q, I)]
        − [log πθ(y_confirm | q, I) − log πref(y_confirm | q, I)]
```

**TPPO loss:**
```
L_TPPO = − log σ( β · d(q⁻, I) )                 # reject the false premise
         − log σ( −β · d(q⁺, I) )                # confirm the true premise
         − λ · log σ( β · [d(q⁻, I) − d(q⁺, I)] ) # ★ coupling: decision must FLIP between twins
```

**What is new:** the third term. The model is rewarded only when its decision **changes with the truth of the premise** for the **same image and the same finding**. "Always reject" makes `d(q⁻) ≈ d(q⁺)`, so the coupling term punishes it. Standard DPO has no term that links two questions.

## Novelty 2: Hallucination-Type Adaptive Margin
MedHallTune labels three trap types, and the paper shows they differ in difficulty: "non-existent object" is the hardest.
- For each type `t`, keep a running **preference accuracy** `acc_t`: the share of training pairs of that type where the model currently prefers the correct answer.
- Add a margin that grows when a type is hard:
  `γ_t = γ₀ · (1 − acc_t)`, used inside the sigmoid as `σ(β·d − γ_t)`.

**What is new:** the margin adapts **online** to the **clinical hallucination type**. It puts training effort on the types where the model fails most, instead of using a single fixed β for everything.

**Final loss:** `L = L_TPPO(with γ_t) + α · L_SFT(chosen)`. The small SFT term keeps answers fluent, as is common in DPO practice.

---

## How the training data are built (all from MedHallTune)
1. **`q⁻` and the correct answer:** the trap questions, which already have answers and a "Reason".
2. **Rejected answer for `q⁻`:** sample the base model (on-policy). Keep the answers where it **accepts the false premise**. If there are not enough, generate a "sycophantic" answer.
3. **`q⁺` (twin):** a positive question on the **same image** about the same finding (MedHallTune pairs both kinds per image). If no match exists, rewrite `q⁻` with its premise corrected, using the "Reason" field.
4. **Rejected answer for `q⁺`:** a wrong "no, that is not present" answer, to cover over-refusal.

## Experiments
- **Models:** LLaVA-Med-v1.5-7B (MedHallTune's best fine-tuned model) and Qwen2.5-VL-7B, with LoRA.
- **Compared methods:**
  - Zero-shot
  - **SFT on MedHallTune** (the paper's baseline; numbers already published)
  - Standard DPO
  - mDPO (image-conditioned)
  - MMedPO (medical DPO)
  - **TPPO** (yours)
- **Ablation:** no coupling term (λ = 0); fixed margin vs type-adaptive margin.
- **Metrics:**
  - MedHallTune **N split** (hallucination: clinical accuracy and risk)
  - MedHallTune **P split** (over-refusal: must not drop)
  - **"Yes-ratio" / false-rejection rate** on true premises
  - Per-type breakdown
  - Zero-shot VQA-RAD, SLAKE, PathVQA
- **Expected result to show:** standard DPO raises N but lowers P (over-refusal). TPPO raises N **without** lowering P.

## Closest related work (for the novelty statement)
- **mDPO** (arXiv 2406.11839): conditions preferences on the image. It helps on false-premise questions, but treats each question separately.
- **Honest knowledge-boundary tuning** (arXiv 2604.26419): answer-versus-refusal boundary with DPO/ORPO. It works on the general domain and does not use twin-premise coupling.
- **Stage-wise / hard-grounding preference pairs** (arXiv 2605.16411): false-premise rejected answers, but no paired true premise.
- **MMedPO** (medical multimodal DPO): clinical weighting, not premise coupling.
- *A search in Dec 2026 found no DPO loss that explicitly couples true- and false-premise twins. Do a full search before submission.*

## One-sentence answer for the committee
> "I propose **Twin-Premise Preference Optimization**, a new DPO loss. It trains a medical VLM to **reject false premises and confirm true ones about the same image**, so it reduces hallucination without over-refusal. An **adaptive margin per hallucination type** focuses training on the hardest errors. Evaluated on MedHallTune (IEEE TMI 2026)."
