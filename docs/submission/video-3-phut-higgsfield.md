# Savory, 3-Minute Product Video: Higgsfield Prompt Pack (16:9)

**Format:** 16:9, 1920×1080 (or 4K), 30 fps, 3:00.

**Structure:** Problem → Solution (Savory) → Special specs (AI and functions) → Future roadmap → Quick live demo.

**Style rules:**
- **No people on screen.** Only phones, app UI, food, ingredients, objects and environments.
- **Transitions go through the phone**, e.g. zoom into the screen, swipe to the next screen, or the phone flips.
- **Kinetic typography** (dynamic moving text) carries the story.

Numbers come from the demo account after the latest `seed:demo`. Update them if you reseed.
- GO! basket **489,900đ**, Co.op **627,700đ**.
- Saving **110,100đ/week**, about **5.7M đ/year**.
- **14 meals/week**, **364 dishes**.

---

## 0. How to produce this video (read first)

AI video models, Higgsfield included, **cannot render readable text or real app UI**. Text comes out garbled and buttons land in the wrong places. Build the video from three layers:

| Layer | Tool | Used for |
|---|---|---|
| **A. AI footage** | Higgsfield (text-to-video / image-to-video) | Floating phones with a green screen, food close-ups, empty supermarket shelves, ingredients, objects. **No people.** |
| **B. Real app footage** | Screen recordings of the real Savory app | Every shot that shows UI, numbers or buttons; composited onto the green phone screens from layer A |
| **C. Motion graphics** | After Effects / Premiere / CapCut / Canva | Kinetic typography, counters, callouts, icons, logo, transitions |

Higgsfield clips are about 5 s each (some models allow 10 s). Plan on roughly 18 AI clips, 10 screen recordings and the motion-graphics layer on top. Generate every AI shot 2–3 times and keep the best take.

---

## 1. Asset library (prepare before editing)

```
video-assets/
├── brand/
│   ├── logo-light.png        ← FE/public/assets/logo-light.png  (dark wordmark, light background)
│   ├── logo-dark.png         ← FE/public/assets/logo-dark.png   (white wordmark, dark background)
│   └── logo-mark.png         ← FE/public/assets/logo-mark.png   (chef-hat bowl icon)
├── food/                     ← copy FE/public/assets/food/*.jpg (start frames for image-to-video)
├── screens/                  ← app screenshots, PNG, phone size 390×844 @3x
├── rec/                      ← screen recordings, MP4, 60 fps, portrait 1170×2532
├── ai/                       ← Higgsfield clips named by shot id: S01.mp4, S02.mp4…
├── mockup/                   ← iPhone 15 Pro frame PNG (transparent screen)
├── music/                    ← royalty-free track
└── vo/                       ← English voice-over
```

### 1.1 Brand kit
- **Colors:**
  - Savory Orange `#E84C2B`, Deep Orange `#C93D1F`, Orange Tint `#FFF0EA`.
  - Cream `#FAF7F3`, Ink `#1C1A18`.
  - Meal dots: breakfast `#F2B84B`, lunch `#E84C2B`, dinner `#3F7D6E`.
- **Fonts:** *Be Vietnam Pro*, Bold 700 for headlines and Medium 500 for body. *Great Vibes* only for the handwritten "Savory".
- **Tagline:** **Save and Savory.**
- **Logo rules:** keep the original files. Never let AI redraw the logo.

### 1.2 Screenshots (`screens/`)
Log in with the demo account and switch the app to English (EN toggle). Capture in phone mode (Chrome DevTools → iPhone 14 Pro, or a real phone).

| File | Screen | State |
|---|---|---|
| `01-welcome.png` | Welcome splash | "Savory" fully formed from particles with the tagline |
| `02-onb-days.png` | Setup step 2 | Month-style date picker open, 7 days picked, non-consecutive |
| `03-onb-budget.png` | Setup step 5 | Budget 600,000đ |
| `04-ai-wait.png` | AI build screen | "AI builds the 7-day menu" glowing, timer running |
| `05-plan.png` | Plan | Cost card 489,900đ, Build cart and Change plan buttons |
| `06-meals.png` | Plan, scrolled | Meal list with Swap and Recipe |
| `07-calendar.png` | Month calendar | Colored meal dots |
| `08-day.png` | Day sheet | Meals and Day total |
| `09-recipe.png` | Recipe detail | Hero photo and the 4 nutrition rings |
| `10-cart.png` | Cart | Co.op 627,700đ vs GO! 489,900đ |
| `11-pay.png` | Payment | VietQR code and countdown |
| `12-paid.png` | Payment done | "Payment Confirmed" |
| `13-wallet.png` | Wallet | Savings ledger and goal |
| `14-guide.png` | Tutorial | One spotlight step |

### 1.3 Screen recordings (`rec/`)
Run `npm --prefix FE run seed:demo -- --keep-plan` first, then record in English mode. Tap slowly and hold about 0.5 s before every tap.

| File | Content | Length |
|---|---|---|
| `r01-splash.mp4` | Particle "Savory" forming, tagline appears | 4 s |
| `r02-setup.mp4` | The 5 setup steps; open the date picker and pick a day next week | 12 s |
| `r03-ai.mp4` | Live AI build from 00:00 to "Your meal plan is ready" | 10 s |
| `r04-plan.mp4` | Scroll the plan, tap Swap on one meal | 8 s |
| `r05-calendar.mp4` | Open month calendar, tap a day, see Day total | 7 s |
| `r06-recipe.mp4` | Open a recipe, change servings, nutrition rings update | 6 s |
| `r07-cart.mp4` | Store comparison, untick a pantry item | 8 s |
| `r08-pay.mp4` | VietQR, tap "Simulate Payment Success", confirmation | 8 s |
| `r09-wallet.mp4` | Log the surplus into savings, balance counts up | 7 s |
| `r10-guide.mp4` | Tap an (i) button, spotlight guide pops up | 5 s |

### 1.4 Music and voice
- **Music:** modern upbeat electronic/lo-fi, 105–115 BPM. Needs a clear **drop at 0:30** (Savory reveal) and a lift at 2:15 (roadmap). Sources: YouTube Audio Library, Pixabay Music, Uppbeat, Artlist.
- **Voice:** English, warm and confident, mid-pace (ElevenLabs "Rachel"/"Adam", or similar). Optional: no voice-over, kinetic text only.

---

## 2. Global prompt blocks (paste into EVERY Higgsfield prompt)

**STYLE BLOCK (prefix):**
```
Premium tech product commercial, 16:9, photorealistic, shot on ARRI Alexa 35 with 50mm and 100mm macro lenses, shallow depth of field, soft studio lighting with warm terracotta orange (#E84C2B) rim light and cream (#FAF7F3) background tones, clean minimal Scandinavian-meets-Vietnamese kitchen set, smooth motion-control camera, subtle film grain, Apple-style product film aesthetic, absolutely no people, no hands, no faces, no on-screen text, no logos, no watermarks
```

**NEGATIVE PROMPT:**
```
people, person, human, hands, fingers, face, body, crowd, text, letters, words, numbers, subtitles, captions, watermark, logo, brand names, UI elements, distorted phone, bent phone, melting objects, morphing, flicker, cartoon, anime, illustration, low quality, blurry, oversaturated, cluttered background, western fast food
```

**PHONE SCREEN RULE** (add to every phone shot):
```
the phone screen is a flat uniform bright chroma green (#00FF00), evenly lit, no reflections on the screen, for later compositing
```

**Settings:**
- Aspect ratio **16:9**, highest quality, 5 s per clip.
- Models: Higgsfield DoP for camera moves; Kling 2.x or Veo 3 for food and liquid physics, if available.
- **Image-to-video:** where a *Start frame* is listed, upload that image as the first frame to keep the dish and colors accurate.

---

## 3. Shot list (180 s)

**Shot types:**
- **AI:** generated in Higgsfield.
- **REC:** screen recording.
- **MG:** motion graphics.
- **AI+REC:** AI phone shot with a recording composited onto the green screen (chroma key plus corner pin or planar tracking).

**Recurring transition, "the Phone Portal":** every chapter ends by zooming *into* the phone screen. The screen fills the frame, then the next shot starts.

### ACT 1 · THE PROBLEM (0:00–0:30)

**S01 · 0:00–0:05 · AI**
- Prompt:
  ```
  [STYLE BLOCK] Extreme close-up of an open refrigerator interior at night, cold blue light, half-empty shelves with a few random wilted vegetables, slow dolly in, moody and quiet
  ```
- Camera: **Dolly In**.
- Kinetic text (MG): **"What's for dinner?"** typed letter by letter, white, center. Then it repeats ×3, stacking and shrinking: *"…again?"*
- VO: "What's for dinner? Every day, the same question."

**S02 · 0:05–0:10 · AI**
- Prompt:
  ```
  [STYLE BLOCK] Empty supermarket aisle with neatly stacked shelves of vegetables and packaged food, price labels blurred, camera glides forward low along the aisle, cool fluorescent light
  ```
- Camera: **Tracking forward, low angle**.
- Kinetic text: two price tags slam in from the sides, **"Co.op ?"** and **"GO! ?"**, wobbling, with a question mark.
- VO: "Different stores, different prices. No time to compare."

**S03 · 0:10–0:15 · AI**
- Start frame: `food/groceries.jpg`.
- Prompt:
  ```
  [STYLE BLOCK] Top-down shot of fresh vegetables slowly wilting and browning in time-lapse on a wooden counter, soft light fading from warm to cold
  ```
- Camera: **Overhead static, time-lapse**.
- Kinetic text: **"1/3 of food is wasted"**, counter rolling up in orange.
- VO: "Overbuy, then throw it away."

**S04 · 0:15–0:22 · AI**
- Prompt:
  ```
  [STYLE BLOCK] A single smartphone lying face up on a dark wooden table next to a crumpled paper grocery receipt and a few coins, a soft spotlight slowly dims, slow push in. [PHONE SCREEN RULE]
  ```
- Camera: **Push In**.
- Composite: a generic red down-trend line animation on the green screen. Build it in MG, not with real banking UI.
- Kinetic text: **"Budget: gone by Thursday."**
- VO: "And the weekly budget? Gone before the week ends."

**S05 · 0:22–0:30 · MG**
- Cream background. Three white rounded cards snap in on the beat, each with an orange line icon:
  - **"30 min/day deciding meals"**
  - **"Overspending on groceries"**
  - **"No idea where money goes"**
- Then the cards collapse into one orange dot.
- VO: "Families lose hours, and money, every single week."
- Transition: the orange dot scales up to fill the screen with orange, leading into S06.

### ACT 2 · THE SOLUTION: SAVORY (0:30–0:55)

**S06 · 0:30–0:36 · REC + MG**
- Full-screen `r01-splash.mp4` on a dark background `#141110`: particles assemble into the handwritten "Savory".
- **Music drop at 0:30.**
- Kinetic text: **"Save and Savory"**, letter-spaced, fades up under the logo.
- VO: "Meet Savory."

**S07 · 0:36–0:44 · AI+REC**
- Prompt:
  ```
  [STYLE BLOCK] A modern smartphone floating and slowly rotating in mid-air above a wooden kitchen counter scattered with fresh Vietnamese ingredients (lemongrass, red chili, tofu, bok choy, tomatoes, garlic), warm orange rim light, slow 30-degree orbit. [PHONE SCREEN RULE]
  ```
- Camera: **Orbit (slow)**.
- Composite: `screens/05-plan.png`.
- Kinetic text, left side, line by line:
  - **"AI meal planner"**
  - **"Real supermarket prices"**
  - **"Built-in savings"**
- VO: "An AI assistant that plans your family's week of meals, fits your budget exactly, and shops at real supermarket prices."

**S08 · 0:44–0:55 · AI+REC**
- Prompt:
  ```
  [STYLE BLOCK] Three identical smartphones standing upright in a row on a cream surface, camera slides sideways past them, soft shadows, minimal studio. [PHONE SCREEN RULE]
  ```
- Camera: **Truck right (lateral slide)**.
- Composite: phone 1 `05-plan.png`, phone 2 `10-cart.png`, phone 3 `13-wallet.png`.
- Kinetic text above each phone as it passes: **"Plan" → "Shop" → "Save"**.
- VO: "Plan. Shop. Save. One app, one loop."
- Transition: **Phone Portal**, zoom into phone 1.

### ACT 3 · SPECIAL SPECS: AI AND FUNCTIONS (0:55–2:10)

Chapter title card style for every spec: a big orange number on the left, the title sliding in, and a thin line drawing under it (0.6 s).

**S09 · 0:55–0:58 · MG**
- Chapter card: **"01 · Smart Setup"**.

**S10 · 0:58–1:10 · REC in floating phone (MG)**
- Composite `r02-setup.mp4` into the mockup phone. The phone tilts 10° on a cream background and drifts slowly.
- Kinetic callouts pop beside the phone, synced to each step:
  - **Household size**
  - **Flexible cook days: any 7 days, not just this week**
  - **Allergies hard-blocked**
  - **Pantry-aware**
  - **Weekly budget**
- When the month picker opens, zoom 140% into the grid and draw an orange hand-drawn circle around the day picked next week.
- VO: "Five quick steps. Pick any cooking days, even skip a few and continue next week. Allergies are hard-blocked, and Savory uses what's already in your pantry."

**S11 · 1:10–1:13 · MG**
- Chapter card: **"02 · Real-Time AI Engine"**.

**S12 · 1:13–1:18 · AI**
- Start frame: `food/groceries.jpg`.
- Prompt:
  ```
  [STYLE BLOCK] Fresh groceries on a wooden table, a thin glowing orange scan line sweeps slowly across the ingredients, tiny warm light particles rise from the food, magical yet realistic, slow dolly left
  ```
- Camera: **Dolly Left**.
- VO: "Then the AI goes to work."

**S13 · 1:18–1:32 · REC + MG**
- Full phone `r03-ai.mp4`.
- Outside the phone, a vertical pipeline diagram (MG). Each node lights up in sync with the glowing step in the app:
  - **Allergy guard**
  - **pgvector retrieval · 364 dishes**
  - **LLM builds 14 meals**
  - **Budget lock vs. live prices**
  - **Saved to Supabase**
- Kinetic text bottom-left: **"Live server events, not a fake loader"**.
- VO: "Every step you see is streamed live from the server: allergy guard, vector search over 364 Vietnamese dishes, the language model building fourteen balanced meals, and a hard budget lock. All in seconds."

**S14 · 1:32–1:35 · MG**
- Chapter card: **"03 · Your Week, Your Way"**.

**S15 · 1:35–1:43 · AI**
- Start frame: `food/cakho.jpg`.
- Prompt:
  ```
  [STYLE BLOCK] Steaming Vietnamese braised fish in a clay pot on a wooden table, steam curling upward, warm side light, slow push in, appetizing macro food commercial
  ```
- Camera: **Push In (macro)**.
- Kinetic text: **"489,900đ / 600,000đ"** counting up, with **"110,100đ saved"** popping in orange.
- VO: "A full week of home-cooked meals, comfortably under budget."

**S16 · 1:43–1:55 · REC + MG**
- Split screen. Left phone: `r04-plan.mp4` (Swap). Right phone: `r05-calendar.mp4` (month view).
- Kinetic labels: **"Swap any meal, still on budget"** and **"Month calendar + daily nutrition"**.
- VO: "Don't like a dish? Swap it. The week stays on budget. See your whole month, with nutrition for every day."

**S17 · 1:55–1:58 · MG**
- Chapter card: **"04 · Shop Smart, Pay Fast"**.

**S18 · 1:58–2:10 · AI+REC**
- Prompt:
  ```
  [STYLE BLOCK] A paper grocery bag full of fresh vegetables, tofu and herbs standing on a cream countertop next to a smartphone leaning on the bag, golden hour light, slow tilt up from the bag to the phone. [PHONE SCREEN RULE]
  ```
- Camera: **Tilt Up**.
- Composite: `r07-cart.mp4`, then hard cut on the beat to `r08-pay.mp4`.
- Kinetic text:
  - **"Co.op 627,700đ"** vs **"GO! 489,900đ"** as big bars growing side by side.
  - Badge: **"Cheapest store picked automatically"**.
  - Then: **"VietQR → auto-confirmed via SePay"** with an orange check mark bouncing in.
- VO: "Savory compares real prices at Co.op Online and GO!, picks the cheaper store, and you pay by VietQR. Confirmed automatically, no receipts."

**S19 · 2:10–2:15 · REC + MG**
- `r09-wallet.mp4` in the phone. MG: **"+110,100đ"** flies from the plan card into the savings ledger.
- Kinetic text: **"≈ 5.7M đ saved per year"**, number rolling.
- VO: "And whatever's left goes into your savings ledger. About five point seven million dong a year."
- Transition: **Phone Portal** into orange.

### ACT 4 · FUTURE ROADMAP (2:15–2:40)

**S20 · 2:15–2:20 · MG**
- Orange background. Kinetic headline: **"What's next"**, with the words stretching and bouncing in.
- **Music lift.**

**S21 · 2:20–2:35 · AI + MG**
- Prompt:
  ```
  [STYLE BLOCK] A smartphone lying on a cream surface, camera slowly rises upward into a top-down view while soft orange light pulses rhythmically across the surface, minimal and futuristic. [PHONE SCREEN RULE]
  ```
- Camera: **Crane Up → Top Down**.
- MG roadmap timeline drawn as an orange line with 4 nodes. Each node pops with an icon and a short label:
  1. **"Plan weeks ahead"**: schedule next weeks in advance
  2. **"More stores + delivery"**: Bách Hóa Xanh, WinMart, home delivery
  3. **"Direct payment to stores"**: pay partners via e-wallet
  4. **"Smart pantry & health goals"**: AI learns taste, nutrition coaching
- Composite on the phone: a soft looping glow, not a UI.
- VO: "Next: plan weeks ahead, more supermarkets with delivery, direct payment to partner stores, and a smarter pantry that learns your family's health goals."

**S22 · 2:35–2:40 · AI**
- Start frame: `food/comnha.jpg`.
- Prompt:
  ```
  [STYLE BLOCK] Overhead view of a complete Vietnamese family meal on a wooden table: steamed rice, braised fish, stir-fried greens, sour soup, steam rising, slow clockwise rotation, warm cozy light, no people
  ```
- Camera: **Overhead Rotate**.
- Kinetic text: **"Eat well every day. Save every week."**
- VO: "Eat well every day. Save every week."

### ACT 5 · QUICK LIVE DEMO (2:40–3:00)

**S23 · 2:40–2:56 · REC montage + MG**
- A fast-paced montage cut on every beat, about 1.2–1.6 s per clip, always inside the floating phone. The phone flips or slides between clips.
- Order:
  1. `r01` splash
  2. `r02` date picker
  3. `r03` AI steps glowing
  4. `r04` plan + swap
  5. `r10` (i) guide spotlight
  6. `r05` calendar
  7. `r06` recipe rings
  8. `r07` cart compare
  9. `r08` VietQR paid
  10. `r09` wallet
- Kinetic text in the bottom-left counts the steps: **"Setup → AI → Plan → Shop → Pay → Save"**. The current word turns orange.
- VO: none, music only, or a whispered "Live. Working. Today."

**S24 · 2:56–3:00 · MG**
- Cream background. `logo-light.png` scales in center, then **"Save and Savory"** appears under it.
- Bottom: a QR code to the live demo URL and the line **"MoMo Contest 2026"**.
- VO: "Savory. Try it today."

---

## 4. Full voice-over script (English, about 140–150 wpm)

> What's for dinner? Every day, the same question. Different stores, different prices. No time to compare. Overbuy, then throw it away. And the weekly budget? Gone before the week ends. Families lose hours, and money, every single week.
>
> Meet Savory. An AI assistant that plans your family's week of meals, fits your budget exactly, and shops at real supermarket prices. Plan. Shop. Save. One app, one loop.
>
> Five quick steps. Pick any cooking days, even skip a few and continue next week. Allergies are hard-blocked, and Savory uses what's already in your pantry.
>
> Then the AI goes to work. Every step you see is streamed live from the server: allergy guard, vector search over 364 Vietnamese dishes, the language model building fourteen balanced meals, and a hard budget lock. All in seconds.
>
> A full week of home-cooked meals, comfortably under budget. Don't like a dish? Swap it. The week stays on budget. See your whole month, with nutrition for every day.
>
> Savory compares real prices at Co.op Online and GO!, picks the cheaper store, and you pay by VietQR. Confirmed automatically, no receipts. And whatever's left goes into your savings ledger. About five point seven million dong a year.
>
> Next: plan weeks ahead, more supermarkets with delivery, direct payment to partner stores, and a smarter pantry that learns your family's health goals.
>
> Eat well every day. Save every week. Savory. Try it today.

---

## 5. Kinetic typography spec

- **Font:** Be Vietnam Pro Bold. Headlines 96–120 px, labels 40–48 px, callouts 32 px (1920×1080 canvas).
- **Colors:** text in Ink `#1C1A18` on cream, white on orange or dark. Key numbers always in Savory Orange `#E84C2B`.
- **Motion presets** (reuse them everywhere for consistency):
  - **Pop:** scale 85% → 100% with a slight overshoot, 280 ms.
  - **Slide-up:** +24 px → 0 with opacity 0 → 1, 320 ms, ease-out cubic.
  - **Type-on:** 35 ms per character, with a blinking orange caret.
  - **Counter:** numbers roll from 0 over 0.8 s, ease-out. Use Vietnamese thousand separators in the app's style.
  - **Line draw:** 2 px orange underline drawing left → right under chapter titles, 400 ms.
  - **Hand-drawn circle:** orange 4 px stroke, trim-path 0 → 100%, 500 ms.
- **Cut to the beat:** text in on the beat, text out half a beat early. Never more than 2 text blocks on screen at once.

## 6. Phone and transition spec

- **Mockup:** iPhone 15 Pro (titanium black). Screen corner radius matches the app (about 54 px at 390-wide scale). Soft drop shadow at 25% opacity with a 60 px blur.
- **Idle motion:** the phone floats ±6 px and rotates ±2° continuously (sine wave, 4 s loop).
- **Phone Portal transition:** scale the phone 100% → 900% centered on the screen over 0.5 s (ease-in), the screen fills the frame, and the next shot starts.
- **Phone flip:** rotate Y 0 → 180° over 0.4 s to switch screen content.
- **Swipe:** the next screen recording slides in from the right inside the phone, 0.3 s.
- Always composite the real app recordings. Never use AI-generated UI.

## 7. Edit and export checklist

- **Color:** add a light warm LUT to the AI clips so they match the app's cream and orange; keep the screen recordings untouched.
- **Audio:**
  - Music at −18 dB under the voice-over, −8 dB in the montage.
  - Subtle "pop" SFX on text pops, a "whoosh" on Phone Portals, a "ting" on payment confirmed.
- **Captions:** English burned-in captions (CapCut Auto Captions), Be Vietnam Pro SemiBold, 40% black pill background.
- **Export:** 1920×1080 (or 3840×2160), 30 fps, H.264 at about 20 Mbps, AAC 320 kbps, final length **2:58–3:00**.
- **Final check:**
  - No people, hands or faces appear in any AI clip.
  - No garbled AI text.
  - All on-screen numbers match the app.
  - No third-party logos (store names as plain text only).
  - The app is shown in English mode.
