<div align="center">
  <img src="assets/images/urdu_5t_logo.png" alt="UrDU 5 muhim tashabbus markazi" width="260">

  # UrDU 5 muhim tashabbus markazi — veb-portal

  Abu Rayhon Beruniy nomidagi Urganch davlat universiteti talabalari uchun to'garaklar, tanlovlar va yutuqlar portali.
</div>

---

## Imkoniyatlar

- **5 tashabbus** — har bir yo'nalish, uning to'garaklari, ko'rsatkichlari va sardori.
- **To'garaklar katalogi** — yo'nalish bo'yicha saralash va qidiruv (`togaraklar.html?t=3`, `?q=shaxmat`).
- **Tanlovlar** — muddat avtomatik hisoblanadi, har bir tanlov nizomi oynada ochiladi.
- **"Qaysi tashabbus sizga mos?"** — bosh sahifadagi 4 savollik test.
- **Ariza va murojaat** — shakllar markaz pochtasiga (`tashabbus@urdu.uz`) xat tayyorlaydi.
- **Sayt bo'ylab qidiruv** — `Ctrl + K`.
- **Yorug' / qorong'i rejim**, telefon va planshetga to'liq moslashgan.

## Sahifalar

| Fayl | Sahifa |
|------|--------|
| `index.html` | Bosh sahifa |
| `markaz.html` | Markaz haqida, 5 yo'nalish batafsil |
| `rahbariyat.html` | Markaz rahbari va sardorlar |
| `nizom.html` | Markaz nizomi |
| `yoriqnoma.html` | Qanday qatnashish va savol-javob |
| `togaraklar.html` | To'garaklar katalogi |
| `tanlovlar.html` | Tanlovlar va musobaqalar |
| `reyting.html` | Fakultetlar reytingi va shon-sharaf doskasi |
| `kutubxona.html` | Tavsiya etilgan kitoblar |
| `aloqa.html` | Kontaktlar va murojaat shakli |

## Tuzilishi

```
├── *.html            sahifalar (faqat o'ziga xos qismi)
├── css/main.css      yagona dizayn tizimi
├── js/data.js        BARCHA ma'lumotlar: tashabbuslar, to'garaklar, tanlovlar, odamlar...
├── js/site.js        umumiy qism: header, menyu, footer, qidiruv, modal oynalar
├── js/pages.js       har bir sahifaning dinamik bloklari
├── admin.html        admin panel (js/admin.js)
├── backend/          dashboard API (server.py) va boshlang'ich ma'lumot (seed.json)
├── deploy/           serverga joylash: deploy.sh, systemd xizmati, Nginx sozlamasi
└── assets/images/    rasmlar
```

### Ma'lumotni o'zgartirish

Matn, raqam, to'garak yoki tanlov qo'shish uchun **faqat `js/data.js`** ni tahrirlang — barcha sahifalar o'zi yangilanadi.
Umumiy raqamlar (to'garaklar soni, talabalar soni, sovrinlar) tashabbuslar ma'lumotidan avtomatik hisoblanadi.

- **To'garak qo'shish** — `clubs` ro'yxatiga yangi obyekt. Murabbiy surati bo'lmasa, `photo` ni yozmang (bosh harflar ko'rsatiladi).
- **Tanlov qo'shish** — `contests` ro'yxatiga. `deadline` (YYYY-MM-DD) o'tgach, tanlov avtomatik "Qabul yopilgan" bo'ladi.
- **Menyu** — `js/site.js` dagi `NAV` ro'yxati.

## Admin panel (dashboard)

`/admin.html` — saytning barcha bo'limlarini boshqarish (parol bilan): statistika, xodimlar,
to'garaklar, tanlovlar, yangiliklar, g'oliblar, tashabbuslar, reyting, kutubxona, savol-javob va aloqa.
Ma'lumotlar serverdagi SQLite bazada saqlanadi (`backend/server.py`, faqat Python standart kutubxonasi).
Bo'limlar va ularning maydonlari `server.py` dagi `SCHEMA` da yozilgan: admin panel shakllarni shundan quradi.
Sayt hamma ma'lumotni `/api/all` dan oladi; API bo'lmasa, `js/data.js` dagi ma'lumot ko'rsatiladi.
Bazada yo'q bo'lim birinchi ishga tushishda `backend/seed.json` dan bir marta to'ldiriladi.

Qo'shimcha imkoniyatlar:

- **Nazorat** — saytdagi kamchiliklar (joy, jadval yoki telefon yo'q to'garaklar, muddati o'tgan tanlovlar va h.k.) avtomatik topiladi.
- **To'garaklarni baholash** — yashil / sariq / qizil, "Avtomatik baholash" va Excelga yuklash. Baho va izoh
  faqat adminga ko'rinadi: tizimga kirmaganlarga API bu maydonlarni bermaydi (`server.py` dagi `private` maydonlar).
- **Kasb-hunar kurslari** — o'rinlar, o'qiyotganlar, bitirganlar, bandlik foizi va Excelga yuklash.

## Ishga tushirish

Kompyuterda (sayt + admin panel):

```bash
python backend/server.py set-password
URDU5T_PORT=3000 python backend/server.py --static .
```

So'ng `http://127.0.0.1:3000` va `http://127.0.0.1:3000/admin.html` ni oching.

## Serverga joylash

```bash
bash deploy/deploy.sh
```

Skript fayllarni serverga yuboradi, `urdu5t-api` xizmatini va Nginx sozlamasini o'rnatadi
(`deploy/` papkasiga qarang). Serverda admin parolini o'rnatish:

```bash
ssh -t -i KALIT ubuntu@3.104.118.217 "sudo -u urdu5t URDU5T_DATA=/var/lib/urdu5t python3 /var/www/5tashabbus/backend/server.py set-password"
```

Sayt manzili: <https://5tashabbus.boos.uz> (DNS Cloudflare orqali, SSL rejimi "Full").
Serverdagi Let's Encrypt sertifikati bir marta `bash deploy/https.sh` bilan olinadi,
keyin `certbot.timer` uni o'zi yangilaydi.

### Fakultetlar, dekan o'rinbosarlari va ball

- Admin panel → **Fakultetlar → Dekan o'rinbosarlari**: har bir fakultetga login va parol yaratiladi. Dekan o'rinbosari `dekan.html` dan kiradi.
- Dekan o'rinbosari kiritgan ishlar **Tasdiqlash** bo'limiga tushadi. Saytga va reytingga faqat tasdiqlangani chiqadi.
- Ballni server hisoblaydi (`ranked_faculties`), har bir ishning narxi **Ball tizimi** bo'limida.
- To'garaklar Telegram boti: [docs/BOT-API.md](docs/BOT-API.md).

### Saytni qayta chiqarish (29.11.2026 holati)

Sayt 06.12.2026 dan beri AWS serverda ishlaydi. Uning 29.11.2026 kungi to'liq holati shu repoda saqlangan:

- sayt fayllari — repo ildizida;
- ma'lumotlar — `backup/site.db` (yangiliklar, to'garaklar, kurslar va h.k.) va `backup/uploads/` (yuklangan rasm va PDF'lar).
  Shaxsiy ma'lumotlar (saytdan kelgan murojaatlar) va to'garak baholari bu nusxaga kiritilmagan, admin paroli ham yo'q.

Qayta chiqarish:

```bash
bash deploy/restore-data.sh
bash deploy/deploy.sh
```

So'ng yuqoridagi buyruq bilan admin parolini o'rnating. Yangi serverga joylansa, avval `bash deploy/https.sh`
bilan sertifikat oling va Cloudflare'dagi A yozuvini yangi IP'ga o'zgartiring
(`HOST=foydalanuvchi@YANGI_IP KEY=kalit_fayli bash deploy/...` ko'rinishida ishga tushiring).

## Aloqa

- [urdu.uz](https://urdu.uz) · Urganch shahri, Hamid Olimjon ko'chasi, 14-uy
- +998 (94) 981-69-99 · info@urdu.uz
