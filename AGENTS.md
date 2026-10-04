<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture
- AI calls go through Groq from server functions only (`src/lib/edumate.functions.ts` → `groq.server.ts`); models are set by GROQ_TEXT_MODEL / GROQ_VISION_MODEL env so they can change without code edits.
- Quiz answers travel to the browser only inside an encrypted token (`quiz.server.ts`), so scores are always calculated on the server.
- XP, totals and badges are recalculated on the server from the student's own rows (`gamification.server.ts`), never trusted from the browser.
- Uploaded images are shrunk in the browser and sent straight to the AI; they are not stored, to keep data use low.
