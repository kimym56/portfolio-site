# Geist Sans Typography Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Use Geist Sans for both regular and display typography across the portfolio.

**Architecture:** Load the supported `Geist` Google font through `next/font/google`, store it in a `geistSans` instance, and expose the same generated font variable through the existing `--font-regular` and `--font-bold` CSS roles. Existing selectors and fallbacks remain unchanged.

**Tech Stack:** Next.js 16, `next/font/google`, CSS custom properties, Vitest.

## Global Constraints

- Use the existing typography role variables; do not add a new font abstraction.
- Do not add font packages or local font assets.
- Geist Sans must be applied to both regular and display roles.

### Task 1: Replace font configuration

**Files:**
- Modify: `app/layout.tsx`
- Modify: `tests/unit/style/typography-font-roles.test.ts`

**Interfaces:**
- Consumes: existing `--font-regular` and `--font-bold` CSS variable contract.
- Produces: a `geistSans` font instance whose variable is assigned to both roles.

- [ ] **Step 1: Update the typography test expectations**

Assert that `app/layout.tsx` imports `Geist`, configures `geistSans`, assigns `geistSans.variable` twice on the body, and no longer references Manrope or Cormorant Garamond.

- [ ] **Step 2: Run the focused test and confirm it fails**

Run: `npm test -- tests/unit/style/typography-font-roles.test.ts`

Expected: FAIL because the current layout still imports Manrope and Cormorant Garamond.

- [ ] **Step 3: Implement the minimal layout change**

Replace the two font imports/configurations with:

```tsx
import { Geist } from "next/font/google";

const geistSans = Geist({
  variable: "--font-regular",
  subsets: ["latin"],
});
```

Apply `${geistSans.variable} ${geistSans.variable}` to the body class so both existing CSS roles resolve to Geist Sans.

- [ ] **Step 4: Run focused and full verification**

Run: `npm test -- tests/unit/style/typography-font-roles.test.ts`

Then run: `npm test && npm run build`

Expected: all tests pass and the production build completes successfully.

- [ ] **Step 5: Commit the implementation**

```bash
git add app/layout.tsx tests/unit/style/typography-font-roles.test.ts
git commit -m "feat: use Geist Sans across typography"
```
