#!/usr/bin/env bash
set -euo pipefail

cd /app

WAILS_VERSION="$(node -e "console.log(require('/app/wails.json').info?.productVersion || '1.0.0')" 2>/dev/null || echo '1.0.0')"
WAILS_BIN="$(node -e "console.log(require('/app/wails.json').outputfilename || 'MyStorConnector')" 2>/dev/null || echo 'MyStorConnector')"

APP_VERSION="${APP_VERSION:-$WAILS_VERSION}"
APP_BIN_NAME="${APP_BIN_NAME:-$WAILS_BIN}"
export APP_VERSION APP_BIN_NAME

PACKAGE_DIR="build/packages"
mkdir -p "$PACKAGE_DIR"

STAGING_DIR="$(mktemp -d)"
trap 'rm -rf "$STAGING_DIR"' EXIT

DEB_ROOT="$STAGING_DIR/deb"
install -D -m 0755 "build/bin/${APP_BIN_NAME}-linux-amd64" "$DEB_ROOT/usr/bin/MyStorConnector"
install -D -m 0644 build/linux/mystor-connector.desktop "$DEB_ROOT/usr/share/applications/mystor-connector.desktop"
install -D -m 0644 build/appicon.png "$DEB_ROOT/usr/share/icons/hicolor/512x512/apps/mystor-connector.png"
mkdir -p "$DEB_ROOT/DEBIAN"
cat > "$DEB_ROOT/DEBIAN/control" <<EOF
Package: mystor-connector
Version: $APP_VERSION
Section: utils
Priority: optional
Architecture: amd64
Maintainer: MyStor
Depends: libgtk-3-0, libwebkit2gtk-4.0-37, libayatana-appindicator3-1
Description: MyStor Desktop Connector for private cloud storage
 Connects this computer to MyStor private cloud storage.
EOF

dpkg-deb --build --root-owner-group "$DEB_ROOT" \
  "$PACKAGE_DIR/mystor-connector_${APP_VERSION}_amd64.deb"

RPM_TOPDIR="$STAGING_DIR/rpmbuild"
mkdir -p "$RPM_TOPDIR"/{BUILD,BUILDROOT,RPMS,SOURCES,SPECS,SRPMS}
cp "build/bin/${APP_BIN_NAME}-linux-amd64" "$RPM_TOPDIR/SOURCES/MyStorConnector"
cp build/linux/mystor-connector.desktop "$RPM_TOPDIR/SOURCES/"
cp build/appicon.png "$RPM_TOPDIR/SOURCES/mystor-connector.png"
cp build/linux/mystor-connector.spec "$RPM_TOPDIR/SPECS/"
rpmbuild -bb \
  --define "_topdir $RPM_TOPDIR" \
  --define "app_version $APP_VERSION" \
  "$RPM_TOPDIR/SPECS/mystor-connector.spec"
cp "$RPM_TOPDIR/RPMS/x86_64/mystor-connector-${APP_VERSION}-1.x86_64.rpm" "$PACKAGE_DIR/"

TARBALL_DIR="${APP_BIN_NAME}-${APP_VERSION}-linux-amd64"
mkdir -p "$STAGING_DIR/$TARBALL_DIR"
cp "build/bin/${APP_BIN_NAME}-linux-amd64" "$STAGING_DIR/$TARBALL_DIR/${APP_BIN_NAME}"
cp build/linux/mystor-connector.desktop "$STAGING_DIR/$TARBALL_DIR/"
cp build/appicon.png "$STAGING_DIR/$TARBALL_DIR/mystor-connector.png"
cp build/linux/README-tarball.md "$STAGING_DIR/$TARBALL_DIR/README.md"

tar -C "$STAGING_DIR" -czf \
  "$PACKAGE_DIR/${TARBALL_DIR}.tar.gz" \
  "$TARBALL_DIR"

echo "[SUCCESS] Linux packages created in $PACKAGE_DIR:"
ls -lh "$PACKAGE_DIR"/mystor-connector* "$PACKAGE_DIR"/${APP_BIN_NAME}-*.tar.gz
