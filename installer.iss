#ifndef MyAppVersion
  #define MyAppVersion "5.0.0"
#endif

[Setup]
AppId={{C12A89C4-42D1-4D87-A6A2-7B9F0C6190E2}
AppName=3D Story Video Studio
AppVersion={#MyAppVersion}
AppPublisher=3D Story Video Studio
DefaultDirName={code:GetSmartDefaultDir}
DefaultGroupName=3D Story Video Studio
DisableDirPage=no
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir=dist_release
OutputBaseFilename=Story-3D-Studio-Setup-{#MyAppVersion}
SetupIconFile=web\app_icon.ico
UninstallDisplayIcon={app}\Story_3D_Studio.exe
Compression=lzma2/fast
SolidCompression=yes
WizardStyle=modern

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"

[Files]
Source: "dist\Story_3D_Studio\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{autoprograms}\3D Story Video Studio"; Filename: "{app}\Story_3D_Studio.exe"; IconFilename: "{app}\Story_3D_Studio.exe"
Name: "{autodesktop}\3D Story Video Studio"; Filename: "{app}\Story_3D_Studio.exe"; IconFilename: "{app}\Story_3D_Studio.exe"; Tasks: desktopicon

[Run]
Filename: "{app}\Story_3D_Studio.exe"; Description: "Mo 3D Story Video Studio ngay"; Flags: nowait postinstall skipifsilent

[Code]
function GetSmartDefaultDir(Param: String): String;
begin
  if DirExists('D:\') then
    Result := 'D:\Story 3D Studio'
  else
    Result := ExpandConstant('{localappdata}\Programs\Story 3D Studio');
end;
