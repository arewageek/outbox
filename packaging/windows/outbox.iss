; Inno Setup script for bin/Outbox-Setup.exe. Built by build.sh.

[Setup]
; Windows uses AppId to recognize updates, so it must never change.
AppId=io.github.arewageek.outbox
AppName=Outbox
AppVersion={#Version}
AppPublisher=arewageek
AppPublisherURL=https://github.com/arewageek/outbox
; Installs for the current user only, so no admin password is needed.
PrivilegesRequired=lowest
DefaultDirName={autopf}\Outbox
DisableProgramGroupPage=yes
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
SetupIconFile=..\icon\outbox.ico
UninstallDisplayIcon={app}\outbox.ico
OutputDir=..\..\bin
OutputBaseFilename=Outbox-Setup

[Files]
Source: "..\..\bin\outbox.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\icon\outbox.ico"; DestDir: "{app}"
Source: "..\..\LICENSE"; DestDir: "{app}"

[Icons]
Name: "{autoprograms}\Outbox"; Filename: "{app}\outbox.exe"; Parameters: "--keep-open"; IconFilename: "{app}\outbox.ico"

[Run]
Filename: "{app}\outbox.exe"; Parameters: "--keep-open"; Description: "Open Outbox"; Flags: postinstall nowait skipifsilent
