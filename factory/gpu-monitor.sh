#!/bin/sh
# Live GPU/CPU monitor for factory runs (second terminal; Ctrl+C to stop).
# Shows: ollama model offload split (PROCESSOR %CPU/%GPU) + iGPU busy % from sysfs.
while true; do
  clear
  date
  echo "--- ollama ps (PROCESSOR = %CPU/%GPU offload split) ---"
  ollama ps 2>&1
  echo "--- iGPU busy % (sysfs) ---"
  cat /sys/class/drm/card*/device/gpu_busy_percent 2>/dev/null || echo "gpu_busy_percent not readable"
  echo "--- llama-server CPU (top) ---"
  top -b -n1 2>/dev/null | grep -E "llama-server|%Cpu" | head -3
  sleep 2
done
