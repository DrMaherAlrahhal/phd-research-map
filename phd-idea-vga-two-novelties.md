# PhD idea: Anatomy-Anchored, Reliability-Gated Visual Guidance for hallucination-safe medical VLMs

## 0. Summary

- **Base paper:** **VGA**, *Tell Model Where to Look: Mitigating Hallucinations in MLLMs by Vision-Guided Attention* (CVPR 2026). Code: github.com/beta-nlp/VGA. It supports **Qwen2.5-VL**, LLaVA-1.5 and LLaVA-NeXT.
- **Novelty 1, where to look:** **AADG** (Anatomy-Anchored Dynamic Guidance). The guidance map is built from medical phrases, anchored to anatomy, and updated for each finding.
- **Novelty 2, whether to trust the guidance:** **RCV** (Reliability-gated Counterfactual Verification). It measures how reliable the guidance is, sets the injection strength from that, and labels each finding *supported*, *contradicted* or *not assessable*.
- **Data (all public, total well under 10 GB):** SLAKE, VQA-RAD, ProbMed and IU X-Ray.
- **Compute:** everything is **training-free**. One 24 GB GPU is enough for 7B models.

---

## 1. Base paper: what VGA does (read from its code)

The code is in `eval/object_hallucination_vqa_qwen25-vl.py` and `qwen2_5_vl/modeling_qwen2_5_vl.py`.

1. **Prefill pass.** The model's own language-model head is applied to every *visual token* (a "logit lens"), which gives a vocabulary distribution for each image patch.
2. **Guidance map.** For each object in the question, VGA reads the probability of the **first sub-word token** of the object name (`vl[:,0]`) at each patch. It takes the max over objects and normalises. If there is no object list, it uses the **entropy of the top-10 tokens** instead.
3. **Injection.** In layers `start_layer..end_layer`, it adds a guidance-weighted pooled visual value vector to each head's attention output. The global coefficient is `attn_coef` (0.2), and heads are re-weighted by cosine similarity (`head_balancing=simg`).
4. The guidance map is **computed once, before `generate()`**, and the same map is reused for every generated token.

## 2. Limitations of VGA (each one can be seen in the code)

| # | Limitation | Why it matters in medicine |
|---|---|---|
| L1 | **Static guidance.** One map from the prefill is used for the whole answer. | A report has many sentences about different organs (liver, then spleen, then kidney), but each sentence looks at the same region. |
| L2 | **Self-grounding from the first sub-word only.** The map comes from the same model's vocabulary, using one token. | Medical terms split into many rare sub-words (for example "hypo|dense", "hepato|megaly"), so the first sub-word means little. The model that hallucinates is also the one deciding where to look, so a wrong belief can be **reinforced**. There is no anatomical knowledge. |
| L3 | **Unconditional, fixed-strength injection.** The same `attn_coef` is used for every token, and nothing checks whether the map is right. | When the map points to the wrong region, VGA pushes the model toward wrong evidence. It also cannot say **"not visible"**: it can only boost, never abstain. |
| L4 | **Evaluated only on natural images** (POPE/CHAIR object existence). | The medical case is untested: fine-grained findings, laterality and organ location. |

Novelty 1 addresses L1 and L2. Novelty 2 addresses L3. The medical benchmark design addresses L4.

---

## 3. Novelty 1: AADG, Anatomy-Anchored Dynamic Guidance (training-free)

**Idea:** replace VGA's static, self-derived, single-token map with a map that is (a) phrase-level, (b) anchored to anatomy and (c) recomputed for each finding.

1. **Phrase-level medical grounding** (fixes L2). Score each visual token against the **whole medical phrase**, using the mean log-probability over *all* of its sub-word tokens. A variant uses the cosine similarity between visual hidden states and the phrase's text embedding at a middle layer.
2. **Anatomical prior** (fixes L2). A frozen segmenter produces an organ mask. Options are MedSAM or TotalSegmentator, or the dataset's own masks for an oracle upper bound. The mask is projected onto the visual-token grid (Qwen2.5-VL patch grid).
   Guidance = normalise( self-grounding^λ × anatomy-prior^(1−λ) ), a product of experts. The model's attention then stays **inside the correct organ**.
3. **Dynamic re-targeting during decoding** (fixes L1). At each sentence or clause boundary, an organ lexicon (SLAKE's 39 organs plus a small RadLex subset) detects the organ being described next. The guidance map is recomputed for that organ. The KV cache is reused, so the cost is one extra lm-head pass over the visual tokens per sentence.

**Hypothesis H1:** AADG reduces hallucinated findings and wrong locations more than VGA. The largest gain should be on **long, multi-organ outputs** (reports), where a static map fails.

---

## 4. Novelty 2: RCV, Reliability-gated Counterfactual Verification

**Idea:** VGA always injects guidance. RCV first asks *is this guidance trustworthy?*, and *does the finding actually depend on that region?*

1. **Counterfactual evidence drop.** For each generated finding *f* with guidance region *R*:
   Δ(f) = log p(f | image) − log p(f | image with R masked or blurred).
   If Δ is close to 0, the finding does **not** depend on the image region and comes from the language prior, which suggests a hallucination.
2. **Reliability score.**
   r(f) = σ( a·Δ(f) + b·IoU(self-map, anatomy-prior) − c·H(self-map) )
   H is the entropy of the map. The score combines evidence dependence, agreement between the model and the anatomy, and how peaked the map is.
3. **Reliability-adaptive strength** (fixes L3). Use α_t = α_max · r(f) in place of VGA's fixed `attn_coef`. Guidance is strong when it is trustworthy and close to off when it is not, so a wrong region is no longer reinforced.
4. **Three-way decision.** Each finding is labelled:
   - **Supported:** r is high and Δ > τ.
   - **Contradicted:** the anatomy prior covers the organ, but Δ ≤ τ and the self-map disagrees. The finding is removed or rewritten.
   - **Not assessable:** the anatomy prior finds **no** such organ or region in the image (out of field of view or wrong modality). The output says "not assessable" instead of guessing.

**Hypothesis H2:** RCV lowers the hallucination rate further than AADG alone **without lowering recall**, and its abstentions are calibrated (a better risk–coverage curve than AQAH-style self-questioning).

> **Closest prior work to distinguish yourself from:** CAST decoding (arXiv 2608.17427) uses a counterfactual likelihood drop under occlusion to *select an ROI* for medical VQA. RCV differs in three ways. (i) It uses the drop to **gate the strength** of attention guidance. (ii) It adds a **"not assessable"** outcome driven by anatomical coverage. (iii) It works at **claim level in long reports**, not single VQA answers. AQAH (IEEE TCSVT 2026) verifies by asking the same model questions, so the model checks itself. RCV uses an **external anatomy prior and counterfactual masking** instead.

---

## 5. Datasets (all public, total < 10 GB)

| Dataset | Content | Why it is used | Approx. size* |
|---|---|---|---|
| **SLAKE** (EN split) | 642 CT/MRI/X-ray images, ~14k QA pairs, **masks for 39 organs and 12 diseases plus boxes**. Includes **abdominal CT with liver** (from MSD/CHAOS). | Main set. The masks give (i) the oracle anatomy prior, (ii) ground truth to evaluate the guidance maps, and (iii) automatic **Med-POPE** existence questions. | < 1 GB |
| **VQA-RAD** | 315 radiology images, ~3.5k QA pairs | Standard medical VQA comparison | < 0.5 GB |
| **ProbMed** | 6,303 images (MedICaT plus a ChestX-ray14 subset), 57k QA pairs, each paired with an **adversarial negated or hallucinated question** | The hallucination stress test (organ, finding, position) | ~1–3 GB |
| **IU X-Ray (Open-i)** | 7,470 images, 3,955 reports | **Long-form report generation.** This is where dynamic guidance (Novelty 1) and claim-level verification (Novelty 2) matter. | ~1–2 GB |

\*The download sizes are estimates from image counts and resolutions. Check each download page.
**Optional, if the committee wants liver CT:** use SLAKE's abdominal-CT subset as the liver case study. A 3D extension (AbdomenAtlas) can come later as future work.

### Med-POPE (a small extra contribution)
From SLAKE masks, build yes/no questions of the form "Is there a {organ/disease} in this image?" with **random, popular and adversarial** negatives, following POPE. This gives a hallucination benchmark with exact ground truth from masks.

---

## 6. Experimental design

- **Backbones:** Qwen2.5-VL-7B-Instruct (supported by VGA), LLaVA-Med-v1.5 (LLaVA architecture, close to VGA's LLaVA code), and optionally HuatuoGPT-Vision-7B.
- **Baselines, all training-free with public code (from the 2026 list):**
  - Greedy decoding (no mitigation)
  - **VGA** (CVPR 2026, the base)
  - **PND**: positive-negative decoding (CVPR 2026)
  - **MAD**: modality-adaptive decoding (CVPR 2026)
  - **FLB**: first-logit boosting (CVPR 2026)
  - **AQAH**: question-based verification (IEEE TCSVT 2026), the post-hoc comparison for Novelty 2
- **Ablations:** phrase vs first sub-word grounding; with or without the anatomy prior; oracle masks vs MedSAM masks; static vs dynamic re-targeting; fixed vs reliability-adaptive α; two-way vs three-way decision.
- **Metrics:**
  - VQA: accuracy (closed and open); ProbMed accuracy on adversarial pairs
  - Med-POPE: accuracy, precision, recall, F1 and the "yes" ratio
  - Reports (IU X-Ray): CHAIR-style hallucinated-finding rate, RadGraph-F1, GREEN; BLEU/ROUGE for reference only
  - Grounding: pointing-game hit rate and IoU of the guidance map against SLAKE masks
  - Abstention: risk–coverage curve, AURC, and the precision of "not assessable" labels
  - Cost: latency and memory overhead compared with VGA

---

## 7. Research questions

- **RQ1:** Why does VGA's self-derived, static guidance fail on medical images? This is an analysis of L1–L4 on SLAKE and IU X-Ray.
- **RQ2:** Does anatomy-anchored, phrase-level, dynamic guidance (AADG) reduce medical hallucinations more than VGA and other 2026 decoding methods?
- **RQ3:** Can a counterfactual reliability score (RCV) control guidance strength and enable safe abstention, reducing hallucinations without losing true findings?

## 8. Planned outputs

1. **Paper 1:** analysis plus AADG plus the Med-POPE benchmark. Target: IEEE TMI or JBHI, or MICCAI.
2. **Paper 2:** RCV, a reliability-gated guidance and three-way verification method. Target: IEEE TMI or Medical Image Analysis.
3. Thesis: both methods integrated, with SLAKE abdominal CT (liver) as the clinical case study.

## 9. Venue note

The committee previously asked for **IEEE Transactions** base papers. In the 2026 list, only **AQAH (IEEE TCSVT 2026, code available)** meets that requirement. VGA is CVPR 2026. Options:
- (a) Keep VGA as the base, the strongest technical fit, and present AQAH as the IEEE-Transactions baseline that Novelty 2 improves on.
- (b) If the committee insists, make AQAH the base: Novelty 2 then becomes the main method, with Novelty 1 as the grounding module that replaces AQAH's self-answering. Note that AQAH's code uses LAVIS/InstructBLIP, which is older and harder to move to medical backbones.
