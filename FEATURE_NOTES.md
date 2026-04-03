# Feature Notes: Search Comments

This document outlines the technical approach, design decisions, and trade-offs I made while implementing the "Search Comments" feature.

## Requirements Satisfied
- Built entirely from scratch using only React, TypeScript, and standard browser/DOM APIs.
- No external utility libraries (e.g., lodash for debouncing) or UI libraries.
- Retrieves data from `https://jsonplaceholder.typicode.com/comments` seamlessly.
- Responsive, accessible keyboard navigation implemented dynamically.

## Technical Approach

### 1. The `useDebounce` Custom Hook
I built a custom `useDebounce` hook rather than relying strictly on inline timeouts. 
- **Why?**: A reusable hook completely decoupling the debouncing logic from component rendering ensures cleaner readability and safer state updates. 
- **How?**: It works by updating a delayed piece of state within an effect. If the source `value` changes before the delay is reached, the effect's cleanup clears the timeout, ensuring the delayed state is only committed after the user stops typing.

### 2. Full Data In-Memory Model
Instead of hitting the API per keystroke, the implementation hits the JSONPlaceholder endpoint **once** when the overlay is opened.
- **Why?**: The provided assignment mentioned querying "500 comments". Modern browsers can easily filter arrays of 500 lightweight objects in sub-millisecond territory. Server-side searching per keystroke on a public mock API is not only slow but would result in heavy network spam and terrible user experience.
- **Trade-off**: If this were a real application with 1,000,000+ comments, client-side filtering would cause severe memory allocation issues and UI freezing. In a production environment, I would swap this array filtering for Server-Side Pagination & Searching using a query parameter (e.g., `?q=query`), coupled with `useDebounce`.

### 3. Highlighting Engine
The constraints forbade the use of external regex highlighters and banned string-based HTML injection (e.g., `dangerouslySetInnerHTML`).
- **Implementation**: I created a helper function inside the new `CommentItem.tsx` component. It uses `String.prototype.split` combined with a variable regex: `new RegExp(`(${query})`, 'gi')`.
- Splitting by capturing groups guarantees that the matched text isn't lost. 
- By looping over the string parts, we check if a shard matches the `query`. If it matches, we wrap it in a `<mark>` DOM element; if not, we render it as text.

### 4. Accessibility and Keyboard Support
Providing an immediate, mouse-free user experience is critical for search interfaces.
- Implemented `onKeyDown` within the overlay context.
- Navigates through using internal `activeIndex` state bound to Arrow Up and Arrow Down keys, cleanly looping across bounds `(prev + 1) % length`. 
- Handles the `Escape` key to instantly dismiss the modal and reset states.
- Utilizes the `scrollIntoView` API attached via `useRef` array maps so the user always sees the highlighted option when scrolling down a large filtered list.

## Improvements with More Time
- Focus trapping inside the modal so screen readers don't navigate out.
- Virtualization (via Intersection Observer) for extreme list sizes if we strictly needed to continue using client-side rendering.
