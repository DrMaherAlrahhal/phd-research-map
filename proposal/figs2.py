import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from figs import Fig, DARK, TEAL, ORANGE, BODY, LINE  # noqa: E402  (figs.py regenerates the old versions too)

out = sys.argv[1]
S, M, L = 20, 22, 24  # font sizes on a 1300-px canvas (≈7.5–9 pt when placed at full text width)

# ---------- Figure 1 ----------
f = Fig(1300, 560)
f.t(10, 30, "Running example: liver CT + “Is there a lesion in the liver?”", L, DARK, "bold")
f.box(10, 55, 150, 150, "#5E6878", "#5E6878", 0, 8)
for r in range(5):
    for c in range(5):
        f.o.append(f"<rect x='{10+c*30}' y='{55+r*30}' width='30' height='30' fill='none' stroke='#F7F6F2' stroke-width='1.5'/>")
f.t(85, 232, "image patches", S, BODY, "normal", "middle")
boxes = [
    (185, "Vision encoder", ["patch → visual", "token (vector)"]),
    (395, "Token sequence", ["visual tokens +", "text tokens"]),
    (605, "Transformer", ["attention: Q, K, V", "→ hidden state h"]),
    (815, "LM head", ["logits ℓ = W·h", "softmax → p(y)"]),
]
for x, h, ls in boxes:
    f.card(x, 55, 190, 150, h, ls, size=M, sub=S)
for x in (162, 377, 587, 797, 1007):
    f.arrow(x, 130, x + 18 if x == 162 else x + 14, 130)
f.box(1025, 55, 265, 150, "#E3F1F0", TEAL, 2, 12)
f.t(1157, 88, "Next token", M, DARK, "bold", "middle")
f.t(1157, 122, "Yes  p = 0.62", M, ORANGE, "bold", "middle")
f.t(1157, 150, "No   p = 0.38", M, BODY, "normal", "middle")
f.t(1157, 182, "fed back (autoregressive)", S, BODY, "normal", "middle")
f.o.append(f"<path d='M1157,207 L1157,240 L490,240 L490,212' fill='none' stroke='{DARK}' stroke-width='2.5' stroke-dasharray='8 6' marker-end='url(#ah)'/>")
f.box(10, 275, 1280, 275, "#FBFBF8", LINE, 2, 14)
f.t(30, 310, "Where mitigation methods act (A–C: frozen weights, during inference)", M, DARK, "bold")
cols = [
    ("T", DARK, 30, "Training-based", ["changes weights:", "fine-tuning, LoRA,", "special data [4], [8]"]),
    ("A", TEAL, 345, "Visual tokens", ["mask / select regions:", "ARCD [14], CAST [15],", "Med-VCD [16]"]),
    ("B", TEAL, 660, "Attention / states", ["boost or steer:", "VGA [9], ClearSight", "[10], EviAnchor [12]"]),
    ("C", TEAL, 975, "Logits", ["contrastive decoding:", "MAD [11], VGS [17],", "CCD [18]"]),
]
for lab, col, x, title, ls in cols:
    f.tag(x + 17, 357, lab, col)
    f.t(x + 44, 364, title, M, DARK, "bold")
    for i, s in enumerate(ls):
        f.t(x + 44, 400 + i * 30, s, S, BODY)
f.tag(47, 500, "D", ORANGE)
f.t(74, 507, "After generation (post-hoc): CoEV [19], CLEAR [20], FactCheXcker [21]", S, BODY)
f.t(74, 538, "Our methods act at A + C, reading the model’s own visual tokens and hidden states.", S, TEAL, "bold")
f.save(os.path.join(out, "fig1.svg"))

# ---------- Figure 2 ----------
f = Fig(1300, 330)
f.card(10, 20, 200, 120, "Image +", ["user question", "(any wording)"], "#F4F7F8", size=M, sub=S)
f.box(10, 165, 200, 150, "#EEF1F4", DARK, 3, 12)
f.t(110, 198, "Frozen VLM", M, DARK, "bold", "middle")
f.t(110, 228, "no weight", S, BODY, "normal", "middle")
f.t(110, 252, "update; exposes", S, BODY, "normal", "middle")
f.t(110, 276, "tokens, states,", S, BODY, "normal", "middle")
f.t(110, 300, "logits", S, BODY, "normal", "middle")
f.arrow(110, 142, 110, 161)
f.box(240, 10, 900, 310, "#FBFBF8", TEAL, 3, 16, "10 6")
f.t(690, 42, "GCD inference module (no training, no masks)", M, TEAL, "bold", "middle")
mods = [
    ("1 · GATE", ["claim token,", "or uncertain?", "no → keep token"]),
    ("2 · GROUND", ["own-token map m", "→ target R +", "matched control C"]),
    ("3 · TEST", ["hide all, R, C;", "Δ_all, Δ_R, Δ_C", "S = Δ_R − Δ_C"]),
    ("4 · CORRECT", ["prior → penalise", "specific → keep", "unclear → flag"]),
]
for i, (h, ls) in enumerate(mods):
    x = 258 + i * 220
    col = ORANGE if i == 3 else TEAL
    f.box(x, 62, 200, 240, "#FFFFFF", col, 2.5, 12)
    f.t(x + 100, 102, h, L, col, "bold", "middle")
    for j, s in enumerate(ls):
        f.t(x + 100, 160 + j * 42, s, S, BODY, "normal", "middle")
    if i < 3:
        f.arrow(x + 201, 182, x + 216, 182, TEAL)
f.arrow(212, 240, 236, 240)
f.card(1160, 110, 130, 150, "Evidence-", ["aware", "answer"], "#E3F1F0", TEAL, M, S)
f.arrow(1142, 182, 1156, 182)
f.save(os.path.join(out, "fig2.svg"))

# ---------- Figure 3 ----------
f = Fig(1300, 400)
cols = [
    ("Existing work", "#F4F7F8", LINE, ["VGA: map never", "verified [9]", "ARCD, CAST: need", "masks/segmenter", "VGS: global test"]),
    ("Idea 1 · GCD", "#E3F1F0", TEAL, ["evidence-specific", "check in decoding", "2D Med-VQA", "Year 1 · Paper 1"]),
    ("Idea 2 · VEGD", "#E3F1F0", TEAL, ["verify experts", "+ location cues", "X-ray reports", "Year 2 · Paper 2"]),
    ("Idea 3 · 3D-GCD", "#FFF3E8", ORANGE, ["volumetric", "grounding and", "controls (CT/MRI)", "Year 3 · explore"]),
    ("Thesis", "#EEF1F4", DARK, ["“Verify before", "you trust”:", "one principle,", "three levels"]),
]
for i, (h, fill, st, ls) in enumerate(cols):
    x = 10 + i * 258
    f.box(x, 20, 230, 270, fill, st, 2.5, 14)
    f.t(x + 115, 58, h, M, DARK, "bold", "middle")
    for j, s in enumerate(ls):
        bold = "Paper" in s or "Year" in s
        f.t(x + 115, 102 + j * 38, s, S, ORANGE if bold else BODY, "bold" if bold else "normal", "middle")
    if i < 4:
        f.arrow(x + 232, 155, x + 256, 155)
lims = [("gap: no verified", "mask-free check"), ("left: no experts,", "short answers"), ("left: X-ray,", "2D only"), ("left: cost,", "3D grounding")]
for i, (a, b) in enumerate(lims):
    x = 10 + i * 258 + 244
    f.t(x, 330, a, S, ORANGE, "bold", "middle")
    f.t(x, 358, b, S, ORANGE, "bold", "middle")
f.save(os.path.join(out, "fig3.svg"))
print("ok")
