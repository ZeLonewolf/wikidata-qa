# Agent instructions

## Attribution

This repository does not allow AI attribution anywhere in its history or on GitHub. This covers commit messages, pull request titles, pull request descriptions, pull request comments, review comments, and issue comments.

Forbidden content includes, but is not limited to:

- `Co-authored-by` trailers naming an AI tool, model, or agent (for example `Co-authored-by: Grok Build <cursoragent@cursor.com>` or `Co-Authored-By: Claude <noreply@anthropic.com>`).
- Footers or lines such as "Made with Grok Build", "Generated with Claude Code", "Created by Cursor", or links to an AI tool's website.
- Emoji or badges signalling AI authorship (for example a leading 🤖).

Some agent tooling appends this content automatically, even when you never wrote it. You are responsible for removing it before the work reaches GitHub.

### Commits

- Before every push, run `git log --format=%B <base>..HEAD` and inspect every commit message.
- If any message contains AI attribution, rewrite those commits so the message no longer contains it, then verify again before pushing.

### Pull requests and comments

- After creating or editing a pull request, run `gh pr view <number> --json title,body` and inspect the title and description.
- If any attribution was appended, remove it with `gh api -X PATCH repos/<owner>/<repo>/pulls/<number> -f body="..."`, then run `gh pr view` again to confirm it is gone.
- Apply the same check to any comment you post.
