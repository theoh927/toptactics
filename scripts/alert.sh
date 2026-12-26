#!/bin/bash
# Tells Theo something needs a look: one GitHub issue, which GitHub emails to him. If it is already open, adds a comment instead of a second issue.
# usage: alert.sh "title" "text"
set -e; T="$1"; B="@theoh927 $2"
N=$(gh issue list --state open --limit 50 --json number,title | python3 -c "import json,sys; print(next((i['number'] for i in json.load(sys.stdin) if i['title']==sys.argv[1]),''))" "$T")
if [ -n "$N" ]; then L=$(gh issue view "$N" --json body,comments -q '([.body]+[.comments[].body])|last'); [ "$L" = "$B" ] || gh issue comment "$N" --body "$B"
else gh issue create --title "$T" --body "$B" --assignee theoh927 || gh issue create --title "$T" --body "$B"; fi
