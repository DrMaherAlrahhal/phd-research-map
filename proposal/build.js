const fs = require('fs');
const path = require('path');
const D = require('docx');
const { Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, AlignmentType,
  ShadingType, BorderStyle, LevelFormat, LineRuleType, TabStopType, Footer, PageNumber, HeadingLevel, VerticalAlign } = D;

const DIR = __dirname;
const FONT = 'Times New Roman';
const PAGE_W = 11906, MARGIN = 1080; // A4, 0.75 in
const TEXT_W = PAGE_W - 2 * MARGIN;   // 9746

// ---------- inline markup: **bold**, *italic*, ^sup^, ~sub~ ----------
function runs(text, base = {}) {
  const out = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|\^[^^]+\^|~[^~]+~)/g;
  let last = 0, m;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(new TextRun({ text: text.slice(last, m.index), font: FONT, ...base }));
    const tok = m[0];
    if (tok.startsWith('**')) out.push(new TextRun({ text: tok.slice(2, -2), bold: true, font: FONT, ...base }));
    else if (tok.startsWith('*')) out.push(new TextRun({ text: tok.slice(1, -1), italics: true, font: FONT, ...base }));
    else if (tok.startsWith('^')) out.push(new TextRun({ text: tok.slice(1, -1), superScript: true, font: FONT, ...base }));
    else out.push(new TextRun({ text: tok.slice(1, -1), subScript: true, font: FONT, ...base }));
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(new TextRun({ text: text.slice(last), font: FONT, ...base }));
  return out;
}

const body = [];
const P = (t, opt = {}) => body.push(new Paragraph({ children: runs(t, opt.run || {}), alignment: opt.align || AlignmentType.JUSTIFIED, spacing: { after: opt.after ?? 60, before: opt.before ?? 0 }, keepNext: opt.keepNext || false }));
const H1 = (t) => body.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: t, font: FONT })] }));
const H2 = (t) => body.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: t, font: FONT })] }));
const B = (t) => body.push(new Paragraph({ numbering: { reference: 'bul', level: 0 }, children: runs(t), alignment: AlignmentType.JUSTIFIED, spacing: { after: 20 } }));
const EQ = (t, n) => body.push(new Paragraph({
  tabStops: [{ type: TabStopType.CENTER, position: Math.round(TEXT_W / 2) }, { type: TabStopType.RIGHT, position: TEXT_W }],
  spacing: { before: 40, after: 60 },
  children: [new TextRun({ text: '\t', font: FONT }), ...runs(t, { italics: false }), new TextRun({ text: `\t(${n})`, font: FONT })]
}));
function FIG(file, wPx, hPx, caption) {
  const w = TEXT_W / 1440 * 96; // px at 96 dpi
  body.push(new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 60, after: 20, line: 240, lineRule: LineRuleType.AUTO },
    children: [new ImageRun({ type: 'png', data: fs.readFileSync(path.join(DIR, file)), transformation: { width: Math.round(w), height: Math.round(w * hPx / wPx) } })] }));
  body.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 100 }, children: runs(caption, { size: 19 }) }));
}
const border = { style: BorderStyle.SINGLE, size: 4, color: '8C99A6' };
const borders = { top: border, bottom: border, left: border, right: border };
function TABLE(caption, widthsPct, rows) {
  const widths = widthsPct.map(p => Math.floor(TEXT_W * p / 100));
  widths[widths.length - 1] = TEXT_W - widths.slice(0, -1).reduce((a, b) => a + b, 0);
  body.push(new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 80, after: 40 }, children: runs(caption, { size: 19, bold: true }) }));
  const trs = rows.map((r, ri) => new TableRow({
    cantSplit: true,
    children: r.map((c, ci) => new TableCell({
      borders, width: { size: widths[ci], type: WidthType.DXA },
      shading: ri === 0 ? { fill: 'DCE6EA', type: ShadingType.CLEAR, color: 'auto' } : undefined,
      margins: { top: 30, bottom: 30, left: 70, right: 70 },
      verticalAlign: VerticalAlign.CENTER,
      children: [new Paragraph({ spacing: { after: 0, line: 228 }, children: runs(c, { size: 18, bold: ri === 0 ? true : undefined }) })]
    }))
  }));
  body.push(new Table({ width: { size: TEXT_W, type: WidthType.DXA }, columnWidths: widths, rows: trs }));
  body.push(new Paragraph({ spacing: { after: 40 }, children: [] }));
}

// =====================================================================
// TITLE
body.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 40 }, children: [new TextRun({ text: 'Verify Before You Trust: Training-Free, Evidence-Checked Decoding for Hallucination Mitigation in Medical Vision-Language Models', font: FONT, bold: true, size: 30 })] }));
body.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 20 }, children: runs('PhD Research Proposal Defence · Maher Alrahhal (P169671) · Faculty of Information Science and Technology, Universiti Kebangsaan Malaysia', { size: 20 }) }));
body.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 100 }, border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: '14213D', space: 4 } }, children: runs('Supervisors: Dr. Shahnorbanun Sahran, Dr. Azizi Abdullah, Dr. Yuhua Li · December 2026', { size: 20 }) }));

P('**Summary.** Medical vision-language models (VLMs) can answer questions about images and write reports, but they sometimes state findings that are not in the image (*hallucinations*). This proposal develops **inference-time algorithms that reduce hallucinations in frozen, pretrained VLMs without any training**. The core idea is simple: before the model commits to a medical claim, we *hide the image evidence the model says it used* and check whether the claim still survives. Idea 1 (GCD) applies this check to medical visual question answering; Idea 2 (VEGD) extends it to verifying external expert models in report generation; Idea 3 explores 3D volumes. Nothing here is a validated result yet: all performance statements are hypotheses to be tested.');

// =====================================================================
H1('1. Fundamental Background');
P('**From AI to VLMs.** *Artificial intelligence* builds systems that perform tasks needing human-like judgement; *deep learning* does this with many-layer neural networks learned from data. A *large language model* (LLM) is a deep network trained to predict the next word piece (*token*) of text. A *vision-language model* adds a vision encoder so that the LLM can “read” images. General VLMs such as Qwen2.5-VL [1] learn from web images; medical VLMs such as MedGemma [2] and Lingshu [3] are further trained on medical images and text. We use one running example throughout: **input** = a liver CT slice; **question** = “Is there a lesion in the liver?”; **output** = the generated answer.');
P('**How a VLM processes the example (Fig. 1).** (i) The *vision encoder* cuts the image into small patches (e.g. 14×14 pixels) and turns each patch into a vector, called a *visual token*. (ii) The question is split into *text tokens* (“Is”, “there”, “a”, “lesion”…). Each token becomes an *embedding*: a list of numbers that represents its meaning. (iii) A stack of *Transformer* layers updates all embeddings together; the vector of a token at a given layer is its *hidden state* **h**. The key operation is *attention*: each token forms a Query (what it looks for), a Key (what it offers) and a Value (its content):');
EQ('Attention(Q, K, V) = softmax( QK^T^ / √d ) · V', 1);
P('so a token gathers information mainly from tokens whose Keys match its Query. *Example:* if the query of “lesion” scores three image patches 2.0, 0.5 and 0.1, softmax gives attention weights 0.73, 0.16 and 0.11, so the first patch dominates what “lesion” reads. (iv) The *LM head* maps the final hidden state to one score per vocabulary token, the *logits* ℓ, and *softmax* turns logits into probabilities:');
EQ('p(y) = exp(ℓ~y~) / Σ~j~ exp(ℓ~j~)', 2);
P('For example, logits ℓ(Yes) = 0.49 and ℓ(No) = 0 give p(Yes) = 0.62 and p(No) = 0.38, so the model answers “Yes”. (v) One computation from input to logits is a *forward pass*. Text is produced *autoregressively*: the chosen token is appended to the input and the next forward pass predicts the following token.');
FIG('fig1.png', 1300, 560, '**Fig. 1.** How a VLM answers the running example, and where existing hallucination-mitigation methods intervene (T: training; A–C: inside the frozen model at inference; D: after generation).');

// =====================================================================
H1('2. Training versus Training-Free Inference');
P('*Pretraining* learns all weights from very large data. *Full fine-tuning* updates all weights on a smaller task dataset. *Parameter-efficient fine-tuning* such as **LoRA** freezes the original weights but **adds small trainable matrices** to them; **QLoRA** does the same on a 4-bit compressed model. LoRA is therefore still **training**: it needs labelled data, gradient computation and a new set of learned weights for every model. *Inference* is simply running the trained model. A **training-free inference-time intervention** changes *how* the frozen model is run (its attention, hidden states, visual tokens or logits) without learning any parameter (Table 1).');
TABLE('Table 1. Training-based and training-free approaches', [17, 16, 17, 17, 16, 17], [
  ['Approach', 'Parameters updated', 'Data needed', 'Compute', 'New VLM released', 'At inference'],
  ['Pretraining', 'All', 'Millions of pairs', 'Very high', 'Retrain', 'Standard pass'],
  ['Full fine-tuning', 'All', 'Labelled task data', 'High', 'Retrain', 'Standard pass'],
  ['LoRA / QLoRA', 'Small added matrices', 'Labelled task data', 'Medium', 'Retrain adapters', 'Standard pass'],
  ['Training-free intervention (ours)', 'None (frozen)', 'Small validation set for thresholds only', 'No training; extra passes at inference', 'Re-apply, if the model exposes the needed internals', 'Modified attention / inputs / logits'],
]);
P('**Why training-free.** (1) VLM architectures change every few months [1]–[3]; a method that must be retrained for each new model ages quickly. (2) Each fine-tuning run is costly and needs labelled medical data, which is scarce and often private. (3) Hallucination datasets built for training (e.g. MedHallTune [4]) are mostly generated automatically and may not transfer across institutions. (4) A training-free module can, in principle, be added to several models. Our methods only *read* visual tokens, hidden states and logits and *change* inputs and logits during inference; all weights stay frozen. **Caveats:** training-free does *not* mean zero cost (extra forward passes), zero calibration (thresholds are tuned on a small validation split), or guaranteed clinical accuracy; cross-model compatibility must be shown experimentally, not assumed.');

// =====================================================================
H1('3. The Hallucination Problem');
P('**A simple example.** A photo shows only an apple, yet a VLM answers “an apple and a banana”: fruit often appear together in training text, so the language part “expects” a banana. **In medicine** the same mechanism yields statements such as “a 2 cm hypodense lesion in segment VI” when no lesion exists. Causes include: *statistical bias / language priors* (frequent report phrases), *insufficient visual grounding* (the claim is not linked to image regions), *incorrect attention* (looking at the wrong area), *weak visual representations* (small or low-contrast findings), *prompt-induced hallucination* (a leading question such as “Describe the lesion…” presupposes one), and *confident but wrong predictions*. Clinically they appear as unsupported findings; wrong location, count, size or characteristics; and, in the opposite direction, **missed genuine abnormalities**. Benchmarks confirm that both general and medical VLMs fall for such traps [4]–[7]. Table 2 separates five concepts that are often confused.');
TABLE('Table 2. Five different concepts', [20, 46, 34], [
  ['Concept', 'Meaning in the running example', 'Why it is not enough'],
  ['Attention', 'Weights telling which tokens “lesion” reads from', 'High attention to liver patches ≠ the patches show a lesion'],
  ['Visual grounding', 'A map linking “lesion” to an image region', 'The map can point to the wrong region [9]'],
  ['Evidence verification', 'Testing whether the claim depends on that region', 'Dependence ≠ correctness (the region may be misread)'],
  ['Confidence', 'p(Yes) = 0.95', 'Language priors can make a hallucination confident [13]'],
  ['Clinical correctness', 'Agreement with expert ground truth', 'Not observable at inference; measured only in evaluation'],
]);
P('Hence **boosting attention does not guarantee correct grounding**, and correct grounding does not guarantee a medically correct answer. **Problem statement:** *Pretrained medical VLMs generate clinical claims that are not supported by the visual evidence of the given image. Existing training-free mitigations either trust an unverified internal grounding map, require external masks or expert models, or measure visual dependence globally rather than for the specific evidence of each claim. A method is needed that verifies, during inference and without training or annotations, whether each clinical claim depends specifically on its own visual evidence, and corrects unsupported claims without suppressing genuine findings.*');

// =====================================================================
H1('4. Literature Review and Base-Paper Analysis');
P('**Training-based approaches** fine-tune on hallucination-aware data such as MedHallTune (100k images; IEEE TMI 2026) [4] or Gut-VLM [5], or use special preference losses such as MMedPO [8]; they are effective but must be repeated for each model. **Training-free approaches** intervene inside the frozen model (Fig. 1): attention or hidden-state steering (VGA [9], ClearSight [10], EviAnchor [12]), visual-token or region intervention (ARCD [14], CAST [15], Med-VCD [16]), contrastive decoding on logits (MAD [11], VGS-Decoding [17], CCD [18]) and post-hoc detection or correction (CoEV [19], CLEAR [20], FactCheXcker [21]); a learned expert can also be injected inside the decoder (LEAD [22]).');
P('**How contrastive decoding changes an answer (numerical example).** Suppose with the real image ℓ(Yes) = 2.0, ℓ(No) = 1.5, and with a distorted image ℓ′(Yes) = 2.2, ℓ′(No) = 0.5. The “Yes” does not need the image: it comes from the prior. Contrastive decoding scores ℓ~cd~ = (1 + α)ℓ − αℓ′; with α = 1, ℓ~cd~(Yes) = 1.8 and ℓ~cd~(No) = 2.5, so the answer flips to “No” **without changing any weight**. The weakness is that a *global* distortion cannot tell *which* evidence a claim needs.');
TABLE('Table 3. Critical comparison of the closest methods (all training-free unless stated)', [15, 30, 14, 41], [
  ['Method', 'Main idea', 'Needs', 'Key limitation for this PhD'],
  ['**VGA** [9] CVPR 2026', 'Logit-lens grounding of visual tokens; boosts attention to grounded patches (no extra pass)', 'Nothing', 'Map is trusted, never tested; authors report failures when grounding is wrong; natural images only'],
  ['**ARCD** [14] AAAI 2026', 'Mask-guided token, attention and logit fusion of a guided and an ROI-suppressed branch', 'Mask or box per image', 'MIMIC evaluated only where a box exists; two branches every step; one model family (Phi-3.5V)'],
  ['**CCD** [18] ACL Findings 2026', 'Expert classifier (CheXpert labels) builds an anchor prompt and token logit biases for reports', 'Expert models', 'Expert output trusted; image-level labels only (no location); chest X-ray only'],
  ['CAST [15] MICCAI 2026', 'Segmentation proposals + occlusion drop select a compact region; spatial and temporal contrast', 'Segmentation model', 'Region chosen once per query from external proposals; no per-claim control test'],
  ['VGS-Decoding [17] 2026†', 'Per-token visual dependence from original vs distorted image; adaptive reweighting', 'Nothing', 'Dependence is global: cannot separate the specific evidence from any image content; ≈2× cost'],
  ['Med-VCD [16] 2025†', 'Sparse visual contrastive decoding with token sparsification', 'Nothing', 'Global contrast; no claim-level verification'],
  ['CoEV [19] MICCAI 2026; CLEAR [20] 2026†', 'Post-hoc phrase grounding + localized counterfactual to detect / correct hallucinations', 'Grounding + a second pass of the answer', 'After generation, not during decoding; CLEAR detects but does not correct'],
  ['VGD [13] 2026†', 'Attention-signature verifier; rolls back high-risk object mentions', 'Small learned verifier', 'Natural images; verifier is trained'],
]);
TABLE('Table 4. Detailed analysis of the three base papers', [16, 28, 28, 28], [
  ['Aspect', 'VGA [9]', 'ARCD [14]', 'CCD [18]'],
  ['Problem', 'MLLMs ignore the right image region and hallucinate objects', 'Medical VLMs focus on irrelevant regions; global contrastive decoding is untargeted', 'Radiology MLLMs state unsupported findings in reports'],
  ['Idea', 'Tell the model where to look using its own semantic grounding', 'Guide decoding with an anatomical region', 'Use expert-model clinical signals during decoding'],
  ['How it works', 'Logit lens on visual tokens → grounding map → attention re-weighting; for captions, already-described regions are suppressed', 'Region mask → token mask; guided branch (ROI attention ×β) vs unguided branch (ROI embeddings ×α); logit fusion with γ', 'Symptom-grounded contrastive decoding (anchor prompt from expert labels) + expert-informed token logit biases'],
  ['Training / inputs', 'Training-free; image + question only', 'Training-free decoding; base models were fine-tuned; needs mask or box', 'Training-free; needs expert classifiers (DenseNet, view, device)'],
  ['Evidence', 'POPE, CHAIR, AMBER on 4 general VLMs; +4.4% time to first token', 'SLAKE, MIMIC-Ext-VQA, OBScan (private) on Phi3.5V-Med; beats VCD, DoLa, OPERA', 'MIMIC-CXR, IU X-Ray, CheXpert Plus; MAIRA-2, LLaVA-Med, LLaVA-Rad'],
  ['Strengths', 'No external tools; single pass; strong on LLaVA-1.5', 'Anatomical prior; three-level control', 'Clinically meaningful signals; plug-and-play'],
  ['Limitations', 'Grounding never verified; fails when it is wrong; natural images; small gains on Qwen2.5-VL', 'Needs annotations; tested only where they exist; two branches every step; small test sets', 'Experts trusted; image-level labels without location; chest X-ray specific'],
  ['Opportunity', 'Verify the map (Idea 1)', 'Remove the mask; gate the extra cost (Idea 1)', 'Verify experts; add location (Idea 2)'],
]);
P('† preprint. **Findings that motivate this PhD.** VGA reduced CHAIR~s~ on LLaVA-1.5-7B from 52.2 to 29.8 and raised POPE-adversarial accuracy from 71.85 to 77.02, but its own failure analysis shows that errors concentrate where the grounding has near-zero overlap with the object [9]. ARCD raised Phi3.5V-Med overall accuracy on SLAKE from 50.00 to 55.11 and on MIMIC-Ext-VQA (fine-tuned model) from 69.29 to 77.95, but only with ground-truth regions and on questions where a box exists [14]. CCD improves report generation across three datasets and several models while trusting its experts [18]. CAST [15] and CLEAR [20], both 2026, already use *localized counterfactual occlusion*; our novelty must therefore lie elsewhere (Section 6.1D).');

// =====================================================================
H1('5. Research Gap, Questions and Objectives');
TABLE('Table 5. What is solved and what remains open (✓ addressed, (✓) partly, ✗ not addressed)', [40, 10, 10, 10, 10, 10, 10], [
  ['Problem', 'VGA [9]', 'ARCD [14]', 'CAST [15]', 'VGS [17]', 'CCD [18]', 'CoEV/CLEAR [19], [20]'],
  ['No external masks or expert models needed', '✓', '✗', '(✓) segmenter', '✓', '✗', '(✓)'],
  ['Grounding is tested, not trusted', '✗', '✗', '(✓) once per query', '✗', '✗', '✓ (post-hoc)'],
  ['Evidence-*specific* test (target vs matched control)', '✗', '✗', '✗', '✗', '✗', '✗'],
  ['Separates prior-driven claims from wrong grounding', '✗', '✗', '✗', '✗', '✗', '(✓)'],
  ['Claim-level correction *during* decoding', '(✓)', '(✓)', '(✓)', '✓', '✓', '✗'],
  ['External expert outputs verified against the image', '–', '–', '–', '–', '✗', '–'],
  ['Shown on 3D volumes', '✗', '✗', '✗', '✗', '✗', '✗'],
]);
P('**Gap.** No published method, to our knowledge (search Dec. 2026), verifies *during decoding* and *without annotations* whether each clinical claim depends **specifically** on its own grounded evidence (rather than on any image content), and uses that test to separate prior-driven hallucinations from grounding failures. Verification of external clinical experts, and training-free decoding on 3D volumes, are also open.');
P('**Aim.** To develop and validate training-free, evidence-checked decoding algorithms that reduce hallucinations of frozen general and medical VLMs while preserving genuine findings.');
TABLE('Table 6. Research alignment', [17, 25, 22, 14, 22], [
  ['Gap', 'Research question (RQ)', 'Objective (O) and hypothesis (H)', 'Method', 'Evaluation'],
  ['Unverified internal grounding; masks needed', 'RQ1: Can claim-specific target-vs-control verification reduce hallucinations in Med-VQA without training or annotations?', 'O1: design GCD. H1: lower false-positive rate than VGA, VGS, CAST at equal sensitivity', 'GCD', 'Acc., precision, recall, specificity, F1, FPR, FNR; MedHallTune scores'],
  ['Confident hallucinations; wrong grounding', 'RQ2: Does a three-way decision (prior-driven / supported / unverifiable) stay robust to wrong maps and confident errors?', 'O2: analyse robustness. H2: no significant drop in sensitivity on true findings', 'GCD analysis', 'Grounding DICE (eval only), sensitivity on positives, calibration'],
  ['Experts trusted blindly', 'RQ3: Does verifying expert signals against the image reduce expert-induced report hallucinations?', 'O3: design VEGD. H3: stable accuracy under corrupted experts, unlike CCD', 'VEGD', 'CheXbert F1, RadGraph F1, GREEN, laterality error'],
  ['Generalization; 3D', 'RQ4: Do the methods transfer across models, datasets and to 3D volumes?', 'O4: cross-model / 3D study. H4: gains on ≥3 model families', '3D-GCD', 'Same metrics; latency, GPU memory'],
]);

// =====================================================================
H1('6. Proposed Research Ideas');
H2('6.1 Idea 1 — Grounded Counterfactual Decoding (GCD)');
P('**A. Motivation.** VGA trusts a map that can be wrong [9]; ARCD and CAST need masks or a segmentation model [14], [15]; VGS-Decoding and Med-VCD test dependence on the *whole* image [16], [17]. A claim such as “lesion” may depend on the image in general (e.g. on organ contrast) without depending on any lesion-like region; a global test cannot tell these apart.');
P('**B. Method (Fig. 2).** Pipeline: *medical image + user question → frozen pretrained VLM → GCD inference module → evidence-aware answer*. At decoding step t with candidate token y (e.g. “Yes”, “lesion”, “left”):');
B('**Gate.** g~t~ = 1 if y belongs to the clinical-claim set 𝒞 (presence answers to finding questions, finding names, location, size and count words) **or** the next-token entropy H~t~ > τ~H~. The claim rule makes *confident* claims verified too; all other tokens are decoded normally.');
B('**Ground.** A claim-specific map over the N visual tokens is read from the model itself with the logit lens, averaged over the claim’s sub-word tokens 𝒫 (for yes/no questions, 𝒫 is the queried entity, e.g. “lesion”, extracted from the question):');
EQ('m~i~ = (1/|𝒫|) Σ~w∈𝒫~ softmax( W~LM~ h~i~ )~w~ ,   i = 1…N', 3);
P('The target region R is the smallest set of tokens holding a fraction ρ of the normalised map mass (so diffuse evidence gives a larger R). A **matched control region** C has the same size, is drawn from low-map tokens inside the body, and has similar mean intensity.', { after: 40 });
B('**Test.** For X ∈ {all, R, C}, the image with X hidden (replaced by blurred values) is re-scored with the same text prefix:');
EQ('Δ~X~(y) = log p(y | v, x, y~<t~) − log p(y | v~∖X~, x, y~<t~) ,     S(y) = Δ~R~(y) − Δ~C~(y)', 4);
P('Δ~all~ measures dependence on *any* visual evidence; S measures dependence on the *specific* grounded evidence beyond a same-size control.', { after: 40 });
B('**Correct.** Only gated claim tokens among the top-K candidates are adjusted:');
EQ('ℓ′(y) = ℓ(y) − λ·[τ~f~ − Δ~all~(y)]~+~ + μ·[S(y) − τ~s~]~+~', 5);
P('This yields three states: **prior-driven** (Δ~all~ < τ~f~ → penalised), **evidence-specific** (S ≥ τ~s~ → kept or slightly boosted) and **unverifiable grounding** (Δ~all~ ≥ τ~f~ but S < τ~s~ → logits unchanged, claim flagged). Thresholds τ, λ, μ, ρ are set once on a patient-separated validation split.', { after: 40 });
FIG('fig2.png', 1300, 330, '**Fig. 2.** GCD: Gate, Ground, Test (target, matched control, whole image) and Correct, applied to a frozen VLM.');
P('**Numerical example** (λ = 2, τ~f~ = 0.3, μ = 0.5, τ~s~ = 0.2). *No lesion present:* ℓ(Yes) = 0.49, ℓ(No) = 0 → p(Yes) = 0.62. Hiding the whole image gives p(Yes) = 0.60, so Δ~all~ = ln(0.62/0.60) = 0.03 < τ~f~: prior-driven. Penalty = 2 × (0.30 − 0.03) = 0.53 → ℓ′(Yes) = −0.04 → p(Yes) = 0.49, p(No) = 0.51 → **“No”**. *Real lesion:* ℓ(Yes) = 0.85 → p = 0.70; hiding all, R and C gives 0.35, 0.40 and 0.68, so Δ~all~ = 0.69, Δ~R~ = 0.56, Δ~C~ = 0.03, S = 0.53 → boost 0.5 × 0.33 = 0.17 → p(Yes) = 0.73 → **“Yes”** kept. *Wrong map:* Δ~all~ = 0.69 but S = 0.05 → no change, flagged.');
P('**Handling the required cases.** *Unknown questions:* no question templates are needed; the gate acts on claim tokens of any wording. *Yes/No:* the presence answer is the claim; “No” (absence) is never boosted directly, only renormalised. *Confident hallucinations:* claim tokens are verified regardless of confidence. *Incorrect grounding:* detected as the unverifiable state and not used to punish true findings. *Distributed evidence:* mass-based R grows; if R exceeds half the image, only Δ~all~ is used. *Genuine abnormalities:* they show high Δ~all~ and S and are protected; sensitivity on positive cases is a primary metric. *Overhead:* three extra re-scorings, batched together, are run only for gated tokens (often one per VQA answer); counterfactual caches are reused within a phrase.');
P('**C. Training-free justification.** All VLM weights are frozen; no gradients, adapters or external models are used. GCD reads visual-token hidden states, the LM head and logits, and modifies only the visual input of extra passes and the final logits. Ground-truth masks, reports and labels are used **only** for evaluation.');
P('**D. Novelty versus closest work.** *Adapted:* logit-lens grounding (VGA [9]); occlusion-based dependence (CAST [15], CLEAR [20], CoEV [19]); logit adjustment (VGS [17], VCD-style [16]). *New:* (i) a **matched-control specificity score** S that separates evidence-specific dependence from generic image dependence; (ii) a **three-state decision** that penalises only prior-driven claims and leaves unverifiable grounding untouched, protecting true findings; (iii) a **claim-type gate** that also checks confident claims; (iv) all of this **during decoding and without masks or segmenters**. Because CAST and CLEAR appeared in 2026, the margin is specific and will be defended by ablations of (i)–(iii). *Naming:* “GCD” is also a common acronym for Generalized Category Discovery, so a distinct final name will be chosen before publication. Visual dependence alone **does not prove clinical correctness**; it is evidence of support, not a diagnosis.');
P('**E. Remaining limitations → Idea 2.** GCD verifies the model’s *own* claims in short answers; it does not handle **external expert signals**, which strong report generators such as CCD inject without verification [18], and it gives no explicit *location* guidance in long reports.');

H2('6.2 Idea 2 — Verified Expert-Guided Decoding (VEGD)');
P('**A. Motivation.** CCD turns expert probabilities into logit biases [18]; if the expert is wrong, the report is wrong. FactCheXcker corrects measurements after generation using tools it also trusts [21]. **B. Method.** For each expert finding k with probability p~k~, GCD grounds the finding phrase and hides its region R~k~. Agreement combines VLM and expert dependence on the same region, and replaces the fixed expert weight:');
EQ('a~k~ = σ( κ~1~·S~k~ + κ~2~·[ p~k~(v) − p~k~(v~∖R_k~) ] ),     b~k~ = β·p~k~·a~k~', 6);
P('Agreeing findings receive the full bias b~k~; disagreeing findings receive little or none and are written with hedging. From the centroid of R~k~, side and zone words (left/right, upper/lower) receive a small location bias, addressing the missing location signal. *Example:* the expert says “effusion” (p = 0.8), but hiding the grounded region changes neither the expert (0.80 → 0.78) nor the VLM (S = 0.02), so a~k~ is small, b~k~ ≈ 0 and “effusion” is not forced into the report. **C. Training-free:** VLM and expert stay frozen; the expert is an existing external model, as in CCD. **D. Novelty:** verifying expert signals with image counterfactuals *before* they steer decoding, plus location guidance; no such method was found (Dec. 2026). **E. Remaining limitations → Idea 3:** chest X-ray and 2D only.');

H2('6.3 Idea 3 — Toward 3D Volumes (exploratory)');
P('3D reporting methods such as PIPA (IEEE TMI 2026) [23], AutoRG-Brain (IEEE JBHI 2026) [24] and E-MRL [25] are training-based. We will test whether GCD extends to volumes by grounding over (slice, patch) tokens, hiding 3D connected regions and drawing volumetric matched controls, starting with RadGenome-Brain MRI [24]. This is a feasibility study: support for volumetric inputs is **not** assumed and depends on how each 3D or slice-based VLM exposes its visual tokens.');

// =====================================================================
H1('7. Experimental Validation');
TABLE('Table 7. Datasets, models and baselines (public data; GT used for evaluation only)', [22, 78], [
  ['Item', 'Plan'],
  ['2D Med-VQA', 'SLAKE (CT/MRI/X-ray; masks for grounding evaluation), VQA-RAD, MedHallTune trap/normal splits [4], ProbMed [7], MIMIC-Ext-VQA (as in ARCD [14]; credentialed)'],
  ['General (sanity)', 'POPE, CHAIR, AMBER, as in VGA [9]'],
  ['Reports', 'IU X-Ray, MIMIC-CXR, CheXpert Plus (processed test splits of CCD [18])'],
  ['3D (exploratory)', 'RadGenome-Brain MRI [24]'],
  ['Models', 'General: Qwen2.5-VL-7B [1], LLaVA-1.5-7B; medical: MedGemma-4B [2], Lingshu-7B [3], Phi3.5V-Med [14], LLaVA-Med-v1.5; ≥3 families'],
  ['Baselines', 'Greedy; VCD-style and Med-VCD [16]; VGA [9]; ClearSight [10]; MAD [11]; ARCD with GT and predicted regions [14]; CAST [15]; VGS [17]; CCD [18]; CoEV [19] and FactCheXcker [21] (post-hoc)'],
]);
P('**Protocol.** Splits are made at **patient level**; thresholds are tuned only on a validation split and frozen before testing. At inference the method sees only the image and the question; ground-truth masks, boxes, labels and reports are used exclusively to compute metrics. **Metrics:** accuracy, precision, recall (sensitivity), specificity, F1, false-positive rate (hallucinated findings) and false-negative rate (missed findings); open-answer recall; CHAIR and POPE yes-ratio; MedHallTune clinical scores [4]; for reports CheXbert F1, RadGraph F1, GREEN, finding-level hallucination rate and laterality error; grounding DICE or pointing accuracy against masks (evaluation only). **Over-suppression safeguard:** every comparison reports sensitivity on positive cases; a setting is acceptable only if sensitivity does not drop significantly. **Ablations:** global vs region vs matched control; with or without the three-state rule; gate types; ρ, λ, μ, τ. **Cost:** latency, tokens/s, extra forward passes, GPU memory. **Generalization:** fixed thresholds transferred across models and datasets without re-tuning. **Statistics:** bootstrap 95% confidence intervals and McNemar or paired permutation tests; ARCD’s test sets are small (~254 questions), so intervals are essential.');

// =====================================================================
H1('8. Roadmap, Feasibility and Contribution');
FIG('fig3.png', 1300, 400, '**Fig. 3.** Research roadmap: each idea answers the remaining limitation of the previous one.');
TABLE('Table 8. Timeline, outputs and risks', [16, 34, 50], [
  ['Period', 'Work and expected output', 'Main risk → mitigation'],
  ['Year 1', 'Reproduce VGA and ARCD; build GCD; Paper 1 (MICCAI / IEEE TMI)', 'Weak maps in some models → three-state rule, mass-based regions, report per model'],
  ['Year 2', 'VEGD on CCD code; Paper 2 (IEEE TMI / JBHI)', 'MIMIC credential delay → start with IU X-Ray and CheXpert Plus'],
  ['Year 3', '3D feasibility; unified evaluation; thesis', 'Overhead → gating, batching, caching; concurrent work (CAST, CLEAR) → precise ablations'],
]);
P('**Unified contribution.** The PhD is not a set of separate papers: all three ideas implement one principle, **verify before you trust**: first the model’s own grounding (Idea 1), then external experts (Idea 2), then volumetric evidence (Idea 3). Expected contributions are (1) a training-free, annotation-free evidence-specific verification rule for decoding; (2) expert verification for report generation; (3) a rigorous evaluation protocol that reports hallucination **and** missed findings together. All results above are hypotheses; no clinical reliability is claimed.');

// =====================================================================
H1('References');
const refs = [
  'S. Bai *et al.*, “Qwen2.5-VL technical report,” arXiv:2502.13923, 2025.',
  'A. Sellergren *et al.*, “MedGemma technical report,” arXiv:2507.05201, 2025.',
  'LASA Team, W. Xu *et al.*, “Lingshu: A generalist foundation model for unified multimodal medical understanding and reasoning,” arXiv:2506.07044, 2025.',
  'Q. Yan, Y. Yuan, X. Hu, Y. Wang, J. Xu, X. Wu, J. Li, C.-W. Fu, and P.-A. Heng, “MedHallTune: An instruction-tuning benchmark for mitigating medical hallucination in vision–language models,” *IEEE Trans. Med. Imaging*, 2026, doi: 10.1109/TMI.2026.3719326.',
  'B. Khanal *et al.*, “Hallucination-aware multimodal benchmark for gastrointestinal image analysis with large vision-language models,” in *Proc. MICCAI*, 2025, arXiv:2505.07001.',
  'A. Chang, L. Huang, P. Bhatia, T. Kass-Hout, F. Ma, and C. Xiao, “MedHEval: Benchmarking hallucinations and mitigation strategies in medical large vision-language models,” arXiv:2503.02157, 2025 (preprint).',
  'Q. Yan, X. He, X. Yue, and X. E. Wang, “Worse than random? An embarrassingly simple probing evaluation of large multimodal models in medical VQA,” in *Findings ACL*, 2025, arXiv:2405.20421.',
  'K. Zhu, P. Xia, Y. Li, H. Zhu, S. Wang, and H. Yao, “MMedPO: Aligning medical vision-language models with clinical-aware multimodal preference optimization,” in *Proc. ICML*, PMLR vol. 267, 2025.',
  'J. Zhao, F. Zhang, X. Sun, C. Feng, and Z. Tan, “Tell model where to look: Mitigating hallucinations in MLLMs by vision-guided attention,” in *Proc. CVPR*, 2026, arXiv:2511.20032.',
  'H. Yin, G. Si, and Z. Wang, “ClearSight: Visual signal enhancement for object hallucination mitigation in multimodal large language models,” in *Proc. CVPR*, 2025, pp. 14625–14634.',
  'S. Chung, S. Y. Kim, Y. Chee, and Y. M. Ro, “MAD: Modality-adaptive decoding for mitigating cross-modal hallucinations in multimodal large language models,” in *Proc. CVPR*, 2026, arXiv:2601.21181.',
  'S. Jia, S. Liu, S. Yang, and X. Hu, “EviAnchor: Mitigating hallucinations in large vision-language models via regional visual evidence compensation,” arXiv:2608.29092, 2026 (preprint).',
  'L. Yang *et al.*, “Hallucinations leave a grounding signature: Verifier-guided decoding for selective object correction,” arXiv:2607.27823, 2026 (preprint).',
  'X. Liang, C. Liu, Z. Ma, D. Wang, B. Jing, Q. Wang, and Y. Shi, “Anatomical region-guided contrastive decoding: A plug-and-play strategy for mitigating hallucinations in medical VLMs,” in *Proc. AAAI*, vol. 40, no. 9, 2026, pp. 6871–6879, doi: 10.1609/aaai.v40i9.37620.',
  'Y. Lu, A. Dukre, A. Das, Z. Zou, H. Yang, Y. Xie, and I. Razzak, “Counterfactual anatomy-guided spatial-temporal decoding for annotation-free hallucination mitigation in medical VLMs,” in *Proc. MICCAI*, 2026 (accepted), arXiv:2608.17427.',
  'Z. Mahdavi *et al.*, “Med-VCD: Mitigating hallucination for medical large vision language models through visual contrastive decoding,” arXiv:2512.01922, 2025 (preprint).',
  'G. Kolli, A. M. Dukre, B. Bozorgtabar, D. Mahapatra, and I. Razzak, “VGS-Decoding: Visual grounding score guided decoding for hallucination mitigation in medical VLMs,” arXiv:2603.20314, 2026 (preprint).',
  'X. Zhang, Z. Meng, J. Lever, and E. S. L. Ho, “CCD: Mitigating hallucinations in radiology MLLMs via clinical contrastive decoding,” in *Findings ACL*, 2026, pp. 35174–35200.',
  'N. Zhou *et al.*, “Hallucination detection and correction in medical VLMs via counter-evidence verification,” in *Proc. MICCAI*, 2026 (accepted), arXiv:2606.18609.',
  'K. Zou *et al.*, “Visually irrelevant hallucinations in medical vision-language models,” arXiv:2610.38389, 2026 (preprint).',
  'A. Heiman, X. Zhang, E. Chen, S. E. Kim, and P. Rajpurkar, “FactCheXcker: Mitigating measurement hallucinations in chest X-ray report generation models,” in *Proc. CVPR*, 2025.',
  'R. Yang, Y. Tian, D. Dong, X. Yang, H. Li, and Y. Song, “LEAD: Layer-wise expert-aligned decoding for faithful radiology report generation,” arXiv:2602.04617, 2026 (preprint).',
  'Q. Yang *et al.*, “PIPA: Prior-driven prompting with diagnosis-oriented retrieval-augmentation for 3-D radiology report generation,” *IEEE Trans. Med. Imaging*, vol. 45, no. 9, pp. 4834–4845, 2026, doi: 10.1109/TMI.2026.3710717.',
  'J. Lei *et al.*, “Interpretable brain MRI report generation anchored by lesion topography,” *IEEE J. Biomed. Health Inform.*, vol. 30, no. 7, 2026, doi: 10.1109/JBHI.2025.3646647.',
  'S. Li *et al.*, “E-MRL: Cross-view aligned evidence-driven multimodal reinforcement learning for reliable 3D tumor analysis,” in *Proc. MICCAI*, 2026, arXiv:2606.23888.',
];
refs.forEach((r, i) => body.push(new Paragraph({
  tabStops: [{ type: TabStopType.LEFT, position: 400 }], indent: { left: 400, hanging: 400 }, spacing: { after: 20, line: 240 },
  alignment: AlignmentType.LEFT, children: [new TextRun({ text: `[${i + 1}]\t`, font: FONT, size: 19 }), ...runs(r, { size: 19 })]
})));

// =====================================================================
const doc = new Document({
  creator: 'Maher Alrahhal', title: 'PhD Research Proposal Defence',
  styles: {
    default: { document: { run: { font: FONT, size: 22 }, paragraph: { spacing: { line: 276, lineRule: LineRuleType.AUTO } } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 24, bold: true, color: '14213D' }, paragraph: { spacing: { before: 160, after: 60 }, keepNext: true, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 22, bold: true, italics: true, color: '0E6E6D' }, paragraph: { spacing: { before: 100, after: 40 }, keepNext: true, outlineLevel: 1 } },
    ],
  },
  numbering: { config: [{ reference: 'bul', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 360, hanging: 240 } } } }] }] },
  sections: [{
    properties: { page: { size: { width: PAGE_W, height: 16838 }, margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 18 })] })] }) },
    children: body,
  }],
});
Packer.toBuffer(doc).then(b => { fs.writeFileSync(process.argv[2], b); console.log('written', process.argv[2]); });
