; =====================================================================
;  İşPOS – Windows quraşdırıcısı (NSIS 3, Unicode)
;  Windows 7 SP1 / 8 / 8.1 / 10 / 11  ·  x64 və x86 (32-bit)
;  Parametrlər build-win.js tərəfindən ötürülür:
;    APPDIR, ARCH (x64|ia32), VERSION, OUTFILE, ROOT
; =====================================================================
Unicode true
ManifestDPIAware true
ManifestSupportedOS all
SetCompressor /SOLID lzma
SetCompressorDictSize 64
RequestExecutionLevel admin

!include "MUI2.nsh"
!include "x64.nsh"
!include "WinVer.nsh"
!include "LogicLib.nsh"
!include "FileFunc.nsh"

!define APPNAME "İşPOS"
!define APPID "IsPOS"
!define EXENAME "IsPOS.exe"
!define PUBLISHER "İşPOS"
!define UNINSTKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APPID}"

Name "${APPNAME}"
OutFile "${OUTFILE}"
BrandingText "İşPOS ${VERSION}"
ShowInstDetails show
ShowUninstDetails show

!if "${ARCH}" == "x64"
  InstallDir "$PROGRAMFILES64\${APPID}"
!else
  InstallDir "$PROGRAMFILES\${APPID}"
!endif
InstallDirRegKey HKLM "${UNINSTKEY}" "InstallLocation"

VIProductVersion "${VERSION}.0"
VIAddVersionKey /LANG=1068 "ProductName" "${APPNAME}"
VIAddVersionKey /LANG=1068 "CompanyName" "${PUBLISHER}"
VIAddVersionKey /LANG=1068 "FileDescription" "${APPNAME} quraşdırıcısı"
VIAddVersionKey /LANG=1068 "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=1068 "ProductVersion" "${VERSION}"
VIAddVersionKey /LANG=1068 "LegalCopyright" "© ${PUBLISHER}"

; ---------- İnterfeys ----------
!define MUI_ICON "${ROOT}\build\icon.ico"
!define MUI_UNICON "${ROOT}\build\icon.ico"
!define MUI_ABORTWARNING
!define MUI_UNABORTWARNING
!define MUI_WELCOMEFINISHPAGE_BITMAP_NOSTRETCH
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXENAME}"
!define MUI_FINISHPAGE_RUN_NOTCHECKED

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_LICENSE "${ROOT}\build\license.txt"
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_UNPAGE_FINISH

!insertmacro MUI_LANGUAGEEX "${ROOT}\build\installer" "Azerbaijani"

; ---------- Yoxlamalar ----------
Function .onInit
  ${IfNot} ${AtLeastWin7}
    MessageBox MB_ICONSTOP "İşPOS Windows 7 və ya daha yeni əməliyyat sistemi tələb edir."
    Abort
  ${EndIf}
  ${If} ${IsWin7}
  ${AndIfNot} ${AtLeastServicePack} 1
    MessageBox MB_ICONSTOP "Windows 7 üçün Service Pack 1 (SP1) quraşdırılmalıdır."
    Abort
  ${EndIf}
!if "${ARCH}" == "x64"
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "Bu quraşdırıcı 64-bit Windows üçündür.$\r$\n32-bit Windows üçün IsPOS-Setup-${VERSION}-ia32.exe faylından istifadə edin."
    Abort
  ${EndIf}
  SetRegView 64
!endif
FunctionEnd

Function un.onInit
!if "${ARCH}" == "x64"
  SetRegView 64
!endif
FunctionEnd

; Proqram açıqdırsa, faylları əvəz etmək olmur – istifadəçidən bağlamasını xahiş et
!macro CheckRunning UN
Function ${UN}CheckRunning
  retry:
  IfFileExists "$INSTDIR\${EXENAME}" 0 done
  ClearErrors
  FileOpen $0 "$INSTDIR\${EXENAME}" a
  IfErrors locked
  FileClose $0
  Goto done
  locked:
  MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "İşPOS hazırda açıqdır. Proqramı bağlayın və 'Təkrarla' düyməsini sıxın." IDRETRY retry
  Abort
  done:
FunctionEnd
!macroend
!insertmacro CheckRunning ""
!insertmacro CheckRunning "un."

; ---------- Quraşdırma ----------
Section "İşPOS" SecMain
  SectionIn RO
  Call CheckRunning
  SetShellVarContext all
  SetOutPath "$INSTDIR"
  ; köhnə versiyanın fayllarını təmizlə (məlumatlar %APPDATA%\IsPOS-da qalır)
  RMDir /r "$INSTDIR\resources"
  RMDir /r "$INSTDIR\locales"
  File /r "${APPDIR}\*.*"
  File "/oname=$INSTDIR\icon.ico" "${ROOT}\build\icon.ico"

  WriteUninstaller "$INSTDIR\Uninstall.exe"

  CreateShortCut "$DESKTOP\${APPNAME}.lnk" "$INSTDIR\${EXENAME}" "" "$INSTDIR\icon.ico" 0
  CreateDirectory "$SMPROGRAMS\${APPNAME}"
  CreateShortCut "$SMPROGRAMS\${APPNAME}\${APPNAME}.lnk" "$INSTDIR\${EXENAME}" "" "$INSTDIR\icon.ico" 0
  CreateShortCut "$SMPROGRAMS\${APPNAME}\${APPNAME} (köhnə video kart rejimi).lnk" "$INSTDIR\${EXENAME}" "--disable-gpu" "$INSTDIR\icon.ico" 0
  CreateShortCut "$SMPROGRAMS\${APPNAME}\${APPNAME} – sil.lnk" "$INSTDIR\Uninstall.exe" "" "$INSTDIR\icon.ico" 0

  WriteRegStr HKLM "${UNINSTKEY}" "DisplayName" "${APPNAME}"
  WriteRegStr HKLM "${UNINSTKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKLM "${UNINSTKEY}" "Publisher" "${PUBLISHER}"
  WriteRegStr HKLM "${UNINSTKEY}" "DisplayIcon" "$INSTDIR\icon.ico"
  WriteRegStr HKLM "${UNINSTKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKLM "${UNINSTKEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegStr HKLM "${UNINSTKEY}" "QuietUninstallString" '"$INSTDIR\Uninstall.exe" /S'
  WriteRegDWORD HKLM "${UNINSTKEY}" "NoModify" 1
  WriteRegDWORD HKLM "${UNINSTKEY}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  IntFmt $0 "0x%08X" $0
  WriteRegDWORD HKLM "${UNINSTKEY}" "EstimatedSize" "$0"
SectionEnd

; ---------- Silinmə ----------
Section "Uninstall"
  Call un.CheckRunning
  SetShellVarContext all
  Delete "$DESKTOP\${APPNAME}.lnk"
  RMDir /r "$SMPROGRAMS\${APPNAME}"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKLM "${UNINSTKEY}"
  ; Verilənlər bazası (%APPDATA%\IsPOS) qəsdən silinmir – satış və anbar məlumatları itməsin
  DetailPrint "Məlumatlar saxlanıldı: $APPDATA\IsPOS"
SectionEnd
