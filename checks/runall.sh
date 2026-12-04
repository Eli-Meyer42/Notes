#!/bin/bash
# Every real check file. The *shot.js files are screenshot helpers, not tests.
cd /home/claude/checks
SITE=${SITE:-/home/claude/notes/index.html}
FILES=$(ls *.js | grep -vE "^(harness|runall|dbg[0-9]*|review|tpl|shots|.*shot)\.js$")
tot=0; bad=0
for f in $FILES; do
  n=${f%.js}
  if [ "$n" = "static" ]; then (timeout 500 node static.js "$SITE" > /tmp/all-$n.out 2>&1)
  else (timeout 500 node $f > /tmp/all-$n.out 2>&1); fi
  if [ "$n" = "static" ]; then
    p=$(grep -c "^ok" /tmp/all-$n.out); fl=$(grep -c "^FAIL" /tmp/all-$n.out)
    line="$p passed, $fl failed"
  else
    line=$(grep -E "^[0-9]+ passed" /tmp/all-$n.out | tail -1)
    p=$(echo "$line" | sed -E 's/^([0-9]+) passed.*/\1/'); fl=$(echo "$line" | sed -E 's/.*, ([0-9]+) failed.*/\1/')
  fi
  if [ -z "$line" ]; then echo "BROKE  $n"; bad=$((bad+1));
  else tot=$((tot+p)); [ "$fl" != "0" ] && { echo "FAILS  $n ($fl)"; bad=$((bad+1)); grep "^  FAIL\|^FAIL" /tmp/all-$n.out | head -3 | cut -c1-150; }; fi
done
echo "TOTAL $tot checks, $bad files with trouble"
