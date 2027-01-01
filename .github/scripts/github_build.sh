#!/bin/bash -eux

# Simple partitioned (2 of 3) build script for building Ungoogled-Chromium macOS binaries on GitHub Actions
# Resuming build script for macOS

_target_cpu="${1:-x86_64}"

_root_dir="$(dirname "$(greadlink -f "$0")")"
_src_dir="$_root_dir/build/src"
if [[ -f "$_root_dir/epoch_job_start.txt" ]]; then
  epoch_job_start=$(cat "$_root_dir/epoch_job_start.txt")
  # GitHub's hard time limit is 6 h per job, we want to spare 1 h for steps before and after the build,
  # To get the remaining time for building we subtract 360*60s - 60*60s - (epoch_now - epoch_job_start)
  _remaining_time=$(( 360*60 - 60*60 - $(date +%s) + epoch_job_start ))
fi

# a finished tree may be built on: then this is not finished yet
rm -f "$_root_dir/build_finished_$_target_cpu.log"

cd "$_src_dir"

echo $(date +%s) | tee -a "$_root_dir/build_times_$_target_cpu.log"
echo "status=running" >> $GITHUB_OUTPUT

set +e

# As many compiles at once as there are cores: ninja's own choice (two more) swaps on the free 7 GB machines, minutes at a time
_jobs="$(sysctl -n hw.ncpu)"
( set +x; while sleep 600 >/dev/null 2>&1; do echo "memory: $(sysctl -n vm.swapusage)"; done ) &
trap "kill $!" EXIT # it would keep the log's pipe, and so the step, open

# A tree saved by an earlier run may lack our latest patches; then what our patches touch first, not stopping at the first error
python3 "$_root_dir/ungoogled-chromium/utils/refit.py" fix "$_src_dir" || exit 1
_ours="$(python3 "$_root_dir/ungoogled-chromium/utils/refit.py" targets "$_src_dir" "$(command -v ninja)")" || exit 1
_check_start=$(date +%s)
# shellcheck disable=SC2086
timeout -k 7m -s SIGTERM ${_remaining_time:-19680}s ninja -C out/Default -j "$_jobs" -k 0 $_ours
_error_code="${?}"
if [[ "$_error_code" -eq 124 ]]; then
    exit 0
fi
if [[ "$_error_code" -ne 0 ]]; then
    exit "$_error_code"
fi
_remaining_time=$(( ${_remaining_time:-19680} - $(date +%s) + _check_start ))

timeout -k 7m -s SIGTERM ${_remaining_time}s ninja -C out/Default -j "$_jobs" chrome # 328 m as default $_remaining_time

_error_code="${?}"
if [[ "$_error_code" -eq 124 ]]; then
    exit 0
fi

if [[ "$_error_code" -ne 0 ]]; then
    exit "$_error_code"
fi

set -e

echo $(date +%s) | tee "$_root_dir/build_finished_$_target_cpu.log"
echo "status=finished" >> $GITHUB_OUTPUT
