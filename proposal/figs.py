import sys, os

DARK, TEAL, ORANGE, BG, BODY, LINE = "#14213D", "#0E6E6D", "#C2571A", "#FFFFFF", "#2F3A4C", "#B9C4CC"
F = "font-family='Arial, Helvetica, sans-serif'"


class Fig:
    def __init__(self, w, h):
        self.w, self.h, self.o = w, h, []
        self.o.append(f"<svg xmlns='http://www.w3.org/2000/svg' width='{w}' height='{h}' viewBox='0 0 {w} {h}'>")
        self.o.append("<defs><marker id='ah' markerUnits='userSpaceOnUse' markerWidth='16' markerHeight='16' refX='14' refY='8' orient='auto'><path d='M0,0 L16,8 L0,16 z' fill='context-stroke'/></marker></defs>")
        self.o.append(f"<rect width='{w}' height='{h}' fill='{BG}'/>")

    def t(self, x, y, s, size=22, color=BODY, weight="normal", anchor="start"):
        s = s.replace("&", "&amp;").replace("<", "&lt;")
        self.o.append(f"<text x='{x}' y='{y}' {F} font-size='{size}' fill='{color}' font-weight='{weight}' text-anchor='{anchor}'>{s}</text>")

    def box(self, x, y, w, h, fill="#FFFFFF", stroke=LINE, sw=2, r=12, dash=None):
        d = f" stroke-dasharray='{dash}'" if dash else ""
        self.o.append(f"<rect x='{x}' y='{y}' width='{w}' height='{h}' rx='{r}' fill='{fill}' stroke='{stroke}' stroke-width='{sw}'{d}/>")

    def arrow(self, x1, y1, x2, y2, color=DARK, sw=3):
        self.o.append(f"<line x1='{x1}' y1='{y1}' x2='{x2}' y2='{y2}' stroke='{color}' stroke-width='{sw}' marker-end='url(#ah)'/>")

    def card(self, x, y, w, h, title, lines, fill="#F4F7F8", stroke=LINE, tcolor=DARK, size=21, sub=19):
        self.box(x, y, w, h, fill, stroke, 2, 12)
        self.t(x + w / 2, y + 34, title, size, tcolor, "bold", "middle")
        for i, s in enumerate(lines):
            self.t(x + w / 2, y + 64 + i * 26, s, sub, BODY, "normal", "middle")

    def tag(self, x, y, label, color):
        self.o.append(f"<circle cx='{x}' cy='{y}' r='17' fill='{color}'/>")
        self.t(x, y + 7, label, 20, "#FFFFFF", "bold", "middle")

    def save(self, path):
        self.o.append("</svg>")
        open(path, "w").write("\n".join(self.o))


out = sys.argv[1]

# ---------- Figure 1: VLM pipeline with intervention points ----------
f = Fig(1900, 640)
f.t(20, 36, "Input: liver CT slice + question “Is there a lesion in the liver?”", 24, DARK, "bold")
# image
f.box(20, 70, 210, 210, "#5E6878", "#5E6878", 0, 8)
for r in range(6):
    for c in range(6):
        f.o.append(f"<rect x='{20+c*35}' y='{70+r*35}' width='35' height='35' fill='none' stroke='#F7F6F2' stroke-width='1.5'/>")
f.t(20, 305, "image → 14×14-pixel patches", 17, BODY)
f.card(270, 70, 260, 120, "Vision encoder", ["(frozen ViT)", "patch → vector"])
f.arrow(232, 130, 266, 130)
f.card(270, 210, 260, 100, "Text tokenizer", ["“Is” “there” “a” “lesion”…"])
f.box(570, 70, 300, 240, "#F4F7F8", LINE, 2, 12)
f.t(720, 104, "Token embeddings", 21, DARK, "bold", "middle")
for i in range(6):
    f.o.append(f"<rect x='{590+i*44}' y='126' width='36' height='36' rx='6' fill='#E8EEF1' stroke='{TEAL}' stroke-width='2'/>")
f.t(720, 186, "visual tokens v₁…v_N", 18, TEAL, "bold", "middle")
for i in range(6):
    f.o.append(f"<rect x='{590+i*44}' y='206' width='36' height='36' rx='6' fill='#FFF3E8' stroke='{ORANGE}' stroke-width='2'/>")
f.t(720, 266, "text tokens x₁…x_M", 18, ORANGE, "bold", "middle")
f.t(720, 294, "(each = a vector of numbers)", 17, BODY, "normal", "middle")
f.arrow(532, 130, 566, 150); f.arrow(532, 260, 566, 230)
f.box(910, 70, 420, 240, "#F4F7F8", LINE, 2, 12)
f.t(1120, 104, "Transformer layers (L blocks)", 21, DARK, "bold", "middle")
f.t(1120, 140, "Self-attention: Q = HW_Q, K = HW_K, V = HW_V", 18, BODY, "normal", "middle")
f.t(1120, 168, "softmax(QKᵀ/√d)·V  → mixes information", 18, BODY, "normal", "middle")
f.t(1120, 204, "+ feed-forward network", 18, BODY, "normal", "middle")
f.t(1120, 240, "output: hidden state h (last token)", 18, TEAL, "bold", "middle")
f.t(1120, 268, "frozen weights at inference", 17, BODY, "normal", "middle")
f.arrow(872, 190, 906, 190)
f.card(1370, 70, 230, 110, "LM head", ["logits ℓ = W·h"])
f.card(1370, 200, 230, 110, "Softmax", ["p(y) = e^ℓy / Σ e^ℓj"])
f.arrow(1332, 150, 1366, 125); f.arrow(1485, 180, 1485, 196)
f.box(1640, 70, 240, 240, "#E3F1F0", TEAL, 2, 12)
f.t(1760, 104, "Next token", 21, DARK, "bold", "middle")
f.t(1760, 142, "Yes  p = 0.62", 20, ORANGE, "bold", "middle")
f.t(1760, 172, "No   p = 0.38", 20, BODY, "normal", "middle")
f.t(1760, 214, "picked token is fed", 17, BODY, "normal", "middle")
f.t(1760, 238, "back → next step", 17, BODY, "normal", "middle")
f.t(1760, 262, "(autoregressive)", 17, BODY, "normal", "middle")
f.arrow(1602, 255, 1636, 230)
f.o.append(f"<path d='M1760,312 L1760,330 L720,330 L720,316' fill='none' stroke='{DARK}' stroke-width='2.5' stroke-dasharray='8 6' marker-end='url(#ah)'/>")
# intervention band
f.box(20, 370, 1860, 255, "#FBFBF8", LINE, 2, 14)
f.t(40, 406, "Where hallucination-mitigation methods intervene", 22, DARK, "bold")
items = [
    ("T", DARK, 40, "Training-based (changes weights)", ["fine-tuning / LoRA, special data,", "preference losses, e.g. [4], [8]"]),
    ("A", TEAL, 500, "Visual tokens / regions", ["mask, suppress or select regions,", "e.g. ARCD [14], CAST [15], Med-VCD [16]"]),
    ("B", TEAL, 960, "Attention & hidden states", ["boost visual attention or steer states,", "e.g. VGA [9], ClearSight [10], EviAnchor [12]"]),
    ("C", TEAL, 1420, "Logits (contrastive decoding)", ["compare original vs altered input,", "e.g. MAD [11], VGS [17], CCD [18]"]),
]
for lab, col, x, title, ls in items:
    f.tag(x + 18, 450, lab, col)
    f.t(x + 46, 457, title, 20, DARK, "bold")
    for i, s in enumerate(ls):
        f.t(x + 46, 490 + i * 26, s, 18, BODY)
f.tag(58, 580, "D", ORANGE)
f.t(86, 587, "After generation (post-hoc): detect / correct finished answers, e.g. CoEV [19], CLEAR [20], FactCheXcker [21].   A–C act during inference with frozen weights (training-free).", 18, BODY)
f.save(os.path.join(out, "fig1.svg"))

# ---------- Figure 2: GCD framework ----------
f = Fig(1900, 570)
f.card(20, 150, 230, 150, "Medical image", ["+ user question", "(any wording)"], "#F4F7F8")
f.box(290, 120, 230, 210, "#EEF1F4", DARK, 3, 12)
f.t(405, 160, "Frozen", 22, DARK, "bold", "middle")
f.t(405, 188, "pretrained VLM", 22, DARK, "bold", "middle")
f.t(405, 228, "no weight update", 18, BODY, "normal", "middle")
f.t(405, 254, "reads: visual tokens,", 18, BODY, "normal", "middle")
f.t(405, 280, "hidden states, logits", 18, BODY, "normal", "middle")
f.arrow(252, 225, 286, 225)
f.box(560, 60, 1110, 330, "#FBFBF8", TEAL, 3, 16, "10 6")
f.t(1115, 92, "GCD inference module (training-free, annotation-free)", 22, TEAL, "bold", "middle")
mods = [
    ("1 · GATE", "Is the candidate token", ["a clinical claim, or is", "the model uncertain?", "No → keep token"]),
    ("2 · GROUND", "Claim-specific map m", ["from the model’s own", "visual tokens → target R", "+ matched control C"]),
    ("3 · TEST", "Re-score after hiding", ["all image · R · C", "Δ_all, Δ_R, Δ_C", "S = Δ_R − Δ_C"]),
    ("4 · CORRECT", "Adjust candidate logits", ["prior-driven → penalise", "evidence-specific → keep", "unclear map → flag only"]),
]
for i, (h, a, ls) in enumerate(mods):
    x = 585 + i * 270
    f.box(x, 115, 245, 255, "#FFFFFF", TEAL if i != 3 else ORANGE, 2.5, 12)
    f.t(x + 122, 150, h, 22, TEAL if i != 3 else ORANGE, "bold", "middle")
    f.t(x + 122, 190, a, 18, DARK, "bold", "middle")
    for j, s in enumerate(ls):
        f.t(x + 122, 224 + j * 28, s, 18, BODY, "normal", "middle")
    if i < 3:
        f.arrow(x + 247, 258, x + 266, 258, TEAL)
f.arrow(522, 225, 556, 225)
f.card(1710, 150, 170, 150, "Evidence-", ["aware", "answer"], "#E3F1F0", TEAL)
f.arrow(1672, 225, 1706, 225)
f.box(20, 420, 1860, 135, "#F4F7F8", LINE, 2, 12)
f.t(40, 458, "Example (no lesion present): p(Yes) = 0.62 → hiding the whole image barely changes it (0.60) → Δ_all = 0.03 < τ_f → the “Yes” is prior-driven", 19, DARK)
f.t(40, 490, "→ logit penalty 0.53 → p(Yes) = 0.49, p(No) = 0.51 → answer “No”.   Real lesion: Δ_all = 0.69, Δ_R = 0.56, Δ_C = 0.03 → S = 0.53 → “Yes” kept.", 19, DARK)
f.t(40, 526, "Only the image and the model are used at inference; masks, reports and labels are used for evaluation only.", 19, TEAL, "bold")
f.save(os.path.join(out, "fig2.svg"))

# ---------- Figure 3: Roadmap ----------
f = Fig(1900, 430)
cols = [
    ("Existing work", "#F4F7F8", LINE, ["VGA: self-grounding,", "never verified [9]", "ARCD/CAST: needs masks", "or a segmenter [14], [15]", "VGS/VCD: global, not", "evidence-specific [16], [17]"]),
    ("Idea 1 · GCD (Year 1)", "#E3F1F0", TEAL, ["claim-specific, internal,", "target-vs-control test", "during decoding", "2D Med-VQA, cross-model", "Paper 1", ""]),
    ("Idea 2 · VEGD (Year 2)", "#E3F1F0", TEAL, ["verify external experts", "before they steer text;", "location-aware guidance", "chest X-ray reports", "Paper 2", ""]),
    ("Idea 3 · 3D-GCD (Year 3)", "#FFF3E8", ORANGE, ["slice-aware grounding", "and volumetric controls", "for CT / MRI volumes", "exploratory, feasibility-", "dependent · Paper 3", ""]),
    ("Unified contribution", "#EEF1F4", DARK, ["“Verify before you trust”:", "training-free, evidence-", "checked decoding for", "medical VLMs (thesis)", "", ""]),
]
for i, (h, fill, st, ls) in enumerate(cols):
    x = 20 + i * 376
    f.box(x, 30, 340, 300, fill, st, 2.5, 14)
    f.t(x + 170, 70, h, 21, DARK, "bold", "middle")
    for j, s in enumerate(ls):
        if s:
            f.t(x + 170, 110 + j * 34, s, 18, ORANGE if s.startswith("Paper") else BODY, "bold" if s.startswith("Paper") else "normal", "middle")
    if i < 4:
        f.arrow(x + 342, 180, x + 372, 180)
lims = ["gap: no verified,", "mask-free grounding", "remaining: VQA only;", "experts unhandled", "remaining: chest X-ray", "and 2D only", "remaining: cost and", "3D grounding quality"]
for i in range(4):
    x = 20 + i * 376 + 340
    f.t(x + 18, 372, lims[2 * i], 17, ORANGE, "bold", "middle")
    f.t(x + 18, 396, lims[2 * i + 1], 17, ORANGE, "bold", "middle")
f.save(os.path.join(out, "fig3.svg"))
print("ok")
