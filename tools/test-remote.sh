#!/bin/bash
# Runs the tests on um690 from an exact copy of this checkout, for when this box is too busy:
#   bash tools/test-remote.sh
set -e
rsync -a --delete --exclude .git ./ um690:work/vp-live/swallower-ci/
ssh um690 'cd ~/work/vp-live/swallower-ci && node --test test/*.test.mjs 2>&1 | tail -12; exit ${PIPESTATUS[0]}'
