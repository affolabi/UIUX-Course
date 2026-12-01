# Vibecoding For Designers & Creators — Enrollment Page

Responsive landing and enrollment page for **Vibecoding For Designers & Creators (Cohort 3 · 70% Off)** by `@0xvittorio`.

Live URL: `https://uiux-course-ten.vercel.app`

## Project Structure

```text
├── index.html             # Semantic responsive landing page
├── css/styles.css         # Brand styling & responsive layouts
├── js/data.js             # Single config file for cohort, slots, deadline, pricing & payment info
├── js/app.js              # Countdown dials, sticky CTA, clipboard copy & scroll reveal
└── assets/
    ├── flyer.jpg          # Optimized Vibecoding course flyer (896×1200)
    └── flyer-600.jpg      # Mobile course flyer (597×800)
```

## Updating Cohort, Slots, or Deadline

Edit `js/data.js` (and any matching static labels in `index.html`):
- `cohort`, `slotsRemaining`, `slotsTotal`, `countdownDaysMax`, `deadlineISO`, and pricing details
