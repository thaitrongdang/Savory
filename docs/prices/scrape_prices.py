#!/usr/bin/env python3
"""Lấy giá nguyên liệu công khai từ Co.op Online và Siêu thị GO!.
- Chỉ đọc trang/JSON công khai, không đăng nhập, tôn trọng robots.txt, nghỉ 1.5s giữa các request.
- Co.op Online: đọc __NEXT_DATA__ (serverProducts) trên trang danh mục /c/<slug> (40 sp/trang đầu).
- GO!: đọc /api/products-schema (JSON-LD ItemList công khai mà trang chủ liên kết tới), lọc nguyên liệu nấu ăn theo từ khoá.
Bách Hoá Xanh và WinMart: xem coverage.md (không lấy được).
Chạy: python3 scrape_prices.py <thư_mục_ra>
"""
import csv, json, re, sys, time, unicodedata, urllib.request
from datetime import datetime, timezone, timedelta

UA = "Mozilla/5.0 (compatible; momo-contest-price-research/1.0)"
OUT = sys.argv[1] if len(sys.argv) > 1 else "."
NOW = datetime.now(timezone(timedelta(hours=7))).isoformat(timespec="seconds")
DELAY = 1.5

def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        data = r.read().decode("utf-8", "replace")
    time.sleep(DELAY)
    return data

def strip_accents(s):
    s = s.replace("đ", "d").replace("Đ", "D")
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn").lower()

# Phân loại theo TỪ ĐẦU TÊN sản phẩm (tên tiếng Việt bắt đầu bằng danh từ chính), không dấu.
CATS = [
    ("thit_heo", ["thit heo", "thit lon", "ba roi", "ba chi heo", "suon", "nac", "thit xay", "chan gio", "gio heo", "cot let", "mo heo", "xuong heo", "xuong ong", "xuong que", "xuong suon", "dui heo", "thit vai", "thit dui", "thit ba roi", "thit nac", "tim heo", "gan heo", "luoi heo", "ba roi heo", "thit heo xay", "dau heo", "da heo", "bao tu heo", "long heo"]),
    ("thit_bo", ["thit bo", "bo uc", "bo my", "bo uc", "than bo", "bap bo", "nam bo", "gan bo", "ba chi bo", "bo xay", "suon bo", "dui bo", "lo bo", "thit than", "thit bap", "bo tai", "bo nuong", "duoi bo", "gau bo", "xuong bo"]),
    ("ga_vit", ["ga ", "uc ga", "dui ga", "ma dui ga", "canh ga", "chan ga", "vit ", "file ga", "phi le ga", "long ga", "xuong ga", "xuong bong ga", "sun ga", "sun uc ga", "co ga", "tim ga", "me ga", "dui toi ga", "goi ga", "chim cut", "bo cau"]),
    ("ca", ["ca hoi", "ca basa", "ca dieu hong", "ca thu", "ca nuc", "ca loc", "ca ro", "ca chim", "ca bop", "ca tra", "ca ngu", "ca saba", "ca hu", "ca chep", "ca trich", "ca bac ma", "ca dong", "ca com", "ca kem", "ca thac lac", "ca tai tuong", "ca linh", "ca keo", "ca chach", "ca bon", "ca mu", "ca song", "ca he", "ca nuc", "ca cam", "ca bong", "ca mo", "ca phi le", "phi le ca", "ca ngan", "ca kho", "ca tuyet", "ca trong", "ca chi vang", "ca duoi", "ca lang", "ca tre", "ca nau"]),
    ("hai_san", ["tom", "muc", "nghieu", "ngheu", "so diep", "so long", "so huyet", "so mai", "coi so diep", "cua ", "ghe", "bach tuoc", "oc ", "hau", "hen", "bao ngu", "tom su", "tom the", "tom cang", "vem", "dieu", "ca vien"]),
    ("trung", ["trung ga", "trung vit", "trung cut", "trung bac thao", "trung muoi", "hop trung", "vi trung", "trung "]),
    ("dau_hu", ["dau hu", "dau phu", "tau hu"]),
    ("rau_la", ["rau ", "cai ", "xa lach", "mong toi", "bap cai", "hanh la", "ngo ri", "ngo om", "rau thom", "hung", "tia to", "kinh gioi", "can tay", "can nuoc", "bo xoi", "bong cai", "sup lo", "dau que", "dau bap", "dau ha lan", "dau rong", "gia do", "gia song", "gia dau", "nam ", "la lot", "la chanh", "thi la", "mang tay", "bong bi", "bong so dua", "cai thao", "ngo", "he la", "rau muong"]),
    ("cu_qua", ["ca chua", "ca rot", "khoai tay", "khoai lang", "khoai mon", "khoai mo", "cu cai", "cu den", "cu sen", "cu nang", "cu hanh", "cu kieu", "bi do", "bi xanh", "bi ngoi", "bau ", "muop", "dua leo", "dua chuot", "ot chuong", "ot ", "hanh tay", "hanh tim", "hanh boa ro", "toi ", "toi co don", "gung", "sa ", "rieng", "nghe", "kho qua", "muop dang", "ca tim", "bap my", "bap nep", "ngo ngot", "su su", "su hao", "chanh", "mang tuoi", "mang bup", "mang chua", "mang le", "ngo sen", "cu san", "khoai"]),
    ("gao_ngu_coc", ["gao", "nep", "yen mach", "bot mi", "bot nep", "bot gao", "bot nang", "bot bap", "bot nang", "dau xanh", "dau den", "dau do", "dau nanh", "dau phong", "me "]),
    ("sua_bo", ["sua tuoi", "sua dac", "bo lat", "bo thuc vat", "pho mai", "kem tuoi", "whipping", "kem whipping", "sua khong duong", "sua tiet trung", "sua thanh trung"]),
    ("bun_mi_pho", ["bun ", "mi ", "pho ", "hu tieu", "mien ", "banh canh", "nui ", "mi y", "spaghetti", "banh pho", "banh trang", "banh hoi", "banh uot", "banh da", "mi trung", "mi soi"]),
    ("dau_an", ["dau an", "dau dau nanh", "dau olive", "dau oliu", "dau hat", "dau gao", "dau huong duong", "dau me", "dau phong ", "dau thuc vat", "dau canola", "dau hat cai", "mo nuoc"]),
    ("gia_vi", ["nuoc mam", "nuoc tuong", "xi dau", "hat nem", "bot ngot", "muoi", "duong", "tieu", "bot canh", "giam", "tuong ot", "tuong ca", "tuong", "sa te", "sot", "xot", "mayonnaise", "bot chien", "bot ca ri", "ca ri", "ngu vi huong", "mat ong", "gia vi", "mam ", "nuoc cot dua", "dau hao", "hat tieu", "bot tieu", "bot nem", "vien gia vi", "nuoc dung", "bot ot", "ot bot", "que", "hoi", "thao qua", "mau dieu"]),
    ("che_bien", ["xuc xich", "cha lua", "gio lua", "cha ca", "cha ", "lap xuong", "jambon", "giam bong", "thit nguoi", "ba roi xong khoi", "bacon", "cha gio", "nem ", "dau hu ky", "thit kho", "thit hop", "pate", "ruoc", "cha bong"]),
]
PREFIX_RE = re.compile(r"^(loc \d+|combo \d+|combo|thung \d+|thung|khay|vi \d+|hop|goi|tui|chai|hu|bich|sp |\d+ )\s*")
EXCLUDE = ["pate cho", "cho cho", "cho meo", "thuc an cho", "mat na", "dau goi", "sua tam", "duong the", "sua rua", "kem duong", "nuoc hoa", "khay da nang", "dung cu", "ao ", "quan ", "chan vay", "thu bong", "keo", "banh quy", "snack", "say deo", "say kho", "ran gion", "chien gion", "nuoc ep", "tra ", "sua chua", "phan ", "gao nhua", "ban chai", "bo cao", "chao ", "rau cau", "so tay", "mang boc", "mang bao", "hat giong", "noi ", "chao chong dinh", "chao inox", "chao gang", "chao nhom", "chao sau", "chao da", "chao chien", "que thu", "que kem", "bo do", "bo chan", "bo ga ", "bo noi", "bo dao", "bo lau", "bo ban", "bo hop", "bo qua", "hop qua", "gio qua", "hoa qua say"]

def classify(name):
    n = strip_accents(name).strip()
    n = re.sub(r"[^a-z0-9 ]", " ", n); n = re.sub(r"\s+", " ", n)
    for _ in range(2):
        n = PREFIX_RE.sub("", n)
    n = n + " "
    if any((" " + x) in (" " + n) for x in EXCLUDE):
        return None
    for cat, kws in CATS:
        for k in kws:
            kk = k if k.endswith(" ") else k + " "
            if n.startswith(kk) or (not k.endswith(" ") and n.startswith(k) and len(k) > 4 and n[len(k):len(k)+1] == " "):
                return cat
    return None

QTY_RE = re.compile(r"(\d+(?:[.,]\d+)?)\s*(kg|g|gr|gram|ml|l|lít|lit|quả|qua|trái|hộp|gói|chai|bó|vỉ|con)\b", re.I)
UNIT_MAP = {"gr": "g", "gram": "g", "lít": "l", "lit": "l", "qua": "quả", "trái": "quả"}

PACK_RE = re.compile(r"(?:lốc|thùng|combo|lô|bộ)\s+(\d+)\b|(\d+)\s*(?:gói|hộp|chai|cây|lon|túi|hũ|bịch|vỉ)\s*x", re.I)

def parse_qty(name, fallback_unit=None):
    m = None
    for m in QTY_RE.finditer(name):
        pass  # lấy lần xuất hiện cuối (thường là quy cách)
    pk = PACK_RE.search(name)
    pack = int(pk.group(1) or pk.group(2)) if pk else 1
    if m:
        q = float(m.group(1).replace(",", "."))
        u = UNIT_MAP.get(m.group(2).lower(), m.group(2).lower())
        if u == "kg": q, u = q * 1000, "g"
        if u == "l": q, u = q * 1000, "ml"
        if u in ("g", "ml") and pack > 1: q *= pack
        return u, q
    if fallback_unit:
        u = strip_accents(fallback_unit)
        if u == "kg": return "g", 1000.0
        return fallback_unit.lower(), 1.0
    return None, None

def clean_go_name(n):
    return re.sub(r"\s*tại Siêu thị GO!.*$", "", n).strip()

def scrape_go():
    rows = []
    d = json.loads(get("https://sieuthi-go.vn/api/products-schema"))
    for el in d.get("itemListElement", []):
        it = el.get("item", {})
        name = clean_go_name(it.get("name", ""))
        price = (it.get("offers") or {}).get("price")
        cat = classify(name)
        if not cat or not price:
            continue
        unit, qty = parse_qty(name)
        rows.append(dict(store="go", name=name, category=cat, unit=unit, quantity=qty,
                         price_vnd=int(float(price)), url=it.get("url"), scraped_at=NOW))
    return rows

COOP_SEEDS = ["thit-heo", "bo-va-thit-cac-loai", "ga", "ca", "hai-san", "thit-hai-san-dong-lanh", "trung-ga", "trung-vit", "trung-cut",
              "rau-xao-nau-canh", "rau-nem-rau-thom", "xa-lach", "cu", "lau-rau-cu-dong-lanh", "do-chua-kim-chi-tau-hu",
              "gao", "nep-dau", "gao-nep-dau-bot", "bot-cac-loai", "nui-mi-bun-kho", "nui-mi-bun-banh-trang", "bun-tuoi-banh-canh",
              "dau-an", "dau-thuc-vat", "dau-olive", "nuoc-mam", "nuoc-tuong-nuoc-cham", "nuoc-cham-mam-cac-loai", "hat-nem",
              "hat-nem-bot-ngot-bot-canh", "duong", "muoi", "gia-vi-nem", "gia-vi-hoan-chinh", "gia-vi-khac", "tuong-ot-tuong-ca-tuong-den",
              "mayonnaise-sot", "tuong-sot", "mam-cac-loai", "sua-tuoi-hop", "sua-tuoi-bich", "sua-dac", "pho-mai",
              "dam-bong-xuc-xich-thit-nguoi", "ca-vien-bo-vien-cha-ca", "cha-gio-nem-cac-loai", "lap-xuong-xuc-xich-kho-say", "thuc-an-tam-uop"]
NEXT_RE = re.compile(r'id="__NEXT_DATA__" type="application/json">(.*?)</script>', re.S)

def coop_page(slug):
    h = get(f"https://cooponline.vn/c/{slug}")
    m = NEXT_RE.search(h)
    if not m:
        return []
    pp = json.loads(m.group(1))["props"]["pageProps"]
    return pp.get("serverProducts") or []

def scrape_coop():
    seen, rows = set(), []
    for slug in COOP_SEEDS:
        try:
            prods = coop_page(slug)
        except Exception as e:
            print("coop lỗi", slug, e, file=sys.stderr); continue
        n0 = len(rows)
        for p in prods:
            sku = p.get("sku")
            name = p.get("name", "")
            cat = classify(name)
            price = (p.get("price") or {}).get("latestPrice")
            if sku in seen or not cat or not price:
                continue
            seen.add(sku)
            unit, qty = parse_qty(name, p.get("uom"))
            rows.append(dict(store="coop", name=name, category=cat, unit=unit, quantity=qty, price_vnd=int(price),
                             url="https://cooponline.vn" + p["link"]["as"]["pathname"], scraped_at=NOW))
        print(f"coop /c/{slug}: {len(prods)} sp, +{len(rows)-n0}", file=sys.stderr)
    return rows

def sql_str(v):
    if v is None: return "NULL"
    if isinstance(v, (int, float)): return repr(v)
    return "'" + str(v).replace("'", "''") + "'"

def main():
    rows, seen_urls = [], set()
    for r in scrape_coop() + scrape_go():
        if r["url"] in seen_urls:
            continue
        seen_urls.add(r["url"]); rows.append(r)
    fields = ["store", "name", "category", "unit", "quantity", "price_vnd", "url", "scraped_at"]
    with open(f"{OUT}/prices.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=fields); w.writeheader(); w.writerows(rows)
    with open(f"{OUT}/prices.json", "w", encoding="utf-8") as f:
        json.dump(rows, f, ensure_ascii=False, indent=1)
    with open(f"{OUT}/seed_prices.sql", "w", encoding="utf-8") as f:
        f.write("""-- Seed bảng giá nguyên liệu (Co.op Online, GO!). Sinh tự động bởi scrape_prices.py
create table if not exists public.store_prices (
  id bigserial primary key,
  store text not null,            -- coop | go | bhx | winmart
  name text not null,
  category text not null,
  unit text,                      -- g | ml | quả | vỉ | gói | ...
  quantity numeric,               -- số lượng theo unit (1kg -> 1000 g)
  price_vnd integer not null,
  price_per_unit numeric generated always as (case when quantity > 0 then price_vnd / quantity end) stored,
  url text unique,
  scraped_at timestamptz not null default now()
);
create index if not exists store_prices_cat_idx on public.store_prices (category, store);

insert into public.store_prices (store, name, category, unit, quantity, price_vnd, url, scraped_at) values
""")
        f.write(",\n".join("(" + ", ".join(sql_str(r[k]) for k in fields) + ")" for r in rows))
        f.write("\non conflict (url) do update set price_vnd = excluded.price_vnd, name = excluded.name,\n"
                "  category = excluded.category, unit = excluded.unit, quantity = excluded.quantity, scraped_at = excluded.scraped_at;\n")
    from collections import Counter
    print(Counter((r["store"], r["category"]) for r in rows), file=sys.stderr)
    print(Counter(r["store"] for r in rows), file=sys.stderr)

if __name__ == "__main__":
    main()
