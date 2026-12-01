# Two papers, same dataset, merged: PIPA + AutoRG-Brain on RadGenome-Brain MRI

## The two papers
| | **PIPA** | **AutoRG-Brain** |
|---|---|---|
| Venue | IEEE TMI 2026 (DOI 10.1109/TMI.2026.3710717) | IEEE JBHI (journal title: "Interpretable Brain MRI Report Generation Anchored by Lesion Topography"; arXiv 2407.16684) |
| Code | github.com/CUHK-AIM-Group/PIPA (**model files only**) | github.com/ljy19970415/AutoRG-Brain (**full code plus checkpoints**: segmentation, RGv1, RGv2) |
| Dataset | RadGenome-Brain MRI (Table II), plus private PWH | **Created** RadGenome-Brain MRI |
| Core idea | **Retrieval**: similar reports from other patients, plus clinical priors in a Mamba | **Grounding**: anomaly segmentation plus anatomy (brain structure) segmentation, then region-level visual prompts to the LLM, then regional reports |
| Strength | Uses external knowledge | Every sentence is tied to a segmented region |
| Weakness | Retrieved findings **never checked** against the image; no grounding | **Trusts its segmentation masks**: if a mask is wrong (false-positive or missed lesion), the report is wrong. No external knowledge, no abstention (verify in the full paper) |

They already meet in the literature: **PIPA's Table II compares directly against AutoRG-Brain on RadGenome-Brain MRI** (PIPA BLEU-1 7.62 / ROUGE 41.61 vs AutoRG-Brain 7.30 / 39.70). Same dataset, same split, so the comparison is fair and the numbers can be reproduced.

## Dataset: RadGenome-Brain MRI
- 1,007 cases, **3,408 image–report pairs, 6 MRI modalities, 5 disease types**, **with ground-truth anomaly masks**
- Reports are **per modality** (`modal_wise_finding.json`), which is ideal for sequence-aware abstention
- Hugging Face: `JiayuLei/RadGenome-Brain_MRI`. Subfolders BraTS_GLI, BraTS_MEN, BraTS_MET, ISLES22 and WMH, plus `train_val_test_split.json`
- **Size not confirmed.** If the full set is over 10 GB, use a subset (for example BraTS_GLI + ISLES22) and keep the official split.

## How to merge them (and where the novelty is)
Simply joining the two is engineering, not novelty. The novelty is in **how they check each other**.

**Merged pipeline:**
1. **AutoRG-Brain segmentation** produces the anomaly mask and the anatomy mask. This answers *where*.
2. **PIPA retrieval** brings in reports from similar patients. This answers *what is usually written*.
3. ★ **Novelty 1: grounded claim gate (inside PIPA's relevance evaluator).** Each retrieved claim ("lesion in left frontal lobe with oedema") is checked against AutoRG's anomaly mask and anatomy labels: is the lesion present, in which region, on which side? Supported claims are kept, contradicted ones are blocked.
   *What is new:* PIPA filters whole reports by similarity, and AutoRG never uses external reports. Here **segmentation verifies retrieval**.
4. ★ **Novelty 2: reliability-aware visual prompting (inside AutoRG's region prompts).** AutoRG feeds its mask to the LLM as if it were the truth. Instead, estimate **mask uncertainty** (MC-dropout or ensemble; the area where segmentations disagree) and **modality availability**. Then:
   - Weight each region prompt by its reliability.
   - If a region is uncertain, check it against the retrieved reports (**retrieval verifies segmentation**).
   - If the reliability is still low, or the required modality is missing, write *"not assessable"*.
   *What is new:* segmentation errors no longer turn into confident hallucinations.

> In one line: **"Retrieval and grounding verify each other."** PIPA's retrieved text is verified by AutoRG's masks, and AutoRG's uncertain masks are checked against the retrieved evidence or lead to abstention.

## Experiments
| Model | Retrieval | Grounding | Novelty 1 (claim gate) | Novelty 2 (reliability prompts) |
|---|---|---|---|---|
| AutoRG-Brain (official checkpoint) | – | ✓ | – | – |
| PIPA (reimplemented) | ✓ | – | – | – |
| Naive merge | ✓ | ✓ | – | – |
| + Novelty 1 | ✓ | ✓ | ✓ | – |
| **Full** | ✓ | ✓ | ✓ | ✓ |

- **Metrics:**
  - From AutoRG and PIPA: RadGraph, RaTEScore, RadCliQ, BLEU, ROUGE
  - Added: claim-level hallucination rate, retrieval-induced hallucination rate, recall of findings, abstention accuracy
- **Stress tests:**
  - Use **predicted vs ground-truth masks**. AutoRG's `given_mask` mode allows this directly.
  - Corrupt the masks on purpose (shift, erode, false-positive blobs).
  - Drop modalities.

## Optional third paper
**PerFact: Perception-Derived Fact Prompting for 3D Brain MRI Report Generation** (arXiv 2608.17926, 2026). It finds that grounding information, not model choice, drives report quality. Use it as related work or a third baseline. Its venue, code and dataset are **not confirmed**.

## Practical note
Start from the **AutoRG-Brain code**, which is complete with checkpoints. Add a retrieval module in PIPA's style (FAISS + text and visual retrievers; small, since PIPA's retrievers are linear layers). Then add the two novelties. This avoids depending on PIPA's incomplete repository.

## Third paper on the same dataset: UniBrain (MICCAI 2026)
**UniBrain: Unified Multimodal Model for Brain MRI Imputation and Understanding** (Song et al., Imperial College; arXiv 2606.16484; MICCAI 2026 per the repo).
- **Same dataset:** RadGenome-Brain MRI, official split (train 2,382 / val 338 / test 688). 6 modalities: T1, T2, FLAIR, DWI, ADC, T1ce.
- **Code and model:** github.com/zhiyuns/UniBrain, with weights at huggingface.co/Astrostellar/UniBrain. **Preprocessed 2D slices of RadGenome-Brain:** huggingface.co/datasets/Astrostellar/RadGenome-Brain_MRI_parquet. This version is likely small; check its size.
- **Idea:** a BAGEL-14B unified model. When MRI sequences are missing, it **synthesises (imputes) them**, then writes findings and a diagnosis from the synthetic images.
- **Limitations useful to us:**
  1. Findings are written from **synthetic images**, so an imputed lesion that is not real becomes a report finding ("imputation-induced hallucination"). It never abstains.
  2. **No hallucination metric.** It reports only Top-1 diagnosis accuracy, ROUGE-1 and RaTEScore.
  3. **2D slices only.** 3D size and volume descriptions are rewritten for 2D. The authors list 2D→3D as future work.
  4. **Heavy:** 14B model, 8×A100 for training, more than 32 GB GPU memory for inference (stated by the authors).
  5. No radiologist evaluation (stated as future work). **No comparison with AutoRG-Brain or PIPA**, although they use the same dataset.
- **Role in our plan:** it is the main baseline for **Novelty 2** (missing sequences). UniBrain *imputes and trusts* the synthetic images. We *verify, or abstain*: a finding that depends on a missing or synthetic sequence is kept only if real evidence supports it, otherwise it is marked "not assessable".

**Three papers, same dataset, three ideas:** AutoRG-Brain = grounding, PIPA = retrieval, UniBrain = imputation for missing sequences. Our work: **they verify each other, and the model abstains when they can't.**
