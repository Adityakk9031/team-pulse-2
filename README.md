# TeamPulse — Frontend Intern Assignment

## 🔗 Submission Links
- **GitHub Repository**: [https://github.com/Adityakk9031/team-pulse-2]
- **Live Deployment**: [https://team-pulse-2-five.vercel.app/]

## ✅ Submission Complete

Thank you for reviewing my assignment! I have successfully identified and fixed all core application bugs and delivered a fully functional Search Comments feature built from scratch securely and correctly inside the provided constraints.

### The Approach

I approached this assignment as I would any standard debugging operation in a codebase:
1. **Auditing**: First, I analyzed the symptom of the bugs visually (lagging Modals, stuck timers, duplicate data).
2. **Isolating**: Used chronological rendering lifecycles to isolate issues (e.g., Effect cleanup vs State mutation). 
3. **Building**: Followed constraints entirely to implement the search interface dynamically querying the external JSON endpoint relying entirely on the native DOM tree and local JS execution.

### Architectural Trade-offs

- **Search Client-Side Filter**: I opted for a single burst fetch on modal open instead of polling per-keystroke. While `useDebounce` perfectly manages keystroke intervals, JSONPlaceholder provides a static 500 records. Hitting the network repetitively for data that can easily be mapped and filtered dynamically by native array functions provides significantly less overhead and higher UX speed.
- **Set vs Object state**: Bookmarks and Filters relied partially on mutating objects. I moved logic entirely into immutable updates. The overhead in shallow copying is outweighed massively by guaranteeing consistent React render synchronicity.

### Future Improvements

With more time, I would focus on:
- Adding Error boundaries to catch component-level explosions safely.
- Abstracting API layers significantly better — standardizing fetch/axios singletons.
- Writing component unit tests for `useDebounce`.
- Adding React-testing-library integration tests directly ensuring sorting operations stick appropriately on `ActivityFeed`.

## Included Documents
1. **`BUG_REPORT.md`** — Comprehensive explanations for the root causes of all 12 core bugs patched across the repo.
2. **`FEATURE_NOTES.md`** — Documentation on how exactly the Search Engine works within the constraints provided.

## Build Information
- Time Spent: ~3.5 hours
- Framwork: React 18 / TypeScript
- Bundler: Vite

Enjoy!
