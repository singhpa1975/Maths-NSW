"""Generates supabase/seed.sql: NSW Years 7-12 courses and topics plus sample lessons.

Run: python3 scripts/build_seed.py
"""
import json
import uuid
from pathlib import Path

NS = uuid.UUID("6b1c2a40-6a43-4d8e-9a3c-5a1f0c7e2b11")
def uid(*k):
    return str(uuid.uuid5(NS, "/".join(k)))
def q(s):
    return "'" + str(s).replace("'", "''") + "'"

COURSES = [
    ("s4", "Stage 4 Mathematics", "Years 7–8", "Years 7–10", [
        "Computation with integers", "Fractions, decimals and percentages", "Financial mathematics", "Ratios and rates",
        "Algebraic techniques", "Indices", "Equations", "Linear relationships", "Length",
        "Right-angled triangles (Pythagoras’ theorem)", "Area", "Volume", "Angle relationships",
        "Properties of geometrical figures", "Data classification and visualisation", "Data analysis", "Probability"]),
    ("s5c", "Stage 5 Core", "Years 9–10", "Years 7–10", [
        "Financial mathematics A", "Algebraic techniques A", "Indices A", "Equations A", "Linear relationships A",
        "Non-linear relationships A", "Area and surface area A", "Volume A", "Trigonometry A",
        "Properties of geometrical figures A", "Data analysis A", "Probability A"]),
    ("s5p", "Stage 5 Paths", "Years 9–10", "Years 7–10", [
        "Financial mathematics B", "Algebraic techniques B", "Surds and indices", "Equations B", "Linear relationships B",
        "Non-linear relationships B", "Variation and rates of change", "Polynomials", "Logarithms",
        "Functions and other graphs", "Circle geometry", "Introduction to networks", "Area and surface area B",
        "Volume B", "Trigonometry B", "Properties of geometrical figures B", "Data analysis B", "Probability B"]),
    ("y11s", "Mathematics Standard", "Year 11", "Year 11", [
        ("MS-A1", "Formulae and equations"), ("MS-A2", "Linear relationships"), ("MS-M1", "Applications of measurement"),
        ("MS-M2", "Working with time"), ("MS-F1", "Money matters"), ("MS-S1", "Data analysis"),
        ("MS-S2", "Relative frequency and probability")]),
    ("y11a", "Mathematics Advanced", "Year 11", "Year 11", [
        ("MA-F1", "Working with functions"), ("MA-T1", "Trigonometry and measure of angles"),
        ("MA-T2", "Trigonometric identities and equations"), ("MA-C1", "Introduction to differentiation"),
        ("MA-E1", "Logarithms and exponentials"), ("MA-S1", "Probability and discrete probability distributions")]),
    ("y11e1", "Mathematics Extension 1", "Year 11", "Year 11", [
        ("ME-F1", "Further work with functions"), ("ME-F2", "Polynomials"), ("ME-T1", "Inverse trigonometric functions"),
        ("ME-T2", "Further trigonometric identities"), ("ME-C1", "Rates of change"), ("ME-A1", "Working with combinatorics")]),
    ("y12s1", "Mathematics Standard 1", "Year 12", "Year 12", [
        ("MS-A3", "Types of relationships"), ("MS-M3", "Right-angled triangles"), ("MS-M4", "Rates"),
        ("MS-M5", "Scale drawings"), ("MS-F2", "Investment"), ("MS-F3", "Depreciation and loans"),
        ("MS-S3", "Further statistical analysis"), ("MS-N1", "Networks and paths")]),
    ("y12s2", "Mathematics Standard 2", "Year 12", "Year 12", [
        ("MS-A4", "Types of relationships"), ("MS-M6", "Non-right-angled trigonometry"), ("MS-M7", "Rates and ratios"),
        ("MS-F4", "Investments and loans"), ("MS-F5", "Annuities"), ("MS-S4", "Bivariate data analysis"),
        ("MS-S5", "The normal distribution"), ("MS-N2", "Network concepts"), ("MS-N3", "Critical path analysis")]),
    ("y12a", "Mathematics Advanced", "Year 12", "Year 12", [
        ("MA-F2", "Graphing techniques"), ("MA-T3", "Trigonometric functions and graphs"), ("MA-C2", "Differential calculus"),
        ("MA-C3", "Applications of differentiation"), ("MA-C4", "Integral calculus"), ("MA-M1", "Modelling financial situations"),
        ("MA-S2", "Descriptive statistics and bivariate data analysis"), ("MA-S3", "Random variables")]),
    ("y12e1", "Mathematics Extension 1", "Year 12", "Year 12", [
        ("ME-P1", "Proof by mathematical induction"), ("ME-V1", "Introduction to vectors"), ("ME-T3", "Trigonometric equations"),
        ("ME-C2", "Further calculus skills"), ("ME-C3", "Applications of calculus"), ("ME-S1", "The binomial distribution")]),
    ("y12e2", "Mathematics Extension 2", "Year 12", "Year 12", [
        ("MEX-P1", "The nature of proof"), ("MEX-P2", "Further proof by mathematical induction"),
        ("MEX-V1", "Further work with vectors"), ("MEX-N1", "Introduction to complex numbers"),
        ("MEX-N2", "Using complex numbers"), ("MEX-C1", "Further integration"), ("MEX-M1", "Applications of calculus to mechanics")]),
]

LESSONS = [
    ("L1", "s4", 0, "Adding and subtracting integers", r"""## Integers on a number line
Integers are the whole numbers and their negatives: $\dots,-3,-2,-1,0,1,2,3,\dots$ On a number line, adding moves you right and subtracting moves you left.

- Adding a negative is the same as subtracting: $5 + (-3) = 5 - 3 = 2$
- Subtracting a negative is the same as adding: $4 - (-6) = 4 + 6 = 10$
- A product of two numbers with the same sign is positive: $(-4)\times(-6) = 24$

## Worked example
Evaluate $-7 + 12 - (-2)$. Rewrite the subtraction of a negative as an addition: $-7 + 12 + 2 = 7$.""", [
        ("num", r"Evaluate $-7 + 12$.", [], 1, "5", ""),
        ("num", r"Evaluate $(-3) - (-8)$.", [], 1, "5", r"Subtracting a negative is adding: $-3 + 8 = 5$."),
        ("mc", r"What is $(-4)\times(-6)$?", ["$24$", "$-24$", "$10$", "$-10$"], 1, "0", ""),
        ("written", r"Use a number line to explain why $3 - 5 = -2$. Upload a photo of your working.", [], 2, "",
         "Start at 3 and move 5 units to the left, landing on −2."),
    ]),
    ("L2", "s5c", 4, "The gradient of a line", r"""## Rise over run
The gradient $m$ measures how steep a line is: the vertical rise divided by the horizontal run between two points.

$$m = \frac{y_2 - y_1}{x_2 - x_1}$$

- A positive gradient rises from left to right; a negative gradient falls.
- Parallel lines have equal gradients.
- The line $y = mx + c$ has gradient $m$ and $y$-intercept $c$.

## Worked example
For the line through $(1, 2)$ and $(4, 11)$: $m = \frac{11-2}{4-1} = \frac{9}{3} = 3$.""", [
        ("num", r"Find the gradient of the line through $(-2, 7)$ and $(2, -1)$.", [], 1, "-2",
         r"$m = \frac{-1-7}{2-(-2)} = \frac{-8}{4} = -2$"),
        ("mc", r"Which line is parallel to $y = 4x - 1$?", ["$y = 4x + 3$", "$y = -4x - 1$", r"$y = \frac{1}{4}x - 1$", "$y = x + 4$"], 1, "0", ""),
        ("written", r"Find the equation of the line through $(2, 5)$ with gradient $-3$. Show your working.", [], 3, "",
         r"$y - 5 = -3(x - 2)$, so $y = -3x + 11$."),
    ]),
    ("L3", "y11a", 3, "Differentiation from first principles", r"""## The derivative as a limit
The derivative $f'(x)$ gives the gradient of the tangent to $y = f(x)$ at any point. It is defined as the limit of the gradient of a chord:

$$f'(x) = \lim_{h \to 0} \frac{f(x+h) - f(x)}{h}$$

## Worked example
For $f(x) = x^2$: $$\frac{(x+h)^2 - x^2}{h} = \frac{2xh + h^2}{h} = 2x + h \to 2x$$ so $f'(x) = 2x$.

- Power rule: $\frac{d}{dx}x^n = nx^{n-1}$
- Constant multiple: $\frac{d}{dx}\,k f(x) = k f'(x)$""", [
        ("num", r"If $f(x) = x^3$, find $f'(2)$.", [], 1, "12", r"$f'(x) = 3x^2$, so $f'(2) = 12$."),
        ("mc", r"What is $\frac{d}{dx}\,5x^2$?", ["$10x$", "$5x$", "$10x^2$", "$25x$"], 1, "0", ""),
        ("written", r"Differentiate $f(x) = x^2 + 3x$ from first principles.", [], 3, "",
         r"$\frac{(x+h)^2 + 3(x+h) - x^2 - 3x}{h} = 2x + h + 3 \to 2x + 3$"),
    ]),
    ("L4", "y12e1", 0, "Proof by mathematical induction", r"""## Three steps
Induction proves a statement $P(n)$ for every positive integer $n$.

- Base case: show $P(1)$ is true.
- Inductive step: assume $P(k)$ is true for some positive integer $k$, then prove $P(k+1)$ is true.
- Conclusion: by the principle of mathematical induction, $P(n)$ is true for all integers $n \ge 1$.

## Worked example
To prove $1 + 2 + \dots + n = \frac{n(n+1)}{2}$, add $(k+1)$ to both sides of the assumption $P(k)$: $$\frac{k(k+1)}{2} + (k+1) = \frac{(k+1)(k+2)}{2},$$ which is exactly $P(k+1)$.""", [
        ("mc", "In an induction proof, what do you assume in the inductive step?",
         ["$P(k)$ is true for some positive integer $k$", "$P(k+1)$ is true", "$P(n)$ is true for all $n$", "$P(1)$ is false"], 1, "0", ""),
        ("written", r"Prove by induction that $1 + 3 + 5 + \dots + (2n-1) = n^2$ for all integers $n \ge 1$.", [], 4, "",
         r"Base case $1 = 1^2$. Assume $k^2$; then $k^2 + (2k+1) = (k+1)^2$."),
    ]),
]

out = ["-- Generated by scripts/build_seed.py. Safe to run more than once.", "begin;"]
for ci, (cid, name, years, grp, topics) in enumerate(COURSES):
    out.append(f"insert into public.courses (id, name, years, grp, position) values ({q(uid('c', cid))}, {q(name)}, {q(years)}, {q(grp)}, {ci}) on conflict (id) do nothing;")
    rows = []
    for ti, t in enumerate(topics):
        code, tname = t if isinstance(t, tuple) else ("", t)
        rows.append(f"({q(uid('t', cid, str(ti)))}, {q(uid('c', cid))}, {q(code)}, {q(tname)}, {ti})")
    out.append("insert into public.topics (id, course_id, code, name, position) values\n  " + ",\n  ".join(rows) + "\non conflict (id) do nothing;")

for lid, cid, ti, title, body, questions in LESSONS:
    lu, tu = uid("l", lid), uid("t", cid, str(ti))
    out.append(f"insert into public.lessons (id, topic_id, title, body, position) values ({q(lu)}, {q(tu)}, {q(title)}, {q(body)}, 0) on conflict (id) do nothing;")
    for qi, (typ, prompt, opts, marks, ans, sol) in enumerate(questions):
        qu = uid("q", lid, str(qi))
        out.append(f"insert into public.questions (id, topic_id, lesson_id, type, prompt, options, marks, position) values ({q(qu)}, {q(tu)}, {q(lu)}, {q(typ)}, {q(prompt)}, {q(json.dumps(opts, ensure_ascii=False))}::jsonb, {marks}, {qi}) on conflict (id) do nothing;")
        out.append(f"insert into public.question_keys (question_id, answer, solution) values ({q(qu)}, {q(ans)}, {q(sol)}) on conflict (question_id) do nothing;")
out.append("commit;")

Path(__file__).resolve().parent.parent.joinpath("supabase", "seed.sql").write_text("\n".join(out) + "\n", encoding="utf-8")
print("topics:", sum(len(c[4]) for c in COURSES), "lessons:", len(LESSONS), "questions:", sum(len(l[5]) for l in LESSONS))
