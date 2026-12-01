# One algorithm, two changes inside it: modifying PIPA (IEEE TMI 2026)

**Base algorithm:** PIPA (Yang et al., IEEE TMI 2026). It has two modules: **PIP** (prior-driven Mamba) and **DIG** (retrieval with a relevance evaluator).
**My contribution:** I replace one component inside each module.
- **Change A, inside PIP:** the disease prior is trusted blindly → **Evidence-Gated Prior Mamba (EG-Mamba)**
- **Change B, inside DIG:** the evaluator filters whole retrieved reports by similarity → **Claim-Grounded Relevance Evaluator (CG-RE)**

---

## 1. Original PIPA algorithm (from the paper)

```
Algorithm 1: PIPA
Input: volume X_v = {x_v^1..x_v^K}, patient info x_p, disease list x_d, external corpus (C_v, C_r)
1:  h_v^i = f_v(W x_v^i)                         # 2D CLIP per slice              (Eq. 1)
2:  h_p = f_c(x_p);  e_p = Mamba-p(h_p; h_v^1..h_v^K)   # patient prior = initial state (Eq. 3)
3:  h_d = f_d(x_d);  e_d = Mamba-d(h_d; h_v^1..h_v^K)   # disease prior = initial state (Eq. 4)
4:  e_l = U2Net(X_v);  R_v = top-k cos(φ_v(e_l), C_v)   # visual retrieval
5:  e_r = T5(x_p);     R_r = top-k cos(φ_t(e_r), C_r)   # text retrieval (from clinical text only)
6:  keep r̂ ∈ R_v ∪ R_r  if RE(query, r̂) = 1             # binary, WHOLE-REPORT relevance
7:  Report = LLM([e_p ; e_d ; kept reports ; instruction])
Loss: L = L_LM + λ·||e_rv − e_rt||²                      (Eq. 5–6)
```

**The two weak points I target:**
- **Line 3:** `h_d` (the list of possible diseases) is the **initial state** of the Mamba, so the model is told what to find before it looks. This prior gives PIPA's largest gain (Table XII). If the list is wrong, the model describes a disease that isn't there (confirmation hallucination). The four MRI sequences are not modelled, and missing sequences are not handled.
- **Line 6:** the evaluator decides about a **whole report** using global embedding similarity. A "similar" report can still contain **wrong findings** for this patient (side, lobe, enhancement), and they all reach the LLM.

---

## 2. Proposed algorithm (changes marked ★)

```
Algorithm 2: PIPA + EG-Mamba + CG-RE (proposed)
Input: same as above, plus sequence availability m_s ∈ {0,1}, s ∈ {T1, T1ce, T2, FLAIR}
1:  h_{v,s}^i = f_v(W x_{v,s}^i)                           # per-sequence slice tokens
2:  h_p = f_c(x_p);  e_p = Mamba-p(h_p; h_v)               # unchanged
★3a: z_s = Mamba-v(0; h_{v,s}^1..h_{v,s}^K)                 # image-only evidence, NO prior
★3b: z̄  = Σ_s m_s z_s / Σ_s m_s                            # fuse only available sequences
★3c: g  = σ(W_g [z̄ ; h_d])                                 # how far the image supports the prior
★3d: e_d = Mamba-d(g ⊙ h_d ; h_v)                           # prior is GATED by image evidence
★3e: a_k = σ(u_kᵀ z̄) · Π_{s ∈ Req(k)} m_s   for finding types k
        if a_k < δ → write "k: not assessable"              # sequence-aware abstention
4–5: retrieval as in PIPA → candidate reports R
★6a: split each r̂ ∈ R into claims {c_j}                    # e.g. "enhancing lesion, left frontal"
★6b: t_j = f_t(c_j);  α_j = softmax(t_jᵀ W_q H_v)           # 3D grounding map over slice/patch tokens
★6c: s_j = σ(MLP([t_j ; Σ α_j H_v]))                         # claim support score for THIS patient
★6d: keep c_j iff s_j > τ ; attach location argmax(α_j)      # claim-level gate
7:  Report = LLM([e_p ; e_d ; kept claims + locations ; abstention tokens ; instruction])
★Loss: L = L_LM + λ L_RM + μ (L_sup + L_loc) + ν L_abs
```

### New loss terms
- **L_sup** = BCE(s_j, y_j). y_j = 1 if claim c_j agrees with the current patient's ground-truth report (finding-level match after parsing both reports).
- **L_loc** = BCE(α_j, M_j). M_j is the tumour sub-region mask (enhancing tumour, tumour core, whole tumour) downsampled to the token grid. Applied only to claims about tumour regions.
- **L_abs** = BCE(a_k, 1 − y_k^abs). During training, MRI sequences are **dropped at random**, and y_k^abs = 1 when a sequence required by finding type k was dropped.
- Req(k) is a small fixed table from radiology knowledge: enhancement/necrosis → T1ce; oedema → FLAIR/T2; mass size and location → any sequence.

---

## 3. What exactly is new (the slide the committee wants)

| | PIPA (original) | Proposed | Why it reduces hallucination |
|---|---|---|---|
| **Change A** (PIP, line 3) | Disease prior `h_d` is the Mamba initial state directly | `g ⊙ h_d`: the prior is **gated by image-only evidence** `z̄`, fused over **available** sequences, plus an **abstention head** `a_k` | A wrong prior can't force a finding the image does not support. A finding that needs a missing sequence is marked *not assessable*. |
| **Change B** (DIG, line 6) | Binary relevance on the **whole report** (embedding similarity) | **Claim-level** support score `s_j`, with a **3D grounding map** `α_j` supervised by tumour masks | Wrong findings in a similar report are blocked individually, so they never reach the LLM. True findings are kept, with their location. |

---

## 4. Experiments (ablation that proves each change)
| Model | Change A | Change B |
|---|---|---|
| PIPA (reproduced) | – | – |
| + EG-Mamba | ✓ | – |
| + CG-RE | – | ✓ |
| **Full** | ✓ | ✓ |

- **Data:**
  - TextBraTS: 369 BraTS-2020 cases, 4 sequences, tumour masks and reports. About 3–5 GB, estimated.
  - RadGenome-Brain MRI: PIPA's public brain benchmark, for a direct comparison.
- **Metrics:**
  - Claim-level hallucination rate, and the **retrieval-induced** hallucination rate
  - Recall of true findings (PIPA's recall was 24.8%)
  - Accuracy of side, lobe and enhancement
  - Abstention precision under random sequence dropping
  - BLEU/ROUGE/METEOR, for comparison with PIPA's tables
- **Robustness tests (PIPA has none):** wrong disease list, missing sequences, smaller retrieval database.

## 5. One-sentence answer for the committee
> "I take PIPA (IEEE TMI 2026), a 3D report generator, and change two components inside it. I gate the disease prior in its Mamba with image evidence, so the model cannot be told what to find (EG-Mamba). I replace its report-level retrieval filter with a claim-level 3D grounding evaluator, so wrong findings from other patients' reports are blocked (CG-RE). Keywords: hallucination, 3D brain MRI report generation, retrieval-augmented generation, visual grounding."
