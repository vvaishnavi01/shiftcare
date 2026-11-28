# ShiftCare

A lightweight ward shift-handover console built for the **#BuildHybridAI** hackathon using **Firebase AI Logic** (`InferenceMode.PREFER_ON_DEVICE` with `gemini-2.5-flash` cloud fallback) and **Firebase App Check**.

## Why I Built This

During busy ward rotations—especially during seasonal surges like monsoon fever clusters or winter respiratory waves—shift handovers often get scattered across paper notes and repetitive status logs. Incoming nurses and residents need a fast way to see who needs attention first, what follow-up tasks are still pending, and a clean SBAR summary without losing responsiveness when browser connectivity fluctuates.

ShiftCare runs inference locally in supported Chrome environments first and falls back to `gemini-2.5-flash` in the cloud when on-device execution is unavailable.

## What It Does

- **Ward & Shift Tracking:** Logs sample bed entries with shift windows (`Morning`, `Evening`, `Night`), priority tags (`Routine`, `Watch`, `Urgent`), seasonal surge tags (`General`, `Monsoon Fever Surge`, `Respiratory Surge`), vitals, medications, and pending next-shift actions.
- **Hybrid AI Handover Summaries:** Generates concise single-entry summaries or a consolidated **SBAR** (*Situation, Background, Assessment, Recommendation*) handover across all logged entries, showing the active inference route (`on_device` vs. `in_cloud`) in the UI.
- **One-Click Sample Ward:** Includes a 4-bed preset (`PT-201` to `PT-204`) so anyone testing the repository can run a full ward handover immediately.
- **Workflow Sign-Off & SHA-256 Digest:** Captures handing-over and receiving staff labels, a `<canvas>` signature stroke, an ISO timestamp, and a client-side SHA-256 hash of the handover snapshot.

## Important Scope & Disclaimers

- **Fictional Sample Data Only:** This repository uses strictly synthetic placeholder records (`PT-111 (Sample)`, `PT-201`–`PT-204`). Do not enter real patient names, medical record numbers, or personally identifiable information (PII).
- **Workflow Aid, Not Medical Advice:** Generated SBAR notes and summaries organize shift logistics only and do not provide clinical diagnosis, triage, or medical advice.
- **Demo Attestation Notice:** The signature pad and SHA-256 digest illustrate snapshot integrity and workflow sign-off in a browser prototype; they are not a substitute for authenticated clinical audit trails or legally binding electronic signatures.

## Project Structure

```text
shiftcare/
├── index.html   # UI layout, ward entry form, SBAR output panel, signature canvas, and log table
├── app.js       # Firebase initialization, App Check setup, hybrid AI calls, session state, and SHA-256 hashing
├── README.md    # Project overview and local setup guide
└── LICENSE      # MIT License