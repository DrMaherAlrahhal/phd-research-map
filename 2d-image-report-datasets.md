# Public 2D image–report datasets for VLM training and hallucination research

Size key:
- **Measured** = sizes summed from the Hugging Face file listing in this session.
- **≥** = the listing was cut off at 1,000 files, so the real size is larger.
- **≈** = an approximate figure from papers or third parties. Not measured.

Year key: the year of the dataset paper. **✓** = checked in this project; the others are from memory, so confirm before citing.

Access key:
- **Open** = direct download.
- **Registration** = free sign-up or research agreement.
- **Credentialed** = PhysioNet credentialing with CITI ethics training.

## A. Chest X-ray: image + full radiology report (main report-generation sets)
| Dataset | Year | Access | Link | Size | Content | Use for hallucination |
|---|---|---|---|---|---|---|
| **IU X-Ray (Open-i)** | 2016 (JAMIA) | Open | https://openi.nlm.nih.gov/faq · split mirror: https://huggingface.co/datasets/dz-osamu/IU-Xray | **1.1 GB (measured, mirror)** | 7,470 images, 3,955 reports | Standard small benchmark. Start here. |
| **MIMIC-CXR-JPG** | 2019 (Sci. Data / arXiv) | Credentialed | https://physionet.org/content/mimic-cxr-jpg/2.1.0/ | ≈558 GB (third-party figure) | 377,110 images, ≈227k reports | Main benchmark in almost every paper |
| **CheXpert Plus** | 2024 (arXiv) | Registration (Stanford AIMI) | https://aimi.stanford.edu/datasets/chexpert-plus | very large (hundreds of GB; check) | ≈223k image–report pairs, 64k patients | Common external test set (for example SDLS, LEAD) |
| **ReXGradient-160K** | 2025 (arXiv) | Registration (gated on HF) | https://huggingface.co/datasets/rajpurkarlab/ReXGradient-160K | **155.6 GB (measured)** | ≈160k studies from multiple US sites | Large multi-site external test |
| **PadChest** | 2020 (MedIA) | Registration (BIMCV) | https://bimcv.cipf.es/bimcv-projects/padchest/ | ≈1 TB | ≈160k images, Spanish reports | Multilingual / external validation |

## B. Chest X-ray: grounded or region-level (to check whether a finding is really in the image)
| Dataset | Year | Access | Link | Size | Content | Use for hallucination |
|---|---|---|---|---|---|---|
| **PadChest-GR** | 2024 (arXiv; journal 2025) | Registration (BIMCV) | https://bimcv.cipf.es/bimcv-projects/padchest-gr/ | small (subset of PadChest; check) | ≈4.5k studies with **sentence-level bounding boxes**, positive and negative findings | **Grounded reporting:** tests whether a stated finding has a box |
| **MS-CXR** | 2022 (ECCV) | Credentialed (uses MIMIC images) | https://physionet.org/content/ms-cxr/ | small (annotations; MIMIC images needed) | ≈1.1k phrase–box pairs | Phrase grounding evaluation |
| **Chest ImaGenome** | 2021 (NeurIPS D&B) | Credentialed (uses MIMIC images) | https://physionet.org/content/chest-imagenome/ | annotations (MIMIC images needed) | Region-level scene graphs for MIMIC-CXR | Region–finding consistency |

## C. Hallucination-specific resources (labels of right and wrong text)
| Dataset | Year | Access | Link | Size | Content | Use |
|---|---|---|---|---|---|---|
| **ReXErr-v1** | 2024 (arXiv; PSB 2025) | Credentialed | https://physionet.org/content/rexerr-v1/ | small (text) | MIMIC-CXR reports with **injected clinical errors** | Train or test hallucination **detectors** |
| **ReXPref-Prior** | 2024 (arXiv) | Credentialed | https://www.physionet.org/content/rexpref-prior/1.0.0/ | small (text) | Preference pairs without hallucinated prior exams | DPO against **prior-exam hallucination** |
| **Gut-VLM** (Kvasir-v2 endoscopy) | 2025 (MICCAI) ✓ | Open (GitHub) | https://github.com/bhattarailab/Hallucination-Aware-VLM | images from Kvasir-v2 (≈ a few GB; check) | VLM reports with **expert-tagged hallucinated sentences and corrections** | **The only open image + report + hallucination-label set found** (MICCAI 2025) |
| **MedHallTune** | 2025 arXiv / 2026 IEEE TMI ✓ | Open | https://huggingface.co/datasets/russellyq/MedHallTune | **≥0.04 GB listed** (images may be hosted separately; check) | ≈100k images, ≈1M instructions with hallucination and non-hallucination pairs (IEEE TMI 2026) | Instruction tuning against hallucination (VQA-style) |
| **ProbMed** | 2024 (NeurIPS) ✓ | Open | https://huggingface.co/datasets/rippleripple/ProbMed | **≥0.41 GB** | 6,303 images, 57k QA pairs with **adversarial negated or hallucinated questions** | Hallucination stress test |
| **Med-HallMark** | 2024 (arXiv) ✓ | Open (gated) | https://github.com/ydk122024/Med-HallMark | check | Hallucination benchmark for VQA and report generation, with MediHall Score | Hallucination evaluation |

## D. Other 2D modalities with reports or captions
| Dataset | Year | Access | Link | Size | Content | Note |
|---|---|---|---|---|---|---|
| **ROCOv2** (radiology figures, PubMed) | 2024 (Sci. Data) | Open | https://huggingface.co/datasets/eltorio/ROCOv2-radiology | **18.6 GB (measured)** | ≈80k images with captions, many modalities | Captions, not full reports. Good for pre-training. |
| **Kvasir-VQA** (endoscopy) | 2024 (ACM MM workshop) | Open | https://huggingface.co/datasets/SimulaMet-HOST/Kvasir-VQA | **1.55 GB (measured)** | ≈6.5k GI images with QA | Pairs with Gut-VLM |
| **SkinCAP** (dermatology) | 2024 (arXiv) | Open | https://huggingface.co/datasets/joshuachou/SkinCAP | **≥0.13 GB** | ≈4k skin images with medical captions | Small, a new domain |
| **SLAKE** | 2021 (ISBI) ✓ | Open | https://huggingface.co/datasets/BoKelvin/SLAKE | **0.22 GB (measured)** | 642 images, ≈14k QA, **organ/disease masks** | Grounded VQA hallucination (Med-POPE idea) |
| **VQA-RAD** | 2018 (Sci. Data) | Open | https://huggingface.co/datasets/flaviagiammarino/vqa-rad | **0.03 GB (measured)** | 315 images, ≈3.5k QA | Small VQA benchmark |
| **FFA-IR** (fundus angiography) | 2021 (NeurIPS D&B) | Credentialed (PhysioNet) | https://physionet.org/content/ffa-ir-medical-report/ | large (check) | ≈10.8k reports, ≈1M images | Ophthalmology report generation |

## Recommended combinations under 10 GB
1. **Chest X-ray:** IU X-Ray (1.1 GB) for training and testing, plus **PadChest-GR** for grounded checks (check its size), plus ReXErr (text) if credentialed. Use MIMIC-CXR later, after credentialing.
2. **Fully open, image + report + real hallucination labels:** **Gut-VLM + Kvasir-VQA** (about 2–4 GB). This is the only open set where hallucinated sentences are labelled by experts.
3. **Hallucination stress tests (small):** ProbMed + SLAKE + VQA-RAD (under 1 GB together, apart from ProbMed's truncated listing).
