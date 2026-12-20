# Wedding Photo Delivery — Live Camera FTP

Shaadi ki photos har guest ko sirf apni — QR scan, selfie match, website se download.
Photographer camera se click kare, photo Wi-Fi/FTP se laptop bridge hote hue
website gallery me live aa jaye.

```
Camera ──Wi-Fi/hotspot FTP──▶ Laptop Bridge ──internet──▶ Website Gallery
                                                              │
Guest ──QR scan──▶ Website ──selfie match──▶ Sirf apni photos download
```

## Kya hai ye?

- **Photographer studio:** wedding banao, QR code/link pao, photos upload karo,
  Live Camera FTP panel ON karo.
- **Guest page:** venue pe QR scan karo, ek selfie lo, sirf apni photos dekho
  aur website se download karo. Dusre guest ki photos nahi dikhti.
- **Live Camera FTP:** camera click karte hi photo laptop bridge se website
  gallery me aati hai — achhe internet par lagbhag 30 second–1 minute me,
  “Camera live” badge aur LIVE banner ke saath. Guest “Meri nayi photos
  check karo” dabakar nayi live photos bina dobara selfie diye pa sakta hai.
- **Folder-watch fallback:** bina FTP wala camera ho to laptop ke ek folder me
  photo dalte hi auto-upload ho jati hai.

## Kaise chalaye (local)

Koi build step nahi hai. Bas `index.html` browser me khol do, ya chhota
local server chalao:

```bash
python -m http.server 8000
# phir browser me http://localhost:8000 kholo
```

## Kaise chalaye (GitHub Pages)

1. Is repo ko GitHub par push karo.
2. Repo me **Settings → Pages** kholo.
3. Source me **Deploy from a branch**, branch `main`, folder `/ (root)` chuno.
4. Kuch minute me site `https://<username>.github.io/wedding-photo-delivery/`
   par live ho jayegi.

> Note: GitHub Pages sirf frontend host karta hai. Asli photo storage, secure
> studio login aur real face recognition ke liye backend/API alag se lagega.

## Camera FTP connect kaise kare (full details)

Camera seedha website se connect nahi hota. Beech me photographer ka laptop
bridge ka kaam karta hai:

**Camera → Wi-Fi/Hotspot → Laptop Bridge → Website Gallery**

### Pehle ready rakho

- FTP wala camera (Sony / Canon / Nikon)
- Ek laptop jo venue pe on rahega (Windows chalega)
- Phone hotspot ya venue Wi-Fi, achhe internet wala
- Camera aur laptop — dono ek hi hotspot/Wi-Fi par

### Step 1 — Site par wedding ready karo

1. Site kholo, Photographer tab me studio kholo.
2. Wedding banao (naam + date), QR code print karke venue pe standee par lagao.
3. Live Camera panel ON karo, FTP details note karo.

### Step 2 — Laptop par bridge chalao (Windows)

1. [python.org](https://www.python.org/downloads/) se Python install karo
   (install karte time **“Add Python to PATH”** tick karna).
2. Is repo ko download/clone karke `bridge` folder kholo.
3. `.env.example` ko copy karke `.env` banao aur apni values dalo
   (`SITE_API_URL`, `EVENT_CODE`, strong `FTP_PASSWORD`).
4. Command Prompt / PowerShell me chalao:

   ```powershell
   cd bridge
   pip install -r requirements.txt
   python camera_bridge.py --mode ftp
   ```

5. Windows Firewall puche to **Allow access** karo, warna camera laptop tak
   nahi pahunchega.
6. Bridge screen par laptop ka IP dikhayega — wahi camera ke liye
   FTP server address hai.

Bina FTP camera ke liye folder-watch mode:

```powershell
python camera_bridge.py --mode watch
```

Phir `incoming` folder me JPEG dalte hi auto-upload ho jayegi.

### Step 3 — Camera ko hotspot se jodo

1. Phone hotspot ON karo (ya venue Wi-Fi use karo).
2. Laptop ko usi hotspot se jodo.
3. Camera ke Network menu se camera ko bhi usi hotspot se jodo.

### Step 4 — Camera me FTP set karo

- **Sony:** Menu → Network → FTP Transfer Function
- **Canon:** Communication settings → FTP transfer settings
- **Nikon:** Network menu → Connect to FTP server

Model ke hisaab se menu ka naam thoda alag ho sakta hai. Dalna ye hai:

| Setting | Value |
| --- | --- |
| Server address | Bridge me dikha laptop IP |
| Username | Site ke Live panel / `.env` wala `FTP_USERNAME` |
| Password | `.env` wala `FTP_PASSWORD` |
| Port | `2121` (ya `.env` wala `FTP_PORT`) |
| Auto FTP Transfer | **ON** |

### Step 5 — Test photo bhejo

Ek test photo click karo. Camera par FTP transfer ka nishan dikhna chahiye.
30 second–1 minute me photo website gallery me “Camera live” badge ke saath
aa jayegi. Test pass ho tabhi asli shoot shuru karo.

### Photo na jaye to check karo

- Camera aur laptop ek hi hotspot par hain ya nahi?
- Bridge laptop par chal raha hai ya band ho gaya?
- FTP username/password/port galat to nahi dala?
- Windows Firewall bridge ko rok to nahi raha? Allow karo.
- Live ke liye camera me **JPEG chhota size** rakho, RAW card me save karo.
  Badi file jayegi to time zyada lagega.

## Guest photo kaise lega?

1. Venue pe QR scan karega, website khulegi.
2. Apni ek selfie lega/upload karega.
3. System match karke sirf uski photos dikhayega.
4. Wo photos website se download karega.
5. Nayi live photo aane par “Meri nayi photos check karo” — dobara selfie nahi.

Photos guest ke phone/WhatsApp par seedha nahi jati; website par rehti hain,
guest wahi se download karta hai.

## Privacy / security notes

- Studio password aur FTP password kisi guest ko mat do.
- `.env` file kabhi GitHub par mat dalo (`.gitignore` me hai).
- Real deployment me studio login backend se secure karo, default/demo
  password badlo, aur photos private storage me rakho.
- Guest ko sirf uski matched photos dikhao — poori gallery kabhi public mat karo.

## Honest limits (sach baat)

- Ye site koi public cloud FTP server nahi chalati. Isiliye camera venue
  hotspot par photographer ke **laptop bridge** ko FTP karta hai, aur bridge
  photo website par bhejta hai.
- Is repo ka frontend face matching **demo logic** hai (code comments me saaf
  likha hai). Real face recognition ke liye backend/API service lagegi jo
  selfie ko gallery photos se match karke sirf us guest ki photos lautaye.
- QR code is demo me placeholder pattern hai; real me guest link ka asli QR
  generate karke print karo.

## Project structure

```
index.html                  Photographer + guest single-page app
styles.css                  Styling
app.js                      Frontend logic (demo matching clearly labeled)
bridge/
  camera_bridge.py          Laptop bridge: FTP server + folder-watch
  requirements.txt          pyftpdlib (FTP mode ke liye)
  .env.example              Settings ka example (asli .env commit mat karo)
README.md                   Ye file
```
