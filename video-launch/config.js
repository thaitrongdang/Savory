// Mọi con số, màu, lời đọc và nhịp của video nằm ở đây. Sửa ở đây trước khi sửa cảnh.
window.CFG = {
  W: 1920, H: 1080, FPS: 60, DURATION: 180,
  BEAT: 60 / 110, // nhạc 110 BPM; phách của video rơi đúng 0, 0.545, 1.09 … (xem tools/mix.py)

  color: {
    logo: '#FD5327', orange: '#E84C2B', deep: '#C93D1F', tint: '#FFF0EA', cream: '#FAF7F3', ink: '#1C1A18', dark: '#141110',
    muted: '#7A6F66', line: '#EADFD6', breakfast: '#F2B84B', lunch: '#E84C2B', dinner: '#3F7D6E', mint: '#3F7D6E',
  },

  // Số liệu demo (tài khoản demo, thực đơn tuần 30/11/2026)
  num: {
    budget: 600000, spend: 489900, coop: 627700, go: 489900, surplus: 110100, yearly: 5725200,
    meals: 14, dishes: 364, products: 3621, adults: 2, usedPct: 82,
  },

  paths: {
    screens: '../video-assets/screens/', food: '../video-assets/food/', brand: '../video-assets/brand/', proxy: 'proxy/',
    vo: '../video-assets/vo/', music: '../video-assets/music/savory-bg.mp3',
  },

  // Lời đọc (giọng "Sarah", vidIQ). start = giây trên video. Phụ đề lấy từ đây.
  vo: [
    ['line-00', 0.55, "What's for dinner? Every day, the same question."],
    ['line-01', 5.6, 'Different stores, different prices. No time to compare.'],
    ['line-04', 10.5, 'Families lose hours, and money, every single week.'],
    ['line-05', 16.9, 'Meet Savory.'],
    ['core-00', 19.9, 'At its core, Savory is an AI system, not a recipe list.'],
    ['line-09', 25.5, 'Five quick steps. Pick any cooking days, even skip a few and continue next week.'],
    ['core-01', 32.4, 'Allergies are compiled by AI, then hard-blocked by a filter in under a millisecond.'],
    ['line-11', 39.5, 'Then the AI goes to work.'],
    ['line-12', 42.4, 'Every step you see is streamed live from the server.'],
    ['core-02', 50.5, 'Retrieval comes first: your profile and taste become a vector, matched against every dish with pgvector.'],
    ['core-03', 59.7, 'Then GPT-4o mini picks fourteen meals as structured output, and explains every choice.'],
    ['core-04', 67.3, 'A budget lock checks each ingredient against live supermarket prices, and repairs the plan until it fits.'],
    ['core-05', 75.0, "Rate a dish, and Savory learns your family's taste for next week."],
    ['line-16', 79.6, "Don't like a dish? Swap it. The week stays on budget."],
    ['line-15', 90.3, 'A full week of home-cooked meals, comfortably under budget.'],
    ['line-17', 96.4, 'See your whole month, with nutrition for every day.'],
    ['line-18', 102.3, 'Savory compares real prices at Co.op Online and GO!, picks the cheaper store,'],
    ['line-19', 108.2, 'and you pay by VietQR. Confirmed automatically, no receipts.'],
    ['line-20', 114.4, "And whatever's left goes into your savings ledger. About 5.7 million dong a year."],
    ['core-06', 125.8, 'Under the hood: Next.js on Vercel, and Supabase with Postgres, pgvector and row-level security.'],
    ['core-07', 135.2, 'Payments and savings run in locked database transactions, on a double-entry ledger.'],
    ['core-08', 141.3, 'SePay webhooks confirm every VietQR payment, exactly once.'],
    ['core-09', 163.0, 'AI at the core. Real prices. Real savings.'],
    ['line-24', 176.3, 'Savory. Try it today.'],
  ],

  // Nhạc: video → vị trí trong bản nhạc (cắt đúng bội số ô nhịp, giữ pha phách)
  //   v 0–80.18 ← nhạc 20.327…  (drop của bản nhạc rơi vào 0:14.67)
  //   v 80.18–136.36 ← lùi 25 ô nhịp (lặp đoạn groove)
  //   v 136.36–180 ← tiến 11 ô nhịp (đoạn lắng → bùng lên ở ~2:24, hit cuối ở 2:55.2 = logo)
  musicSegments: [[0, 20.327], [80.182, 45.964], [136.364, 126.146]],
  hits: { drop: 14.67, logo: 175.22 },
};
window.SFX = []; // các cảnh tự đăng ký hiệu ứng âm thanh: [giây, loại, âm lượng]
