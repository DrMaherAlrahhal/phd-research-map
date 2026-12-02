# Paper 2: VEGD (Verified Expert-Guided Decoding) for hallucination-free chest X-ray reports

**One sentence:** expert models help radiology VLMs write better reports, but today they are **trusted blindly**. VEGD **checks every expert finding against the image** (using Paper 1's region test) and adds **location guidance**, so expert errors no longer turn into report hallucinations.

**Type:** training-free; inference only. It builds directly on **Paper 1 (GCD)**.

---

## 1. Base papers (both have code)
| | **CCD** (Base 1) | **FactCheXcker** (Base 2) |
|---|---|---|
| Full title | *CCD: Mitigating Hallucinations in Radiology MLLMs via Clinical Contrastive Decoding* | *FactCheXcker: Mitigating Measurement Hallucinations in Chest X-ray Report Generation Models* |
| Venue | **Findings of ACL 2026** (arXiv 2509.23379) | **CVPR 2025** (arXiv 2411.18672) |
| Code | github.com/X-iZhang/CCD | github.com/rajpurkarlab/FactCheXcker |
| When it acts | **During** decoding (training-free) | **After** the report is written (post-hoc) |
| Idea | (1) **Symptom-grounded CD:** an expert classifier (DenseNet, CheXpert 14 labels) finds likely findings and builds an anchor prompt. (2) **Expert-informed CD:** expert probabilities become token-level logit biases. Weights α, β. | An LLM writes queries about measurements in the report, calls image tools (detection/segmentation) to measure, and rewrites the numbers. |
| Experts / tools | DenseNet-121 (CheXpert), view classifier, MedSigLIP device detector | Measurement tools (e.g. endotracheal tube position) |
| Models | MAIRA-2, LLaVA-Med-v1.5, LLaVA-Rad (Libra/LLaVA architecture) | 11 report generation models |
| Data | MIMIC-CXR, IU X-Ray, CheXpert Plus, Medical-CXR-VQA | MIMIC-CXR |

### Limitations we build on
| # | Limitation | Source |
|---|---|---|
| L1 | **Experts are trusted blindly.** A wrong expert label is injected as a logit bias, so the expert's error becomes a report hallucination. Nothing checks the expert against the image. | CCD method (expert → bias, no verification) |
| L2 | **No location information.** The expert gives **image-level** labels (effusion yes/no), so CCD cannot help with **side, lobe or position** errors. The CCD authors themselves invite extensions to "**anatomical location** … morphology (size/shape) … devices/lines/tubes". | CCD README, "Call for Contribution" |
| L3 | **Chest X-ray-specific experts.** Each new modality needs a new trained expert. | CCD design |
| L4 | **Post-hoc and narrow.** FactCheXcker fixes **only measurements**, **after** generation, and **trusts its tool output**; a wrong measurement tool gives a confidently wrong correction. | FactCheXcker design |

---

## 2. Proposed method: VEGD (two novelties)
### Novelty 1: Evidence-Verified Expert Weighting (fixes L1, L4)
For each expert finding *k* (for example "pleural effusion", probability p_k):
1. **Ground** the finding phrase in the image with GCD's self-derived map (Paper 1). Optionally intersect it with a free anatomy segmenter (TorchXRayVision lung/heart masks) to restrict it to plausible anatomy.
2. **Counterfactual test:** hide that region and measure
   - the **VLM evidence** `e_k = log p(term_k | image) − log p(term_k | region hidden)`;
   - the **expert evidence** `d_k = p_k(image) − p_k(region hidden)` (run the expert again on the hidden image).
3. **Agreement score** `a_k = σ(λ₁·e_k + λ₂·d_k)`: does the finding really come from that region, for **both** the expert and the VLM?
4. **Verified bias:** replace CCD's fixed expert weight with `w_k = β · p_k · a_k`.
   - Expert and image agree → full boost (as in CCD).
   - They disagree → boost removed, and the finding is written **hedged** ("possible …") or left out.

*New:* experts are **verified by image evidence** before they steer decoding. In CCD they are trusted; in FactCheXcker the tool is trusted.

### Novelty 2: Location-Aware Clinical Guidance (fixes L2, L3)
- From the verified region of each finding, derive its **location tokens** automatically (left/right, upper/lower, apical/basal, retrocardiac…) using the region's centre relative to the anatomy masks.
- Add a **location bias**: boost the correct side or zone words and push down the opposite ones (for example "left" vs "right") while that finding is being described.
- The same mechanism works with **any finding phrase**, not only the 14 CheXpert labels, so it reduces dependence on modality-specific experts (L3).

*New:* this is the first contrastive decoding guidance for **where** a finding is, not only **whether** it exists. It is the extension the CCD authors asked for.

---

## 3. Models
| Model | Why |
|---|---|
| **MAIRA-2** (Libra-adapted checkpoint in CCD) | CCD's default model; reproduce CCD's numbers |
| **LLaVA-Med-v1.5-7B** | Shared with Paper 1; supported by CCD |
| **LLaVA-Rad** | Radiology-specific; supported by CCD |
| Experts | DenseNet-121 CheXpert (TorchXRayVision), CCD's view and device models |
| Anatomy (optional) | TorchXRayVision chest anatomy segmentation (free, pretrained) |

## 4. Datasets
| Dataset | Use | Size (measured on HF, CCD's processed splits) | Access |
|---|---|---|---|
| **IU X-Ray** (findings) | Main open benchmark | CCD split: findings ≈6.7 GB (images compressed); a lighter mirror ≈1.1 GB exists | **Open** |
| **CheXpert Plus** (test) | External test | **0.64 GB** (CCD split) | Registration |
| **MIMIC-CXR** (findings) | Main benchmark in the field | CCD split ≈7.5 GB | **Credentialed** |
| **Medical-CXR-VQA** | Question-answer check | annotations tiny (MIMIC images) | Credentialed |
| **MS-CXR** or **PadChest-GR** | **Location check**: phrase-level boxes test Novelty 2's grounding | small | Credentialed / registration |

## 5. Metrics
- **Report quality** (via **RadEval**, as recommended by CCD): BLEU, ROUGE-L, BERTScore, **CheXbert F1** (14 labels), **RadGraph F1**, RaTEScore, **GREEN**.
- **Hallucination:**
  - **finding hallucination rate**: findings in the report that are absent from the ground truth, using CheXbert labels;
  - **laterality / location error rate**: side or zone mismatches against the ground-truth report (and MS-CXR / PadChest-GR boxes);
  - **expert-induced hallucination rate**: wrong expert labels that end up in the report.
- **Efficiency:** latency per report, % of tokens checked.

## 6. Methods compared
| Method | Role |
|---|---|
| Greedy decoding | Baseline |
| **CCD** (SCD only, ECD only, full) | Base 1 |
| **FactCheXcker** (on top of greedy, and on top of CCD) | Base 2, post-hoc |
| VCD | Generic contrastive decoding |
| **GCD** (Paper 1) alone | Shows what verification of experts adds |
| **VEGD (ours)**, plus VEGD + FactCheXcker | Proposed |

## 7. Experiments
- **E0. Reproduce CCD** (MAIRA-2 on MIMIC-CXR / IU X-Ray / CheXpert Plus, default α = β = 0.5) and **FactCheXcker** (MIMIC-CXR measurement error). Target: within about 1 point.
- **E1. Main results:** 3 models × 3 datasets, all methods, all report metrics.
- **E2. Expert-corruption stress test (the key experiment for Novelty 1):**
  - Corrupt the expert: flip x% of labels (10–50%), add probability noise, or swap in a weaker expert.
  - Plot CheXbert F1 and the hallucination rate against the corruption level for CCD vs VEGD.
  - *Claim:* CCD degrades fast; VEGD stays stable because it verifies.
- **E3. Location accuracy (Novelty 2):** laterality/zone error rate on MIMIC-CXR and IU X-Ray; box-hit rate on MS-CXR / PadChest-GR.
- **E4. Ablations:**
  - VLM evidence only (`e_k`) vs expert evidence only (`d_k`) vs both (`a_k`)
  - With / without anatomy masks
  - Hedge vs drop for disagreeing findings
  - Location bias on/off
- **E5. Sensitivity:** β, λ₁, λ₂, hidden-region size k%.
- **E6. Per-finding analysis:** which of the 14 CheXpert findings benefit most (for example effusion, cardiomegaly, devices).
- **E7. Efficiency:** latency vs CCD and FactCheXcker.
- **E8. LLM-judge evaluation:** GREEN scores; optional GPT-4o error classification on 250 reports.
- **E9. Combination:** VEGD + FactCheXcker. Are verification during decoding and correction after it complementary?
- **E10. Statistics:** bootstrap 95% CIs; paired tests vs CCD.
- **E11 (optional). Small radiologist review:** 50 reports, blinded, counting hallucinated findings.

## 8. Compute and cost
- One 24–48 GB GPU (7B VLM + small DenseNet expert); no training.
- Mostly free metrics (RadEval). GREEN is a free local model. The optional GPT-4o judge costs a few dollars.
- **Apply for PhysioNet credentials now** (MIMIC-CXR, MS-CXR, Medical-CXR-VQA).

## 9. Timeline (after Paper 1)
1. **Month 1:** reproduce CCD and FactCheXcker (E0); set up RadEval.
2. **Month 2:** implement VEGD on top of CCD's code, reusing GCD's grounding and hide-and-compare code.
3. **Month 3:** E1–E3 main results.
4. **Month 4:** E4–E9 analyses.
5. **Month 5:** E10–E11, writing. Target: IEEE TMI, IEEE JBHI or MICCAI.

## 10. How Paper 2 continues Paper 1 (thesis story)
| | Paper 1: GCD | Paper 2: VEGD |
|---|---|---|
| Task | Medical VQA (questions) | Chest X-ray **report generation** |
| What is not trusted | The model's **own grounding map** (VGA) or an **external mask** (ARCD) | **External expert models** (CCD) and **tools** (FactCheXcker) |
| Core mechanism | Hide the grounded region and test the word | Hide the region and test **both the expert and the VLM**, then guide location |
| Thesis title | **"Verify before you trust: evidence-checked decoding for hallucination-free medical vision-language models"** | |

**Novelty check (Dec 2026):** CCD's own README asks for location-aware extensions, which supports Novelty 2. I found no method that verifies expert signals with image counterfactuals before using them in decoding. Do a full literature search before submission.
