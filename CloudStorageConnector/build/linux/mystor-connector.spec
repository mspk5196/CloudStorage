Name: mystor-connector
Version: %{app_version}
Release: 1
Summary: MyStor Desktop Connector for private cloud storage
License: Proprietary
BuildArch: x86_64
Requires: gtk3
Requires: webkit2gtk4.0
Requires: libayatana-appindicator-gtk3
Source0: MyStorConnector
Source1: mystor-connector.desktop
Source2: mystor-connector.png

%description
MyStor Desktop Connector for private cloud storage.

%prep

%build

%install
install -D -m 0755 %{SOURCE0} %{buildroot}/usr/bin/MyStorConnector
install -D -m 0644 %{SOURCE1} %{buildroot}/usr/share/applications/mystor-connector.desktop
install -D -m 0644 %{SOURCE2} %{buildroot}/usr/share/icons/hicolor/512x512/apps/mystor-connector.png

%files
%attr(0755,root,root) /usr/bin/MyStorConnector
%attr(0644,root,root) /usr/share/applications/mystor-connector.desktop
%attr(0644,root,root) /usr/share/icons/hicolor/512x512/apps/mystor-connector.png
