#!/usr/bin/env bash
# 앱의 Swift 원본(ClapperModel·ModalBellSynth)으로 기준 벡터를 뽑아 fixtures/ 에 쓴다.
#   실행: tools/__tests__/GenerateFixtures.sh <main 저장소 경로>
# 원본의 상수나 식을 고치면 다시 실행하고, assets/BellPhysics.js 도 같이 맞춘다.
set -euo pipefail

if [[ $# -ne 1 ]]; then
  echo "usage: $0 <bearbell main repo path>" >&2
  exit 1
fi

IOS_DIR="$1/modules/bearbell-engine/ios"
TEST_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

BUILD_DIR="$(mktemp -d "${TMPDIR:-/tmp}/bearbell-fixtures.XXXXXX")"
trap 'rm -rf "$BUILD_DIR"' EXIT

swiftc -O -parse-as-library -o "$BUILD_DIR/GenerateFixtures" \
  "$IOS_DIR/ShakeSensitivity.swift" \
  "$IOS_DIR/ClapperModel.swift" \
  "$IOS_DIR/ModalBellSynth.swift" \
  "$TEST_DIR/GenerateFixtures.swift"

mkdir -p "$TEST_DIR/fixtures"
"$BUILD_DIR/GenerateFixtures" "$TEST_DIR/fixtures"
