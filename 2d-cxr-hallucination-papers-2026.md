# 2026 Q1-journal papers on hallucination and factuality in 2D chest X-ray report generation

## Datasets
| Dataset | Access | Link | Size | Content |
|---|---|---|---|---|
| **IU X-Ray (Open-i)** | Fully open | Official: https://openi.nlm.nih.gov/faq · Ready-split mirror (R2Gen-style train/val/test): https://huggingface.co/datasets/dz-osamu/IU-Xray | **≈1.1 GB** (mirror measured: image.zip + train/val/test.jsonl) | 7,470 images, 3,955 reports |
| **MIMIC-CXR-JPG v2.1.0** | Public, **credentialed** (free PhysioNet account + CITI ethics training + data use agreement) | https://physionet.org/content/mimic-cxr-jpg/2.1.0/ | **≈558 GB** (third-party figure; the exact value is on the PhysioNet Files section) | 377,110 images, 65,379 patients |
| MIMIC-CXR (DICOM + free-text reports) | Credentialed | https://physionet.org/content/mimic-cxr/2.1.0/ | DICOM ≈4.6 TB (third-party figure); report files are small | ≈227k reports |

Notes:
- Most report-generation papers resize MIMIC-CXR images (for example to 256–512 px) after downloading, which reduces storage a lot. That still requires credentialed access first.
- The size of IU X-Ray **official** download was not measured, because Open-i was blocked from this session.

## Papers (2026, Q1 journals)
| # | Paper (link) | Journal | Code | Datasets | Hallucination / factuality link |
|---|---|---|---|---|---|
| 1 | [C3E-RRG: Confounder-Aware Causal Evidence Coupling and Evolution for CXR Report Generation](https://ieeexplore.ieee.org/abstract/document/11770403) | IEEE TMI | [cloneiq/C3E-RRG](https://github.com/cloneiq/C3E-RRG) | MIMIC-CXR, IU X-Ray ✓ | Removes misleading statistical shortcuts |
| 2 | [Comorbidity-Aware Radiology Report Generation (HyCoRG)](https://ieeexplore.ieee.org/abstract/document/11698668/) | IEEE TMI | [hongzezhu/HyCoRG](https://github.com/hongzezhu/HyCoRG) | MIMIC-CXR ✓ (others not checked) | Clinically consistent findings |
| 3 | [CXRAgent: Director-Orchestrated Multi-Stage Reasoning for CXR Interpretation](https://ieeexplore.ieee.org/abstract/document/11611226) | IEEE TMI | [laojiahuo2003/CXRAgent](https://github.com/laojiahuo2003/CXRAgent/) | check paper | Evidence-driven validator |
| 4 | [FiR-Rad: Fine-grained Reinforcement with Structured Reasoning for CXR Report Generation](https://ieeexplore.ieee.org/document/11397739) | IEEE TMI | not found | check paper | Fine-grained clinical rewards |
| 5 | [Uncertainty-Aware Cross-Modal Retrieval for Medical Report Generation (U-CAR)](https://ieeexplore.ieee.org/document/11440925) | IEEE JBHI | [Zhounan1222/U-CAR](https://github.com/Zhounan1222/U-CAR) | MIMIC-CXR, IU X-Ray ✓ | Filters noisy retrieved reports (**retrieval: closest to your background**) |
| 6 | [Integrating Clinically-Aligned Chain-of-Thought Reasoning for RRG](https://ieeexplore.ieee.org/abstract/document/11703917) | IEEE JBHI | not found | check paper | Reasoning before writing |
| 7 | [Factual Serialization Enhancement for CXR Report Generation (FSE)](https://www.sciencedirect.com/science/article/pii/S0957417426014636) | Expert Systems with Applications | [mk-runner/FSE](https://github.com/mk-runner/FSE) | MIMIC-CXR, IU X-Ray ✓ | Trains on factual statements only |
| 8 | [Causal Inference for Reliable Chest X-ray Report Generation](https://www.sciencedirect.com/science/article/pii/S0950705126001206) | Knowledge-Based Systems | not found | check paper | Reliability through causal inference |
| 9 | [Toward Bias-Resilient RRG: Hierarchical Contrastive Learning and Adaptive Knowledge Graph](https://www.sciencedirect.com/science/article/abs/pii/S0950705126004120) | Knowledge-Based Systems | not found | check paper | Bias reduction |
| 10 | [Lesion-aware visio-linguistic context regularization for RRG](https://www.sciencedirect.com/science/article/abs/pii/S1361841526003713) | Medical Image Analysis | not found | check paper | Ties text to lesions |
| 11 | [Cross-modal Orthogonal Adaptive Contrastive Learning for robust CXR RRG](https://www.sciencedirect.com/science/article/abs/pii/S0952197626019044) | Eng. Appl. of Artificial Intelligence | not found | check paper | Image–text similarity / alignment |
| 12 | [Causal multimodal deconfounding for medical report generation](https://www.sciencedirect.com/science/article/pii/S0925231226027463) | Neurocomputing (check quartile) | not found | check paper | Removes shortcuts |

- ✓ = dataset confirmed from the paper's code README.
- "check paper" = not verified in this project.
- "not found" = no code link in the curated list. Check the paper itself.
- Check each journal's **Q1 status** in JCR or Scimago for 2025/2026.

## Explicitly hallucination-titled 2026 chest X-ray work (not Q1 journals; related work)
| Paper | Venue | Code | Datasets |
|---|---|---|---|
| [Suppressing Prior-Comparison Hallucinations via Semantically Decoupled Latent Steering](https://arxiv.org/abs/2602.23676) | arXiv (under review) | [AoXan/SDLS-Radiology](https://github.com/AoXan/SDLS-Radiology) | MIMIC-CXR-JPG (train), IU X-Ray and CheXpert Plus (test) |
| [LEAD: Layer-wise Expert-aligned Decoding for Faithful RRG](https://arxiv.org/pdf/2602.04617) | arXiv | ? | CheXpert Plus, MIMIC-CXR, IU X-Ray |
| [Calibrated Confidence Expression for RRG (Conrad)](https://github.com/ChantalMP/Conrad) | MICCAI 2026 | ✓ | check paper |
| [When Retrieval Hurts: Retrieval-Induced Hallucination in CXR RRG](https://arxiv.org/pdf/2609.31733) | arXiv | ? | check paper |
| [Hallucination Mitigating for Medical Report Generation (KERM)](https://arxiv.org/abs/2601.15745) | arXiv | ? | IU X-Ray, MIMIC-CXR |
