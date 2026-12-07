# Muscle contribution shares per exercise (maniac mode) — evidence review

Prepared 2026-12-07. Sources: PubMed / NCBI E-utilities records (title, authors, year, journal, PMID and DOI were seen for every reference in section 5). Fitness blogs were not used.

---

## 1. Methods and caveats

### 1.1 What the evidence types can and cannot say

| Evidence type | What it measures | What it can support | What it cannot support |
|---|---|---|---|
| Surface EMG, normalized (%MVIC) | Electrical excitation near the electrode, scaled to a maximal isometric test | Ranking variations *within one muscle* (e.g. incline vs flat for the clavicular pec), and showing whether a muscle is clearly active or near-silent | Comparing muscles with each other in absolute terms (each muscle has its own MVIC reference, cross-talk, fat thickness, electrode placement). Values above 100% MVIC are common. EMG often fails to predict which muscle grows (e.g. hip thrust has about 2x the gluteal EMG of the squat [R62], yet gluteal hypertrophy is the same [R60]). Deep muscles (brachialis, vastus intermedius, iliopsoas, adductors) are hard to record. |
| Muscle-functional MRI (T2 shift) | How much of a muscle's volume worked during a session | Sharing load between muscles in one exercise, deep muscles included | One session only. It predicted *regional* growth inside a muscle but did not predict *between-muscle* growth in the quadriceps [R65] |
| Longitudinal hypertrophy (MRI volume, ultrasound thickness) | Which muscles actually grew from training one exercise | **The best evidence for "what a set counts toward"**. Within-subject designs (one limb per exercise) are strongest [R54, R76, R63, R81, R41] | Mostly done in untrained people over 8–12 weeks. Few exercises have been studied. Ultrasound looks at 1–3 sites only |
| Musculoskeletal modelling and PCSA | Force or moment capacity | Plausibility checks (e.g. brachioradialis has a small PCSA but a large moment arm [R51]) | Not a measure of stimulus |

### 1.2 How evidence was converted into shares

1. **What a share means.** The app uses the share for set counting: the muscle with the largest share gets 1 set, and the others get share/max. So a share should stand for the **relative stimulus to that muscle, compared with its own size**, not the absolute mass it adds. The most direct proxy is the **relative (%) growth of each muscle after training that exercise alone**. When a within-subject MRI study reports per-muscle % growth (e.g. leg extension: rectus femoris +13.2%, vasti +5–7% [R63]), the ratios of those numbers were used directly as the starting shares.
2. When no hypertrophy data existed, the starting point was the joint moments the exercise demands and which muscles can produce them (anatomy). EMG rankings then adjusted *within-muscle* differences between variations, e.g. "incline: pecClavicular +10 points" [R4–R9].
3. Muscle groups were split into heads only where evidence separates them. Otherwise the split is anatomical and marked C (for example biceps long vs short head, or VL/VM/VI, which grew similarly in [R63, R58]).
4. Muscles under 5% were dropped and the rest rescaled to sum to 100. Shares are rounded to whole points, so ±3 points is within noise.
5. Assumed context: sets taken to or near failure, normal full range of motion, typical technique.

### 1.3 Confidence scale

- **A**: several direct studies agree (ideally including longitudinal hypertrophy data).
- **B**: one direct study, or several indirect ones (EMG only, or a closely related exercise).
- **C**: expert estimate or extrapolation from anatomy or a related exercise. No direct data for this variation.

The confidence in each row applies to the **overall pattern**. Head-level splits inside a group (biceps long/short, the three vasti, pec sternal/abdominal, triceps lateral/medial) are **C unless stated otherwise**.

### 1.4 Global caveats

- These are population averages. Individual anatomy, technique, range of motion, tempo and training status move shares by ±10 points.
- Several key studies are recent (2023–2026), single-lab, and in untrained subjects (Maeo, Kinoshita and Kobayashi: Ritsumeikan group).
- Shares are per set. They do **not** say one exercise is "better" than another.

---

## 2. Per-exercise share tables

Muscle ids follow the target list. "Δ vs base" rows give the shift in percentage points relative to the base row of that group, with the full re-normalized row alongside.

### 2.1 Chest — presses

| Exercise | Muscle shares (% , ≥5%) | Conf | Key citations |
|---|---|---|---|
| **Bench press, flat barbell (base)** | pecSternal 33, pecClavicular 13, pecAbdominal 9, deltAnterior 15, tricepsLateral 11, tricepsMedial 11, tricepsLong 8 | A (pattern) / C (head splits) | R4, R6, R7, R12, R14, R11 |
| Bench press, incline 30–45° | pecClavicular 23, pecSternal 27, deltAnterior 20, tricepsLateral 11, tricepsMedial 11, tricepsLong 8 (Δ: pecClavicular +10, pecSternal −6, pecAbdominal −9 (now <5), deltAnterior +5) | A | R4, R5, R6, R7, R8, R9, R10 |
| Bench press, decline (−15°) | pecSternal 35, pecAbdominal 13, pecClavicular 8, deltAnterior 10, tricepsLateral 12, tricepsMedial 12, tricepsLong 10 | B | R7, R5 |
| Smith-machine bench | Same as flat barbell | B | R11 (pec and anterior delt EMG equal; triceps equal to barbell) |
| Machine chest press | pecSternal 36, pecClavicular 10, pecAbdominal 9, deltAnterior 15, tricepsLateral 11, tricepsMedial 11, tricepsLong 8 | B | R7 (less clavicular, triceps and lateral-delt excitation than free bench) |
| Dumbbell press, flat | pecSternal 35, pecClavicular 14, pecAbdominal 9, deltAnterior 16, tricepsLateral 9, tricepsMedial 9, tricepsLong 8 | B | R11 (triceps lower than barbell or Smith; pec equal), R13 |
| Dumbbell press, incline | pecClavicular 25, pecSternal 28, deltAnterior 21, tricepsLateral 10, tricepsMedial 9, tricepsLong 7 | B | R4–R9, R11, R14 |
| Close-grip bench press | pecSternal 25, pecClavicular 10, pecAbdominal 5, deltAnterior 16, tricepsLateral 17, tricepsMedial 17, tricepsLong 10 | C | Extrapolated from R11, R12, R15 (narrow hands raise activation in general) |

Note on triceps heads in pressing: no study separated the heads during bench press. Long head is set lower because it is biarticular and shortened by shoulder flexion. Maeo's long-length data [R54] and modelling [R55] point the same way. **C**.

### 2.2 Chest — flyes

| Exercise | Muscle shares | Conf | Key citations |
|---|---|---|---|
| **Machine fly / pec deck (base)** | pecSternal 50, pecClavicular 20, pecAbdominal 10, deltAnterior 15, bicepsShort 5 | B/C | R14 (fly: AD 18.8% vs bench 21.4% MVIC; MD 3.4%, PD 2.5%), R13 |
| Dumbbell fly, flat | Same as machine fly | B | R13 (DB fly = DB press for pec thickness at 3 sites), R14 |
| Dumbbell fly, incline | pecClavicular 33, pecSternal 37, deltAnterior 25, bicepsShort 5 | B/C | R1 (incline fly had the highest anterior-delt EMG in a 33-study review), R4–R6 |
| Cable fly, high-to-low | pecSternal 50, pecAbdominal 22, pecClavicular 8, deltAnterior 10, lats 5, bicepsShort 5 | C | Line of pull extrapolated from decline data (R7, R5) |
| Cable fly, low-to-high | pecClavicular 40, pecSternal 25, deltAnterior 28, bicepsShort 7 | C | Extrapolated from incline data (R4, R6, R8) |

### 2.3 Chest — bodyweight

| Exercise | Muscle shares | Conf | Key citations |
|---|---|---|---|
| **Push-up, standard (base)** | pecSternal 30, pecClavicular 12, pecAbdominal 8, deltAnterior 15, tricepsLateral 9, tricepsMedial 9, tricepsLong 6, serratusAnterior 6, rectusAbdominis 5 | B | R15 (push-up and bench patterns the same except core), R16, R17 (same pec and triceps growth as 40% bench) |
| Push-up, decline (feet up) | pecClavicular 20, pecSternal 25, pecAbdominal 5, deltAnterior 19, tricepsLateral 9, tricepsMedial 9, tricepsLong 6, serratusAnterior 7 (Δ like incline press: pecClavicular +8) | C | Extrapolated from R4, R6 |
| Push-up, incline (hands up) | pecSternal 32, pecAbdominal 11, pecClavicular 9, deltAnterior 13, tricepsLateral 10, tricepsMedial 10, tricepsLong 7, serratusAnterior 8 | C | Extrapolated from decline-press data R7 |
| Dips (chest/bar dip) | pecSternal 27, pecAbdominal 13, pecClavicular 6, deltAnterior 16, tricepsLateral 14, tricepsMedial 14, tricepsLong 10 | B/C | R18 (pec major and triceps are the main agonists) |

### 2.4 Back — deadlift family and hinges

| Exercise | Muscle shares | Conf | Key citations |
|---|---|---|---|
| **Deadlift, conventional (base)** | erectorSpinae 22, gluteusMaximus 18, adductorMagnus 12, vastusLateralis 6, vastusMedialis 5, vastusIntermedius 5, bicepsFemorisLong 6, semitendinosus 5, semimembranosus 6, trapsUpper 5, forearmFlexors 5, lats 5 | B/C | R29 (16-muscle EMG), R30, R2. No per-muscle hypertrophy study found |
| Deadlift, sumo | erectorSpinae 20, gluteusMaximus 18, adductorMagnus 14, adductorsOther 5, vastusLateralis 8, vastusMedialis 8, vastusIntermedius 7, bicepsFemorisLong 5, semimembranosus 5, trapsUpper 5, forearmFlexors 5 | B | R29 (sumo: VM, VL, TA higher; conventional: medial gastroc higher), R69 (wide stance raises adductor longus) |
| Romanian deadlift | gluteusMaximus 21, erectorSpinae 18, semimembranosus 16, semitendinosus 15, bicepsFemorisLong 15, adductorMagnus 10, forearmFlexors 5 | B | R31, R32 (ST > BF; RDL among the highest hamstring EMG), R33, R35 (hip-extension task: BFlh and SM > ST). The ST vs BF/SM evidence conflicts, so the three are split evenly |
| Trap-bar (hex) deadlift | gluteusMaximus 20, erectorSpinae 17, adductorMagnus 12, vastusLateralis 9, vastusMedialis 8, vastusIntermedius 8, semimembranosus 5, semitendinosus 5, bicepsFemorisLong 5, trapsUpper 6, forearmFlexors 5 | B | R30 (hex: VL higher; straight: BF concentric and ES eccentric higher), R2 |
| Rack pull (above knee) | erectorSpinae 25, gluteusMaximus 20, trapsUpper 15, trapsMiddle 5, rhomboids 5, adductorMagnus 8, semimembranosus 5, bicepsFemorisLong 5, forearmFlexors 7, lats 5 | C | Extrapolated from R29 (traps and hamstrings more active near lockout; quads more active with deep knee flexion) |
| Back extension (45° Roman chair) | erectorSpinae 35, gluteusMaximus 25, bicepsFemorisLong 13, semimembranosus 10, semitendinosus 10, adductorMagnus 7 | B | R33 (Roman chair: GMax ≈ RDL, BF highest, ES equal across exercises) |
| Good morning | erectorSpinae 30, gluteusMaximus 23, semitendinosus 12, semimembranosus 12, bicepsFemorisLong 12, adductorMagnus 11 | B/C | R34, R32 |

### 2.5 Back — vertical pulls

| Exercise | Muscle shares | Conf | Key citations |
|---|---|---|---|
| **Lat pulldown, wide pronated, to front (base)** | lats 35, teresMajor 10, bicepsLong 7, bicepsShort 7, brachialis 8, brachioradialis 5, trapsLower 7, rhomboids 6, trapsMiddle 5, deltPosterior 5, infraspinatusTeresMinor 5 | B | R19, R20, R21, R22, R23, R3 |
| Lat pulldown, narrow / neutral handle | lats 33, teresMajor 10, bicepsLong 8, bicepsShort 7, brachialis 10, brachioradialis 7, rhomboids 7, trapsLower 6, trapsMiddle 5, deltPosterior 7 | B | R19 (grip width barely changes EMG), R21, R24 (V-handle: more biceps, lats unchanged) |
| Lat pulldown, reverse (supinated) grip | lats 30, teresMajor 9, bicepsLong 10, bicepsShort 10, brachialis 10, brachioradialis 5, rhomboids 7, trapsLower 7, deltPosterior 6, pecSternal 6 | B | R20 (pronated > supinated for LD), R23, R25 (supinated chin-up: more PM and biceps) |
| Straight-arm pulldown | lats 40, teresMajor 15, tricepsLong 15, deltPosterior 8, pecSternal 7, pecAbdominal 5, rhomboids 5, rectusAbdominis 5 | C | Anatomy (straight-arm shoulder extension). R3 notes pullover favours pec over LD |
| **Pull-up, pronated** | lats 32, teresMajor 9, bicepsLong 7, bicepsShort 7, brachialis 8, brachioradialis 6, trapsLower 8, infraspinatusTeresMinor 6, rhomboids 6, deltPosterior 6, pecSternal 5 | B | R25 (LD 117–130%, biceps 78–96%, infraspinatus 71–79%, lower trap 45–56%, PM 44–57% MVIC), R1 |
| Chin-up, supinated | lats 30, teresMajor 8, bicepsLong 9, bicepsShort 9, brachialis 9, brachioradialis 5, pecSternal 8, trapsLower 6, infraspinatusTeresMinor 5, rhomboids 5, deltPosterior 6 | B | R25 (chin-up: PM and biceps higher, lower trap lower) |
| Assisted pull-up | Same as pull-up | C | Assistance lowers the load, not the pattern (assumption) |

### 2.6 Back — rows and others

| Exercise | Muscle shares | Conf | Key citations |
|---|---|---|---|
| **Bent-over barbell row (base)** | lats 20, trapsMiddle 10, rhomboids 10, deltPosterior 10, teresMajor 6, trapsLower 5, infraspinatusTeresMinor 5, erectorSpinae 12, bicepsLong 5, bicepsShort 5, brachialis 7, brachioradialis 5 | B/C | R26 (bent-over row: high activation throughout the back, highest lumbar load), R23 |
| Pendlay row | Same as bent-over row (erectorSpinae +0–3, within noise) | C | Extrapolated |
| T-bar row | Same as bent-over row | C | Extrapolated |
| Seated cable row, narrow neutral | lats 24, trapsMiddle 12, rhomboids 12, deltPosterior 10, teresMajor 7, trapsLower 5, infraspinatusTeresMinor 7, bicepsLong 5, bicepsShort 5, brachialis 8, brachioradialis 5 | B | R23 (seated row: highest mid-trap/rhomboid EMG, good LD:biceps ratio), R27 (narrow: more LD). *Wide-grip variant*: lats −6, trapsMiddle +3, trapsUpper +3 (R27) |
| One-arm dumbbell row | lats 32, teresMajor 8, trapsMiddle 9, rhomboids 9, deltPosterior 9, trapsLower 5, infraspinatusTeresMinor 5, bicepsLong 5, bicepsShort 5, brachialis 8, brachioradialis 5 | C | R26 (one-arm cable row adds trunk torsion), R3 |
| Chest-supported machine row | lats 23, trapsMiddle 12, rhomboids 12, deltPosterior 12, teresMajor 7, trapsLower 6, infraspinatusTeresMinor 6, bicepsLong 5, bicepsShort 5, brachialis 7, brachioradialis 5 | C | Bent-over row with the erectors removed (R26) |
| Inverted row | lats 26, trapsMiddle 11, rhomboids 11, deltPosterior 12, teresMajor 6, trapsLower 6, infraspinatusTeresMinor 6, bicepsLong 5, bicepsShort 5, brachialis 7, gluteusMaximus 5 | B | R26 (inverted row: highest LD, upper-back and hip-extensor EMG, lowest lumbar), R1 (high posterior-delt EMG) |
| Shrug | trapsUpper 70, trapsMiddle 10, rhomboids 8, forearmFlexors 12 | B/C | R28 (shrug: high upper trap; levator scapulae and rhomboid active) |
| Face pull | deltPosterior 30, infraspinatusTeresMinor 20, trapsMiddle 15, rhomboids 12, trapsLower 8, trapsUpper 5, deltLateral 5, brachialis 5 | C | No direct study found. Extrapolated from R39 (neutral-grip reverse fly raises PD and infraspinatus) and R24 (rope attachment raises PD) |

### 2.7 Shoulders

| Exercise | Muscle shares | Conf | Key citations |
|---|---|---|---|
| **Overhead press, standing barbell (base)** | deltAnterior 30, deltLateral 20, tricepsLateral 10, tricepsMedial 10, tricepsLong 7, pecClavicular 8, trapsUpper 8, serratusAnterior 7 | B | R14 (shoulder press: AD 33.3%, MD 27.9%, PD 11.4% MVIC), R36 |
| Overhead press, dumbbell | deltAnterior 32, deltLateral 22, tricepsLateral 8, tricepsMedial 8, tricepsLong 5, pecClavicular 8, trapsUpper 9, serratusAnterior 8 | B | R36 (DB: AD +11–15% and MD +7% vs barbell; triceps lower) |
| Overhead press, machine / Smith (seated) | deltAnterior 32, deltLateral 18, tricepsLateral 11, tricepsMedial 11, tricepsLong 8, pecClavicular 8, trapsUpper 6, serratusAnterior 6 | B/C | R36 (seated: MD −7–15%, PD −25% vs standing) |
| Arnold press | deltAnterior 35, deltLateral 20, tricepsLateral 8, tricepsMedial 8, tricepsLong 5, pecClavicular 9, trapsUpper 8, serratusAnterior 7 | C | DB press with more shoulder-flexion range (extrapolated) |
| Behind-the-neck press | deltAnterior 24, deltLateral 26, deltPosterior 5, tricepsLateral 10, tricepsMedial 10, tricepsLong 7, trapsUpper 10, serratusAnterior 8 | C | Anatomy (more frontal-plane abduction). No EMG verified |
| **Lateral raise, dumbbell (base)** | deltLateral 55, deltAnterior 13, deltPosterior 10, trapsUpper 12, supraspinatus 10 | B (supraspinatus C) | R37 (MD highest with neutral rotation), R14 (LR: MD 30.3%, AD 21.2%, PD 24% MVIC), R1 |
| Lateral raise, cable | Same as dumbbell | B | R38 (same lateral-delt hypertrophy as DB) |
| Lateral raise, machine | Same as dumbbell | C | Extrapolated from R38 |
| Lateral raise, incline (lying/leaning) | Same as dumbbell (deltLateral possibly +3 from longer muscle length) | C | Long-length principle (R54, R76) extrapolated |
| Front raise | deltAnterior 55, pecClavicular 20, deltLateral 10, trapsUpper 5, serratusAnterior 5, bicepsLong 5 | B | R37 (front raise: AD and PM highest) |
| Rear-delt raise / reverse fly | deltPosterior 45, infraspinatusTeresMinor 15, trapsMiddle 12, rhomboids 10, deltLateral 10, trapsLower 8 | B | R39, R1 |
| Upright row | deltLateral 35, trapsUpper 22, deltAnterior 15, deltPosterior 5, supraspinatus 7, bicepsLong 5, brachialis 6, brachioradialis 5 | B | R40 (a wider grip raises deltoid and trapezius and lowers biceps) |

### 2.8 Arms — elbow flexors

Base data: Kobayashi et al. 2026 [R41], MRI, within-subject, 12 weeks of dumbbell curls. Relative volume growth was biceps +22.1% / +18.9%, brachialis +17.1% / +21.1% and brachioradialis +13.5% / +17.6% (incline / preacher). **Supinated curls grow the brachialis almost as much as the biceps**, and this anchors the shares below.

| Exercise | Muscle shares | Conf | Key citations |
|---|---|---|---|
| **Barbell curl, straight bar (base)** | bicepsLong 25, bicepsShort 25, brachialis 23, brachioradialis 17, forearmFlexors 5, deltAnterior 5 | B | R41, R42, R43 (AD excitation during curls), R49 |
| EZ-bar curl | bicepsLong 24, bicepsShort 24, brachialis 24, brachioradialis 18, forearmFlexors 5, deltAnterior 5 | B/C | R43 (biceps EMG only ~2% lower than straight bar) |
| Dumbbell curl (supinating) | Same as barbell curl | B | R41, R45 |
| Cable curl | Same as barbell curl | C | Extrapolated |
| Incline dumbbell curl | bicepsLong 30, bicepsShort 26, brachialis 22, brachioradialis 17, forearmFlexors 5 | B | R41 (biceps growth greater than preacher). Long-head emphasis from the shoulder-extended position is C |
| Preacher curl | bicepsLong 21, bicepsShort 25, brachialis 27, brachioradialis 22, forearmFlexors 5 | B | R41 (brachialis and brachioradialis growth greater than incline), R53 (distal biceps grows with long-length preacher work) |
| Concentration curl | bicepsLong 22, bicepsShort 27, brachialis 26, brachioradialis 20, forearmFlexors 5 | B/C | R45 (highest biceps sEMG of 4 curls). Otherwise treated like preacher (shoulder flexed) |
| **Hammer curl** | brachialis 27, brachioradialis 25, bicepsLong 20, bicepsShort 18, forearmFlexors 5, forearmExtensors 5 | B/C | R42, R44, R45, R46, R47, R48, R41. See section 3 |
| Reverse (pronated) curl | brachialis 30, brachioradialis 25, bicepsLong 14, bicepsShort 13, forearmExtensors 13, deltAnterior 5 | B/C | R42 (pronated: biceps −19%, BR −5% vs supinated), R44 (BR contribution differs in pronation), R46, R47 (brachialis/BR relatively more active when prone) |

### 2.9 Arms — triceps

Base data: Maeo et al. 2023 [R54], MRI, within-subject. Overhead cable extension grew the long head +28.5% and lateral+medial +14.6%. Neutral-arm (pushdown-type) extension grew the long head +19.6% and lateral+medial +10.5%. **In both, the long head had the largest relative growth**, which matches Kholinne et al. [R55] (at 0° shoulder elevation the long head generated the most force and activation). Lateral and medial heads are lumped in the MRI data and split evenly here (C).

| Exercise | Muscle shares | Conf | Key citations |
|---|---|---|---|
| **Pushdown, bar (base)** | tricepsLong 38, tricepsLateral 31, tricepsMedial 31 | B | R54, R55 |
| Pushdown, rope | Same as bar pushdown | C | No head-specific data |
| Overhead extension (cable/DB) | tricepsLong 48, tricepsLateral 26, tricepsMedial 26 | B (A for "long head > in overhead") | R54 (long head 1.5x the growth of neutral arm), R55 (modelling gives the medial head more force at ≥90° elevation, against MRI. The hypertrophy data are given priority) |
| Skull crusher (lying extension) | tricepsLong 42, tricepsLateral 29, tricepsMedial 29 | C | Shoulder ~90° flexion, between pushdown and overhead (extrapolated from R54). R56 shows regional growth that follows regional activation |
| Kickback | tricepsLong 34, tricepsLateral 30, tricepsMedial 31, deltPosterior 5 | C | Shoulder extended, so the long head is shortened (anatomy) |
| Close-grip bench press | see 2.1 | C | |

### 2.10 Legs — squats

Base data. Kubo et al. 2019 [R58], MRI, full squat: knee extensors +4.9% (rectus femoris no change, so the vasti ≈ 5.5–6%), adductors +6.2%, gluteus maximus +6.7%, hamstrings no change. Plotkin et al. 2023 [R60]: squat grows the glutes about as much as the hip thrust, and grows quads and adductors more. Barbalho 2020 [R61]: squat quads +12.2% and GMax +9.4% (ultrasound). **Rectus femoris and hamstrings are consistently <5%** [R58, R64, R66].

| Exercise | Muscle shares | Conf | Key citations |
|---|---|---|---|
| **Back squat, high-bar, parallel or deeper (base)** | vastusLateralis 18, vastusMedialis 17, vastusIntermedius 17, gluteusMaximus 18, adductorMagnus 13, adductorsOther 5, erectorSpinae 7, soleus 5 | A (pattern) / B (numbers) | R58, R59, R60, R61, R64, R66. The soleus value is C |
| Back squat, low-bar | vastusLateralis 17, vastusMedialis 16, vastusIntermedius 16, gluteusMaximus 21, adductorMagnus 15, adductorsOther 5, erectorSpinae 10 (Δ: vasti −3 total, GMax +3, AM +2, ES +3, soleus drops below 5) | B | R71 (low-bar wide: more hip moment; high-bar narrow: more VL, less GMax), R70 (bar position effects inconsistent) |
| Front squat | vastusLateralis 19, vastusMedialis 18, vastusIntermedius 18, gluteusMaximus 16, adductorMagnus 12, adductorsOther 5, erectorSpinae 6, soleus 6 | B/C | R72 (front ≈ back for muscle activity, less knee compression). The extra quad bias is C |
| Goblet squat | Same as front squat | C | Extrapolated |
| Smith-machine squat | vastusLateralis 19, vastusMedialis 18, vastusIntermedius 18, gluteusMaximus 19, adductorMagnus 14, adductorsOther 6, erectorSpinae 6 | B/C | R73 (free > Smith: gastroc +34%, BF +26%, VM +49%) |
| Hack squat | vastusLateralis 20, vastusMedialis 19, vastusIntermedius 19, gluteusMaximus 17, adductorMagnus 13, adductorsOther 6, soleus 6 | C | Extrapolated (fixed back support, quad-biased) |
| Box squat | Same as low-bar | C | Extrapolated |
| Pause squat | Same as high-bar | C | Extrapolated |
| Wide-stance / sumo squat | vastusLateralis 15, vastusMedialis 17, vastusIntermedius 15, gluteusMaximus 20, adductorMagnus 15, adductorsOther 10, erectorSpinae 8 | B | R68 (wide raises GMax), R69 (stance changes adductor longus and GMax; no quad isolation), R70 (wide raises VM) |
| Bulgarian split squat | gluteusMaximus 24, vastusLateralis 16, vastusMedialis 16, vastusIntermedius 15, adductorMagnus 12, gluteusMedius 9, adductorsOther 8 | B/C | R74 (BSS is hip-dominant), R2 (split squat GMax >60% MVIC) |

### 2.11 Legs — leg press and leg extension

| Exercise | Muscle shares | Conf | Key citations |
|---|---|---|---|
| **Leg press (base; also 45° sled)** | gluteusMaximus 25, vastusLateralis 18, vastusMedialis 18, vastusIntermedius 18, adductorMagnus 15, adductorsOther 6 | B | R63 (MRI: vasti +4.4–6.2%, RF +1.1% (n.s.), GMax +15.4%, adductor magnus +6.2%), R64 (low RF EMG in leg press). Read literally, R63 would give GMax roughly 2.5–3x a vastus. That is tempered here because it is a single study in untrained subjects with unknown sled depth |
| Leg press, single-leg | gluteusMaximus 25, vastusLateralis 17, vastusMedialis 17, vastusIntermedius 17, adductorMagnus 13, gluteusMedius 6, adductorsOther 5 | C | Unilateral stance adds hip-abductor stabilization (extrapolated). Note R63 itself trained unilaterally |
| Leg extension | rectusFemoris 40, vastusLateralis 20, vastusMedialis 20, vastusIntermedius 20 | A | R63 (RF +13.2% vs vasti +5.0–7.2%), R65 (RF growth > vasti), R64, R66 (RF grew at all regions with leg extension, not with Smith squat), R67 |

### 2.12 Legs — leg curls

| Exercise | Muscle shares | Conf | Key citations |
|---|---|---|---|
| **Seated leg curl (base)** | semitendinosus 26, semimembranosus 22, bicepsFemorisLong 20, bicepsFemorisShort 17, gastrocMedial 5, gastrocLateral 5, adductorsOther 5 | B | R76 (seated vs prone: whole hamstrings +14% vs +9%; biarticular +8–24% vs +4–19%; BFsh +10% vs +9%), R32 (ST > BF EMG in leg curl). Per-muscle split inside the biarticular range is C (abstract gives a range only) |
| Lying (prone) leg curl | semitendinosus 24, semimembranosus 20, bicepsFemorisLong 18, bicepsFemorisShort 20, gastrocMedial 7, gastrocLateral 6, adductorsOther 5 | B | R76 (biarticular hamstrings grow less than seated; BFsh about the same, so its share rises) |
| Standing (single-leg) leg curl | Same as lying | C | Hip near neutral, as in prone (extrapolated) |
| Nordic hamstring curl | semitendinosus 30, bicepsFemorisShort 22, semimembranosus 15, bicepsFemorisLong 10, adductorsOther 10, gastrocMedial 7, gastrocLateral 6 | B | R77 (NHT grows the non-hip-extending knee flexors 1.9x more than hip-flexed eccentric training; BFlh only +5%), R78 (NHE grows ST, less BFlh than hip extension). gracilis is counted under adductorsOther |

### 2.13 Legs — lunges, hip thrust

| Exercise | Muscle shares | Conf | Key citations |
|---|---|---|---|
| **Forward lunge (base)** | gluteusMaximus 20, vastusLateralis 16, vastusMedialis 16, vastusIntermedius 15, gluteusMedius 9, adductorMagnus 9, adductorsOther 5, rectusFemoris 5, semimembranosus 5 | B | R75 (high quads, GMax, GMed; moderate hamstrings, gastroc, adductor longus; long step raises everything), R2 |
| Reverse lunge | gluteusMaximus 22, vastusLateralis 15, vastusMedialis 15, vastusIntermedius 14, gluteusMedius 9, adductorMagnus 10, adductorsOther 5, rectusFemoris 5, semimembranosus 5 | C | Extrapolated (more hip-dominant) |
| Walking lunge | gluteusMaximus 21, vastusLateralis 17, vastusMedialis 17, vastusIntermedius 16, gluteusMedius 10, adductorMagnus 9, adductorsOther 5, semimembranosus 5 (Δ vs forward lunge: GMax +1, GMed +1, rectusFemoris drops below 5) | B/C | R75 (lunges with a stride raise GMax and GMed) |
| Side (lateral) lunge | gluteusMaximus 20, adductorMagnus 13, adductorsOther 12, vastusLateralis 15, vastusMedialis 16, vastusIntermedius 14, gluteusMedius 10 | C | Anatomy (frontal-plane loading of adductors) |
| Split squat (static) | gluteusMaximus 21, vastusLateralis 17, vastusMedialis 17, vastusIntermedius 16, adductorMagnus 11, gluteusMedius 8, adductorsOther 5, rectusFemoris 5 | B/C | R2, R75 (no-stride lunge), R74 |
| Step-up | gluteusMaximus 27, vastusLateralis 17, vastusMedialis 17, vastusIntermedius 15, gluteusMedius 12, adductorMagnus 7, adductorsOther 5 | B | R2 (step-up variants: the highest GMax EMG of all exercises reviewed) |
| Hip thrust (barbell) | gluteusMaximus 50, adductorMagnus 10, gluteusMedius 8, bicepsFemorisLong 7, semimembranosus 5, semitendinosus 5, vastusLateralis 5, vastusMedialis 5, vastusIntermedius 5 | B (A for GMax dominance) | R62 (upper/lower GMax EMG 69.5% / 86.8% vs squat 29.4% / 45.4%; BF 40.8% vs 14.9%; VL ≈ squat), R60 (glute growth ≈ squat; GMed+min and hamstrings barely grew; quads grew less), R61 (HT: quads +2%, GMax +3.7%), R79 (hip-extension training grows GMax, not GMed+min) |

### 2.14 Calves

| Exercise | Muscle shares | Conf | Key citations |
|---|---|---|---|
| **Standing calf raise (base)** | gastrocMedial 42, gastrocLateral 43, soleus 15 | B | R81 (MRI: LG +12.4%, MG +9.2%, soleus +2.1%), R82 (long-length partials grow MG/LG most). Read literally, R81 would give soleus ~9%. 15% is kept because soleus grew similarly in both postures |
| Seated calf raise | soleus 70, gastrocMedial 15, gastrocLateral 15 | B | R81 (seated: gastrocnemius growth not significant, +0.6–1.7%; soleus +2.9%) |

### 2.15 Abs and trunk

| Exercise | Muscle shares | Conf | Key citations |
|---|---|---|---|
| Ab wheel rollout | rectusAbdominis 45, obliquesExternal 18, obliquesInternal 15, lats 9, serratusAnterior 7, iliopsoas 6 | B/C | R83 (wheel roll-out: highest RA, EO, IO and latissimus EMG) |
| Crunch | rectusAbdominis 65, obliquesExternal 18, obliquesInternal 12, iliopsoas 5 | B | R83 (low hip-flexor activity in crunch) |
| Cable crunch | rectusAbdominis 62, obliquesExternal 18, obliquesInternal 13, iliopsoas 7 | C | Extrapolated from crunch |
| Sit-up | rectusAbdominis 45, obliquesExternal 13, obliquesInternal 10, iliopsoas 20, rectusFemoris 12 | B | R83 (bent-knee sit-up has high RF EMG), R84 |
| Lying leg raise | rectusAbdominis 30, obliquesExternal 10, obliquesInternal 7, iliopsoas 35, rectusFemoris 18 | B | R85 (iliopsoas >60% MVIC in leg raises around 60° hip flexion), R84 |
| Hanging leg (knee) raise | rectusAbdominis 38, obliquesExternal 15, obliquesInternal 12, iliopsoas 22, rectusFemoris 8, forearmFlexors 5 | B | R83 (hanging knee-up with straps: among the highest RA/EO/IO), R85 |
| Plank | rectusAbdominis 40, obliquesExternal 22, obliquesInternal 18, serratusAnterior 7, deltAnterior 6, rectusFemoris 7 | C | No verified plank paper. Anatomy and anti-extension role |
| Russian twist | obliquesExternal 35, obliquesInternal 35, rectusAbdominis 20, iliopsoas 10 | C | No verified study |

---

## 3. Hammer curl: what each elbow flexor gets, and is "100% brachialis" defensible?

**Recommended shares:** brachialis 27, brachioradialis 25, bicepsLong 20, bicepsShort 18, forearmFlexors 5, forearmExtensors 5.
Under the app's counting rule (largest share = 1 set), one hammer-curl set counts as **brachialis 1.0, brachioradialis 0.93, biceps long 0.74, biceps short 0.67, forearm flexors/extensors 0.19 each.**

**"100% brachialis" is not defensible.** Reasons:

1. **The biceps stays heavily active with a neutral grip.** In 16 subjects, Kleiber et al. [R44] found *no significant change in biceps activity across pronated, neutral and supinated hand positions*. Only the brachioradialis changed, in pronation. In bodybuilders, Coratella et al. [R42] found biceps EMG only ~12% lower with a neutral grip than with a supinated one (19% lower with a pronated grip). Croskery et al. [R45] ranked the hammer curl lowest of four curls for biceps sEMG, which means lower but far from zero.
2. **All three flexors fire in every forearm position.** Caufriez et al. [R48] recorded biceps, brachialis and brachioradialis and found all three "very active throughout resisted elbow flexion, in all three investigated positions of forearm rotation".
3. **What shifts with forearm position is the balance, not exclusivity.** Naito et al. [R46, R47] found reciprocal behaviour. As the forearm moves toward pronation, biceps activity falls and brachialis and brachioradialis activity rises relative to it. This is why brachialis and brachioradialis are ranked above the biceps here.
4. **The brachioradialis is not trivial.** It has the smallest PCSA of the elbow muscles (1.2 cm²) but a large moment-generating capacity from its long moment arm [R51]. MRI training data show it grows substantially from curls (+13.5–17.6%) [R41].
5. **The brachialis also grows from ordinary supinated curls.** In Kobayashi et al. [R41], brachialis growth (+17–21%) was on par with the biceps (+19–22%). So the brachialis is not something only hammer curls train, and the hammer curl should not be its only credited source.

Caveats. No longitudinal study trained the hammer curl in isolation and measured the three flexors (biggest gap). The surface EMG of the brachialis is valid in unloaded flexion [R50] but is rarely recorded in training studies. The brachialis/brachioradialis lead is therefore **B/C**. A defensible range is brachialis 24–32, brachioradialis 20–28, biceps (both heads) 30–42.

The classic Basmajian & Latif (1957) EMG study [R52] exists (PMID verified) but has no abstract on PubMed and was not read, so no number here depends on it.

---

## 4. Proposed additions and merges to the muscle list

| Proposal | Rationale | Evidence |
|---|---|---|
| **Merge gluteusMedius + gluteusMinimus** (or keep both but always credit them together) | MRI studies report them as one compartment ("GMed+GMin") [R60, R79]. They rarely exceed 5% separately in these exercises | B |
| **Consider merging tricepsLateral + tricepsMedial** | The best hypertrophy data lump them [R54]. No study separates them in training | B |
| **Consider merging VL/VM/VI into "vasti"** | They grew similarly in squat and leg press MRI studies [R63, R58]. The split is otherwise C. (Wide stance may raise VM EMG slightly [R70]) | B |
| Keep rectusFemoris separate | Behaves completely differently from the vasti (grows from leg extension, not squat or leg press) [R63, R64, R65, R66] | A |
| Keep pecClavicular separate. pecAbdominal could merge into pecSternal | Strong evidence separates clavicular from sternal [R4–R10]. Little separates the abdominal part apart from decline work [R7] | A / C |
| Keep bicepsFemorisShort separate from the biarticular hamstrings | Grows on a different pattern (similar seated vs prone [R76], favoured by Nordics [R77]) | A/B |
| Biceps long vs short: keep but treat the split as C | No hypertrophy study separates the heads by curl type ([R41] measured the whole biceps) | C |
| **Add levatorScapulae** (or fold into trapsUpper) | Active in shrugs [R28]. Not in the list | C |
| tensorFasciaeLatae, gluteusMinimus, tibialisAnterior, supraspinatus | Rarely ≥5% in the preset exercises. Fine to keep for completeness, but expect them to receive almost no credit except from lateral raises (supraspinatus) and sumo deadlift (TA, [R29]) | — |
| Optional: quadratusLumborum folded into erectorSpinae, transversusAbdominis folded into obliquesInternal | Not separable with the evidence used | C |

---

## 5. Reference list (all verified on PubMed / NCBI: title, authors, year, journal, PMID/DOI seen)

### Reviews
- **R1** Rabello R, et al. Activation of the three deltoid muscle portions during common strengthening exercises: a systematic review. *J Bodyw Mov Ther* 2024;40:1309-25. PMID 39593452. doi:10.1016/j.jbmt.2022.12.002. Anterior delt is highest in (incline) horizontal adduction, middle delt in abductions, and posterior delt in pull-ups and inverted rows.
- **R2** Neto WK, et al. Gluteus maximus activation during common strength and hypertrophy exercises: a systematic review. *J Sports Sci Med* 2020;19:195-203. PMID 32132843. Step-ups are highest. Deadlifts, hip thrusts, lunges, split squats and belt squats all exceed 60% MVIC.
- **R3** Di Fonza D, et al. Electromyographic analysis of latissimus dorsi activation during common resistance training exercises: a narrative review. *J Funct Morphol Kinesiol* 2026;11:315. PMID 42647355. doi:10.3390/jfmk11030315. An anterior pulldown bar path is the most consistent for LD. Grip width effects are inconsistent. Pullover favours pec over LD.

### Chest
- **R4** Rodríguez-Ridao D, et al. Effect of five bench inclinations on the EMG activity of the pectoralis major, anterior deltoid, and triceps brachii during the bench press. *IJERPH* 2020;17:7339. PMID 33049982. doi:10.3390/ijerph17197339. Upper pec peaks at 30°. Mid/lower pec peaks at 0°. Anterior delt peaks at 60°. Triceps is similar at all angles.
- **R5** Lauver JD, et al. Influence of bench angle on upper extremity muscular activation during bench press exercise. *Eur J Sport Sci* 2016;16:309-16. PMID 25799093. doi:10.1080/17461391.2015.1022605. Upper pec is higher at 30–45° in parts of the lift. Lower pec is lowest at 45°.
- **R6** Trebs AA, et al. An electromyography analysis of 3 muscles surrounding the shoulder joint during the performance of a chest press exercise at several angles. *J Strength Cond Res* 2010;24:1925-30. PMID 20512064. doi:10.1519/JSC.0b013e3181ddfae7. Clavicular head rises at 44–56°. Sternal head falls with incline. Anterior delt rises.
- **R7** Coratella G, et al. Specific prime movers' excitation during free-weight bench press variations and chest press machine in competitive bodybuilders. *Eur J Sport Sci* 2020;20:571-9. PMID 31397215. doi:10.1080/17461391.2019.1655101. Incline raises the clavicular head. Decline ≈ flat for the sternal head, with less anterior delt. The machine press has less clavicular, triceps and lateral delt.
- **R8** Cabral HV, et al. Non-uniform excitation of the pectoralis major muscle during flat and inclined bench press exercises. *Scand J Med Sci Sports* 2022;32:381-90. PMID 34644424. doi:10.1111/sms.14082. High-density EMG barycentre shifts to the clavicular region at 45°.
- **R9** Albarello JCDS, et al. Non-uniform excitation of pectoralis major induced by changes in bench press inclination leads to uneven variations in the cross-sectional area measured by panoramic ultrasonography. *J Electromyogr Kinesiol* 2022;67:102722. PMID 36334406. doi:10.1016/j.jelekin.2022.102722. Incline: clavicular > sternal EMG and acute CSA change. Flat: the reverse.
- **R10** Chaves SFN, et al. Effects of horizontal and incline bench press on neuromuscular adaptations in untrained young men. *Int J Exerc Sci* 2020;13:859-72. PMID 32922646. doi:10.70252/FDNB1158. Incline training grew upper-pec thickness more than flat.
- **R11** Saeterbakken AH, et al. A comparison of muscle activity and 1-RM strength of three chest-press exercises with different stability requirements. *J Sports Sci* 2011;29:533-8. PMID 21225489. doi:10.1080/02640414.2010.543916. Smith, barbell and DB give equal pec and anterior-delt EMG. Triceps is lower with DB. Biceps rises with instability.
- **R12** Ogasawara R, et al. Comparison of muscle hypertrophy following 6-month of continuous and periodic strength training. *Eur J Appl Physiol* 2013;113:975-85. PMID 23053130. doi:10.1007/s00421-012-2511-9. Bench press training increased both triceps and pec major CSA (MRI).
- **R13** Dell'Avanzi FG, et al. Dumbbell bench press and dumbbell fly elicit similar pectoralis major muscle hypertrophy in recreationally trained men. *J Strength Cond Res* 2026 (online). PMID 43044059. doi:10.1519/JSC.0000000000005739. Same pec thickness gains at 3 sites.
- **R14** Campos YAC, et al. Different shoulder exercises affect the activation of deltoid portions in resistance-trained individuals. *J Hum Kinet* 2020;75:5-14. PMID 33312291. doi:10.2478/hukin-2020-0033. %MVIC for bench, fly, shoulder press and lateral raise across the three delt heads.
- **R15** Gottschall JS, et al. Muscle activity patterns do not differ between push-up and bench press exercises. *J Appl Biomech* 2018;34:442-7. PMID 29809073. doi:10.1123/jab.2017-0063. Primary-mover activity is the same. Core is higher in push-ups. Narrow hands raise activation.
- **R16** Calatayud J, et al. Bench press and push-up at comparable levels of muscle activity results in similar strength gains. *J Strength Cond Res* 2015;29:246-53. PMID 24983847. doi:10.1519/JSC.0000000000000589. Equal EMG and equal strength gains.
- **R17** Kikuchi N, Nakazato K. Low-load bench press and push-up induce similar muscle hypertrophy and strength gain. *J Exerc Sci Fit* 2017;15:37-42. PMID 29541130. doi:10.1016/j.jesf.2017.06.003. Same pec and triceps thickness gains.
- **R18** McKenzie A, et al. Fatigue increases muscle activations but does not change maximal joint angles during the bar dip. *IJERPH* 2022;19:14390. PMID 36361276. doi:10.3390/ijerph192114390. Pec major and triceps are the main agonists in the dip.

### Back and hinge
- **R19** Andersen V, et al. Effects of grip width on muscle strength and activation in the lat pull-down. *J Strength Cond Res* 2014;28:1135-42. PMID 24662157. doi:10.1097/JSC.0000000000000232. LD, trapezius and infraspinatus EMG are similar across 1–2x biacromial grip widths.
- **R20** Lusk SJ, et al. Grip width and forearm orientation effects on muscle activity during the lat pull-down. *J Strength Cond Res* 2010;24:1895-900. PMID 20543740. doi:10.1519/JSC.0b013e3181ddb0ab. Pronated grip gives more LD than supinated. Middle trap and biceps are unchanged.
- **R21** Signorile JF, et al. A comparative electromyographical investigation of muscle utilization patterns using various hand positions during the lat pull-down. *J Strength Cond Res* 2002;16:539-46. PMID 12423182. Wide-grip anterior gives the most LD.
- **R22** Snyder BJ, Leech JR. Voluntary increase in latissimus dorsi muscle activity during the lat pull-down following expert instruction. *J Strength Cond Res* 2009;23:2204-9. PMID 19826307. doi:10.1519/JSC.0b013e3181bb7213. Instruction raised LD EMG without lowering biceps or teres major.
- **R23** Lehman GJ, et al. Variations in muscle activation levels during traditional latissimus dorsi weight training exercises. *Dyn Med* 2004;3:4. PMID 15228624. doi:10.1186/1476-5918-3-4. Biceps is unaffected by exercise. Seated row gives the most mid-trap/rhomboid.
- **R24** Lu D, et al. Effects of attachment type on phase-specific sEMG amplitude during the front lat pulldown. *J Sports Sci Med* 2026;25:934-49. PMID 43129335. doi:10.52082/jssm.2026.934. LD is unchanged by attachment. V-handle gives more biceps. Rope gives more posterior delt.
- **R25** Youdas JW, et al. Surface electromyographic activation patterns and elbow joint motion during a pull-up, chin-up, or Perfect-Pullup rotational exercise. *J Strength Cond Res* 2010;24:3404-14. PMID 21068680. doi:10.1519/JSC.0b013e3181f1598c. %MVIC values for 7 muscles. Chin-up gives more PM and biceps. Pull-up gives more lower trap.
- **R26** Fenwick CMJ, et al. Comparison of different rowing exercises: trunk muscle activation and lumbar spine motion, load, and stiffness. *J Strength Cond Res* 2009;23:350-8. PMID 19197209. doi:10.1519/JSC.0b013e3181942019. Inverted row gives the most LD and the least lumbar load. Bent-over row loads the whole back with the highest spine load.
- **R27** Padovan R, et al. High-density surface electromyography excitation of prime movers in the narrow vs. wide grip seated row exercise. *J Hum Kinet* 2025;104:71-86. PMID 43081124. doi:10.5114/jhk/209550. Narrow grip: more LD. Wide grip: more upper, middle and lower traps and lateral delt.
- **R28** Castelein B, et al. Modifying the shoulder joint position during shrugging and retraction exercises alters the activation of the medial scapular muscles. *Man Ther* 2016;21:250-5. PMID 26409441. doi:10.1016/j.math.2015.09.005. Shrugs give high upper-trap activity. Levator scapulae and rhomboid are also active.
- **R29** Escamilla RF, et al. An electromyographic analysis of sumo and conventional style deadlifts. *Med Sci Sports Exerc* 2002;34:682-8. PMID 11932579. doi:10.1097/00005768-200204000-00019. Sumo gives more VM, VL and TA. Conventional gives more medial gastroc. Traps and hamstrings are more active near lockout.
- **R30** Camara KD, et al. An examination of muscle activation and power characteristics while performing the deadlift exercise with straight and hexagonal barbells. *J Strength Cond Res* 2016;30:1183-8. PMID 26840440. doi:10.1519/JSC.0000000000001352. Hex bar gives more VL. Straight bar gives more BF (concentric) and ES (eccentric).
- **R31** Coratella G, et al. An electromyographic analysis of Romanian, step-Romanian, and stiff-leg deadlift. *IJERPH* 2022;19:1903. PMID 35162922. doi:10.3390/ijerph19031903. RDL targets ST more than the stiff-leg deadlift, which excites GMax more.
- **R32** McAllister MJ, et al. Muscle activation during various hamstring exercises. *J Strength Cond Res* 2014;28:1573-80. PMID 24149748. doi:10.1519/JSC.0000000000000302. ST is more active than BF in leg curl, good morning, GHR and RDL. RDL and GHR give the highest hamstring activity.
- **R33** Andersen V, et al. Comparison of muscle activity in three single-joint, hip extension exercises in resistance-trained women. *J Sports Sci Med* 2021;20:181-7. PMID 33948095. doi:10.52082/jssm.2021.181. RDL ≈ 45° back extension for GMax. Back extension gives the most BF. ES is the same across exercises.
- **R34** Vigotsky AD, et al. Effects of load on good morning kinematics and EMG activity. *PeerJ* 2015;3:e708. PMID 25653899. doi:10.7717/peerj.708. Hamstring and erector EMG rise with load.
- **R35** Ono T, et al. Hamstring functions during hip-extension exercise assessed with electromyography and magnetic resonance imaging. *Res Sports Med* 2011;19:42-52. PMID 21253975. doi:10.1080/15438627.2011.535769. BFlh and SM EMG > ST. SM shows the T2 increase.

### Shoulders
- **R36** Saeterbakken AH, Fimland MS. Effects of body position and loading modality on muscle activity and strength in shoulder presses. *J Strength Cond Res* 2013;27:1824-31. PMID 23096062. doi:10.1519/JSC.0b013e318276b873. Standing DB gives the highest deltoid EMG. Seated reduces MD and PD. DB reduces triceps.
- **R37** Coratella G, et al. An electromyographic analysis of lateral raise variations and frontal raise in competitive bodybuilders. *IJERPH* 2020;17:6015. PMID 32824894. doi:10.3390/ijerph17176015. MD is highest with neutral rotation. Front raise: AD and PM. Internal rotation raises PD, upper trap and triceps.
- **R38** Larsen S, et al. Dumbbell versus cable lateral raises for lateral deltoid hypertrophy: an experimental study. *Front Physiol* 2025;16:1611468. PMID 40692697. doi:10.3389/fphys.2025.1611468. Same lateral-delt thickness gains.
- **R39** Schoenfeld B, et al. Effect of hand position on EMG activity of the posterior shoulder musculature during a horizontal abduction exercise. *J Strength Cond Res* 2013;27:2644-9. PMID 23302754. doi:10.1519/JSC.0b013e318281e1e9. Neutral grip on the reverse fly machine raises PD and infraspinatus.
- **R40** McAllister MJ, et al. Effect of grip width on electromyographic activity during the upright row. *J Strength Cond Res* 2013;27:181-7. PMID 22362088. doi:10.1519/JSC.0b013e31824f23ad. A wider grip gives more deltoid and trapezius and less biceps.

### Arms
- **R41** Kobayashi Y, Maeo S, et al. Exercise-specific preferential hypertrophy of individual elbow flexor muscles after incline versus preacher dumbbell curl training. *J Sports Sci* 2026;44:3288-301. PMID 42829982. doi:10.1080/02640414.2026.2741751. MRI: biceps grew more with incline. Brachialis and brachioradialis grew more with preacher. Total elbow-flexor growth was equal.
- **R42** Coratella G, et al. Biceps brachii and brachioradialis excitation in biceps curl exercise: different handgrips, different synergy. *Sports* 2023;11:64. PMID 36976950. doi:10.3390/sports11030064. Supinated grip: biceps +19% vs pronated and +12% vs neutral. BR is also highest supinated.
- **R43** Coratella G, et al. Bilateral biceps curl shows distinct biceps brachii and anterior deltoid excitation comparing straight vs. EZ barbell coupled with arms flexion/no-flexion. *J Funct Morphol Kinesiol* 2023;8:13. PMID 36810497. doi:10.3390/jfmk8010013. Straight bar gives ~2% more biceps than EZ. Anterior delt is engaged.
- **R44** Kleiber T, et al. Muscular coordination of biceps brachii and brachioradialis in elbow flexion with respect to hand position. *Front Physiol* 2015;6:215. PMID 26300781. doi:10.3389/fphys.2015.00215. BR contribution differs in pronation. Biceps does not change significantly across hand positions.
- **R45** Croskery M, et al. Inter-day ranking of biceps brachii sEMG amplitude during four arm curl exercises. *J Electromyogr Kinesiol* 2026;91:103220. PMID 42874306. doi:10.1016/j.jelekin.2026.103220. Biceps sEMG order: concentration > DB = incline > hammer (lowest).
- **R46** Naito A, et al. Electromyographic (EMG) study of the elbow flexors during supination and pronation of the forearm. *Tohoku J Exp Med* 1995;175:285-8. PMID 7570586. doi:10.1620/tjem.175.285. Biceps rises in supination. Brachialis and BR rise as the biceps falls.
- **R47** Naito A, et al. Electromyographic study of the elbow flexors and extensors in a motion of forearm pronation/supination while maintaining elbow flexion in humans. *Tohoku J Exp Med* 1998;186:267-77. PMID 10328159. doi:10.1620/tjem.186.267. Biceps contraction level is higher with the forearm supine, brachialis and BR higher prone.
- **R48** Caufriez B, et al. The role of the muscle brachioradialis in elbow flexion: an electromyographic study. *J Hand Surg Asian Pac Vol* 2018;23:102-10. PMID 29409427. doi:10.1142/S2424835518500145. Biceps, brachialis and BR are all very active in all forearm positions.
- **R49** Uysal A, et al. Effects of grip variation on biceps brachii and brachioradialis EMG activity during concentric and eccentric phases of the barbell curl. *BMC Sports Sci Med Rehabil* 2026;18:461. PMID 42426831. doi:10.1186/s13102-026-01867-7. BR ≈ biceps in the concentric phase. BR > biceps in the eccentric phase.
- **R50** Date S, et al. Brachialis muscle activity can be measured with surface electromyography: a comparative study using surface and fine-wire electrodes. *Front Physiol* 2021;12:809422. PMID 35002781. doi:10.3389/fphys.2021.809422. Surface EMG of the brachialis agrees with fine-wire recordings (unloaded flexion).
- **R51** Murray WM, Buchanan TS, Delp SL. The isometric functional capacity of muscles that cross the elbow. *J Biomech* 2000;33:943-52. PMID 10828324. doi:10.1016/s0021-9290(00)00051-8. BR has the smallest PCSA (1.2 cm²) but a large moment capacity. Triceps has the largest PCSA (14.9 cm²).
- **R52** Basmajian JV, Latif A. Integrated actions and functions of the chief flexors of the elbow: a detailed electromyographic analysis. *J Bone Joint Surg Am* 1957;39-A:1106-18. PMID 13475410. Classic EMG study. Its existence was verified. No abstract on PubMed and it was **not read; not used for any number**.
- **R53** Pedrosa GF, et al. Training in the initial range of motion promotes greater muscle adaptations than at final in the arm curl. *Sports* 2023;11:39. PMID 36828324. doi:10.3390/sports11020039. Long-length preacher partials gave more distal biceps CSA.
- **R54** Maeo S, et al. Triceps brachii hypertrophy is substantially greater after elbow extension training performed in the overhead versus neutral arm position. *Eur J Sport Sci* 2023;23:1240-50. PMID 35819335. doi:10.1080/17461391.2022.2100279. Overhead vs neutral: long head +28.5% vs +19.6%, lateral+medial +14.6% vs +10.5%.
- **R55** Kholinne E, et al. The different role of each head of the triceps brachii muscle in elbow extension. *Acta Orthop Traumatol Turc* 2018;52:201-5. PMID 29503079. doi:10.1016/j.aott.2018.02.005. Long head dominates at 0° shoulder elevation. In the model, the medial head dominates at ≥90°.
- **R56** Wakahara T, et al. Association between regional differences in muscle activation in one session of resistance exercise and in muscle hypertrophy after resistance training. *Eur J Appl Physiol* 2012;112:1569-76. PMID 21858666. doi:10.1007/s00421-011-2121-y. Regional triceps T2 activation predicted regional hypertrophy.
- **R57** Wakahara T, et al. Nonuniform muscle hypertrophy: its relation to muscle activation in training session. *Med Sci Sports Exerc* 2013;45:2158-65. PMID 23657165. doi:10.1249/MSS.0b013e3182995349. Multi-joint elbow-extensor training: middle triceps regions activated and grew most.

### Legs
- **R58** Kubo K, Ikebukuro T, Yata H. Effects of squat training with different depths on lower limb muscle volumes. *Eur J Appl Physiol* 2019;119:1933-42. PMID 31230110. doi:10.1007/s00421-019-04181-y. Full squat: knee extensors +4.9%, adductors +6.2%, GMax +6.7%. RF and hamstrings unchanged.
- **R59** Bloomquist K, et al. Effect of range of motion in heavy load squatting on muscle and tendon adaptations. *Eur J Appl Physiol* 2013;113:2133-42. PMID 23604798. doi:10.1007/s00421-013-2642-7. Deep squats grew front-thigh CSA more than shallow squats.
- **R60** Plotkin DL, et al. Hip thrust and back squat training elicit similar gluteus muscle hypertrophy and transfer similarly to the deadlift. *Front Physiol* 2023;14:1279170. PMID 37877099. doi:10.3389/fphys.2023.1279170 (correction: PMID 43017308, doi:10.3389/fphys.2026.1987823). MRI: glute growth was similar. Squat gave more quads and adductors. GMed+min and hamstrings barely changed.
- **R61** Barbalho M, et al. Back squat vs. hip thrust resistance-training programs in well-trained women. *Int J Sports Med* 2020;41:306-10. PMID 31975359. doi:10.1055/a-1082-1126. Squat: quads +12.2% and GMax +9.4%. Hip thrust: +2% and +3.7%.
- **R62** Contreras B, et al. A comparison of gluteus maximus, biceps femoris, and vastus lateralis EMG activity in the back squat and barbell hip thrust exercises. *J Appl Biomech* 2015;31:452-8. PMID 26214739. doi:10.1123/jab.2014-0301. Hip thrust gives higher GMax and BF EMG. VL is similar.
- **R63** Kinoshita M, Maeo S, et al. Hypertrophic effects of single- versus multi-joint exercise: a direct comparison between knee extension and leg press. *Med Sci Sports Exerc* 2026;58:1566-80. PMID 41630124. doi:10.1249/MSS.0000000000003957. Knee extension: RF +13.2%. Leg press: RF +1.1%. Vasti are similar in both. Leg press: GMax +15.4%, adductor magnus +6.2%.
- **R64** Ema R, et al. Unique activation of the quadriceps femoris during single- and multi-joint exercises. *Eur J Appl Physiol* 2016;116:1031-41. PMID 27032805. doi:10.1007/s00421-016-3363-5. RF activation is low in leg press even at high intensity. Vasti are similar.
- **R65** Wakahara T, et al. Inter- and intramuscular differences in training-induced hypertrophy of the quadriceps femoris. *Clin Physiol Funct Imaging* 2017;37:405-12. PMID 26576937. doi:10.1111/cpf.12318. Knee-extension training grew RF more than the vasti. T2 did not predict between-muscle growth.
- **R66** Zabaleta-Korta A, et al. The role of exercise selection in regional muscle hypertrophy: a randomized controlled trial. *J Sports Sci* 2021;39:2298-304. PMID 34743671. doi:10.1080/02640414.2021.1929736. Leg extension grew all RF regions. Smith squat grew only the central VL.
- **R67** Pedrosa GF, et al. Partial range of motion training elicits favorable improvements in muscular adaptations when carried out at long muscle lengths. *Eur J Sport Sci* 2022;22:1250-60. PMID 33977835. doi:10.1080/17461391.2021.1927199. Long-length knee-extension partials gave more regional RF/VL growth.
- **R68** Paoli A, Marcolin G, Petrone N. The effect of stance width on the electromyographical activity of eight superficial thigh muscles during back squat with different bar loads. *J Strength Cond Res* 2009;23:246-50. PMID 19130646. doi:10.1519/jsc.0b013e3181876811. Only GMax changed, rising with a wide stance.
- **R69** McCaw ST, Melrose DR. Stance width and bar load effects on leg muscle activity during the parallel squat. *Med Sci Sports Exerc* 1999;31:428-36. PMID 10188748. doi:10.1097/00005768-199903000-00012. No quad isolation. Stance affects adductor longus and GMax.
- **R70** Lee CXY, et al. The effects of bar positioning, stance width, repetition, and load on muscle activity during the barbell back squat. *PLoS One* 2026;21:e0354893. PMID 42579678. doi:10.1371/journal.pone.0354893. Wide stance raises VM. Effects overall were inconsistent.
- **R71** Larsen S, et al. Effects of stance width and barbell placement on kinematics, kinetics, and myoelectric activity in back squats. *Front Sports Act Living* 2021;3:719013. PMID 34541522. doi:10.3389/fspor.2021.719013. Low-bar wide: more hip moment. High-bar narrow: more VL, less GMax.
- **R72** Gullett JC, et al. A biomechanical comparison of back and front squats in healthy trained individuals. *J Strength Cond Res* 2009;23:284-92. PMID 19002072. doi:10.1519/JSC.0b013e31818546bb. Similar muscle recruitment, lower knee compression in the front squat.
- **R73** Schwanbeck S, et al. A comparison of free weight squat to Smith machine squat using electromyography. *J Strength Cond Res* 2009;23:2588-91. PMID 19855308. doi:10.1519/JSC.0b013e3181b1b181. Free squat gives more gastroc, BF and VM than the Smith squat.
- **R74** Mackey ER, Riemann BL. Biomechanical differences between the Bulgarian split-squat and back squat. *Int J Exerc Sci* 2021;14:533-43. PMID 34055144. doi:10.70252/CIYT8956. Both are hip-dominant. BSS has relatively lower knee demand.
- **R75** Escamilla RF, et al. Effects of step length and stride variation during forward lunges on lower-extremity muscle activity. *J Funct Morphol Kinesiol* 2025;10:42. PMID 39982282. doi:10.3390/jfmk10010042. High quad, GMax and GMed activity. Moderate hamstrings, gastroc and adductor longus.
- **R76** Maeo S, et al. Greater hamstrings muscle hypertrophy but similar damage protection after training at long versus short muscle lengths. *Med Sci Sports Exerc* 2021;53:825-37. PMID 33009197. doi:10.1249/MSS.0000000000002523. Seated > prone leg curl for the biarticular hamstrings. BFsh is the same.
- **R77** Maeo S, et al. Hamstrings hypertrophy is specific to the training exercise: Nordic hamstring versus lengthened state eccentric training. *Med Sci Sports Exerc* 2024;56:1893-905. PMID 38857522. doi:10.1249/MSS.0000000000003490. NHT favours the non-hip-extending knee flexors. BFlh only +5%.
- **R78** Bourne MN, et al. Impact of the Nordic hamstring and hip extension exercises on hamstring architecture and morphology. *Br J Sports Med* 2017;51:469-77. PMID 27660368. doi:10.1136/bjsports-2016-096130. Hip extension grows BFlh more. Both grow ST.
- **R79** Attarieh P, et al. Regional hypertrophy of the gluteal muscles is task-specific: hip extension versus hip abduction training. *J Strength Cond Res* 2026 (online). PMID 42842490. doi:10.1519/JSC.0000000000005701. Hip extension: GMax +9% vs GMed+min +2%. Hip abduction: 5% vs 4%.
- **R80** Kim S, et al. Superficial and deep gluteal muscle activation during common therapeutic exercises: a muscle functional MRI analysis. *Sports Health* 2026;18:582-91. PMID 40977436. doi:10.1177/19417381251372979. Side-lying abduction with external rotation activates TFL and gluteus minimus. Bridge activates GMed.
- **R81** Kinoshita M, Maeo S, et al. Triceps surae muscle hypertrophy is greater after standing versus seated calf-raise training. *Front Physiol* 2023;14:1272106. PMID 38156065. doi:10.3389/fphys.2023.1272106. Standing: LG +12.4%, MG +9.2%. Seated: gastrocnemius ≈ 0. Soleus is about +2–3% in both.
- **R82** Kassiano W, et al. Greater gastrocnemius muscle hypertrophy after partial range of motion training performed at long muscle lengths. *J Strength Cond Res* 2023;37:1746-53. PMID 37015016. doi:10.1519/JSC.0000000000004460. Long-length partial calf raises gave the most MG and LG growth.

### Core and hip flexors
- **R83** Escamilla RF, et al. Electromyographic analysis of traditional and nontraditional abdominal exercises: implications for rehabilitation and training. *Phys Ther* 2006;86:656-71. PMID 16649890. Wheel roll-out and hanging knee-up give the highest RA/EO/IO. Sit-up and reverse crunch have high RF. Lumbar activity is low.
- **R84** Kim K, Lee T. Comparison of muscular activities in the abdomen and lower limbs while performing sit-up and leg-raise. *J Phys Ther Sci* 2016;28:491-4. PMID 27065536. doi:10.1589/jpts.28.491. Leg raise and eccentric sit-up give high hip-flexor activity.
- **R85** Juan J, et al. Hip flexor muscle activation during common rehabilitation and strength exercises. *J Clin Med* 2024;13:6617. PMID 39518756. doi:10.3390/jcm13216617. Iliopsoas exceeds 60% MVIC in leg raises around 60° of hip flexion.

---

## 6. Biggest gaps (where C dominates)

1. **No per-muscle hypertrophy data** for the deadlift variants, rows, pulldowns/pull-ups, overhead press, dips, flyes (by cable direction), face pulls, shrugs, or any ab exercise. These rest on EMG and anatomy.
2. **Hammer and reverse curls** have no isolated longitudinal study of brachialis vs brachioradialis vs biceps.
3. **Head-level splits** (biceps long/short, triceps lateral/medial, the three vasti, pec sternal/abdominal) have almost no training data.
4. **Machine-specific variants** (hack squat, 45° vs horizontal leg press, T-bar, chest-supported row, machine lateral raise, Arnold and behind-neck press) have no verified studies. They are extrapolated.
5. **Leg press glute share.** The only MRI study [R63] suggests gluteus maximus growth far above the vasti. This needs replication before trusting the literal ratio.
6. **Population.** The strongest studies are in untrained young adults. Shares may differ in trained lifters.
