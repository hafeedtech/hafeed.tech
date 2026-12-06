#!/bin/sh
# Rejects a commit in which an LLM or an AI coding tool names itself: as the
# author or committer, in a trailer, in a "generated with ..." line, by its
# address or its link. A model named as the subject of the change is fine
# ("docs: compare Claude and GPT pricing").
# Usage: no-llm.sh <commit message file>
# The author and committer checked are those of the commit being made, or the
# lines of $COMMIT_IDENTITY when it is set (see pre-push/check-commits.sh).

# Drop what git drops: everything below the `git commit -v` scissors line,
# then comment lines.
message=$(sed -e '/^# -\{24\} >8 -\{24\}$/,$d' -e '/^#/d' "$1")

sp='[[:space:]]+'
start='(^|[^[:alnum:]])'
edge='([^[:alnum:]]|$)'
tool='claude|anthropic|chatgpt|openai|codex|copilot|gemini|gpt-?[0-9]|aider|devin|windsurf|codeium|cline|mistral|llama|grok|deepseek|qwen'
agent="claude|chatgpt|(github${sp})?copilot|codex|cursor${sp}(agent|ai)|gemini${sp}cli|aider"

# "Generated with Claude Code", "written by an AI assistant".
wrote="${start}(generated|written|authored|created|drafted|produced|coded|implemented|assisted|made|built)${sp}((entirely|partly|mostly|largely)${sp})?(with|by|using|via)${sp}((the${sp})?(help|assistance)${sp}(of|from)${sp})?\\[?(an?${sp})?((${tool})|(ai|llm)${edge})"
# "AI-generated", "LLM assisted".
labelled="${start}(ai|llm)[- ](generated|assisted|written|authored|coded)"
# "fix the build (via Claude Code)", "with Copilot".
credited="${start}(with|by|via|using|from|thanks${sp}to)${sp}\\[?(${agent})${edge}"
# "Assisted-by: Claude", "AI-assisted: yes".
trailer="^[[:space:]]*([a-z-]+-by[[:space:]]*:.*((${tool})|${start}(ai|llm|bot)${edge})|(ai|llm)-[a-z-]+[[:space:]]*:)"
# Their addresses and links, and the robot they sign with.
address='🤖|@anthropic\.com|@openai\.com|claude\.ai|claude\.com/(claude-)?code|chatgpt\.com|chat\.openai\.com|cursoragent|@cursor\.(com|sh)|\[bot\]'
# "As an AI, I ..."
voice="${start}(as${sp}an${sp}ai${edge}|as${sp}a${sp}(large${sp})?language${sp}model|i(${sp}am|'m)${sp}(claude|chatgpt|an${sp}ai))"

status=0

if found=$(printf '%s\n' "$message" |
  grep -iE -e "$wrote" -e "$labelled" -e "$credited" -e "$trailer" -e "$address" -e "$voice"); then
  echo 'error: commit message must not mention the LLM or AI tool that helped write it:' >&2
  printf '%s\n' "$found" | sed 's/^/  /' >&2
  status=1
fi

# One "Name <email>" per line. A person called Claude or Devin passes; the
# names and addresses the tools commit under do not.
identity=${COMMIT_IDENTITY-$(
  git var GIT_AUTHOR_IDENT
  git var GIT_COMMITTER_IDENT
)}
identity=$(printf '%s\n' "$identity" | sed 's/>.*$/>/')

model='code|opus|sonnet|haiku|fable|mythos|ai|bot|agent|assistant|cli|pro|flash'
name="^[[:space:]]*(claude|gemini|devin|cursor)(${sp}(${model})${edge}.*)?[[:space:]]*<"
name="${name}|^[[:space:]]*(chatgpt|codex|copilot|aider|openai|anthropic|github${sp}copilot|windsurf|codeium)${edge}.*<"
name="${name}|^[[:space:]]*(an?${sp})?(ai|llm|bot|agent|assistant)${edge}.*<"
name="${name}|${start}(ai|bot|agent|assistant)[[:space:]]*<|\\((aider|claude|codex|copilot|cursor|gemini|ai)\\)|\\[bot\\]"
mail='@([^>]*\.)?(anthropic|openai|cursor|codeium|claude)\.[a-z]+>|<[^>@]*(copilot|codex|chatgpt|claude-code|cursoragent|devin-ai)[^>@]*@'

found=$(printf '%s\n' "$identity" | grep -iE -e "$name" -e "$mail" | sort -u)
if [ -n "$found" ]; then
  echo 'error: the author and the committer of a commit must be a person, not an LLM or AI tool:' >&2
  printf '%s\n' "$found" | sed 's/^/  /' >&2
  status=1
fi

exit $status
