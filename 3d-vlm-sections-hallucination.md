# General sections of a 3D VLM for report generation, with hallucination-aware analysis

```
3D MRI/CT ─► S1 Input & preprocessing ─► S2 3D vision encoder ─► S3 Visual token compression / projector
          ─► S4 Vision–language alignment ─► S5 Knowledge & prior injection ─► S6 LLM decoder + training objective
          ─► S7 Inference-time hallucination control ─► S8 Post-hoc verification & correction ─► report
                                                                                     S9 Evaluation (across all)
```
For each section: the methods, their limitations, and **how the section causes hallucination**.
Notes on the examples:
- Papers marked † were checked in this project.
- The others are well-known baselines, mostly from PIPA's comparison tables. Confirm their details before citing them.

---

## S1 Input & preprocessing
| Methods | Limitation | Hallucination link |
|---|---|---|
| Whole volume, resized or cropped (M3D, RadFM, CT2Rep) | Down-sampling erases small lesions | Small lesions go **missing**, or the model guesses them from text habits |
| Slice selection / 2D slices (PIPA†, UniBrain† uses 2D lesion slices) | Slices may miss the lesion. 3D size has to be rewritten for 2D (UniBrain†) | **Invented sizes and extents.** One 2026 MDPI paper† observed invented mm/cm sizes on RadGenome-Brain |
| Multi-sequence input (BraTS-style T1/T1ce/T2/FLAIR) | Sequences are often missing in clinical practice | Findings stated for a sequence that isn't present (for example enhancement without T1ce) |

## S2 3D vision encoder ("feature extraction")
| Methods | Limitation | Hallucination link |
|---|---|---|
| 2D encoder per slice, pre-trained on natural images (PIPA†: CLIP ViT-B/32; LLaVA-Med) | Domain gap; weak 3D context | Weak visual evidence, so the language prior takes over |
| Native 3D ViT/CNN (CT2Rep, M3D, RadFM, Brain3D† "inflated" 3D ViT) | Global features dominated by normal anatomy; heavy compute | Lesion diluted, giving "normal" reports or generic findings |
| 2D + 3D hybrid (Med-2E3, E3D-GPT) | More complex; fusion is not lesion-focused | Same dilution problem |
| Segmentation-guided / region encoders (AutoRG-Brain†, Reg2RG, MAIRA-Seg, LesionSpeak†) | Depend on the masks being correct | **A wrong mask becomes a wrong report** (false lesion, wrong location) |

## S3 Visual token compression / projector
| Methods | Limitation | Hallucination link |
|---|---|---|
| Linear / MLP projector (LLaVA-style) | 3D gives thousands of tokens, which is too many for the LLM | — |
| Spatial pooling, Perceiver or Q-Former resampler (M3D, RadFM) | Fixed number of tokens; small regions are averaged away | **Location and laterality get lost**, so left/right and lobe errors appear |
| Sequence models over slices (PIPA†: prior-driven Mamba) | The prior steers which features are kept | **Confirmation bias**: the model finds what the prior told it to find |

## S4 Vision–language alignment ("similarity between image and text")
| Methods | Limitation | Hallucination link |
|---|---|---|
| Global contrastive (CLIP-style, for example CT-CLIP on CT-RATE) | One vector per whole report | Image and text match "on average", but **facts are not aligned** (side, size) |
| Report generation pre-training (captioning loss only) | Learns frequent phrases | **Template hallucination**: common sentences appear even when not true |
| Region–phrase alignment (Reg2RG, AutoRG-Brain†, grounding methods) | Needs region masks; usually not trained with hard negatives | The model can't tell "left frontal" from "right frontal" |

## S5 Knowledge & prior injection
| Methods | Limitation | Hallucination link |
|---|---|---|
| Clinical priors (PIPA†: age, symptoms, disease list) | Wrong or noisy priors are never tested | **Prior-induced hallucination** |
| Retrieval-augmented generation (PIPA†, U-CAR†, vanilla RAG) | Similarity is global; the relevance filter works on whole reports | **Retrieval-induced hallucination**: findings copied from other patients |
| Generating missing sequences (UniBrain†) | Reasons over invented images | **Imputation-induced hallucination** |

## S6 LLM decoder & training objective
| Methods | Limitation | Hallucination link |
|---|---|---|
| Next-token cross-entropy + LoRA (PIPA†, LesionSpeak†) | Rewards fluent text, not correct facts | Fluent but wrong findings |
| Preference optimisation (DPO for prior-exam hallucination; MMedPO) | Mostly chest X-ray / 2D; preference pairs are costly | Can become over-cautious and **miss real lesions** |
| Reinforcement learning with clinical rewards (KERM-style fine-grained rewards) | The reward models are themselves imperfect | Reward hacking |

## S7 Inference-time hallucination control
| Methods | Limitation | Hallucination link |
|---|---|---|
| Contrastive decoding (VCD, Med-VCD, ARCD) | Mostly 2D, VQA-centred | Untested on 3D brain reports |
| Attention guidance (VGA†, CVPR 2026) | Natural images; guidance computed once; self-derived | Can reinforce the wrong region |
| Abstention / uncertainty | Rare in 3D report generation | The model **never says "not assessable"** |

## S8 Post-hoc verification & correction
| Methods | Limitation | Hallucination link |
|---|---|---|
| Consistency over several generated reports (RadFlag) | Inconsistent does not mean wrong | False alarms |
| Evidence-based correction (CoEV†, MICCAI 2026; FactCheXcker) | Chest X-ray / 2D | Correction can add new errors |

## S9 Evaluation
| Metrics | Limitation |
|---|---|
| BLEU, ROUGE, METEOR, BERTScore (PIPA†, UniBrain†) | Barely change when a fact is wrong |
| RadGraph, RaTEScore, RadCliQ (AutoRG-Brain†, UniBrain†) | Not a direct hallucination rate |
| Clinical efficacy labels (PIPA†: recall 24.8%) | Coarse; ignore location and size |
| **Missing on RadGenome-Brain MRI** | Claim-level hallucination rate, accuracy of location, side and size, abstention quality |

---

## Where a "feature extraction + similarity" PhD fits (your first-PhD pattern)
| Your old PhD | 3D VLM section | Proposed contribution |
|---|---|---|
| Feature extraction | **S2 + S3** (encoder + token compression) | **Lesion-aware 3D token extraction**: keep lesion tokens at full resolution, add location (lobe/side), size and sub-region tokens, and compress only the normal brain. *Targets:* missed lesions, lost location. |
| Similarity measure | **S4** (vision–language alignment) | **Fact-aware image–text similarity**: align each lesion region with each report finding, using **hard negative findings** (flipped side, wrong lobe, wrong size, missing enhancement) in a contrastive loss. *Targets:* left/right, lobe and size hallucinations. |
| Evaluation | **S9** | Hallucination rate per fact type (presence, side, lobe, size, enhancement) on RadGenome-Brain MRI |

**Base model:** AutoRG-Brain† (full code, made RadGenome-Brain MRI). **Comparisons:** PIPA†, UniBrain†, LesionSpeak†.
