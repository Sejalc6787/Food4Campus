#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="$ROOT_DIR/restaulab_mobile"
PUBSPEC_FILE="$APP_DIR/pubspec.yaml"
ANDROID_DIR="$APP_DIR/android"
KEYS_DIR="$ROOT_DIR/important/keys"
RELEASES_DIR="$ROOT_DIR/important/releases"
KEY_PROPERTIES_FILE="$KEYS_DIR/key.properties"

BUILD_AAB=true
BUILD_APK=false
BUMP_VERSION_NAME=true
RUN_CLEAN=false
CLEAN_RELEASES=false

usage() {
  cat <<'EOF'
Usage: ./build.sh [options]

Options:
  --apk            Also build release APK
  --code-only      Increment only versionCode, keep versionName unchanged
  --clean          Run flutter clean before building
  --clean-releases Remove previously exported files from important/releases
  --help           Show this help message
EOF
}

fail() {
  echo "Error: $*" >&2
  exit 1
}

require_command() {
  command -v "$1" >/dev/null 2>&1 || fail "Required command not found: $1"
}

get_property() {
  local key="$1"
  local file="$2"
  grep -E "^${key}=" "$file" | tail -n 1 | cut -d'=' -f2-
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --apk)
      BUILD_APK=true
      ;;
    --code-only)
      BUMP_VERSION_NAME=false
      ;;
    --clean)
      RUN_CLEAN=true
      ;;
    --clean-releases)
      CLEAN_RELEASES=true
      ;;
    --help|-h)
      usage
      exit 0
      ;;
    *)
      fail "Unknown option: $1"
      ;;
  esac
  shift
done

require_command flutter
require_command perl
require_command date

[[ -f "$PUBSPEC_FILE" ]] || fail "pubspec.yaml not found at $PUBSPEC_FILE"

mkdir -p "$KEYS_DIR" "$RELEASES_DIR"

if [[ "$CLEAN_RELEASES" == true ]]; then
  find "$RELEASES_DIR" -maxdepth 1 -type f ! -name '.gitkeep' -delete
fi

[[ -f "$KEY_PROPERTIES_FILE" ]] || fail "Missing $KEY_PROPERTIES_FILE. Copy important/keys/key.properties.example and fill in your signing values."

store_file_value="$(get_property "storeFile" "$KEY_PROPERTIES_FILE")"
store_password_value="$(get_property "storePassword" "$KEY_PROPERTIES_FILE")"
key_alias_value="$(get_property "keyAlias" "$KEY_PROPERTIES_FILE")"
key_password_value="$(get_property "keyPassword" "$KEY_PROPERTIES_FILE")"

[[ -n "$store_file_value" ]] || fail "storeFile is missing in $KEY_PROPERTIES_FILE"
[[ -n "$store_password_value" ]] || fail "storePassword is missing in $KEY_PROPERTIES_FILE"
[[ -n "$key_alias_value" ]] || fail "keyAlias is missing in $KEY_PROPERTIES_FILE"
[[ -n "$key_password_value" ]] || fail "keyPassword is missing in $KEY_PROPERTIES_FILE"

if [[ "$store_file_value" = /* ]]; then
  resolved_store_file="$store_file_value"
else
  resolved_store_file="$ANDROID_DIR/$store_file_value"
fi

[[ -f "$resolved_store_file" ]] || fail "Keystore file not found at $resolved_store_file"

version_line="$(grep -E '^version:[[:space:]]+[0-9]+\.[0-9]+\.[0-9]+\+[0-9]+$' "$PUBSPEC_FILE" | head -n 1 || true)"
[[ -n "$version_line" ]] || fail "Could not find a valid version line in $PUBSPEC_FILE"

current_version="${version_line#version: }"
version_name="${current_version%%+*}"
version_code="${current_version##*+}"

IFS='.' read -r major minor patch <<<"$version_name"
[[ -n "${major:-}" && -n "${minor:-}" && -n "${patch:-}" ]] || fail "Invalid versionName format: $version_name"
[[ "$version_code" =~ ^[0-9]+$ ]] || fail "Invalid versionCode format: $version_code"

new_version_code=$((version_code + 1))
if [[ "$BUMP_VERSION_NAME" == true ]]; then
  patch=$((patch + 1))
fi

new_version_name="${major}.${minor}.${patch}"
new_version="${new_version_name}+${new_version_code}"

OLD_VERSION="$current_version" NEW_VERSION="$new_version" perl -0pi -e 's/^version:\s+\Q$ENV{OLD_VERSION}\E$/version: $ENV{NEW_VERSION}/m' "$PUBSPEC_FILE"

timestamp="$(date '+%Y-%m-%d-%H%M%S')"
artifacts=()

pushd "$APP_DIR" >/dev/null

if [[ "$RUN_CLEAN" == true ]]; then
  echo "Cleaning previous Flutter build outputs..."
  flutter clean
fi

echo "Running flutter pub get..."
flutter pub get

if [[ "$BUILD_AAB" == true ]]; then
  echo "Building Android App Bundle for version $new_version..."
  flutter build appbundle --release
  source_aab="$APP_DIR/build/app/outputs/bundle/release/app-release.aab"
  [[ -f "$source_aab" ]] || fail "AAB build finished but output was not found at $source_aab"
  target_aab="$RELEASES_DIR/app-v${new_version}-${timestamp}.aab"
  mv "$source_aab" "$target_aab"
  artifacts+=("$target_aab")
fi

if [[ "$BUILD_APK" == true ]]; then
  echo "Building release APK for version $new_version..."
  flutter build apk --release
  source_apk="$APP_DIR/build/app/outputs/flutter-apk/app-release.apk"
  [[ -f "$source_apk" ]] || fail "APK build finished but output was not found at $source_apk"
  target_apk="$RELEASES_DIR/app-v${new_version}-${timestamp}.apk"
  mv "$source_apk" "$target_apk"
  artifacts+=("$target_apk")
fi

popd >/dev/null

echo ""
echo "Build completed successfully."
echo "Version: $new_version_name ($new_version_code)"
for artifact in "${artifacts[@]}"; do
  echo "Output: $artifact"
done
