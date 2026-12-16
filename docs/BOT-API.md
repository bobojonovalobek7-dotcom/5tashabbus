# Telegram bot uchun yo'riqnoma

Saytda to'garakdagi **«A'zo bo'lish»** tugmasi botni ochadi, bot talabani so'roq qilib, a'zoni saytga yuboradi.

## 1. Ulash (bir marta)

1. Admin panel → **Sozlamalar → Aloqa** → «To'garaklar boti» maydoniga `@bot_nomi` yoziladi.
2. Admin panel → **Sozlamalar → Telegram bot** → «Kalit yaratish». Kalit bir marta ko'rinadi.
3. Kalit botda muhit o'zgaruvchisida saqlanadi (masalan `SITE_BOT_KEY`). **Kodga va GitHub'ga yozilmaydi.**

## 2. Havola

Tugma shunday havola ochadi: `https://t.me/BOT_NOMI?start=club_<to'garak id>`

Bot `/start club_t23` xabarini oladi. `club_` dan keyingi qism — to'garak id'si (`t23`).
Agar `/start` yolg'iz kelsa, bot to'garaklar ro'yxatini ko'rsatadi.

## 3. API

Asosiy manzil: `https://5tashabbus.boos.uz/api`

### Ochiq (kalit kerak emas)

| So'rov | Nima beradi |
|---|---|
| `GET /clubs` | Barcha to'garaklar: `id`, `name`, `schedule`, `place`, `mentors`, `students`, `facultyId` |
| `GET /faculties` | Fakultetlar: `id`, `name` |

### Kalit bilan

Har bir so'rovda sarlavha: `Authorization: Bearer <kalit>`

**A'zo qo'shish:** `POST /bot/members`

```json
{
  "clubId": "t23",
  "telegramId": 123456789,
  "name": "Aliyev Ali",
  "faculty": "Texnika fakulteti",
  "group": "201-guruh",
  "phone": "+998901234567"
}
```

`clubId`, `telegramId` va `name` majburiy. Javob (201):

```json
{ "ok": true, "already": false, "club": { "id": "t23", "name": "..." }, "members": 12 }
```

Talaba shu to'garakka avval yozilgan bo'lsa, `already: true` keladi: ikkinchi marta sanalmaydi, ma'lumoti yangilanadi.

**Talabaning to'garaklari:** `GET /bot/members/<telegramId>`

**To'garakdan chiqish:** `DELETE /bot/members/<telegramId>/<clubId>`

### Xatolar

Xato bo'lsa, javobda `{"error": "sababi"}` keladi: 400 — ma'lumot noto'g'ri, 401 — kalit noto'g'ri, 404 — topilmadi.

## 4. Namuna (Python)

```python
import os, requests

API = "https://5tashabbus.boos.uz/api"
HEADERS = {"Authorization": f"Bearer {os.environ['SITE_BOT_KEY']}"}

def club_from_start(text):
    """'/start club_t23' -> 't23'"""
    arg = text.partition(" ")[2].strip()
    return arg[5:] if arg.startswith("club_") else None

def join(club_id, tg_id, name, faculty, group, phone):
    r = requests.post(f"{API}/bot/members", headers=HEADERS, timeout=15, json={
        "clubId": club_id, "telegramId": tg_id, "name": name,
        "faculty": faculty, "group": group, "phone": phone})
    data = r.json()
    if not r.ok:
        raise ValueError(data.get("error", "Xato"))
    return data
```

## 5. A'zolar soni qanday hisoblanadi

Saytda qo'lda kiritilgan son va bot orqali yozilganlar sonidan **kattasi** ko'rinadi, chunki eski a'zolar
botdan qayta o'tsa, ikki marta sanalib qolishi mumkin.
