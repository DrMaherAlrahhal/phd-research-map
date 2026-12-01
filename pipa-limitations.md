# PIPA (IEEE TMI 2026): limitations, from a full reading of the paper

Paper: Yang et al., "PIPA: Prior-Driven Prompting with Diagnosis-Oriented Retrieval-Augmentation for 3D Radiology Report Generation", IEEE TMI 2026, DOI 10.1109/TMI.2026.3710717.

## What PIPA does (short)
- Backbone: LLaVA-Med 7B, fine-tuned with LoRA. Each slice is encoded with a frozen 2D **CLIP ViT-B/32** encoder.
- **PIP (Prior-Driven Prompting):**
  - The patient prior (sex, age, symptoms, scan modality) and the disease prior (a text list of possible diseases) are encoded with the frozen CLIP text encoder.
  - Each prior is used as the initial state of a Mamba that reads the slice sequence.
- **DIG (Diagnosis-Oriented Retrieval-Augmentation):**
  - A 2D U2Net lesion detector provides the visual query. A T5 model writes a *tentative report from the clinical text alone*, which is the text query.
  - Linear retrievers search a FAISS index of training volumes and reports.
  - A binary-classifier "relevance evaluator" filters what was retrieved. The top reports from **other patients** go into the LLM prompt.
- **Data:**
  - PWH: private, 499 brain MRI cases (gliomas, oedema, haemorrhage) with radiologist reports
  - M3D: public CT captions, 120k
  - RadGenome-Brain MRI: public, 3,408 cases
  - RadGenome-Chest CT: public, 25,792 cases

## Limitations

### A. Hallucination is the stated motivation but is never measured
1. All the main metrics measure **text overlap or similarity**: BLEU, ROUGE, METEOR, and a ChatGPT "how similar" score (Sec. IV-A.3, Table I). There is **no hallucination rate, no claim-level factuality** (for example RadGraph-F1, GREEN, CHAIR-style counts) and **no measure of findings that are present in the report but absent from the image**.
2. Hallucination appears only in the **qualitative** Fig. 3, where incorrect sentences are shown in black.

### B. Retrieval can import other patients' findings (retrieval-induced hallucination)
3. The LLM receives the top retrieved reports from **other patients** as references (Sec. III-C). The relevance evaluator is a **binary classifier on global embedding similarity**. It judges whether a *whole report or volume* is similar, not whether each *finding* (side, lobe, enhancement, midline shift) is true for **this** patient. Nothing checks retrieved findings against the current volume.
4. Table X shows performance increases with database size. That shows a larger reliance on retrieved text, so the **risk of copied findings** grows too, and this risk is not analysed.

### C. Error propagation from text-only priors
5. The **text query comes from a T5 "tentative diagnosis" written from clinical information only** (sex, age, symptoms), without the image. If that guess is wrong, retrieval goes in the wrong direction.
6. The **disease prior gives the largest gain** (Table XII: +2.3 BLEU-1). The model is told which diseases to look for, which risks **confirmation bias**: it may describe a suggested disease that is absent. Where the disease list comes from at deployment is vague ("can be provided … if available", Sec. V-G), and there is no experiment with a **wrong or noisy disease list**.

### D. No spatial grounding and weak 3D modelling
7. Slices are encoded **independently with a 2D CLIP ViT-B/32 trained on natural images**. 3D context comes only from a Mamba reading slices in one order. There is no volumetric encoder and no multi-sequence (T1/T1ce/T2/FLAIR) fusion. The "modality" field is passed only as text.
8. The output report is **not linked to image regions**: there are no masks, boxes or locations per sentence. Location correctness appears only in a small reader study (Sec. IV-B.5) and is never measured automatically.

### E. Low clinical recall (many omissions)
9. Clinical efficacy on PWH (Sec. IV-B.4): **precision 55.1%, recall 24.8%, F1 32.2%**. The model **misses about 75% of the lesion categories**. Lowering hallucination by itself would not fix this, so any new method must report **both** hallucinations and omissions.
10. Performance is **uneven across diseases**. Blood-related lesions score lower than glioma (Table IX), which the authors attribute to data imbalance.

### F. Robustness and missing-data settings are not studied
11. It assumes all inputs are available. There are no experiments with **missing MRI sequences**, a missing clinical prior, a wrong prior, or a noisy lesion detector, although every one of these is fed directly into PIP or DIG.

### G. Evaluation and reproducibility
12. The main brain results use a **private** dataset (PWH, 499 cases). On the public RadGenome-Brain MRI set only four overlap metrics are reported, with very low BLEU (7.62 / 3.83), and **no clinical-efficacy or hallucination metric**.
13. The **ChatGPT similarity score** is subjective, with no prompt or reliability analysis. The reader study is **only 50 cases with 2 physicians**, and no inter-rater agreement is reported.
14. Cost: the **highest GPU memory** (22.4 GB) of the compared methods (Table IV). Three extra models are needed (U2Net, T5, CLIP).
15. **Code:** the paper says code is released, but the public repository currently contains only model files (no training, retrieval or evaluation scripts).

## How these limitations map to the proposed PhD novelties (brain MRI)
| PIPA limitation | Proposed novelty |
|---|---|
| B3–B4, D8 (unchecked retrieval, no grounding) | **Novelty 1:** a claim-level 3D grounding gate. Each retrieved or generated finding is checked against tumour sub-region masks and a lobe atlas, then admitted or blocked. |
| C6, F11, D7 (priors trusted blindly, missing sequences ignored) | **Novelty 2:** modality-aware evidence sufficiency. A claim is labelled *not assessable* when the sequence that would show it is missing or the evidence is weak. |
| A1–A2, E9 (no hallucination metric, low recall) | Evaluation: report the claim-level hallucination rate, the retrieval-induced hallucination rate **and** recall, plus abstention quality. |

## Dataset note
PIPA's public brain benchmark is **RadGenome-Brain MRI** (3,408 cases, from the AutoRG-Brain work). It has region-grounded reports, so it could replace or complement TextBraTS and makes a direct comparison with PIPA's published numbers possible. Check its download size against the 10 GB limit.
