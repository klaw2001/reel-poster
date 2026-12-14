# AI Explainer Reels — Style Spec

Copied from the Google Drive folder "AI Explainer Reels - Style Reference" (style-spec.md). The Drive copy is the source of truth; refresh this file if it changes.

Reference: `reference-video.mp4` in that folder (100 sec), and `keyframes-1/2/3.jpg` (one frame every 3 sec).

## Format
- 9:16, 1080x1920, 30 fps, 60–100 sec
- Hinglish voiceover, one steady conversational tone, short sentences
- One scene card per sentence, about 2–3 sec each; a new visual beat at least every 3 sec
- Scene cuts and caption changes land on the voiceover's word timestamps

## Layout (every frame)
- Top third: bold all-caps title, 1–3 words (e.g. "EK-EK TOKEN", "OPTION PE TICK")
- Middle: one illustrated card or object showing the idea (form, chat bubble, phone, JSON box, stat card, character)
- Below the card: small dark rounded caption chip with the exact spoken line in white
- Bottom half: background only (a soft perspective grid floor), kept clear for the Instagram UI

## Look
- Flat vector illustration, soft shadows, rounded cards, cream card fill (about #EDDFD4 / #FFF5EA)
- Background: vertical gradient with a faint perspective grid and drifting light streaks
- Background colour shifts by act:
  - Act 1 (the problem / old way): purple to pink, about #654D71 to #A95579
  - Act 2 (the new thing): teal, about #2E7273
  - Act 3 (recap / payoff): light aqua, about #61C5D5, with a sunburst transition into it
- Accent colours: purple for one concept, green for the other, red dot for "incoming" items
- Characters: 2–3 recurring flat cartoon people (desk + window scene), reused across videos

## Storytelling
- Open: name the new thing and ask "Ye naya kya hai?"
- One concrete everyday example carried through the whole video (reference: a food-app refund complaint, "Order FD-452, Refund ₹420")
- One analogy carried through the whole video (reference: LLM = essay-writing student, Jev = MCQ student, CDM = pre-made form boxes)
- Show the same example going through each approach so the difference is visible
- Honest numbers: "company claims 200x" shown next to "independent test: about 2.5x"; label claims as claims
- Recap card: one line per concept ("LLM likhta hai / Jev tick lagaata hai / CDM form bharta hai")
- End on a question that makes the viewer decide ("Label ya JSON?") and a follow CTA; never end abruptly

## Reusable scene components
Title card, chat/complaint bubble, phone mockup, checkbox question (MCQ), form with fields filling in, JSON box with highlighted spans, labelled output card (label / probability / reason), bar comparison, big stat card (claim vs test), 3-line summary card, specialist character cards, recap list, sunburst transition
