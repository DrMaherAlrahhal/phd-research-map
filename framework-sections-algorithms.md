# Whole framework: sections, the algorithm used in each, and year

```
[S1 Data & benchmark] → [S2 Base VLM] → [S3 Efficient fine-tuning] → [S4 Stage-1 SFT]
      → [S5 Preference-pair construction ★] → [S6 Preference optimization ★] → [S7 Inference] → [S8 Evaluation]
```
★ = where my novelty sits. Years marked ✓ were checked in this project. The others are standard references from memory; confirm them before citing.

| # | Section | What it does | Algorithm / resource used | Year (venue) | Role in my framework |
|---|---|---|---|---|---|
| **S1** | **Data & benchmark** | Images + trap/normal questions for training and testing | **MedHallTune** (base dataset) | 2025 arXiv / **2026 IEEE TMI** ✓ | Main train and test |
| | | Downstream zero-shot tests | VQA-RAD 2018 (Sci. Data); PathVQA 2020; SLAKE 2021 (ISBI) ✓; PMC-VQA 2023; OmniMedVQA 2024 (CVPR) | 2018–2024 | Generalisation check (same as MedHallTune) |
| **S2** | **Base VLM** | Image encoder + projector + language model | **LLaVA-Med v1.5** (CLIP 2021 encoder + LLM) | 2023 (NeurIPS D&B) | Main model (MedHallTune's best fine-tuned model) |
| | | | **Qwen2.5-VL-7B** | 2025 | Second backbone (general VLM) |
| **S3** | **Efficient fine-tuning** | Train a small set of extra weights only | **LoRA** | 2021 arXiv / 2022 ICLR | Used in every training stage |
| **S4** | **Stage-1 SFT** | Teach the answer format and medical style | Visual instruction tuning (LLaVA); **SFT on MedHallTune** | 2023 (NeurIPS); 2026 TMI ✓ | Starting point and main **baseline** |
| **S5 ★** | **Preference-pair construction** | Build (chosen, rejected) answers | HA-DPO (GPT-rewritten pairs) | 2023 arXiv | Related work |
| | | | POVID (rejected answers from distorted images) | 2024 arXiv | Related work |
| | | | On-policy pairs (OPA-DPO) | 2025 (CVPR) | My rejected answers are sampled **on-policy** |
| | | | **★ Twin-premise pairs (mine)**: same image, same finding, true-premise `q⁺` + false-premise `q⁻` | **2026 (proposed)** | **Novelty part 1 (data)** |
| **S6 ★** | **Preference optimization (loss)** | Push the model toward chosen and away from rejected | **DPO** | 2023 (NeurIPS) | Core baseline |
| | | | IPO | 2024 (AISTATS) | Optional baseline |
| | | | SimPO | 2024 (NeurIPS) | Optional baseline |
| | | | **mDPO** (image-conditioned preferences) | 2024 (EMNLP) ✓ arXiv 2406.11839 | Multimodal baseline |
| | | | **MMedPO** (medical multimodal DPO) | 2025 (ICML) | Medical baseline |
| | | | Margin-based DPO (ODPO) | 2024 | Related to my adaptive margin |
| | | | **★ TPPO coupling loss (mine)**: decision must flip between twins | **2026 (proposed)** | **Novelty 1** |
| | | | **★ Hallucination-type adaptive margin (mine)** | **2026 (proposed)** | **Novelty 2** |
| **S7** | **Inference** | Generate the answer | Greedy decoding (default) | — | Main setting |
| | | Optional training-free fixes | VCD (contrastive decoding) | 2024 (CVPR) | Extra baseline |
| | | | VGA (vision-guided attention) | 2026 (CVPR) ✓ | Extra baseline |
| **S8** | **Evaluation** | Score answers | **GPT-4o judge**, 4 clinical metrics (accuracy, relevance, detail, risk) | 2025/2026 (MedHallTune) ✓ | Main metric (≈$15 per full run) |
| | | | LLM-as-judge idea (G-Eval) | 2023 (EMNLP) | Background for the judge |
| | | | BERTScore; METEOR | 2020 (ICLR); 2005 | Free text metrics |
| | | | **Over-refusal rate / yes-ratio** on true premises (POPE-style) | POPE 2023 (EMNLP) | **Shows TPPO doesn't over-refuse** |
| | | | Human agreement (Spearman) | — | As in MedHallTune |

## Committee summary in one line per section
1. **Data:** MedHallTune (TMI 2026).
2. **Model:** LLaVA-Med (2023) and Qwen2.5-VL (2025).
3. **Training tool:** LoRA (2022).
4. **Stage 1:** SFT, which is the MedHallTune baseline.
5. **★ Data novelty:** twin-premise pairs.
6. **★ Loss novelty:** TPPO coupling + type-adaptive margin, compared with DPO (2023), mDPO (2024) and MMedPO (2025).
7. **Inference:** greedy decoding, with VCD and VGA as optional baselines.
8. **Evaluation:** GPT-4o clinical judge + over-refusal rate + downstream VQA.
