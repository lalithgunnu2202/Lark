## 4. Code Style

### General

-   Write clear, readable, maintainable code.
-   Prefer simple solutions over clever or overly abstract designs.
-   Follow the conventions already established in the repository.
-   Use descriptive names for variables, functions, components, types,
    and database fields.
-   Keep functions and components focused on one responsibility.
-   Avoid duplicated logic; extract shared code only when reuse is real
    and useful.
-   Keep business logic separate from presentation.
-   Avoid premature abstraction and speculative extensibility.
-   Add comments to explain non-obvious reasoning, constraints, or
    trade-offs---not to narrate obvious code.

### Type safety and validation

-   Use the strongest type checking supported by the selected stack.
-   Avoid `any`, unsafe casts, and unvalidated external data where
    practical.
-   Validate all user-controlled input at trusted server/API boundaries.
-   Keep validation rules consistent between create and update
    operations.
-   Return useful, structured errors; do not expose secrets or internal
    stack traces to users.

### UI and components

-   Build reusable components around repeated patterns, not every
    individual element.
-   Keep page-level composition separate from reusable UI primitives.
-   Ensure forms have labels, validation feedback, disabled/submitting
    states, and success/error feedback.
-   Include loading, empty, error, and not-found states where relevant.
-   Make interactive elements keyboard accessible and provide visible
    focus states.
-   Use semantic HTML and appropriate accessibility attributes.
-   Test layouts at mobile, tablet, and desktop widths.
-   Respect reduced-motion preferences when adding animation.
-   Keep theme colors, typography, spacing, and other design tokens
    centralized.

### Content and Markdown

-   Use Markdown as the initial article content format unless an
    approved implementation decision changes this.
-   Provide a readable editing experience and preview before publishing.
-   Support headings, lists, links, images, tables, inline code, and
    fenced code blocks as appropriate.
-   Ensure code blocks are readable and handle long lines.
-   Sanitize or safely render untrusted Markdown/HTML.
-   Preserve article formatting between preview and published rendering.

### Git and documentation

-   Make focused commits with meaningful messages.
-   Do not commit secrets, local environment files, build artifacts, or
    generated dependencies.
-   Update relevant documentation when architecture, setup, environment
    variables, or workflows change.
-   Do not claim a test passed unless it was actually run and its result
    inspected.
