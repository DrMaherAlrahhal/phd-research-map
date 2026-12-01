# PhD idea (brain MRI version): Grounding-gated, modality-aware report generation for 3D brain tumour MRI

## Base paper (IEEE Transactions, 2026, brain MRI)
**PIPA: Prior-Driven Prompting With Diagnosis-Oriented Retrieval-Augmentation for 3-D Radiology Report Generation**
Qiushi Yang et al., *IEEE Transactions on Medical Imaging*, vol. 45, no. 9, pp. 4834–4845, 2026. DOI 10.1109/TMI.2026.3710717
Code: github.com/CUHK-AIM-Group/PIPA

- **What it does:** builds patient priors (age, symptoms) and disease priors (*brain tumour, oedema*) into the prompt. It then retrieves similar volume–report pairs from an external database and gives them to the LLM as references.
- **Its own motivation:** 3D report generators "suffer from generating hallucinations".
- **Caution:** the public repository currently holds **only the model files** (llava/model/...). Training, retrieval and evaluation code are missing. Ask the authors, or reimplement the retrieval module (DIG); it is simple.
- **Not yet checked:** the paper's exact public dataset. Read Section IV on IEEE Xplore.

## Limitations of PIPA that we build on
| # | Limitation | Consequence |
|---|---|---|
| L1 | Retrieved reports (from **other patients**) go into the prompt **without being checked against the current volume**. | Retrieval can copy findings that are not present: wrong side, wrong lobe, enhancement that isn't there. |
| L2 | Disease priors are given at the **volume level** ("tumour", "oedema"), **not grounded spatially**. | The LLM cannot tell *where* a finding is or whether its location is supported. |
| L3 | Assumes **all MRI sequences are present**. Nothing links a claim to the sequence that can actually show it. | When a sequence is missing (very common clinically), the model still asserts things like "ring enhancement" without T1ce. Every one of those is a hallucination. |

## Novelty 1: Claim-level 3D Grounding Gate for retrieved findings (fixes L1, L2)
- Split each retrieved report into atomic claims: presence, **side**, **lobe**, size, **enhancement**, **necrosis**, **oedema**, mass effect / midline shift.
- Check each claim against the current volume:
  - **Tumour sub-region masks** (enhancing tumour, tumour core, whole tumour; predicted by nnU-Net, or ground truth for an oracle upper bound)
  - A **brain lobe atlas** registered to the volume (MNI) for side and lobe
  - Mask geometry for size and midline shift
- **Admit** a claim if it is supported. **Block** it if the evidence contradicts it (for example the report says "left frontal" but the tumour mask is right temporal). Only admitted claims, each with its location, go to the LLM.

## Novelty 2: Modality-aware evidence sufficiency and abstention (fixes L3)
- A claim→sequence evidence map built from radiology knowledge:
  - Enhancement and necrosis → **T1ce**
  - Oedema → **FLAIR/T2**
  - Haemorrhage → T1/T2* (not available in this dataset, so always flagged)
- For each claim, compute **evidence sufficiency** from (i) which sequences are present, (ii) how confident the segmentation is in that sub-region (MC-dropout or ensemble variance) and (iii) how much a counterfactual drop in the claim's likelihood depends on that sequence.
- Three outcomes: **supported / contradicted / not assessable** ("enhancement not assessable: no post-contrast sequence").
- Evaluation: drop one or more sequences at random at test time. BraTS is the standard setting for missing-modality research, so this is easy to justify.

## Dataset (< 10 GB)
| Dataset | Content | Use | Size* |
|---|---|---|---|
| **TextBraTS** (MICCAI 2025) | 369 BraTS-2020 cases, **4 sequences (T1, T1ce, T2, FLAIR)** plus **tumour sub-region masks** plus **volume-level text reports** (GPT-4o draft refined by radiologists) | Main train/test set: reports for generation, masks for grounding | ~3–5 GB (BraTS 2020 training set) plus small text files |
| BraTS 2021 (optional) | ~1,250 cases with masks, no reports | Training the segmenter / out-of-distribution check | larger (~13 GB). Use a subset if needed |

\*Estimated. Check on the BraTS 2020 download page. The TextBraTS text comes from github.com/Jupitern52/TextBraTS (Hugging Face: Jupitern52/TextBraTS). The MRI images must be downloaded from the BraTS 2020 challenge, and the repository's `merge.py` combines them.

## Baselines
- PIPA (base, IEEE TMI 2026)
- PIPA without retrieval
- Text-similarity filtering of retrieved reports
- TextBraTS's own model
- Optional: a general decoding fix (VGA, CVPR 2026) applied to the same backbone

## Metrics
- Claim-level hallucination rate, overall and **retrieval-induced** (claims copied from retrieved reports that are wrong for this patient)
- Accuracy of side, lobe, enhancement and oedema; recall of true findings
- Under missing sequences: hallucination rate, abstention precision and recall, risk–coverage / AURC
- Report-level: GREEN, RadGraph-F1; BLEU/ROUGE/METEOR for reference only

## Research questions
1. How many hallucinations in 3D brain MRI reports come from retrieval, and how many from missing sequences?
2. Does a claim-level 3D grounding gate remove retrieval-induced hallucinations without losing true findings?
3. Does modality-aware evidence sufficiency let the model abstain instead of hallucinating when sequences are missing?
