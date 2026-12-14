// Pantone TCX Textile reference table + perceptual CIE Lab matcher for offline photo analysis
(function (global) {
  const PANTONE_TCX_SWATCHES = [
    { code: "PANTONE 11-0601 TCX", name: "Bright White", ru: "Ярко-белый", hex: "#F4F5F0" },
    { code: "PANTONE 11-4800 TCX", name: "Blanc de Blanc", ru: "Молочно-белый", hex: "#E7E9E7" },
    { code: "PANTONE 11-0105 TCX", name: "Antique White", ru: "Слоновая кость", hex: "#EDE3D2" },
    { code: "PANTONE 11-0701 TCX", name: "Whisper White", ru: "Светлый кремовый", hex: "#EDE6DE" },
    { code: "PANTONE 12-0704 TCX", name: "Seedpearl", ru: "Жемчужный", hex: "#E6DAC4" },
    { code: "PANTONE 13-1008 TCX", name: "Sand", ru: "Песочный", hex: "#CCB390" },
    { code: "PANTONE 14-1118 TCX", name: "Beige", ru: "Бежевый", hex: "#D5B895" },
    { code: "PANTONE 15-1216 TCX", name: "Warm Taupe", ru: "Тёплый серо-бежевый", hex: "#AF9483" },
    { code: "PANTONE 16-1326 TCX", name: "Tan", ru: "Светло-коричневый", hex: "#B68A66" },
    { code: "PANTONE 17-1227 TCX", name: "Cafe Au Lait", ru: "Кофе с молоком", hex: "#947764" },
    { code: "PANTONE 18-1142 TCX", name: "Bistre", ru: "Тёмно-коричневый", hex: "#6F4E37" },
    { code: "PANTONE 19-1116 TCX", name: "Espresso", ru: "Эспрессо", hex: "#36231E" },
    { code: "PANTONE 13-0859 TCX", name: "Lemon Chrome", ru: "Лимонно-жёлтый", hex: "#FFC800" },
    { code: "PANTONE 12-0752 TCX", name: "Buttercup", ru: "Ярко-жёлтый", hex: "#FAE03C" },
    { code: "PANTONE 14-0848 TCX", name: "Mimosa", ru: "Жёлтая мимоза", hex: "#F0C05A" },
    { code: "PANTONE 15-0953 TCX", name: "Saffron", ru: "Шафрановый", hex: "#FFA500" },
    { code: "PANTONE 16-1356 TCX", name: "Persimmon", ru: "Хурма (оранжевый)", hex: "#E56D3B" },
    { code: "PANTONE 17-1463 TCX", name: "Tangerine Tango", ru: "Мандариновый", hex: "#DD4124" },
    { code: "PANTONE 18-1449 TCX", name: "Terracotta", ru: "Терракотовый", hex: "#A64B38" },
    { code: "PANTONE 18-1664 TCX", name: "Fiery Red", ru: "Алый", hex: "#D01C1F" },
    { code: "PANTONE 19-1664 TCX", name: "True Red", ru: "Классический красный", hex: "#BF1932" },
    { code: "PANTONE 19-1557 TCX", name: "Chili Pepper", ru: "Перцово-красный", hex: "#9B1B30" },
    { code: "PANTONE 19-1725 TCX", name: "Burgundy", ru: "Бордовый", hex: "#64313E" },
    { code: "PANTONE 13-1404 TCX", name: "Pale Blush", ru: "Пудрово-розовый", hex: "#E8C3B9" },
    { code: "PANTONE 14-1909 TCX", name: "Rosewater", ru: "Нежно-розовый", hex: "#F1BBD5" },
    { code: "PANTONE 16-1731 TCX", name: "Strawberry Ice", ru: "Клубнично-розовый", hex: "#E77C8D" },
    { code: "PANTONE 17-2034 TCX", name: "Pink Yarrow", ru: "Ярко-розовый", hex: "#CE3175" },
    { code: "PANTONE 18-2120 TCX", name: "Honeysuckle", ru: "Малиново-розовый", hex: "#D65076" },
    { code: "PANTONE 15-3620 TCX", name: "Lavender", ru: "Лавандовый", hex: "#AFA4CE" },
    { code: "PANTONE 18-3838 TCX", name: "Ultra Violet", ru: "Фиолетовый", hex: "#5F4B8B" },
    { code: "PANTONE 19-3526 TCX", name: "Eggplant", ru: "Баклажановый", hex: "#4D334E" },
    { code: "PANTONE 13-4409 TCX", name: "Sky Blue", ru: "Небесно-голубой", hex: "#A2C4E0" },
    { code: "PANTONE 15-4020 TCX", name: "Cerulean", ru: "Голубой", hex: "#9BB7D4" },
    { code: "PANTONE 17-4041 TCX", name: "Marina", ru: "Ярко-синий", hex: "#4F84C4" },
    { code: "PANTONE 19-4052 TCX", name: "Classic Blue", ru: "Классический синий", hex: "#0F4C81" },
    { code: "PANTONE 19-4028 TCX", name: "Indigo", ru: "Индиго", hex: "#2E4D6B" },
    { code: "PANTONE 19-3921 TCX", name: "Navy Blazer", ru: "Тёмно-синий", hex: "#282D3C" },
    { code: "PANTONE 14-4811 TCX", name: "Aqua Sky", ru: "Аквамариновый", hex: "#7BC4C4" },
    { code: "PANTONE 17-4919 TCX", name: "Teal", ru: "Бирюзово-зелёный", hex: "#3B7D82" },
    { code: "PANTONE 13-0220 TCX", name: "Pistachio Green", ru: "Фисташковый", hex: "#B5C99A" },
    { code: "PANTONE 15-0343 TCX", name: "Greenery", ru: "Светло-зелёный", hex: "#88B04B" },
    { code: "PANTONE 17-5641 TCX", name: "Emerald", ru: "Изумрудный", hex: "#009B77" },
    { code: "PANTONE 18-0430 TCX", name: "Olive Night", ru: "Оливковый", hex: "#535645" },
    { code: "PANTONE 19-5420 TCX", name: "Forest Green", ru: "Хвойно-зелёный", hex: "#2A4B3C" },
    { code: "PANTONE 14-4102 TCX", name: "Glacier Gray", ru: "Светло-серый", hex: "#C5C6C7" },
    { code: "PANTONE 16-3802 TCX", name: "Ash", ru: "Пепельно-серый", hex: "#A09F9C" },
    { code: "PANTONE 18-0201 TCX", name: "Castlerock", ru: "Графитовый серый", hex: "#5F5E62" },
    { code: "PANTONE 19-4005 TCX", name: "Jet Black", ru: "Глубокий чёрный", hex: "#1B1B1D" }
  ];

  function hexToRgb(hex) {
    const clean = hex.replace("#", "");
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16)
    ];
  }

  function rgbToHex(r, g, b) {
    return (
      "#" +
      [r, g, b]
        .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"))
        .join("")
        .toUpperCase()
    );
  }

  function rgbToLab(r, g, b) {
    let [sr, sg, sb] = [r / 255, g / 255, b / 255].map((c) =>
      c > 0.04045 ? Math.pow((c + 0.055) / 1.055, 2.4) : c / 12.92
    );
    let x = (sr * 0.4124 + sg * 0.3576 + sb * 0.1805) / 0.95047;
    let y = (sr * 0.2126 + sg * 0.7152 + sb * 0.0722) / 1.0;
    let z = (sr * 0.0193 + sg * 0.1192 + sb * 0.9505) / 1.08883;
    [x, y, z] = [x, y, z].map((v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116));
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  }

  const PRECOMPUTED = PANTONE_TCX_SWATCHES.map((s) => {
    const [r, g, b] = hexToRgb(s.hex);
    return { ...s, lab: rgbToLab(r, g, b) };
  });

  function nearestPantone(r, g, b) {
    const lab = rgbToLab(r, g, b);
    let best = PRECOMPUTED[0];
    let bestDist = Infinity;
    for (const s of PRECOMPUTED) {
      const dl = lab[0] - s.lab[0];
      const da = lab[1] - s.lab[1];
      const db = lab[2] - s.lab[2];
      const dist = dl * dl + da * da + db * db;
      if (dist < bestDist) {
        bestDist = dist;
        best = s;
      }
    }
    return best;
  }

  function analyzeImageOffline(imgElement) {
    const size = 96;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(imgElement, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);

    const buckets = new Map();
    let total = 0;

    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      // Quantize into 24-step buckets so similar shades merge naturally
      const kr = Math.round(r / 24) * 24;
      const kg = Math.round(g / 24) * 24;
      const kb = Math.round(b / 24) * 24;
      const key = `${kr},${kg},${kb}`;
      const bucket = buckets.get(key) || { rSum: 0, gSum: 0, bSum: 0, count: 0 };
      bucket.rSum += r;
      bucket.gSum += g;
      bucket.bSum += b;
      bucket.count += 1;
      buckets.set(key, bucket);
      total += 1;
    }

    const sorted = Array.from(buckets.values()).sort((a, b) => b.count - a.count);
    const mergedByPantone = new Map();

    for (const b of sorted) {
      const avgR = b.rSum / b.count;
      const avgG = b.gSum / b.count;
      const avgB = b.bSum / b.count;
      const pantone = nearestPantone(avgR, avgG, avgB);
      const existing = mergedByPantone.get(pantone.code) || {
        pantone,
        rSum: 0,
        gSum: 0,
        bSum: 0,
        count: 0
      };
      existing.rSum += b.rSum;
      existing.gSum += b.gSum;
      existing.bSum += b.bSum;
      existing.count += b.count;
      mergedByPantone.set(pantone.code, existing);
    }

    const clusters = Array.from(mergedByPantone.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const swatches = clusters.map((c, idx) => {
      const hex = rgbToHex(c.rSum / c.count, c.gSum / c.count, c.bSum / c.count);
      const sharePercent = Math.max(1, Math.round((c.count / Math.max(1, total)) * 100));
      return {
        elementName: idx === 0 ? "Фон (основной цвет)" : `Оттенок узора №${idx}`,
        pantoneCode: c.pantone.code,
        pantoneName: c.pantone.name,
        russianColorName: c.pantone.ru,
        hex,
        sharePercent
      };
    });

    const bg = swatches[0] || {
      elementName: "Фон",
      pantoneCode: "PANTONE 11-0601 TCX",
      pantoneName: "Bright White",
      russianColorName: "Ярко-белый",
      hex: "#F4F5F0",
      sharePercent: 100
    };
    const elements = swatches.slice(1);
    const desc = elements.length
      ? `Основной тон: ${bg.russianColorName} (${bg.sharePercent}%), дополнительные оттенки: ${elements.map((e) => e.russianColorName.toLowerCase()).join(", ")}.`
      : `Однотонное полотно: ${bg.russianColorName}.`;

    return {
      overallDescription: desc,
      backgroundSwatch: bg,
      elementSwatches: elements
    };
  }

  global.PortnyazhkaPantone = {
    analyzeImageOffline
  };
})(window);
