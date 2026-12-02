# Paper 1: GCD (Grounded Counterfactual Decoding), full experiment plan

**Goal:** show that GCD beats its two base methods, **VGA (CVPR 2026)** and **ARCD (AAAI 2026)**:
- first on **their own benchmarks, with their own models, settings and metrics** (a fair comparison on home ground),
- then on **medical hallucination benchmarks** (the target application).

**Type:** training-free; inference only. GCD changes no model weights.

---

## 0. Base papers at a glance (from the papers themselves)
| | **VGA** (CVPR 2026, arXiv 2511.20032) | **ARCD** (AAAI 2026, arXiv 2512.17189) |
|---|---|---|
| Code | github.com/beta-nlp/VGA | github.com/ecoxial2007/ARegionCD |
| Idea | Self-derived grounding map (VSC, logit lens on visual tokens) → attention boost; for captions, PVG suppresses already-described regions | External mask/box → token mask → **two branches** (ROI suppressed vs ROI boosted) fused at token, attention and logit level |
| Needs a region from outside? | No | **Yes** (expert mask, MedSAM/PSPNet, or bbox) |
| Models | LLaVA-1.5-7B/13B, LLaVA-NeXT, Qwen2.5-VL-7B | Phi3.5V-Med (zero-shot = Phi-3.5V + LoRA on PubMedVision) and Phi3.5V-Med fine-tuned per dataset |
| Data | POPE (COCO/A-OKVQA/GQA), CHAIR (500 COCO), AMBER (1,004 images) | MIMIC-Ext-VQA (boxes from Chest ImaGenome), SLAKE (masks), OBScan (private eye ultrasound) |
| Metrics | POPE Acc/F1; CHAIR_s/CHAIR_i/F1; AMBER score | Closed **accuracy**, open **recall** (share of ground-truth tokens in the answer), overall; GPT-4o 5-class judgement on 250 answers |
| Baselines | PAI, PAI_CD, VAF, TARAC | VCD, DoLa, OPERA |
| Settings | β = 0.2 (0.25 for POPE/13B), λ = 0.02, layers 2–16 (LLaVA-1.5-7B), 4–16 (Qwen2.5-VL); greedy, 512 tokens | α = 0.01, β = 3 (zero-shot) / 5, γ = 1.3; greedy, max 256 tokens; num_crops = 16 |
| Stated weakness | Fails when the grounding map is wrong (Sec. 5.4: DICE 0.0006 on failures) | Needs a mask/box per image (MIMIC tested **only where a box exists**); label-only guidance hurts (−8.67% on OBScan); two branches every step |

**GCD's novelty, stated against both:**
1. The region comes **from the model itself** (no mask or box), so it works on **every** question.
2. The region is **tested** (hide-and-compare), not trusted. This fixes VGA's failure mode.
3. An **uncertainty gate**: the second pass runs **only for uncertain medical words**, not two branches at every step as in ARCD.
4. **Per-phrase** re-grounding, with **confidence-weighted** strength.
5. Evaluated on **several model families**; ARCD used Phi-3.5V only.

---

## 1. Models
| Model | Why | Used in |
|---|---|---|
| **LLaVA-1.5-7B** | VGA's main model; its published numbers can be reproduced | Stage A |
| **Qwen2.5-VL-7B-Instruct** | In VGA's paper and code; modern general VLM | Stage A + B |
| **Phi3.5V-Med (zero-shot)**: HF `ecoxial2007/Phi-3.5V-Med` (LoRA) on `microsoft/Phi-3.5-vision-instruct` | ARCD's main model; ARCD's numbers can be reproduced | Stage B |
| **Phi3.5V-Med fine-tuned**: HF `ecoxial2007/Phi-3.5-Vision-Instruct-MIMIC`, `ecoxial2007/phi35_slake_obscan_with_pubmed` | ARCD's fine-tuned setting, where ARCD gains most (+8.66 on MIMIC) | Stage B |
| **LLaVA-Med-v1.5-7B** | Standard medical VLM; also used by CCD (Paper 2) | Stage B |

**Porting needed:**
- VGA's attention hook → Phi-3.5V and LLaVA-Med (Mistral).
- ARCD's three-level guidance → Qwen2.5-VL and LLaVA-Med.
- GCD is written once, as a generic hook on visual-token attention and logits.
- ARCD's token mask uses Phi-3.5V's layout (336² → 24×24 patches → 12×12 grid, global + local crops). GCD reads the visual-token positions of each model directly.

## 2. Datasets
### Stage A: general (VGA's home benchmarks)
| Dataset | Content | Metric |
|---|---|---|
| **POPE** (MSCOCO, A-OKVQA, GQA × random/popular/adversarial) | each subset 3,000 Qs on 500 images; VGA reports the average of the 3 sources | Accuracy, F1 (+ yes-ratio) |
| **CHAIR** | 500 random MSCOCO images (test) + 500 for tuning | CHAIR_s ↓, CHAIR_i ↓, F1 |
| **AMBER** | 1,004 images, 14,216 Qs | CHAIR, Cover, Hal, Cog, Acc/Prec/Rec/F1, AMBER = (1 − CHAIR + F1)/2 |

### Stage B: medical
**B1. ARCD's home benchmarks (use ARCD's own sampled test files; Google Drive link in their README)**
| Dataset | Content | Region ARCD uses | Size of ARCD test set | Access |
|---|---|---|---|---|
| **SLAKE (EN)** | Abdominal CT, chest X-ray, brain MRI | SLAKE masks (only some images have them) | ≈254 Qs (≈127 open + 127 closed; inferred from reported %) | Open (0.22 GB) |
| **MIMIC-Ext-VQA** | Chest X-ray | Bounding boxes from **Chest ImaGenome**; only questions **with** a box | ≈254 Qs (≈63 open + 191 closed; inferred) | Credentialed (PhysioNet) |
| ~~OBScan~~ | Eye ultrasound | Expert masks | — | **Private, skip** |

**B2. Hallucination benchmarks (where GCD's claim matters)**
| Dataset | Content | Size | Metric | Access |
|---|---|---|---|---|
| **Med-POPE** (built by me from SLAKE masks) | "Is there a {organ/lesion}?" with random/popular/adversarial negatives | from SLAKE | Accuracy, F1, **yes-ratio** | Open |
| **VQA-RAD** | 315 images, ≈3.5k QA | 0.03 GB | Closed accuracy, open recall | Open |
| **MedHallTune test** | 200 images, 2,238 Qs (trap N / normal P), 3 hallucination types | small | GPT-4o clinical scores (≈$15 per run) | Open |
| **ProbMed** | 6.3k images, adversarial negated/hallucinated questions | ≥0.41 GB | Accuracy on adversarial pairs | Open |

**Total open data: about 3 GB.** Add MIMIC images only for the ARCD-comparison subset.

## 3. Methods compared
| Method | What it needs | Role |
|---|---|---|
| Greedy decoding | — | Baseline (as in both papers) |
| VCD (CVPR 2024) | — | Classic contrastive decoding (in ARCD's table) |
| DoLa, OPERA | — | **ARCD's baselines**; default settings from the original papers |
| PAI / PAI_CD, VAF, TARAC | — | **VGA's baselines**; at least PAI for Stage A |
| **VGA** | — | Base paper 1 |
| **ARCD + ground-truth region** (SLAKE masks, Chest ImaGenome boxes, COCO boxes) | Annotation | Base paper 2, **oracle upper bound** |
| **ARCD + predicted region** (MedSAM masks / detector boxes) | Segmentation model | Base paper 2, **realistic** |
| CAST (arXiv 2608.17427, 2026) | — (annotation-free) | **Closest rival**; include if code is released, else re-implement or discuss |
| VCD + VGA stacked | — | Shows the integration matters |
| **GCD (mine)** | **Nothing** | Proposed |

---

## 4. Experiments
**E0. Reproduce both base papers (setup check). Target: within about 1 point.**
| Paper | Model | Benchmark | Number to match |
|---|---|---|---|
| VGA | LLaVA-1.5-7B | POPE random / popular / adversarial (Acc) | 89.28 / 83.51 / 77.02 |
| VGA | LLaVA-1.5-7B | CHAIR (Cs / Ci) | 29.8 / 8.2 |
| VGA | LLaVA-1.5-7B | AMBER score | 38.00 |
| ARCD | Phi3.5V-Med zero-shot | SLAKE overall (base → ARCD) | 50.00 → 55.11 |
| ARCD | Phi3.5V-Med zero-shot | MIMIC-Ext-VQA overall | 47.24 → 50.79 |
| ARCD | Phi3.5V-Med fine-tuned | SLAKE overall | 82.28 → 83.07 |
| ARCD | Phi3.5V-Med fine-tuned | MIMIC-Ext-VQA overall | 69.29 → 77.95 |

**E1. Stage A: general benchmarks (VGA's home ground).**
- POPE / CHAIR / AMBER with LLaVA-1.5-7B and Qwen2.5-VL-7B.
- All methods. ARCD uses COCO ground-truth boxes as its region.
- *Claim:* GCD ≥ VGA without any annotation, and close to ARCD with boxes.

**E2. Stage B1: ARCD's home ground (same model, test files, settings and metrics as ARCD).**
- Phi3.5V-Med zero-shot **and** fine-tuned, on SLAKE and MIMIC-Ext-VQA.
- Report **open recall / closed accuracy / overall**, exactly as in ARCD's Table 1.
- *Claim:* GCD (no annotation) ≈ ARCD (with ground-truth masks/boxes), and > ARCD with predicted masks, VCD, DoLa and OPERA.

**E3. Coverage study (ARCD's biggest limitation).**
- ARCD can run only on questions **with** a mask/box: MIMIC subset, SLAKE images with masks.
- Evaluate on the **full** SLAKE and MIMIC-Ext-VQA test sets. GCD runs everywhere; ARCD falls back to greedy where no region exists.
- *Claim:* on the full sets GCD clearly beats ARCD, because it needs no annotation.

**E4. Mask-dependency study (ARCD's weakness).**
- Run ARCD with: ground-truth mask → MedSAM mask → bbox only → label only → shifted/eroded mask → random mask.
- Mirrors ARCD's own Table 2, extended to noisy masks.
- *Claim:* ARCD degrades as the mask gets worse; GCD does not depend on any mask.

**E5. Stage B2: hallucination benchmarks.**
- Models: Phi3.5V-Med, LLaVA-Med-v1.5, Qwen2.5-VL.
- Datasets: Med-POPE, VQA-RAD, MedHallTune, ProbMed.
- *Claim:* GCD reduces hallucination the most among methods that need no annotation.

**E6. Grounding quality (VGA's weakness).**
- Compare the VGA map and the GCD-verified map against SLAKE organ masks: pointing-game hit rate, DICE/IoU of the top-k region.
- VGA itself uses DICE in Sec. 5.4, so this is directly comparable.
- *Claim:* testing the region makes the grounding more correct, and fixes VGA's low-DICE failure cases.

**E7. Ablations of GCD (one change at a time).**
- (a) Global noise (VCD-style) vs **grounded region hiding**
- (b) VGA-style map (computed once) vs **per-phrase** re-grounding
- (c) **Uncertainty gate** on/off (gate off = second pass at every step, like ARCD)
- (d) **Fixed** vs **confidence-weighted** strength
- (e) Attention boost only / contrast only / both (mirrors ARCD's β-only and γ-only settings)

**E8. Sensitivity analysis.**
- α (contrast strength), τ (gate threshold), k% (patches hidden)
- Fill for hidden patches: blur, mean or zero (ARCD uses α = 0.01 down-scaling)
- Layers for the attention boost

**E9. Breakdowns.**
- SLAKE by modality (CT / MRI / X-ray) and question type
- MIMIC-Ext-VQA by question format (choose / verify / query)
- MedHallTune by hallucination type

**E10. Over-refusal check.**
- Yes-ratio and recall on true premises: MedHallTune **P split**, Med-POPE positives.
- *Claim:* fewer hallucinations **without** "always no".

**E11. Efficiency.**
- Latency per answer, time to first token, time per output token, GPU memory, % of tokens gated.
- Compare with VGA (+4.4% TTFT, +6.0% TPOT) and ARCD/VCD (two branches at every step).
- *Claim:* GCD costs far less than ARCD because only uncertain medical words get a second pass.

**E12. GPT-4o answer classification (as in ARCD Fig. 3).**
- 250 answers sampled uniformly, sorted into 5 classes: correct / too general / detail nuance / irrelevant-refusal / **hallucination**.
- Report the hallucination share per method.

**E13. Qualitative analysis.**
- Example figures: image → VGA map vs GCD map vs ARCD mask → answers from each method.
- Include failure cases.

**E14. Statistical reliability.**
- ARCD's test sets are small (≈254 Qs), so report **bootstrap 95% confidence intervals** and a **McNemar test** for GCD vs ARCD and VGA.

---

## 5. Compute and cost
- **GPU:** one 24 GB GPU is enough (ARCD itself ran on 24 GB RTX 3090s; 7B models in bf16 or 4-bit). No training.
- **Cost:** free metrics everywhere, except the GPT-4o judge: MedHallTune (≈$15 per full run) + E12 (250 answers per method, a few dollars). About **$150–200** in total.
- **Access:** apply for **PhysioNet credentials now** (MIMIC-Ext-VQA and Chest ImaGenome); approval takes weeks.

## 6. Order of work (suggested)
1. **Month 1:** environment; download ARCD's test files and checkpoints; **E0** reproductions (VGA, ARCD); build Med-POPE.
2. **Month 2:** implement GCD as one hook; port VGA and ARCD to the shared models.
3. **Month 3:** **E1, E2, E3** (main tables).
4. **Month 4:** **E4–E11** (analyses, ablations, efficiency).
5. **Month 5:** **E12–E14**, figures, writing. Target: MICCAI, IEEE TMI or IEEE JBHI.

## 7. Main tables (layout only; no results yet)
**Table A: ARCD's home ground (Phi3.5V-Med; open recall / closed acc / overall)**
| Method | Needs region? | SLAKE open | SLAKE closed | SLAKE overall | MIMIC open | MIMIC closed | MIMIC overall |
|---|---|---|---|---|---|---|---|
| Greedy | no | | | | | | |
| VCD / DoLa / OPERA | no | | | | | | |
| VGA | no | | | | | | |
| ARCD (GT region) | **yes** | | | | | | |
| ARCD (MedSAM region) | yes | | | | | | |
| **GCD (ours)** | **no** | | | | | | |

**Table B: VGA's home ground + medical hallucination (one column group per model)**
| Method | Needs region? | POPE F1 | CHAIR_s ↓ | AMBER | Med-POPE F1 | MedHallTune N | MedHallTune P | Speed |
|---|---|---|---|---|---|---|---|---|
| Greedy | no | | | | | | | 1.0× |
| PAI | no | | | | | | | |
| VGA | no | | | | | | | ≈0.95× |
| ARCD (GT region) | **yes** | | | | | | | ≈0.5× |
| **GCD (ours)** | **no** | | | | | | | |
