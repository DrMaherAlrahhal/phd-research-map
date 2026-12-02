# Paper 1: GCD (Grounded Counterfactual Decoding), full experiment plan

**Goal:** show that GCD beats its two base methods, **VGA (CVPR 2026)** and **ARCD (AAAI 2026)**:
- first on **their own benchmarks** (a fair comparison on home ground),
- then in the **medical setting** (the target application).

**Type:** training-free; inference only.

---

## 1. Models
| Model | Why | Used in |
|---|---|---|
| **LLaVA-1.5-7B** | VGA's main model; its published numbers can be reproduced | Stage A (general) |
| **Qwen2.5-VL-7B-Instruct** | Supported by VGA's code; modern general VLM | Stage A + Stage B |
| **Phi-3.5V-Med** (+ SLAKE fine-tuned LoRA) | ARCD's own model; its published numbers can be reproduced | Stage B (medical) |
| **LLaVA-Med-v1.5-7B** | Standard medical VLM; also used by CCD (Paper 2) | Stage B (medical) |

Porting needed:
- VGA's attention hook → Phi-3.5V and LLaVA-Med (Mistral).
- ARCD's mask guidance → Qwen2.5-VL and LLaVA-Med.
- GCD is implemented once, as a generic hook on visual-token attention and logits.

## 2. Datasets
### Stage A: general (VGA's home benchmarks)
| Dataset | Content | Size | Metric |
|---|---|---|---|
| **POPE** (MSCOCO, A-OKVQA, GQA × random/popular/adversarial) | each subset 3,000 questions on 500 images; VGA reports the average of the 3 sources | COCO + GQA images | Accuracy, F1 (+ yes-ratio) |
| **CHAIR** | 500 random MSCOCO images (test) + 500 more for tuning, "describe the image" | ≈0.2 GB | CHAIR_S, CHAIR_I, F1 |
| **AMBER** | 1,004 images, 14,216 questions (object, attribute, relation) | small | CHAIR, Cover, Hal, Cog, Acc/Prec/Rec/F1, AMBER = (1 − CHAIR + F1)/2 |

### Stage B: medical (ARCD's home benchmarks + hallucination benchmarks)
| Dataset | Content | Size | Metric | Access |
|---|---|---|---|---|
| **SLAKE (EN)** | 642 CT/MRI/X-ray images, ≈14k QA, **organ/disease masks** (used by ARCD) | 0.22 GB | Closed accuracy, open recall | Open |
| **Med-POPE (built by me from SLAKE masks)** | Yes/no "Is there a {organ/lesion}?" with random/popular/adversarial negatives | from SLAKE | Accuracy, F1, **yes-ratio** | Open |
| **VQA-RAD** | 315 images, ≈3.5k QA | 0.03 GB | Closed and open accuracy | Open |
| **MedHallTune test** | 200 images, 2,238 Qs (trap N / normal P), 3 hallucination types | small | GPT-4o clinical scores (≈$15 per run) | Open |
| **ProbMed** | 6.3k images, adversarial negated/hallucinated questions | ≥0.41 GB | Accuracy on adversarial pairs | Open |
| *MIMIC-CXR-VQA* (used by ARCD) | Chest X-ray VQA | needs MIMIC images | Accuracy | **Credentialed, optional** |

**Total open data: about 3 GB.**

## 3. Methods compared
| Method | What it needs | Role |
|---|---|---|
| Greedy decoding | — | Lower bound |
| VCD (CVPR 2024) | — | Classic contrastive decoding |
| PAI / PAI_CD, VAF (ClearSight), TARAC | — | **VGA's own baselines** (attention-based); include at least PAI for a like-for-like Stage A table |
| **VGA** (CVPR 2026) | — | Base paper 1 |
| **ARCD + ground-truth mask** | SLAKE / COCO masks or boxes | Base paper 2, **oracle upper bound** |
| **ARCD + predicted mask** (MedSAM / box detector) | Segmentation model | Base paper 2, **realistic** |
| VCD + VGA stacked | — | Shows the integration matters |
| **GCD (mine)** | **Nothing** (self-grounded) | Proposed |

---

## 4. Experiments
**E0. Reproduce the base papers.**
- VGA on LLaVA-1.5-7B (POPE, CHAIR).
- ARCD on Phi-3.5V-Med (SLAKE).
- Target: within about 1 point of their papers. This proves the setup is correct.

**E1. Stage A: general benchmarks (VGA's home ground).**
- POPE / CHAIR / AMBER with LLaVA-1.5-7B and Qwen2.5-VL-7B.
- All methods. ARCD uses COCO ground-truth boxes as its region.
- *Claim:* GCD ≥ VGA without masks, and close to ARCD-with-boxes.

**E2. Stage B: medical main table (ARCD's home ground + hallucination benchmarks).**
- Models: 3 (Phi-3.5V-Med, LLaVA-Med-v1.5, Qwen2.5-VL).
- Datasets: SLAKE, Med-POPE, VQA-RAD, MedHallTune, ProbMed.
- *Claim:* GCD beats VGA and ARCD with predicted masks, and approaches ARCD with ground-truth masks, **with no annotation**.

**E3. Mask-dependency study (ARCD's weakness).**
- Run ARCD with: ground-truth mask → predicted mask → shifted or eroded mask → random mask → no mask.
- GCD stays the same across all settings.
- *Claim:* ARCD degrades with imperfect masks; GCD needs none.

**E4. Grounding quality (VGA's weakness).**
- Compare the VGA map and the GCD-verified map against SLAKE organ masks: pointing-game hit rate, IoU of the top-k region.
- *Claim:* checking the region makes the grounding more correct.

**E5. Ablations of GCD (one change at a time).**
- (a) Global noise (VCD-style) vs **grounded region masking**
- (b) **Static** map (as in VGA) vs **per-phrase** re-grounding
- (c) **Entropy gate** on/off
- (d) **Fixed** vs **confidence-weighted** strength
- (e) Masking only the attention boost vs only the contrast vs both

**E6. Sensitivity analysis.**
- α (contrast strength), τ (gate threshold), k% (patches hidden)
- Mask fill: blur, mean or zero
- Which layers the boost is applied to

**E7. Breakdowns.**
- MedHallTune by hallucination type (invented object / wrong attribute / wrong knowledge)
- SLAKE by modality (CT / MRI / X-ray) and question type (organ, abnormality, position)

**E8. Over-refusal check.**
- Yes-ratio and recall on true premises: MedHallTune **P split**, Med-POPE positive questions.
- *Claim:* GCD lowers hallucination **without** turning into "always no".

**E9. Efficiency.**
- Latency per answer, tokens/s, GPU memory, % of tokens gated.
- *Claim:* GCD is much cheaper than VCD (2×) because it checks only uncertain medical words.

**E10. Qualitative analysis.**
- Example figures: image → VGA map vs GCD map → answers from each method.
- Include failure cases, so limitations are shown honestly.

**E11. Statistical reliability.**
- Bootstrap 95% confidence intervals on every main table.
- Significance test (McNemar) for GCD vs the best baseline on yes/no datasets.

---

## 5. Compute and cost
- **GPU:** one 24–48 GB GPU (7B models, fp16 or 4-bit). No training.
- **Cost:** free metrics everywhere, except the MedHallTune GPT-4o judge (≈$15 per full run; ≈10 final runs ≈ $150).

## 6. Order of work (suggested)
1. **Month 1:** environment; E0 reproductions (VGA, ARCD); build Med-POPE from SLAKE.
2. **Month 2:** implement GCD as one hook; port VGA and ARCD to the shared models.
3. **Month 3:** E1 + E2 main tables.
4. **Month 4:** E3–E9 analyses and ablations.
5. **Month 5:** E10–E11, writing. Target: MICCAI, IEEE TMI or IEEE JBHI.

## 7. Expected main table (layout only; no results yet)
| Method | Needs mask? | POPE F1 | CHAIR_S ↓ | SLAKE closed | Med-POPE F1 | MedHallTune N (acc) | MedHallTune P (acc) | Speed |
|---|---|---|---|---|---|---|---|---|
| Greedy | no | | | | | | | 1.0× |
| VCD | no | | | | | | | ≈0.5× |
| VGA | no | | | | | | | ≈0.96× |
| ARCD (GT mask) | **yes** | | | | | | | |
| ARCD (pred. mask) | yes | | | | | | | |
| **GCD (ours)** | **no** | | | | | | | |
