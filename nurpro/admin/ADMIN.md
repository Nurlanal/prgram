# Nurpro Admin Panel: quraşdırma və istifadə

Admin panel brauzerdə açılan veb səhifədir. Server kimi Google Firebase istifadə olunur: pulsuz Spark planı kifayətdir, yalnız fayl yükləmə Blaze planı tələb edir.

Paneldə bunları idarə edirsiniz:

| Bölmə | Nə edir |
|---|---|
| 📊 Statistika | Ümumi istifadəçi sayı, bu gün aktivlər, ixraclar, Pro alışlar, son 30 günün qrafiki və cədvəli |
| 🎵 Məzmun | Musiqi, səs effekti və stiker əlavə edir, silir, Pro edir, gizlədir və sıralayır. Tətbiqdə dərhal görünür |
| 🔥 Şablonlar | Ana səhifədəki şablonları gizlədir və ya göstərir, "trend 🔥" nişanını və sıranı təyin edir |
| 👤 İstifadəçilər | Son aktiv istifadəçilər, UID ilə axtarış, istənilən istifadəçiyə əl ilə Pro vermək və ya geri almaq |
| 📣 Elanlar | Ana səhifədə AZ/EN/RU dillərində banner, link və başlama/bitmə tarixi |
| ⚙️ Ayarlar | Reklamları və su nişanını bütün pulsuz istifadəçilər üçün yandırıb-söndürmək |

Tətbiq hər telefonda anonim hesab açır, ona görə qeydiyyat ekranı yoxdur. Firebase qoşulmayıbsa, tətbiq əvvəlki kimi oflayn işləyir.

---

## Bir dəfəlik quraşdırma (~20 dəqiqə)

### 1. Firebase layihəsi
1. https://console.firebase.google.com açın və Google hesabı ilə daxil olun.
2. **Create a project** seçin, ad yazın (məs. `nurpro`) və Google Analytics-i istəyə görə seçin.

### 2. Xidmətləri yandırın
1. **Build → Authentication → Get started → Sign-in method** bölməsinə keçin:
   - **Anonymous** üsulunu yandırın. Tətbiq bunu istifadə edir.
   - **Email/Password** üsulunu yandırın. Admin girişi bunu istifadə edir.
2. **Authentication → Users → Add user** ilə admin e-poçtunu və şifrəsini yaradın. Yaranan istifadəçinin **User UID** dəyərini kopyalayın.
3. **Build → Firestore Database → Create database**:
   - Rejim olaraq **production mode** seçin.
   - Region olaraq `europe-west3` (Frankfurt) və ya sizə yaxın birini seçin.
4. *(İstəyə görə)* **Build → Storage → Get started**. Paneldən fayl yükləmək üçün lazımdır. Yeni layihələrdə Storage **Blaze** planı istəyir: kart bağlanır, amma pulsuz kvota var. Storage açmasanız da olar: faylı başqa yerə (məs. öz saytınıza) qoyub paneldə **URL** sahəsinə yapışdırın.

### 3. Konfiqurasiya
1. **Project settings (⚙️) → General → Your apps** bölməsində **Web (</>)** düyməsini basın və tətbiqi qeydiyyatdan keçirin. Göstərilən `firebaseConfig` dəyərlərini `admin/public/config.js` faylına yazın.
2. Həmin səhifədə **Android** düyməsini basın və paket adı kimi `az.nurpro.nurpro` yazın.
   - `google-services.json` faylını yükləyin.
   - Dəyərləri `lib/core/config/firebase_config.dart` faylına yazın. Hansı dəyərin hara getdiyi faylın içində izah olunub.
   - Bu faylı və ya dəyərləri mənə göndərsəniz, APK-nı özüm yenidən yığaram.

### 4. Özünüzü admin edin
1. **Firestore Database → Start collection** basın.
2. Collection ID olaraq `admins` yazın.
3. Document ID sahəsinə 2-ci addımda kopyaladığınız **User UID** dəyərini yazın.
4. Bir sahə əlavə edin: `email` (string) = admin e-poçtu. **Save** basın.

Admin əlavə etmək yalnız Firebase Console-dan mümkündür. Kənar adam paneldən özünü admin edə bilməz.

### 5. Qaydaları və paneli internetə çıxarın
Kompüterdə Node.js olmalıdır.
```bash
npm install -g firebase-tools
firebase login
cd admin
firebase use --add            # layihənizi seçin
firebase deploy               # təhlükəsizlik qaydaları + admin panel
```
Deploy-dan sonra panel `https://<layihə-id>.web.app` ünvanında açılır. Storage açmamısınızsa, `firebase deploy --only firestore,hosting` işlədin.

> ⚠️ `firestore.rules` mütləq deploy olunmalıdır. Əks halda verilənlər bazası ya tam bağlı, ya da tam açıq qalır.

### 6. Tətbiqi yenidən yığın
`firebase_config.dart` doldurulandan sonra `flutter build apk --release` işlədin. Tətbiq açılanda Firebase-ə qoşulur və istifadəçi paneldə görünür.

---

## Gündəlik istifadə

**Musiqi əlavə etmək**
1. **Məzmun** bölməsinə keçin, növ olaraq *Musiqi* seçin.
2. Ad və kateqoriya yazın. Kateqoriya tətbiqdə tab kimi görünür.
3. Faylı seçin və ya URL yazın, sonra **Əlavə et** basın.

Müddət avtomatik hesablanır. Musiqi tətbiqdə *Audio → Musiqi* bölməsində dərhal görünür. **Yalnız istifadə hüququnuz olan musiqini yükləyin.**

**Stiker əlavə etmək:** növ olaraq *Stiker* seçin. Şəffaf fonlu PNG və ya GIF tövsiyə olunur. Stiker tətbiqdə *Stikerlər → Nurpro* tabında görünür.

**Məzmunu gizlətmək:** "Aktiv" qutusunu söndürün. Silməyə ehtiyac yoxdur.

**Pro hədiyyə etmək**
1. İstifadəçidən tətbiqdə *Ayarlar → İstifadəçi ID* sətrinə toxunub ID-ni kopyalamasını və sizə göndərməsini istəyin.
2. **İstifadəçilər** bölməsində həmin ID ilə axtarın.
3. **Pro** qutusunu işarələyin və qeyd yazın.

Tətbiqdə Pro dərhal açılır.

**Kampaniya elanı**
1. **Elanlar** bölməsində başlıq və mətni üç dildə yazın. Boş qalan dildə ingilis variantı göstərilir.
2. İstəsəniz link və tarixlər əlavə edin.

Elan ana səhifənin yuxarısında görünür.

**Reklamları müvəqqəti söndürmək:** *Ayarlar → reklam* qutusunu söndürün.

---

## Qeydlər
- **Statistika:** hər tətbiq açılışında günlük "aktiv istifadəçi" bir dəfə sayılır. İxraclar uğurlu ixracda, Pro alışlar Play Store alışında sayılır.
- **Mağaza alışları:** cihazda yoxlanılır və paneldə "Mağaza Pro" kimi görünür. Saxtakarlığa qarşı tam qoruma üçün alışları serverdə yoxlamaq lazımdır (Cloud Functions + Play Developer API). Bu, növbəti mərhələdir.
- **Push bildirişlər:** server funksiyası və Blaze planı tələb edir, hələ qurulmayıb. İndilik "Elanlar" tətbiq daxilində bildiriş rolunu oynayır.
- **Pulsuz plan limitləri:** Spark planında gündə 50 000 oxuma və 20 000 yazma var. Bu, minlərlə gündəlik istifadəçi üçün kifayətdir.
