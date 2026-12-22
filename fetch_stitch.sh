#!/bin/bash
PROJECT="4044680601076201931" # Example, I will use the actual project 15547012997407494334
SCREENS=(
  "05cdb4e73b0d40e196bf87ca7e1b7dfc"
  "17b9874ff4f948fda4ae9c2280248f4f"
  "53223fd1d0474b76b78b626b4c6314e8"
  "5adc39082c424359a106ad8d9fac5df1"
  "5f986e79a7144bab98e2041fe0859301"
  "906c239787fc4daa883573b2cedb8401"
  "9118299748be49d4a831e0cf4d5d2282"
  "a2650c40cbed4196a98ceb0096e1fdc9"
  "a407349ad075425381a585f3402d7913"
  "ceda2fffd6254b7382b8511d7373aafb"
  "e1845643e79a4119a7c26169b4bc890a"
  "ec5ed6c814bd44a9a98d2982014e4c6e"
  "ec78259e32ce4b0097e2831ce6e14813"
  "f4ad60ca530c489b8506f37ed4cb8c03"
  "ff3110740d4e4d50811b0300a66e4b4d"
)

mkdir -p stitch_screens
cd stitch_screens

for screen in "${SCREENS[@]}"; do
  # Just try to download the image directly if they are publicly hosted using the screen ID
  echo "Fetching ${screen}..."
  # Example possible stitch URLs if public:
  curl -L -s -o "${screen}.png" "https://stitch-exports.storage.googleapis.com/${screen}.png" || true
done
