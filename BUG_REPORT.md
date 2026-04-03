# TeamPulse Bug Report

This document details the bugs discovered and fixed in the TeamPulse application.

## Bug 1 — Search Input Event Listener Memory Leak

- **Exact error / console output:** no console error
- **Steps to reproduce:**
  1. Open the app at localhost:5173
  2. Navigate between Dashboard and Activity Feed multiple times.
  3. Press `Cmd + K` (or `Ctrl + K`).
- **Viewport / device tested:** 1440x900 desktop Chrome
- **Symptom — what you saw:** The "Search Comments" modal either appeared laggy or the application slowed down. Each page transition implicitly adds a new event listener.
- **Root cause — the why:** The `useEffect` in `App.tsx` that sets up the `keydown` event listener for the `Cmd+K` shortcut lacked a cleanup function (`return () => ...`). Since the effect re-ran on `currentPage` changes, new listeners were continuously stacked on the document.
- **Fix and why it works:** Added `return () => document.removeEventListener('keydown', handleKey);` to the `useEffect`. This ensures old listeners are removed before new ones are added or upon unmount, preventing the memory leak.
- **Connected to another bug?** no

---

## Bug 2 — Filter State Mutation Blocking Re-renders

- **Exact error / console output:** no console error
- **Steps to reproduce:**
  1. Open the app at localhost:5173
  2. Click on any filter radio button (e.g., "Active" under Status) or change the Role dropdown in the sidebar.
  3. Observe filtering not working reliably or state updates hanging.
- **Viewport / device tested:** 1440x900 desktop Chrome
- **Symptom — what you saw:** Selecting a filter option didn't immediately update the view, or you needed to interact with something else to see the change.
- **Root cause — the why:** In `FilterContext.tsx`, `updateFilter` directly mutated the `filters` state object (`(filters as ...)[key] = value`) and passed the exact same object reference to `setFilters`. React uses referential equality (`Object.is`) to check if state changed. Since the reference didn't change, React skipped rendering.
- **Fix and why it works:** Used functional state updates and object spread syntax `setFilters(prev => ({ ...prev, [key]: value }))`. This creates a brand new object reference, signaling to React that an update possesses changes requiring a re-render.
- **Connected to another bug?** yes — This mutation interacts with Bug 5 where `MemberGrid.tsx` uses a bad dependency array for its `useEffect`, further complicating how data gets (or doesn't get) refreshed.

---

## Bug 3 — Dashboard Resize Event Listener Memory Leak

- **Exact error / console output:** no console error
- **Steps to reproduce:**
  1. Open the app at localhost:5173
  2. Navigate back and forth between Dashboard and Activity Feed.
  3. Resize the window.
- **Viewport / device tested:** Resizable Chrome window
- **Symptom — what you saw:** The console gets flooded with redundant "resize handler fired" messages matching the number of times you visited the dashboard.
- **Root cause — the why:** The `resize` event listener in `Dashboard.tsx`'s `useEffect` was not returning a cleanup function, meaning the listener was kept alive even after the Dashboard component completely unmounted, causing memory leaks and unnecessary state-update attempts on an unmounted component.
- **Fix and why it works:** Named the handler function `handleResize`, passed it to `addEventListener`, and returned a cleanup function using `removeEventListener` with that identical handler reference.
- **Connected to another bug?** Conceptually similar to Bug 1 as they are both missing effect cleanups.

---

## Bug 4 — StandupTimer Stale Closure (Timer Freezes)

- **Exact error / console output:** no console error
- **Steps to reproduce:**
  1. Open the app at localhost:5173
  2. Look at the countdown timer on the Dashboard.
- **Viewport / device tested:** 1440x900 desktop Chrome
- **Symptom — what you saw:** The timer decremented once and then froze forever.
- **Root cause — the why:** The `setInterval` callback in `StandupTimer.tsx` closed over the initial value of `timeLeft`. Every 1 second, it re-evaluated `setTimeLeft(timeLeft - 1)` using that *same initial value*, forever updating state to the exact same off-by-one number.
- **Fix and why it works:** Changed the `setTimeLeft` call inside the interval to use the updater function form `setTimeLeft(prev => prev - 1)`. This tells React to use the *most recent* state value rather than the one closed over on initial render. Added `clearInterval` cleanup to prevent stacking intervals if re-rendered. Also handled edge cases by resetting if `prev <= 1`.
- **Connected to another bug?** no

---

## Bug 5 — MemberGrid Effect Dependency Re-fetching (Infinite Loop Risk)

- **Exact error / console output:** no console error
- **Steps to reproduce:**
  1. Open the app at localhost:5173
  2. Open network tab and observe fetches.
- **Viewport / device tested:** 1440x900 desktop Chrome
- **Symptom — what you saw:** Unnecessary re-fetches or potential infinite loops triggered by `MemberGrid`.
- **Root cause — the why:** The `useEffect` in `MemberGrid` specified an object literal `[{ status: filters.status, role: filters.role }]` in its dependency array. Every single render creates a new object instance in memory. Thus, React sees the object reference as "changed" every time, triggering the effect continuously.
- **Fix and why it works:** Changed the dependency array to depend on the `filters` context object directly `[filters]`. Since `FilterContext` was fixed in Bug 2 to issue new references *only* when values actually change, this triggers fetches safely and correctly.
- **Connected to another bug?** yes — Bug 2 masked some of the severity here.

---

## Bug 6 — MemberGrid Bookmark Count Ignoring Filters

- **Exact error / console output:** no console error
- **Steps to reproduce:**
  1. Open the app at localhost:5173
  2. Bookmark multiple members.
  3. Change the role/status filter such that some bookmarked members disappear from the list.
- **Viewport / device tested:** 1440x900 desktop Chrome
- **Symptom — what you saw:** The header text "Bookmarked: X" displayed the total number of bookmarked users, even if they were hidden by active filters.
- **Root cause — the why:** The UI rendered `bookmarks.size`, which evaluates the size of a raw Set holding historical bookmark data. It did not calculate based on the currently rendered `displayMembers`.
- **Fix and why it works:** Updated the count to render `displayMembers.filter(m => m.bookmarked).length`. This dynamically recalculates the exact count based *only* on users matching current filters.
- **Connected to another bug?** no

---

## Bug 7 — MemberModal Tag Array Direct Mutation

- **Exact error / console output:** no console error
- **Steps to reproduce:**
  1. Open the app at localhost:5173
  2. Click a member card to open the modal.
  3. Add a tag.
- **Viewport / device tested:** 1440x900 desktop Chrome
- **Symptom — what you saw:** The newly added tag doesn't appear in the modal reliably, or occasionally appears on other copied instances if sharing root objects.
- **Root cause — the why:** In `MemberModal.tsx`, `const updated = { ...selectedMember }; updated.tags.push(...)`. `selectedMember.tags` is an array (a reference type). Shallow copying the parent creates a new parent object, but the `tags` array reference remains identical. `push` mutates the original reference, bypassing React state tracking.
- **Fix and why it works:** Used array spreading to create a new array instance: `tags: [...selectedMember.tags, newTag.trim()]`. Building a whole new object structure maintains immutability and guarantees React re-renders with the additions.
- **Connected to another bug?** no

---

## Bug 8 — Toast Container ID Reset Overwrite

- **Exact error / console output:** no console error
- **Steps to reproduce:**
  1. Go to the Activity Feed page.
  2. Perform "Batch Assign Role" very rapidly multiple times.
- **Viewport / device tested:** 1440x900 desktop Chrome
- **Symptom — what you saw:** The toasts replace each other or act glitchy as they fade out early.
- **Root cause — the why:** In `ToastContainer.tsx`, `let nextId = 0` was inside the component rendering flow. Every re-render (like when adding a new toast) reset this variable to `0`, causing duplicate keys and IDs leading to unstable DOM rendering and incorrect `filter` deletions in the timer.
- **Fix and why it works:** Replaced the local variable with a `useRef(0)`. A ref's value (`.current`) is persisted across renders, ensuring ID incrementing is globally unique to the lifecycle of the Toast provider.
- **Connected to another bug?** yes — Related to Bug 10, as fixing the batch actions triggered multiple rapid toasts uncovering this ID conflict.

---

## Bug 9 — Activity Feed State Duplication & Incorrect Key

- **Exact error / console output:** no console error
- **Steps to reproduce:**
  1. Navigate to Activity Feed.
  2. Add some notes to an entry.
  3. Sort by "Oldest First".
- **Viewport / device tested:** 1440x900 desktop Chrome
- **Symptom — what you saw:** 
  1. Data kept duplicating uncontrollably with strict mode firing the fetch effect twice.
  2. When sorting or filtering, input fields (notes) stayed firmly attached to the *index* they were mapped at, jumping to inappropriate members.
- **Root cause — the why:** 
    1. Using `setActivities(prev => [...prev, ...data])` in an unmounted/strict mode `useEffect` appended duplicate mock fetch results.
    2. Using `key={index}` in the `.map` forced React to associate the uncontrolled `<input defaultValue={note}>` state strictly with the DOM position instead of the actual data item.
- **Fix and why it works:** 
    1. Changed to `setActivities(data)` to directly set fetched data.
    2. Changed `key={activity.id}` to lock the React node to the data ID. 
    3. Converted the note to a fully controlled input using `value={activity.note}` and an `onChange` handler reflecting state changes back into the `activities` array.
- **Connected to another bug?** no

---

## Bug 10 — Batch Operation Unhandled Async `forEach`

- **Exact error / console output:** "Success" toast appears immediately, regardless of failures.
- **Steps to reproduce:**
  1. Open Activity feed, select 2+ members.
  2. Click "Batch Assign Role".
  3. Notice how fast it claims success.
- **Viewport / device tested:** 1440x900 desktop Chrome
- **Symptom — what you saw:** The success UI toast appeared instantly before the backend requests realistically resolved. If requests randomly failed, the app did not cleanly process them together.
- **Root cause — the why:** `memberIds.forEach(async ...)` runs concurrently but `forEach` does not return Promises. The script immediately fell through to `setTimeout(onSuccess, 0);` without waiting.
- **Fix and why it works:** Switched to `Promise.allSettled(memberIds.map(...))`. `map` creates an array of pending promises, and `allSettled` guarantees execution pauses until every request fully resolves (success or fail). After completion, we check results and alert if any failed.
- **Connected to another bug?** no

---

## Bug 11 — The `var` Scoping Closure Loop

- **Exact error / console output:** Notification clicks always select `id: -1` or undefined data.
- **Steps to reproduce:**
  1. Open notification drop-down (bell icon).
  2. Click any notification.
- **Viewport / device tested:** 1440x900 desktop Chrome
- **Symptom — what you saw:** The UI would either select "Notification #-1" or exhibit undefined behavior instead of selecting the clicked notification ID.
- **Root cause — the why:** In `helpers.ts`, `for (var i = 0; ...)` uses function-scoped `var`. The push functions captured the *reference* to `i`, not the *value* at that loop iteration. By the time the user clicks, the loop was long finished, making `i` equal to `notifications.length`, resulting in out-of-bounds access.
- **Fix and why it works:** Changed `var` to `let`. `let` is block-scoped, so each loop iteration creates a fresh binding for `i` that the pushed function reliably captures separately.
- **Connected to another bug?** no

---

## Bug 12 — Header Search SetState During Render & Debounce Race Condition

- **Exact error / console output:** `Warning: Cannot update a component (`Header`) while rendering a different component.` And old search results overwriting new ones.
- **Steps to reproduce:**
  1. Look at console on load.
  2. Type "a" wait half a second, swiftly type "lex" and backspace to "a".
- **Viewport / device tested:** 1440x900 desktop Chrome
- **Symptom — what you saw:** React strict mode threw errors for synchronous sets. Network race conditions meant results for obsolete inputs appeared *after* current input results.
- **Root cause — the why:** 
  1. `setGreeting()` was being called in the primary render body, causing cascading unmounted render loops. 
  2. Search timeout lacked a cleanup `clearTimeout` closure and an `isCancelled` flag.
- **Fix and why it works:** 
  1. Replaced `setGreeting` state logic entirely with a simple computational variable `const greeting = computeGreeting()`. 
  2. Added an `isCancelled` boolean inside the `useEffect`, and a cleanup function returning `clearTimeout(timeoutId); isCancelled = true;`. If the user types a new key before resolving, the old promise ignores its `setSearchResults()`.
- **Connected to another bug?** no

---

## Bug 13 — Member Modal Mobile Overflow

- **Exact error / console output:** no console error
- **Steps to reproduce:**
  1. Open Chrome DevTools and toggle Device Toolbar.
  2. Set viewport to a narrow mobile device (e.g., iPhone SE - 375px or 360px).
  3. Click a member card to open the Modal.
- **Viewport / device tested:** 360px narrow mobile view
- **Symptom — what you saw:** The modal burst out of the right side of the screen, forcing a horizontal scrollbar on the page body.
- **Root cause — the why:** Within `MemberModal.css`, `.member-modal__content` had a hardcoded `width: 600px;` applied without any `max-width` constraint, causing basic overflow.
- **Fix and why it works:** Changed the CSS to `width: 100%;` and `max-width: 600px;`. This ensures that on large screens it continues to behave like a standard 600px card, while on narrow phones it flexibly shrinks down to match their 360px width, stopping any horizontal scrolling.
- **Connected to another bug?** no
