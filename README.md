# DevProof

Run `node server.cjs` with Node 22 or newer. Visit http://127.0.0.1:4173. Run `node --test` to test.

Try the fictional sample or enter your own notes. Export creates a Markdown report and image folder inside a ZIP. Review the contents before sharing. The report is a snapshot, not an importable backup. Only one personal draft is saved in IndexedDB per browser origin. The optional public GitHub check fetches repository metadata only.

## Dashboard checks

Stage progress counts nonblank notes. The journal counter requires a capability, model, effort and rationale on the same stage. Link checks only validate format. Activity shows the latest edit per stage, not historical edits. Use the stage review before exporting.

## Local verification

Seven Node tests passed. An isolated Chrome session opened a blank project, switched to the fictional sample, followed the suggestion to Document and returned to zero personal notes. The public-repository CI workflow runs syntax and unit checks on pushes and pull requests. Its hosted run is pending publication.
