# Literature map: sections of a retrieval-based brain MRI report generation system

The system, section by section:
```
MRI volume ─► [S1 Feature extraction] ─► [S2 Similarity & retrieval] ─► [S3 Integrating retrieved knowledge] ─► [S4 Report generator (LLM)] ─► report
                                                                                                         ▲
                                                                              [S5 Hallucination control] ┘     [S6 Evaluation]
```
**My contributions sit in S1 and S2** (★). S3–S6 are the setup and the evaluation.

> Papers are listed only where they were checked in this project. "(PIPA tab.)" means the method appears as a baseline in PIPA's comparison tables (IEEE TMI 2026). Before the thesis, confirm each method's details in the original paper.

---

## S1 ★ Feature extraction (image representation)
| Method family | Examples | Limitation |
|---|---|---|
| **2D slice encoder, natural-image pre-training** | PIPA (CLIP ViT-B/32 per slice + Mamba over slices); LLaVA-Med | Built for photos, not MRI. Each slice is encoded separately, so 3D context is weak. Lesion location and size are not represented explicitly. |
| **3D volume encoder** | M3D, RadFM, CT2Rep (PIPA tab.) | A global embedding of the whole volume, dominated by normal brain. The small lesion is diluted. |
| **2D lesion detector features** | PIPA's U2Net lesion feature, concatenated over frames, used as the retrieval query | 2D, concatenated without structure. Side, lobe and lesion parts are not encoded. |
| **Segmentation / region-guided features** | AutoRG-Brain (anomaly + anatomy masks as visual prompts, IEEE JBHI 2026); Reg2RG, MAIRA-Seg (PIPA tab.); LesionSpeak (arXiv 2026) | Used to **generate** text, **not to retrieve**. The masks are treated as correct, so a mask error becomes a report error. |
| **Multi-sequence handling** | UniBrain (generates missing sequences, MICCAI 2026); PIPA (sequence type only as text) | Either assumes all sequences exist or invents the missing ones. No representation of **which sequence supports which finding**. |

**Gap in S1:** no feature for retrieval that explicitly encodes **lesion location (lobe/side), size, sub-regions (enhancing, necrosis, oedema) and the sequences available**.

---

## S2 ★ Similarity measure and retrieval
| Method family | Examples | Limitation |
|---|---|---|
| **Global cosine similarity** | PIPA visual branch: `d = cos(e_l, c_v)`, top-k with FAISS; vanilla RAG (PIPA Table VIII) | One number for the whole case. Two gliomas on **opposite sides** can be "very similar", so wrong facts get copied. |
| **Text-query retrieval** | PIPA text branch: a T5 "tentative report" written from **clinical text only** is used as the query | The query never looks at the image. If the guess is wrong, retrieval goes wrong. |
| **Cross-modal retrieval and alignment** | PIPA's retrieval matching loss; EVCap, RePlug (PIPA Table VIII); U-CAR (IEEE JBHI 2026) | Aligns embeddings, not **clinical facts**. |
| **Re-ranking / relevance filter** | PIPA's relevance evaluator (binary classifier); uncertainty-aware refinement in U-CAR | Decides at **whole-report** level using similarity, never per finding. |

**Gap in S2:** no similarity measure is defined by **agreement of clinical facts** between patients, that is "would this retrieved report be true for my patient?". No paper evaluates retrieval with **fact-level relevance**.

---

## S3 Integrating retrieved knowledge into the generator
| Method family | Examples | Limitation |
|---|---|---|
| Retrieved reports concatenated into the prompt | PIPA | The LLM copies text freely, including wrong findings. |
| Retrieved text converted to finding checklists | CT-RATE evidence-aware RAG (MICCAI 2026 workshop, 3D CT) | Checked by prompting, not by the image. Reported more omissions. |
| No retrieval | AutoRG-Brain, UniBrain | No external knowledge. Relies only on the model and its masks. |

## S4 Report generator
| Method family | Examples | Limitation |
|---|---|---|
| LLM fine-tuned with LoRA on image tokens | PIPA (LLaVA-Med 7B), LesionSpeak | Language habits can dominate the image evidence. |
| Region-wise prompted generation | AutoRG-Brain | Quality depends on the masks being correct. |
| Unified generation + understanding | UniBrain (BAGEL 14B) | Heavy (>32 GB to run). Reasons over invented images. |

## S5 Hallucination control
| Method family | Examples | Limitation |
|---|---|---|
| Decoding-time fixes (general models) | VGA (CVPR 2026), VCD-style contrastive decoding | Built for natural images and object existence. Not tested on brain MRI reports. |
| Post-hoc detection and correction | RadFlag, CoEV (MICCAI 2026), FactCheXcker | Mostly chest X-ray. Applied after the report is written. |
| Grounding-based | AutoRG-Brain, LesionSpeak | Grounding is assumed correct, with no check. |
| **Nothing on RadGenome-Brain measures hallucination** | (2025–2026 search) | No hallucination benchmark on this dataset. One MDPI 2026 paper observed invented tumour sizes and left the audit as future work. |

## S6 Evaluation metrics
| Metric family | Used by | Limitation |
|---|---|---|
| Text overlap: BLEU, ROUGE, METEOR, BERTScore | PIPA, UniBrain | Barely change when a fact is wrong (for example left vs right). |
| Clinical text metrics: RadGraph, RaTEScore, RadCliQ | AutoRG-Brain, UniBrain | Better, but not a direct hallucination rate. |
| Clinical efficacy (classifier labels) | PIPA (precision 55.1 / recall 24.8) | Coarse labels; location and size are ignored. |
| LLM similarity score | PIPA (ChatGPT score) | Subjective, not validated. |
| **Missing** | — | Claim-level hallucination rate; hallucination caused by retrieval; **fact-level retrieval precision**. |

---

## Where my PhD sits
| Section | Base method (PIPA) | My contribution |
|---|---|---|
| **S1** | 2D CLIP + U2Net features, concatenated | **Lesion-aware 3D feature**: per-sequence lesion appearance + lobe/side + size + sub-regions |
| **S2** | Global cosine + binary relevance filter | **Clinical-fact similarity**: `s(q,c) = Σ_k w_k sim_k(q_k, c_k)`, metric-learned so that it matches fact agreement between reports |
| S6 (evaluation) | BLEU/ROUGE | Fact-level retrieval mAP / P@k + report hallucination rate |
