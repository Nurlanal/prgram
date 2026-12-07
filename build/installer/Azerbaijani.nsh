;Language: Azerbaijani (1068) – İşPOS quraşdırıcısı üçün

!insertmacro LANGFILE "Azerbaijani" = "Azərbaycanca" "Azerbaycanca"

!ifdef MUI_WELCOMEPAGE
  ${LangFileString} MUI_TEXT_WELCOME_INFO_TITLE "$(^NameDA) quraşdırma köməkçisinə xoş gəlmisiniz"
  ${LangFileString} MUI_TEXT_WELCOME_INFO_TEXT "Bu köməkçi $(^NameDA) proqramının kompüterinizə quraşdırılmasında sizə kömək edəcək.$\r$\n$\r$\nQuraşdırmaya başlamazdan əvvəl digər proqramları bağlamağınız tövsiyə olunur.$\r$\n$\r$\n$_CLICK"
!endif

!ifdef MUI_UNWELCOMEPAGE
  ${LangFileString} MUI_UNTEXT_WELCOME_INFO_TITLE "$(^NameDA) silmə köməkçisinə xoş gəlmisiniz"
  ${LangFileString} MUI_UNTEXT_WELCOME_INFO_TEXT "Bu köməkçi $(^NameDA) proqramının silinməsində sizə kömək edəcək.$\r$\n$\r$\nDavam etməzdən əvvəl $(^NameDA) proqramının bağlı olduğundan əmin olun.$\r$\n$\r$\n$_CLICK"
!endif

!ifdef MUI_LICENSEPAGE
  ${LangFileString} MUI_TEXT_LICENSE_TITLE "Lisenziya razılaşması"
  ${LangFileString} MUI_TEXT_LICENSE_SUBTITLE "$(^NameDA) proqramını quraşdırmazdan əvvəl şərtləri oxuyun."
  ${LangFileString} MUI_INNERTEXT_LICENSE_BOTTOM "Şərtləri qəbul edirsinizsə, 'Razıyam' düyməsini sıxın. $(^NameDA) proqramını quraşdırmaq üçün şərtləri qəbul etməlisiniz."
  ${LangFileString} MUI_INNERTEXT_LICENSE_BOTTOM_CHECKBOX "Şərtləri qəbul edirsinizsə, aşağıdakı xananı işarələyin. $_CLICK"
  ${LangFileString} MUI_INNERTEXT_LICENSE_BOTTOM_RADIOBUTTONS "Şərtləri qəbul edirsinizsə, aşağıdakı birinci variantı seçin. $_CLICK"
!endif

!ifdef MUI_UNLICENSEPAGE
  ${LangFileString} MUI_UNTEXT_LICENSE_TITLE "Lisenziya razılaşması"
  ${LangFileString} MUI_UNTEXT_LICENSE_SUBTITLE "$(^NameDA) proqramını silməzdən əvvəl şərtləri oxuyun."
  ${LangFileString} MUI_UNINNERTEXT_LICENSE_BOTTOM "Şərtləri qəbul edirsinizsə, 'Razıyam' düyməsini sıxın."
  ${LangFileString} MUI_UNINNERTEXT_LICENSE_BOTTOM_CHECKBOX "Şərtləri qəbul edirsinizsə, aşağıdakı xananı işarələyin. $_CLICK"
  ${LangFileString} MUI_UNINNERTEXT_LICENSE_BOTTOM_RADIOBUTTONS "Şərtləri qəbul edirsinizsə, aşağıdakı birinci variantı seçin. $_CLICK"
!endif

!ifdef MUI_LICENSEPAGE | MUI_UNLICENSEPAGE
  ${LangFileString} MUI_INNERTEXT_LICENSE_TOP "Mətnin qalanını oxumaq üçün Page Down düyməsini sıxın."
!endif

!ifdef MUI_COMPONENTSPAGE
  ${LangFileString} MUI_TEXT_COMPONENTS_TITLE "Komponentlərin seçimi"
  ${LangFileString} MUI_TEXT_COMPONENTS_SUBTITLE "$(^NameDA) üçün quraşdırmaq istədiyiniz komponentləri seçin."
!endif

!ifdef MUI_UNCOMPONENTSPAGE
  ${LangFileString} MUI_UNTEXT_COMPONENTS_TITLE "Komponentlərin seçimi"
  ${LangFileString} MUI_UNTEXT_COMPONENTS_SUBTITLE "$(^NameDA) proqramının silinəcək komponentlərini seçin."
!endif

!ifdef MUI_COMPONENTSPAGE | MUI_UNCOMPONENTSPAGE
  ${LangFileString} MUI_INNERTEXT_COMPONENTS_DESCRIPTION_TITLE "Təsvir"
  !ifndef NSIS_CONFIG_COMPONENTPAGE_ALTERNATIVE
    ${LangFileString} MUI_INNERTEXT_COMPONENTS_DESCRIPTION_INFO "Təsvirini görmək üçün siçanı komponentin üzərinə gətirin."
  !else
    ${LangFileString} MUI_INNERTEXT_COMPONENTS_DESCRIPTION_INFO "Təsvirini görmək üçün komponenti seçin."
  !endif
!endif

!ifdef MUI_DIRECTORYPAGE
  ${LangFileString} MUI_TEXT_DIRECTORY_TITLE "Quraşdırma qovluğunun seçimi"
  ${LangFileString} MUI_TEXT_DIRECTORY_SUBTITLE "$(^NameDA) proqramının quraşdırılacağı qovluğu seçin."
!endif

!ifdef MUI_UNDIRECTORYPAGE
  ${LangFileString} MUI_UNTEXT_DIRECTORY_TITLE "Silinəcək qovluğun seçimi"
  ${LangFileString} MUI_UNTEXT_DIRECTORY_SUBTITLE "$(^NameDA) proqramının silinəcəyi qovluğu seçin."
!endif

!ifdef MUI_INSTFILESPAGE
  ${LangFileString} MUI_TEXT_INSTALLING_TITLE "Quraşdırılır"
  ${LangFileString} MUI_TEXT_INSTALLING_SUBTITLE "$(^NameDA) quraşdırılarkən gözləyin."
  ${LangFileString} MUI_TEXT_FINISH_TITLE "Quraşdırma tamamlandı"
  ${LangFileString} MUI_TEXT_FINISH_SUBTITLE "Quraşdırma uğurla başa çatdı."
  ${LangFileString} MUI_TEXT_ABORT_TITLE "Quraşdırma dayandırıldı"
  ${LangFileString} MUI_TEXT_ABORT_SUBTITLE "Quraşdırma tam başa çatmadı."
!endif

!ifdef MUI_UNINSTFILESPAGE
  ${LangFileString} MUI_UNTEXT_UNINSTALLING_TITLE "Silinir"
  ${LangFileString} MUI_UNTEXT_UNINSTALLING_SUBTITLE "$(^NameDA) silinərkən gözləyin."
  ${LangFileString} MUI_UNTEXT_FINISH_TITLE "Silinmə tamamlandı"
  ${LangFileString} MUI_UNTEXT_FINISH_SUBTITLE "Proqram uğurla silindi."
  ${LangFileString} MUI_UNTEXT_ABORT_TITLE "Silinmə dayandırıldı"
  ${LangFileString} MUI_UNTEXT_ABORT_SUBTITLE "Silinmə tam başa çatmadı."
!endif

!ifdef MUI_FINISHPAGE
  ${LangFileString} MUI_TEXT_FINISH_INFO_TITLE "$(^NameDA) quraşdırılması başa çatır"
  ${LangFileString} MUI_TEXT_FINISH_INFO_TEXT "$(^NameDA) kompüterinizə quraşdırıldı.$\r$\n$\r$\nKöməkçini bağlamaq üçün 'Hazırdır' düyməsini sıxın."
  ${LangFileString} MUI_TEXT_FINISH_INFO_REBOOT "Quraşdırmanı başa çatdırmaq üçün kompüter yenidən başladılmalıdır. İndi yenidən başladılsın?"
!endif

!ifdef MUI_UNFINISHPAGE
  ${LangFileString} MUI_UNTEXT_FINISH_INFO_TITLE "$(^NameDA) silinməsi başa çatır"
  ${LangFileString} MUI_UNTEXT_FINISH_INFO_TEXT "$(^NameDA) kompüterinizdən silindi.$\r$\n$\r$\nKöməkçini bağlamaq üçün 'Hazırdır' düyməsini sıxın."
  ${LangFileString} MUI_UNTEXT_FINISH_INFO_REBOOT "Silinməni başa çatdırmaq üçün kompüter yenidən başladılmalıdır. İndi yenidən başladılsın?"
!endif

!ifdef MUI_FINISHPAGE | MUI_UNFINISHPAGE
  ${LangFileString} MUI_TEXT_FINISH_REBOOTNOW "İndi yenidən başlat"
  ${LangFileString} MUI_TEXT_FINISH_REBOOTLATER "Kompüteri sonra özüm yenidən başladacağam"
  ${LangFileString} MUI_TEXT_FINISH_RUN "$(^NameDA) proqramını işə sal"
  ${LangFileString} MUI_TEXT_FINISH_SHOWREADME "Oxu məni faylını &göstər"
  ${LangFileString} MUI_BUTTONTEXT_FINISH "&Hazırdır"
!endif

!ifdef MUI_STARTMENUPAGE
  ${LangFileString} MUI_TEXT_STARTMENU_TITLE "Start menyusunda qovluq"
  ${LangFileString} MUI_TEXT_STARTMENU_SUBTITLE "$(^NameDA) qısayolları üçün Start menyusu qovluğunu seçin."
  ${LangFileString} MUI_INNERTEXT_STARTMENU_TOP "Qısayolların yaradılacağı Start menyusu qovluğunu seçin."
  ${LangFileString} MUI_INNERTEXT_STARTMENU_CHECKBOX "Qısayol yaratma"
!endif

!ifdef MUI_UNCONFIRMPAGE
  ${LangFileString} MUI_UNTEXT_CONFIRM_TITLE "$(^NameDA) proqramının silinməsi"
  ${LangFileString} MUI_UNTEXT_CONFIRM_SUBTITLE "$(^NameDA) kompüterinizdən silinəcək. Verilənlər bazası (satışlar, anbar) silinmir."
!endif

!ifdef MUI_ABORTWARNING
  ${LangFileString} MUI_TEXT_ABORTWARNING "$(^Name) quraşdırılmasından çıxmaq istəyirsiniz?"
!endif

!ifdef MUI_UNABORTWARNING
  ${LangFileString} MUI_UNTEXT_ABORTWARNING "$(^Name) silinməsindən çıxmaq istəyirsiniz?"
!endif

!ifdef MULTIUSER_INSTALLMODEPAGE
  ${LangFileString} MULTIUSER_TEXT_INSTALLMODE_TITLE "İstifadəçilərin seçimi"
  ${LangFileString} MULTIUSER_TEXT_INSTALLMODE_SUBTITLE "$(^NameDA) kimlər üçün quraşdırılsın?"
  ${LangFileString} MULTIUSER_INNERTEXT_INSTALLMODE_TOP "$(^NameDA) yalnız sizin üçün, yoxsa bu kompüterin bütün istifadəçiləri üçün quraşdırılsın? $(^ClickNext)"
  ${LangFileString} MULTIUSER_INNERTEXT_INSTALLMODE_ALLUSERS "Bütün istifadəçilər üçün"
  ${LangFileString} MULTIUSER_INNERTEXT_INSTALLMODE_CURRENTUSER "Yalnız mənim üçün"
!endif
