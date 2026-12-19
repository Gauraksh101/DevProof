# DevProof

Run `node server.cjs` with Node 22 or newer. Visit http://127.0.0.1:4173. Run `node --test` to test.

Try the fictional sample or enter your own notes. Export creates a Markdown report and image folder inside a ZIP. Review the contents before sharing. The report is a snapshot, not an importable backup. Only one personal draft is saved in IndexedDB per browser origin. The optional public GitHub check fetches repository metadata only.

## Dashboard checks

Stage progress counts nonblank notes. The journal counter requires a capability, model, effort and rationale on the same stage. Link checks only validate format. Activity shows the latest edit per stage, not historical edits. Use the stage review before exporting.

## Local verification

Seven Node tests passed. An isolated Chrome session opened a blank project, switched to the fictional sample, followed the suggestion to Document and returned to zero personal notes. The public-repository CI workflow runs syntax and unit checks on pushes and pull requests. Its hosted run is pending publication.

## Quick start

1. Write a note about the problem under Understand. Try sample project opens a separate temporary example.
2. Optionally attach screenshots and expand How did you use Codex? to record your settings. Use Next or choose a stage directly.
3. Open Project name & links to add submission details. Choose Review & export to check the notes, then Download ZIP.

## Public repository check

Open Project name & GitHub links. Paste a public GitHub repository URL and choose Check public repo. In the sample, Use example link fills a public example. The check queries GitHub for metadata, up to five recent commits and the file tree. It sends no notes, screenshots or credentials. A snapshot stays in the report until removed or the URL changes. Detected filenames do not establish passing tests. Unknown means the file list was incomplete or unavailable.
