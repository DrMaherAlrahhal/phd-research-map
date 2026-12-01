# Proposal revision: one clear idea built on 2026 IEEE Transactions papers about hallucination

## 1. Why the committee found the direction unclear

The previous proposal had 4 stages, 11 steps and about 30 trained adapters (R*, I*, S*, V*, M*, plus three DPO variants, plus detection and correction). Most steps were configuration sweeps (report format, slice count, mask type), not research contributions. The one novel idea was spread across all four stages.

**The fix:** choose **one** mechanism that is new, test it against the code of 4–6 published papers, and treat everything else (slice selection, preprocessing) as experimental setup.

---

## 2. Selected papers (2026, IEEE Transactions, public code)

| # | Paper | Venue | Code | What it does | Limitation we build on |
|---|---|---|---|---|---|
| P1 | **PIPA**: Prior-Driven Prompting with Diagnosis-Oriented Retrieval-Augmentation for 3-D Radiology Report Generation | IEEE TMI 2026, vol. 45(9), DOI 10.1109/TMI.2026.3710717 | github.com/CUHK-AIM-Group/PIPA | 3D CT/MRI report generation. Retrieves similar volume–report pairs and uses them as references for the LLM. It names hallucination as its motivation. | Retrieved reports belong to **other patients**. Their findings go into the prompt with **no check** that they exist in the current volume, so retrieval can bring in false findings. |
| P2 | **MedHallTune**: An Instruction-Tuning Benchmark for Mitigating Medical Hallucination in VLMs | IEEE TMI 2026 (early access), DOI 10.1109/TMI.2026.3719326 | github.com/russellyq/MedHallTune | About 1M instruction pairs labelled as hallucination or non-hallucination, used to fine-tune VLMs. | The negatives are **2D**, written by GPT-4o, and fixed in advance. Each statement is only **true or false**: there is no "not assessable" label. The labels are **not spatially grounded**. |
| P3 | **Generalised Medical Phrase Grounding (MedGrounder)** | IEEE TMI 2026 | github.com/aehrc/MedGrounder | Maps a finding phrase to **zero, one or many** image regions. "Zero" means the phrase has no visual support. | Only **2D CXR**. It is never used to detect hallucinations or to filter a report. |
| P4 | **CXRAgent**: Director-Orchestrated Multi-Stage Reasoning for CXR Interpretation | IEEE TMI 2026 | github.com/laojiahuo2003/CXRAgent | An Evidence-Driven Validator (EDV) checks tool outputs against visual evidence before reasoning. | It validates **tool outputs**, not report claims. The decision is binary (trust or reject). It does not represent **insufficient evidence**. It is 2D and needs a costly multi-agent setup. |
| P5 | **C3E-RRG**: Confounder-Aware Causal Evidence Coupling and Evolution for CXR Report Generation | IEEE TMI 2026 | github.com/cloneiq/C3E-RRG | Removes confounders (for example dataset co-occurrence priors) so the generated text depends on image evidence. | The deconfounding happens in a **latent** space. It cannot say *which sentence* is supported, and it does not treat retrieved text as a confounder. |
| P6 | **AQAH**: Asking Questions to Alleviate Object Hallucination in LVLMs | IEEE TCSVT 2026, DOI 10.1109/TCSVT.2025.3618949 | github.com/bcxbg/AQAH | Turns generated content into verification questions and checks the answers. | Natural images only, objects only. It assumes the image *can* answer every question and has no spatial or 3D grounding. |

> **Verify before submission:** PIPA and MedHallTune are confirmed on IEEE/PubMed. The TMI 2026 status of P3–P5 comes from curated lists that link IEEE Xplore records, and their GitHub READMEs still cite the arXiv version. AQAH's DOI carries a 2025 number, but lists give it a 2026 volume. Check each one on IEEE Xplore. If one fails, a substitute with code is **U-CAR** (*Uncertainty-Aware Cross-Modal Retrieval for MRG*, IEEE JBHI 2026, github.com/Zhounan1222/U-CAR). JBHI is an IEEE journal but not a "Transactions".

---

## 3. Shared gap across the six papers

1. **P1** shows that retrieval helps 3D report generation, but it lets **other patients' findings** into the prompt unchecked.
2. **P3** and **P6** give the tools to check a claim (ask a question, then ground it to zero, one or many regions), but only in **2D** and never applied to report claims or retrieved text.
3. **P2**, **P4** and **P5** treat a statement as true or false. None of them separates **"contradicted by the image"** from **"not visible in the data we have"** (for example, the lesion is outside the selected slices or the liver mask is poor).
4. Recent work on filtering retrieved text, including a 2026 MICCAI workshop paper on CT-RATE, reports that removing retrieved content **reduces hallucinations but increases omissions**. A text-only filter cannot tell a false borrowed finding from a true one.

**Gap:** *No 3D CT report generator checks each retrieved or generated finding by spatial grounding in the current volume, with an explicit "not assessable" outcome. Without that check, cutting hallucinations costs missed lesions.*

---

## 4. Proposed idea (the single contribution)

### **GG-RAG: Grounding-Gated Retrieval Augmentation for hallucination-safe liver CT report generation**

**One sentence:** before a finding from a retrieved report (or from the model's own draft) can enter the final report, it must be **grounded in the current patient's 3D CT**. Each finding is admitted, blocked, or marked "not assessable", depending on whether it can be grounded and whether the relevant liver region was actually observed.

### Mechanism (3 components, each tied to a paper)

1. **Claim decomposition and questioning** (extends P6 to medical 3D)
   Split each retrieved report into atomic liver findings (presence, count, size, segment, attenuation). Convert each finding into a verification query, for example "Is there a hypodense lesion in segment VI?"

2. **3D generalised grounding** (extends P3 from 2D CXR to 3D CT)
   A grounding head returns **zero, one or many** 3D lesion regions for each query. It is trained with the AbdomenAtlas 3.0 lesion masks as region supervision.

3. **Coverage-aware three-way gate** (fills the gap left by P2, P4 and P5)
   - **Admit**: the claim is grounded to one or more regions with high confidence. It goes into the prompt as evidence, with its region.
   - **Block**: the result is zero regions **and** the region the claim refers to was fully observed (liver-mask coverage of the relevant segment is above a threshold). The claim is treated as contradicted and removed. This blocks retrieval-induced hallucination.
   - **Not assessable**: zero regions, but the relevant region was **not adequately observed** (outside the selected slices, poor mask, or segment unavailable). The claim is reported as "not assessable" instead of being dropped silently or asserted.

   The **Admit** branch is what protects recall. True findings that appear in retrieved text are *confirmed* rather than thrown away, which addresses the hallucination-versus-omission trade-off in Section 3, point 4.

### Optional extension (only if time allows; a second paper, not the core)

**Gate-derived preference pairs:** use the gate's Admit/Block decisions to build hallucination and non-hallucination pairs automatically, grounded in 3D, from the patient's own volume. Then fine-tune with DPO. This replaces MedHallTune's fixed GPT-written 2D negatives (P2) and is where the earlier "Commission-Safe DPO" idea fits.

---

## 5. Research questions (3 instead of 4 stages and 11 steps)

- **RQ1 (measure):** How much hallucination in 3D CT report generation is **retrieval-induced**? That is, findings present in a retrieved report but absent from the patient's ground truth. Measure this on the PIPA codebase applied to liver CT.
- **RQ2 (method):** Does the grounding gate reduce retrieval-induced and total hallucinations **without lowering lesion recall**, compared with (a) no retrieval, (b) PIPA retrieval, and (c) text-similarity filtering of retrieved findings?
- **RQ3 (abstention):** Does the "not assessable" outcome make the report **safer under incomplete evidence**? Test this with fewer slices and with predicted instead of ground-truth masks. Measure whether the gate abstains instead of hallucinating or omitting.

---

## 6. Experimental design

- **Data:** AbdomenAtlas 3.0 (Mini) liver subset, using the already validated 9,249 patients. The lesion masks provide ground truth for grounding. Optionally add CT-RATE or PIPA's public dataset to compare against PIPA's published numbers.
- **Base model:** the PIPA code (3D report generation plus retrieval). Run it unchanged as the main baseline.
- **Baselines:** (1) no retrieval; (2) PIPA retrieval; (3) text-filtered retrieval (similarity or relevance threshold); (4) post-hoc question verification (AQAH-style, no grounding); (5) **GG-RAG**.
- **Ablations:** gate without coverage check (two-way only); 2D slice-wise grounding vs 3D grounding; ground-truth vs predicted masks; 3, 5, 9 slices or full volume (the earlier slice-count study becomes a robustness ablation here).
- **Metrics:**
  - *Retrieval-induced hallucination rate* (new metric, defined in RQ1)
  - Lesion-level precision and **recall** (presence, count), size error, segment accuracy
  - Grounding accuracy (hit rate or Dice of admitted claims against the masks)
  - Abstention quality: coverage-risk curve, and the share of "not assessable" outputs that were really not visible
  - Report-level: GREEN, RadGraph-F1, plus BLEU/ROUGE for completeness only

---

## 7. Expected contributions

1. The first **measurement of retrieval-induced hallucination in 3D CT** report generation.
2. **GG-RAG**: a 3D, coverage-aware **ground-or-abstain gate** for retrieved and generated findings.
3. A liver CT evaluation protocol that reports **hallucination and omission together**, with abstention quality.
4. (Optional) gate-derived 3D preference data for hallucination-aware fine-tuning.

---

## 8. Novelty check, done and still to do

- *Done (search, Dec 2026):* the closest work found was (i) a 2026 CXR preprint that defines and measures retrieval-induced hallucination with a relevance gate, using **text relevance and 2D only**; (ii) a 2026 MICCAI workshop paper on CT-RATE that turns retrieved reports into checklists verified by **prompting**, with **no spatial grounding**, and reports a rise in omissions; (iii) CPR-RAG (under review), which **re-ranks and filters boilerplate text**. None ground each claim in 3D, and none have a coverage-aware "not assessable" outcome.
- *To do:* a systematic search (IEEE Xplore, MICCAI 2026, arXiv) for "grounding" + "retrieval" + "3D CT report" before the next presentation.

---

## 9. How this maps from the old proposal

| Old proposal | New role |
|---|---|
| Stage 1: evidence-bounded reports, slice selection | Data setup. "Evidence-bounded" becomes the **coverage signal** for the gate. |
| Stage 2: R*/I*/S*/V*/M* sweeps | Reduced to **robustness ablations** (slice count, predicted vs GT masks). |
| Stage 3: Commission-Safe DPO | **Optional extension** (gate-derived preference pairs). |
| Stage 4: supported / contradicted / unverifiable | Becomes the **core gate** (Admit / Block / Not assessable), applied **before** the final report is written, not only after. |
