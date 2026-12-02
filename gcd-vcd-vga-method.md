# New method from VCD + VGA: Grounded Counterfactual Decoding (GCD)

**Type:** training-free (inference only), so it runs on a single GPU with a 7B model. No retraining.

## 1. Limitations of the two base methods
| | VCD (CVPR 2024) | VGA (CVPR 2026) |
|---|---|---|
| What it does | Subtracts the prediction from a **globally noised image** from the real-image prediction | Finds **where to look** (grounding map from the model's own visual tokens) and boosts attention there |
| L1 | **Blind counterfactual:** noise is spread over the whole image and doesn't know *where* the evidence is. A noisy image still keeps coarse shapes, so the "habit-only" estimate is impure. | **Never verified:** the map is trusted. If it points to the wrong region, VGA *reinforces* the wrong evidence. |
| L2 | **Applied to every token:** contrast also hits words like "the" and "of", which hurts fluency, and costs **2× compute** | **Static and fixed strength:** the map is computed **once** before answering (seen in its code) with a fixed coefficient, so it can't follow a multi-finding answer or report |
| L3 | **Medical risk:** in medicine the habit answer ("no abnormality", "normal") is often *correct*. Subtracting it blindly can push toward false findings. | Can only **boost**, never **test**, whether a word depends on the image |

**Key observation:** VGA knows **where** the evidence is but never tests it. VCD **tests** evidence but doesn't know **where**. Each one covers the other's weakness.

---

## 2. The proposed method: GCD, with two components

### Component 1: Grounded counterfactual (VGA's map makes VCD's test targeted)
At decoding step `t`:
1. Compute a grounding map `g_t` over the visual tokens, VGA-style (logit lens). It is computed for the **current medical phrase being written** (re-grounding at each new noun phrase), not once for the question. This fixes VGA L2.
2. Build a **targeted counterfactual image** `v̄_t`: **mask only the top-k% grounded patches**, replacing them with blurred or mean values. The rest of the image is untouched. This fixes VCD L1.
3. **Evidence score** for each candidate word `y`:
   `e_t(y) = log p(y | v, x, y<t) − log p(y | v̄_t, x, y<t)`
   - High `e_t` means the word **depends on that region**: real evidence.
   - `e_t ≈ 0` means the word appears even without the region: it comes from habit, so it is a likely hallucination.
   - This tests VGA's map instead of trusting it (fixes VGA L1).

### Component 2: Uncertainty-gated, confidence-weighted application
- **Gate:** apply the contrast only when the model is **uncertain** (next-word entropy `H_t > τ`) **and** the word is a **medical content word** (finding, location, size, attribute). For other words, use normal decoding. This fixes VCD L2: fluency is kept and compute is lower.
- **Final score:**
  `ℓ_t(y) = ℓ(y | v) + α_t · e_t(y)`, with `α_t = α · σ(H_t − τ)`
- **Confidence-weighted attention boost:** apply VGA's attention injection with strength proportional to **grounding confidence** `c_t` (how peaked `g_t` is and how large its evidence score is), not a fixed coefficient. This fixes VGA L1 and L2.
- **Medical safety (VCD L3):** because the counterfactual removes **only the grounded region**, a correct "no abnormality" answer is **not** penalised when no region supports a finding. An invented finding has `e_t ≈ 0` and is pushed down.

**Algorithm (per generated token):**
```
1. full pass → logits ℓ(v), entropy H_t
2. if H_t ≤ τ or token is not a medical content word → output argmax ℓ(v)   (no extra cost)
3. else:
     g_t ← grounding map for the current phrase (logit lens on visual tokens)
     v̄_t ← mask top-k% of g_t patches
     second pass → ℓ(v̄_t);  e_t = ℓ(v) − ℓ(v̄_t)
     c_t ← confidence(g_t, e_t);  inject VGA attention boost with strength ∝ c_t
     output argmax [ ℓ(v) + α_t · e_t ]
```

---

## 3. Novelty statement
> "GCD combines **where to look** (VGA) with **does the word depend on it** (VCD). It replaces VCD's blind global noise with a **grounded, region-targeted counterfactual**, re-computes grounding **per medical phrase**, and applies the contrast **only for uncertain medical content words**, with confidence-weighted guidance."

**Closest prior work (state the differences explicitly):**
- **ARCD**, anatomical region-guided contrastive decoding (AAAI 2026): needs **external anatomical masks**. GCD uses the model's own grounding and needs no masks.
- **CAST** (arXiv 2608.17427, 2026): selects a region of interest by **trying occlusions** (several forward passes). GCD finds the region in **one pass** (logit lens) and gates by uncertainty.
- **Naive VCD + VGA stacking:** used as an ablation baseline to show that the *integration* matters.
- *Do a full literature search before submission.*

## 4. Experiments
- **Models:** LLaVA-Med-v1.5-7B, Qwen2.5-VL-7B (VGA's code already supports Qwen2.5-VL and LLaVA).
- **Baselines:** greedy; VCD; VGA; VCD + VGA naive stacking; ARCD / CAST if code is available.
- **Data (public, small):**
  - **MedHallTune** test (P and N splits; GPT-4o judge about $15 per run)
  - **Med-POPE** built from **SLAKE** masks (0.22 GB). The masks also let you check whether `g_t` points to the right organ.
  - **VQA-RAD** (0.03 GB)
  - **IU X-Ray** (1.1 GB) for long reports, where dynamic re-grounding matters
- **Ablations:**
  - global noise vs grounded mask
  - static vs per-phrase grounding
  - with vs without the entropy gate
  - fixed vs confidence-weighted strength
- **Also report:** speed (tokens/s) compared with VCD's 2×, and the share of tokens that are gated.
