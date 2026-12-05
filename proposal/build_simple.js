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

P('**Summary.** Some AI models can look at a medical image and answer a question about it. These models are called *vision-language models* (VLMs). Sometimes they describe things that are **not in the image**, for example a lesion that does not exist. This is called a *hallucination*. My PhD builds methods that reduce hallucinations **while the model is answering**, **without training the model again**. The main idea is simple: before the model says a medical finding, we **hide the part of the image the model used** and ask again. If the finding is still there without its evidence, it was probably guessed, so we lower its score. Idea 1 (GCD) does this for questions and answers. Idea 2 (VEGD) does it for helper “expert” models in report writing. Idea 3 tests 3D scans. All results in this document are **plans to be tested**, not finished results.');

// =====================================================================
H1('1. Background: How a VLM Answers a Question');
P('**From AI to VLMs.** *Artificial intelligence* (AI) means computers doing tasks that need human-like judgement. *Deep learning* is a type of AI that learns from many examples using large networks of simple calculations. A *large language model* (LLM) is a deep-learning model that writes text one small piece at a time; each piece is called a *token*. A *vision-language model* (VLM) is an LLM that can also “see” images. *General VLMs* such as Qwen2.5-VL [1] learn from everyday pictures. *Medical VLMs* such as MedGemma [2] and Lingshu [3] also learn from medical images and reports.');
P('**One example used in the whole document.** Input: a CT image of the liver. Question: “Is there a lesion in the liver?” Output: the model’s answer (“Yes” or “No”).');
P('**Step by step (Fig. 1):**', { after: 20 });
B('**Image to tokens.** The *vision encoder* cuts the image into small squares (patches). Each patch becomes a list of numbers called a *visual token*.');
B('**Question to tokens.** The question is split into *text tokens*: “Is”, “there”, “a”, “lesion”… Each token is also a list of numbers (an *embedding*).');
B('**Mixing information.** Many *Transformer layers* let all tokens share information. The numbers that describe a token inside a layer are its *hidden state* **h**.');
B('**Attention.** This is how a token decides which other tokens to read. Each token has a Query (what it is looking for), a Key (what it offers) and a Value (its content):');
EQ('Attention(Q, K, V) = softmax( QK^T^ / √d ) · V', 1);
P('*In simple words:* the word “lesion” gives a score to every image patch, and reads mostly from the patches with the highest scores. *Example:* scores 2.0, 0.5 and 0.1 become attention weights 0.73, 0.16 and 0.11, so the first patch matters most.', { after: 40 });
B('**Choosing the next word.** The *LM head* gives every possible next token a score called a *logit* (ℓ). *Softmax* turns these scores into probabilities that add up to 1:');
EQ('p(y) = exp(ℓ~y~) / Σ~j~ exp(ℓ~j~)', 2);
P('*Example:* ℓ(Yes) = 0.49 and ℓ(No) = 0 give p(Yes) = 0.62 and p(No) = 0.38, so the model answers “Yes”. One full calculation from input to probabilities is a *forward pass*. The model writes one token at a time and adds each new token to the input before the next pass (*autoregressive* generation).');
FIG('fig1.png', 1300, 560, '**Fig. 1.** How a VLM answers the example, and where existing methods try to stop hallucinations (T: by training; A–C: inside the unchanged model while it answers; D: after the answer is written).');

// =====================================================================
H1('2. Training the Model versus Changing How It Runs');
P('There are two ways to make a model better. **Way 1: train it.** *Pretraining* learns all the model’s numbers (*weights*) from huge data. *Fine-tuning* adjusts them with a smaller, task-specific dataset. **LoRA** and **QLoRA** are cheaper kinds of fine-tuning: they keep the original weights fixed but **add small new weights and train those**. So LoRA is still training: it needs labelled data, training time and a new copy of learned weights for every model. **Way 2: change how it runs.** The model’s weights stay exactly the same (*frozen*). We only change what happens while it answers (*inference*), for example which image parts it reads or how its final scores are combined. This is called a **training-free** method (Table 1).');
TABLE('Table 1. Training-based versus training-free methods', [18, 16, 18, 16, 16, 16], [
  ['Method', 'Weights changed?', 'Data needed', 'Cost', 'When a new model appears', 'While answering'],
  ['Pretraining', 'All', 'Millions of examples', 'Very high', 'Train again', 'Normal'],
  ['Fine-tuning', 'All', 'Labelled task data', 'High', 'Train again', 'Normal'],
  ['LoRA / QLoRA', 'Small added part', 'Labelled task data', 'Medium', 'Train again', 'Normal'],
  ['**Training-free (ours)**', '**None**', 'Small set to choose a few settings', 'No training; some extra passes', 'Re-use, if the model allows access', 'Changed inputs / scores'],
]);
P('**Why we choose training-free.** (1) New VLMs appear every few months [1]–[3]; a method that needs training must be repeated for each one. (2) Training costs a lot of computing power and needs labelled medical data, which is rare and often private. (3) Special hallucination training data such as MedHallTune [4] is mostly made automatically and may not work in every hospital. (4) A training-free method can, in principle, be added to many models. **Honest limits:** training-free does *not* mean free: it adds extra calculations; a few settings (thresholds) must still be chosen on a small test set; it does not guarantee a correct diagnosis; and it must be shown, not assumed, that it works on each model.');

// =====================================================================
H1('3. The Problem: Hallucination');
P('**Simple example.** A photo shows only an apple, but the model says “an apple and a banana”. Why? In the text it learned from, apples and bananas often appear together, so the model *expects* a banana. **In medicine**, the same thing can produce “a 2 cm lesion in the liver” when there is no lesion. **Main causes:** (1) *language habits*: common report phrases are written even when not true; (2) *weak grounding*: the claim is not linked to the right image area; (3) *wrong attention*: the model looks at the wrong area; (4) *weak image features*: small or faint findings are hard to see; (5) *leading questions*: “Describe the lesion” suggests that a lesion exists; (6) *overconfidence*: wrong answers can still get high probability. Hallucinations can be a **finding that does not exist**, a **wrong location, size or count**, or, in the opposite direction, a **missed real finding**. Tests show that both general and medical VLMs make these errors [4]–[7]. Table 2 separates five ideas that are easy to mix up.');
TABLE('Table 2. Five ideas that are easy to confuse', [20, 42, 38], [
  ['Idea', 'Meaning in our example', 'Why it is not enough alone'],
  ['Attention', 'Which patches the word “lesion” reads', 'Looking at the liver ≠ seeing a lesion'],
  ['Grounding', 'A map linking “lesion” to an image area', 'The map can point to the wrong area [9]'],
  ['Evidence check', 'Does the answer change if that area is hidden?', 'Depending on an area ≠ reading it correctly'],
  ['Confidence', 'p(Yes) = 0.95', 'Habits can make a wrong answer confident [13]'],
  ['Clinical correctness', 'Agrees with the doctor’s answer', 'Unknown while answering; only checked in testing'],
]);
P('So **more attention does not guarantee correct grounding**, and correct grounding does not guarantee a correct diagnosis. **Problem statement (in one sentence):** *Medical VLMs sometimes state findings that the image does not support, and current training-free fixes either trust an unchecked map, need extra masks or expert models, or test the whole image instead of the specific evidence for each finding; we need a method that checks each finding against its own image evidence while the model answers, without training or annotations, and without removing real findings.*');

// =====================================================================
H1('4. What Others Have Done (Literature Review)');
P('**Training-based fixes** teach the model with special data, for example MedHallTune (100,000 images; IEEE TMI 2026) [4] or Gut-VLM [5], or with special training goals such as MMedPO [8]. They work, but must be repeated for every new model. **Training-free fixes** act while the model answers (Fig. 1): they boost attention or adjust hidden states (VGA [9], ClearSight [10], EviAnchor [12]); they hide or select image regions (ARCD [14], CAST [15], Med-VCD [16]); they compare scores from a normal and a changed image (*contrastive decoding*: MAD [11], VGS-Decoding [17], CCD [18]); or they check the answer after it is written (CoEV [19], CLEAR [20], FactCheXcker [21]). LEAD [22] adds a trained expert inside the model.');
P('**How contrastive decoding works (small example).** With the real image, the model gives ℓ(Yes) = 2.0 and ℓ(No) = 1.5. With a blurred image it gives ℓ(Yes) = 2.2 and ℓ(No) = 0.5. “Yes” stays high even without a clear image, so it comes from habit. Contrastive decoding computes ℓ~new~ = 2 × (real score) − (blurred score): ℓ~new~(Yes) = 1.8 and ℓ~new~(No) = 2.5, so the answer changes to **“No”** without changing any weight. **Its weakness:** blurring the *whole* image cannot tell *which* part of the image a finding needs.');
TABLE('Table 3. Closest methods and what they miss (all training-free unless noted)', [16, 32, 14, 38], [
  ['Method', 'Main idea', 'Needs', 'What is missing for us'],
  ['**VGA** [9] CVPR 2026', 'Model finds where to look by itself; boosts attention there', 'Nothing', 'Never checks the map; fails when the map is wrong; tested on everyday photos'],
  ['**ARCD** [14] AAAI 2026', 'Uses a drawn region (mask) to compare “region boosted” and “region hidden”', 'Mask or box for each image', 'Works only where a mask exists; double work for every word; one model family'],
  ['**CCD** [18] ACL Findings 2026', 'Helper “expert” classifier pushes likely findings into the report', 'Expert models', 'Trusts the expert; no location (left/right); chest X-ray only'],
  ['CAST [15] MICCAI 2026', 'Finds regions with a segmentation model, tests them by hiding', 'Segmentation model', 'Chooses one region per question; no fair comparison region'],
  ['VGS-Decoding [17] 2026†', 'Measures how much each word needs the image (blurred vs normal)', 'Nothing', 'Tests the whole image, not the specific evidence; about 2× slower'],
  ['Med-VCD [16] 2025†', 'Faster contrastive decoding using fewer image tokens', 'Nothing', 'Whole-image comparison; no check per finding'],
  ['CoEV [19] MICCAI 2026; CLEAR [20] 2026†', 'After writing: link each phrase to a region, hide it, judge the phrase', 'A second pass after the answer', 'Works after the answer, not while writing; CLEAR only detects'],
]);
TABLE('Table 4. The three base papers in detail', [15, 28, 29, 28], [
  ['', 'VGA [9]', 'ARCD [14]', 'CCD [18]'],
  ['Problem', 'Model looks at the wrong area and invents objects', 'Medical model looks at irrelevant areas', 'Reports contain findings not in the X-ray'],
  ['How it works', 'Reads the model’s own map of “where is the object”, then boosts attention there', 'Turns a mask into token weights; compares a “region boosted” and a “region hidden” version', 'Expert classifier finds likely diseases; their probabilities push matching words up'],
  ['Needs', 'Image + question only', 'A mask or box for every image', 'Extra expert models'],
  ['Results', 'LLaVA-1.5-7B: CHAIR~s~ 52.2 → 29.8; POPE-adversarial 71.85 → 77.02', 'Phi3.5V-Med: SLAKE 50.00 → 55.11; MIMIC (fine-tuned) 69.29 → 77.95', 'Better reports on 3 datasets and several models'],
  ['Main weakness', 'Map is never checked; authors report failures when it is wrong', 'Tested only where masks or boxes exist', 'Expert errors go straight into the report'],
  ['Our chance', 'Check the map (Idea 1)', 'Remove the need for masks (Idea 1)', 'Check the expert (Idea 2)'],
]);
P('† preprint. **Important:** CAST [15] and CLEAR [20] (both 2026) already hide image regions to test findings. So hiding a region is **not** new by itself; our new parts are explained in Section 6.1D.');

// =====================================================================
H1('5. Research Gap, Questions and Objectives');
TABLE('Table 5. What is already solved and what is still open (✓ yes, (✓) partly, ✗ no)', [40, 10, 10, 10, 10, 10, 10], [
  ['Problem', 'VGA [9]', 'ARCD [14]', 'CAST [15]', 'VGS [17]', 'CCD [18]', 'CoEV, CLEAR'],
  ['Works without masks or expert models', '✓', '✗', '(✓)', '✓', '✗', '(✓)'],
  ['Checks the map instead of trusting it', '✗', '✗', '(✓)', '✗', '✗', '✓'],
  ['Compares with a fair “control” region', '✗', '✗', '✗', '✗', '✗', '✗'],
  ['Tells “habit” errors apart from “wrong map” errors', '✗', '✗', '✗', '✗', '✗', '(✓)'],
  ['Fixes each finding while writing', '(✓)', '(✓)', '(✓)', '✓', '✓', '✗'],
  ['Checks expert models against the image', '–', '–', '–', '–', '✗', '–'],
  ['Tested on 3D scans', '✗', '✗', '✗', '✗', '✗', '✗'],
]);
P('**The gap in simple words.** We found no method (search in Dec. 2026) that, **while the model is writing** and **without masks or training**, checks whether each finding depends on **its own** image area **more than on a similar control area**, and uses this to separate “guessed from habit” from “the map was wrong”. Checking expert models, and doing this on 3D scans, are also open.');
P('**Aim.** To build and test training-free methods that reduce hallucinations in unchanged general and medical VLMs, while keeping real findings.');
TABLE('Table 6. How each gap leads to a question, an objective, a method and a test', [16, 27, 23, 12, 22], [
  ['Gap', 'Research question (RQ)', 'Objective (O) and expected result (H)', 'Method', 'How we measure'],
  ['Maps not checked; masks needed', 'RQ1: Can checking each finding against its own area and a control area reduce hallucinations, with no training or masks?', 'O1: build GCD. H1: fewer false findings than VGA, VGS and CAST, with the same sensitivity', 'GCD', 'Accuracy, precision, recall, specificity, F1, false positive / negative rates'],
  ['Confident errors; wrong maps', 'RQ2: Does a three-way decision stay safe when the map is wrong or the model is confident?', 'O2: test robustness. H2: real findings are not removed', 'GCD tests', 'Sensitivity on real findings; map overlap with masks (testing only)'],
  ['Experts trusted', 'RQ3: Does checking expert outputs against the image reduce report errors?', 'O3: build VEGD. H3: stays accurate when the expert is wrong', 'VEGD', 'CheXbert F1, RadGraph F1, GREEN, left/right errors'],
  ['Other models; 3D', 'RQ4: Do the methods work on other models, datasets and 3D scans?', 'O4: cross-model and 3D study. H4: gains on at least 3 model families', '3D-GCD', 'Same metrics; time and GPU memory'],
]);

// =====================================================================
H1('6. Proposed Research Ideas');
H2('6.1 Idea 1 — Grounded Counterfactual Decoding (GCD)');
P('**A. Why we need it.** VGA trusts a map that can be wrong [9]. ARCD and CAST need masks or a segmentation model [14], [15]. VGS-Decoding and Med-VCD test the *whole* image [16], [17]. But a word like “lesion” can depend on the image in general (for example on the liver’s brightness) without depending on any lesion. A whole-image test cannot see this difference.');
P('**B. How it works (Fig. 2).** *Image + question → unchanged VLM → GCD module → checked answer.* For each candidate word y (for example “Yes”, “lesion” or “left”), GCD runs four steps:');
B('**1. Gate: does this word need checking?** Yes, if it is a **medical claim** (an answer to “is there…?”, a disease name, a location, a size or a count), **or** if the model is unsure (high uncertainty H~t~). Because every medical claim is checked, even confident ones are tested. Other words pass normally, at no extra cost.');
B('**2. Ground: where does the word come from?** GCD reads the model’s own map of which image patches support the word (no external mask):');
EQ('m~i~ = average over the word’s pieces of  softmax( W~LM~ h~i~ )', 3);
P('*In simple words:* m~i~ is high for patch i if the model “thinks of” the word when it looks at that patch. The **target area R** is the group of patches with the highest m. A **control area C** of the same size is taken from low-m patches inside the body with similar brightness, so it is a fair comparison.', { after: 40 });
B('**3. Test: hide and ask again.** GCD hides three things, one at a time: the whole image, the target R, and the control C. For each one it measures how much the word’s probability drops:');
EQ('Δ~X~(y) = log p(y | full image) − log p(y | image with X hidden),     S(y) = Δ~R~(y) − Δ~C~(y)', 4);
P('*In simple words:* Δ~all~ says “does the word need the image at all?”. S says “does it need **its own area** more than a similar random area?”.', { after: 40 });
B('**4. Correct: change the score of the word:**');
EQ('ℓ′(y) = ℓ(y) − λ·[τ~f~ − Δ~all~(y)]~+~ + μ·[S(y) − τ~s~]~+~', 5);
P('This gives **three outcomes**: (a) **guessed from habit** (Δ~all~ small) → score lowered; (b) **supported by its own area** (S large) → kept or slightly raised; (c) **map unclear** (needs the image, but not its area) → **not changed**, only flagged, so real findings are not punished by a bad map. [x]~+~ means “x if positive, otherwise 0”. The few settings (τ, λ, μ) are chosen once on a separate set of patients.', { after: 40 });
FIG('fig2.png', 1300, 330, '**Fig. 2.** GCD in four steps: Gate, Ground, Test (whole image, target area, control area) and Correct, applied to an unchanged VLM.');
P('**Worked example** (λ = 2, τ~f~ = 0.3, μ = 0.5, τ~s~ = 0.2). **Case 1, no lesion in the image:** p(Yes) = 0.62. Hiding the whole image gives 0.60, almost the same, so Δ~all~ = ln(0.62/0.60) = 0.03: the “Yes” is a habit. Penalty = 2 × (0.30 − 0.03) = 0.53, so p(Yes) falls to 0.49 and p(No) rises to 0.51 → answer **“No”**. **Case 2, a real lesion:** p(Yes) = 0.70. Hiding everything, the target and the control gives 0.35, 0.40 and 0.68, so Δ~all~ = 0.69, Δ~R~ = 0.56, Δ~C~ = 0.03 and S = 0.53 → small boost, p(Yes) = 0.73 → answer **“Yes”** kept. **Case 3, wrong map:** Δ~all~ = 0.69 but S = 0.05 → nothing changed, finding flagged.');
P('**Special situations.** *Any question wording:* no templates; the gate looks at the words being written. *Yes/No:* only “Yes” (a finding is present) is tested; “No” is never pushed up directly. *Confident errors:* claims are always tested. *Wrong map:* outcome (c). *Evidence spread over a large area:* the target grows; if it covers more than half the image, only Δ~all~ is used. *Real abnormalities:* they depend on their area, so they are kept; we always report sensitivity. *Extra cost:* three extra passes, run together, only for checked words (often one per short answer).');
P('**C. Why it is training-free.** No weight is changed, nothing is trained, and no external model is used. GCD only *reads* the model’s visual tokens, hidden states and scores, and only *changes* the image in the extra passes and the final scores. Doctors’ masks, labels and reports are used **only to measure results**, never while answering.');
P('**D. What is new.** *Borrowed:* the model’s own map (VGA [9]); hiding regions (CAST [15], CLEAR [20], CoEV [19]); changing scores (VGS [17], Med-VCD [16]). *New:* (i) the **control area**, which shows whether the word needs *its own* evidence and not just any image content; (ii) the **three outcomes**, which lower only habit-based words and leave unclear maps alone; (iii) the **claim gate**, which also checks confident claims; (iv) all of this **while writing** and **without masks or segmentation models**. Because CAST and CLEAR are recent, we will prove each new part with ablation tests. The name “GCD” is also used for an unrelated topic (Generalized Category Discovery), so we will choose a different final name. Note: needing the image does **not** prove the answer is medically correct.');
P('**E. What it still cannot do → Idea 2.** GCD checks the model’s *own* claims in short answers. It does not check **helper expert models**, which report generators such as CCD trust completely [18], and it does not guide **location words** in long reports.');

H2('6.2 Idea 2 — Verified Expert-Guided Decoding (VEGD)');
P('**A. Why.** CCD lets an expert classifier push its findings into the report [18]; if the expert is wrong, the report is wrong. FactCheXcker fixes measurements after writing, using tools it also trusts [21]. **B. How.** For each expert finding k (probability p~k~), VEGD finds its area R~k~ as in GCD and hides it. If **both** the expert and the VLM depend on that area, they agree:');
EQ('a~k~ = σ( κ~1~·S~k~ + κ~2~·[ p~k~(image) − p~k~(image with R~k~ hidden) ] ),     b~k~ = β·p~k~·a~k~', 6);
P('*In simple words:* a~k~ is close to 1 when expert and image agree, close to 0 when they do not; the expert’s push b~k~ is multiplied by a~k~. Agreed findings get the full push; others get little push and are written carefully (“possible …”). The area’s position also gives location words (left/right, upper/lower) a small push. *Example:* the expert says “effusion” with p = 0.8, but hiding its area changes neither the expert (0.80 → 0.78) nor the VLM (S = 0.02), so a~k~ is small and “effusion” is not forced into the report. **C. Training-free:** the VLM and the expert stay unchanged. **D. New:** checking experts against the image **before** they change the report, plus location guidance (none found in Dec. 2026). **E. Still missing → Idea 3:** only chest X-rays and 2D images.');

H2('6.3 Idea 3 — Toward 3D Scans (exploratory)');
P('Current 3D report methods, such as PIPA (IEEE TMI 2026) [23], AutoRG-Brain (IEEE JBHI 2026) [24] and E-MRL [25], all need training. We will test whether GCD can work on 3D scans by building the map across slices, hiding 3D areas and using 3D control areas, starting with brain MRI from RadGenome-Brain [24]. This is a **feasibility study**: we do not assume that it works on every 3D model.');

// =====================================================================
H1('7. How We Will Test the Ideas');
TABLE('Table 7. Data, models and methods to compare (all public data; doctors’ labels used only for scoring)', [20, 80], [
  ['Item', 'Plan'],
  ['2D questions', 'SLAKE (CT, MRI, X-ray; its masks only for scoring the map), VQA-RAD, MedHallTune trap and normal questions [4], ProbMed [7], MIMIC-Ext-VQA as in ARCD [14] (needs registration)'],
  ['Everyday photos', 'POPE, CHAIR and AMBER, as in VGA [9], to compare fairly with VGA'],
  ['Reports', 'IU X-Ray, MIMIC-CXR, CheXpert Plus (test sets prepared by CCD [18])'],
  ['3D (exploratory)', 'RadGenome-Brain MRI [24]'],
  ['Models', 'General: Qwen2.5-VL-7B [1], LLaVA-1.5-7B. Medical: MedGemma-4B [2], Lingshu-7B [3], Phi3.5V-Med [14], LLaVA-Med-v1.5. At least 3 model families'],
  ['Compared with', 'Normal decoding; Med-VCD [16]; VGA [9]; ClearSight [10]; MAD [11]; ARCD with real and predicted masks [14]; CAST [15]; VGS [17]; CCD [18]; CoEV [19] and FactCheXcker [21] (after writing)'],
]);
P('**Fair testing rules.** Patients are split so that **the same patient never appears in both the setting-selection set and the test set**. Settings are fixed before testing. While answering, the method sees **only the image and the question**; masks, labels and reports are used only to compute scores. **Scores:** accuracy, precision, recall (sensitivity), specificity, F1, false-positive rate (invented findings) and false-negative rate (missed findings); for reports, CheXbert F1, RadGraph F1, GREEN and left/right errors; MedHallTune clinical scores [4]. **Safety check:** every result also reports sensitivity on real findings, so we can show that hallucinations drop **without** removing real findings. **Ablations:** whole image vs target vs control; with and without the three outcomes; different gates and settings. **Cost:** time per answer, extra passes and GPU memory. **Generalization:** the same settings on other models and datasets. **Statistics:** 95% confidence intervals (bootstrap) and McNemar tests; this matters because some test sets are small (about 254 questions in ARCD).');

// =====================================================================
H1('8. Roadmap, Feasibility and Contribution');
FIG('fig3.png', 1300, 400, '**Fig. 3.** Roadmap: each idea solves what the previous one could not.');
TABLE('Table 8. Plan, outputs and risks', [14, 36, 50], [
  ['When', 'Work and output', 'Risk → what we will do'],
  ['Year 1', 'Repeat VGA and ARCD results; build GCD; Paper 1 (MICCAI / IEEE TMI)', 'Some models give poor maps → outcome (c), larger areas, report each model separately'],
  ['Year 2', 'Build VEGD on CCD’s code; Paper 2 (IEEE TMI / JBHI)', 'Slow access to MIMIC data → start with IU X-Ray and CheXpert Plus'],
  ['Year 3', '3D study; final comparison; thesis', 'Extra cost → gate, run passes together, re-use results; similar new papers → clear ablations'],
]);
P('**One PhD, one idea.** The three ideas are not separate papers. They follow one rule: **“verify before you trust.”** Idea 1 checks the model’s **own** map, Idea 2 checks **outside experts**, and Idea 3 checks **3D** evidence. Expected contributions: (1) a training-free, mask-free check of each finding during writing; (2) checking of expert models in report generation; (3) a fair testing method that always reports **both** invented and missed findings. Everything above is a plan to be tested; we do not claim clinical reliability.');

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
