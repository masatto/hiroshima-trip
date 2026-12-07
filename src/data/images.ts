import type { SpotImage } from "./types";

/**
 * 候補ごとの写真（Wikimedia Commons の自由ライセンス画像）。
 * 表示を安定させるため（Commons への直接アクセスは混雑時に 429 になる）、scripts/localize-images.py で
 * 用途に合わせた幅（640・1280px）の WebP に変換し、public/images/spots/ から配信している（メタデータは削除）。
 * sourceUrl は元のファイルページ。写真を差し替えるときは scripts/image-sources.json を編集して
 *   python3 scripts/localize-images.py && node scripts/apply-local-images.mjs
 * 写真がない候補はキーを省略すると絵文字のプレースホルダーになる。
 */
export const SPOT_IMAGES: Record<string, SpotImage> = {
  "atomic-bomb-dome": {
    src: "/images/spots/atomic-bomb-dome-1280.webp",
    credit: "DXR",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Atomic_Bomb_Dome_and_Motoyaso_River,_Hiroshima,_Northwest_view_20190417_1.jpg",
    srcSet: [
      { w: 640, url: "/images/spots/atomic-bomb-dome-640.webp" },
      { w: 1280, url: "/images/spots/atomic-bomb-dome-1280.webp" },
    ],
    ratio: 1.555,
  },
  "peace-park": {
    src: "/images/spots/peace-park-1280.webp",
    credit: "DXR",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Peace_Memorial_Park_and_Cenotaph,_Hiroshima,_South_view_20190417_1.jpg",
    srcSet: [
      { w: 640, url: "/images/spots/peace-park-640.webp" },
      { w: 1280, url: "/images/spots/peace-park-1280.webp" },
    ],
    ratio: 1.778,
  },
  "peace-museum": {
    src: "/images/spots/peace-museum-1280.webp",
    credit: "Jakub Hałun",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Hiroshima_Peace_Memorial_Museum,_20240817_0829_4208.jpg",
    srcSet: [
      { w: 640, url: "/images/spots/peace-museum-640.webp" },
      { w: 1280, url: "/images/spots/peace-museum-1280.webp" },
    ],
    ratio: 2.278,
  },
  "hiroshima-castle": {
    src: "/images/spots/hiroshima-castle-1280.webp",
    credit: "DXR",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Keep,_Hiroshima_Castle,_South_view_20190417_2.jpg",
    srcSet: [
      { w: 640, url: "/images/spots/hiroshima-castle-640.webp" },
      { w: 1280, url: "/images/spots/hiroshima-castle-1280.webp" },
    ],
    ratio: 1.455,
  },
  "shukkeien": {
    src: "/images/spots/shukkeien-1280.webp",
    credit: "Jakub Hałun",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:20100722_Hiroshima_Shukkeien_4387.jpg",
    srcSet: [
      { w: 640, url: "/images/spots/shukkeien-640.webp" },
      { w: 1280, url: "/images/spots/shukkeien-1280.webp" },
    ],
    ratio: 1.506,
  },
  "orizuru-tower": {
    src: "/images/spots/orizuru-tower-1280.webp",
    credit: "Taisyo",
    license: "CC BY 3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:HIROSHIMA_ORIZURU_TOWER_2016-0923-1.jpg",
    srcSet: [
      { w: 640, url: "/images/spots/orizuru-tower-640.webp" },
      { w: 1280, url: "/images/spots/orizuru-tower-1280.webp" },
    ],
    ratio: 1.778,
  },
  "dreamination": {
    src: "/images/spots/dreamination-1280.webp",
    credit: "warabi hatogaya",
    license: "CC BY 3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Hiroshima_Dreamination_-_1.jpg",
    srcSet: [
      { w: 640, url: "/images/spots/dreamination-640.webp" },
      { w: 1280, url: "/images/spots/dreamination-1280.webp" },
    ],
    ratio: 1.333,
  },
  "ujina-port": {
    src: "/images/spots/ujina-port-1280.webp",
    credit: "full moon",
    license: "CC BY 3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Port_of_Hiroshima,_Ujina_01.jpg",
    srcSet: [
      { w: 640, url: "/images/spots/ujina-port-640.webp" },
      { w: 1280, url: "/images/spots/ujina-port-1280.webp" },
    ],
    ratio: 1.333,
  },
  "itsukushima": {
    src: "/images/spots/itsukushima-1280.webp",
    credit: "Jakub Hałun",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Itsukushima-jinja_torii_at_sunset,_Miyajima,_Japan,_20240816_1812_4144.jpg",
    srcSet: [
      { w: 640, url: "/images/spots/itsukushima-640.webp" },
      { w: 1280, url: "/images/spots/itsukushima-1280.webp" },
    ],
    ratio: 1.499,
  },
  "deer": {
    src: "/images/spots/deer-1280.webp",
    credit: "Jakub Hałun",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Sika_deer_on_Miyajima_island,_Japan,_20240816_1749_4103.jpg",
    srcSet: [
      { w: 640, url: "/images/spots/deer-640.webp" },
      { w: 1280, url: "/images/spots/deer-1280.webp" },
    ],
    ratio: 1.497,
  },
  "misen": {
    src: "/images/spots/misen-1280.webp",
    credit: "Naokijp",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Miyajima_Ropeway,_Momijidani_Line_001.jpg",
    srcSet: [
      { w: 640, url: "/images/spots/misen-640.webp" },
      { w: 1280, url: "/images/spots/misen-1280.webp" },
    ],
    ratio: 1.501,
  },
  "miyajima-cafe": {
    src: "/images/spots/miyajima-cafe-1280.webp",
    credit: "さかおり",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Machiya_street._Miyajima.jpg",
    srcSet: [
      { w: 640, url: "/images/spots/miyajima-cafe-640.webp" },
      { w: 1280, url: "/images/spots/miyajima-cafe-1280.webp" },
    ],
    ratio: 1.501,
  },
  "onomichi": {
    src: "/images/spots/onomichi-1280.webp",
    credit: "そらみみ",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:View_of_Onomichi_Bridge_and_Onomichi_Channel_near_Senkoji_Temple.jpg",
    srcSet: [
      { w: 640, url: "/images/spots/onomichi-640.webp" },
      { w: 1280, url: "/images/spots/onomichi-1280.webp" },
    ],
    ratio: 1.333,
  },
  "yamato-museum": {
    src: "/images/spots/yamato-museum-1280.webp",
    credit: "そらみみ",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Yamato_Museum_and_Kure_Central_Pier_from_Yamato_Wharf.jpg",
    srcSet: [
      { w: 640, url: "/images/spots/yamato-museum-640.webp" },
      { w: 1280, url: "/images/spots/yamato-museum-1280.webp" },
    ],
    ratio: 1.333,
  },
  "kintaikyo": {
    src: "/images/spots/kintaikyo-1280.webp",
    credit: "Sailko",
    license: "CC BY 3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Iwakuni,_ponte_kintai-kyo,_11.jpg",
    srcSet: [
      { w: 640, url: "/images/spots/kintaikyo-640.webp" },
      { w: 1280, url: "/images/spots/kintaikyo-1280.webp" },
    ],
    ratio: 1.501,
  },
  "okonomiyaki": {
    src: "/images/spots/okonomiyaki-1280.webp",
    credit: "Ajay Suresh from New York, NY, USA",
    license: "CC BY 2.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Hiroshima-Style_Okonomiyaki_(40283556800).jpg",
    srcSet: [
      { w: 640, url: "/images/spots/okonomiyaki-640.webp" },
      { w: 1280, url: "/images/spots/okonomiyaki-1280.webp" },
    ],
    ratio: 1.333,
  },
  "tsukemen": {
    src: "/images/spots/tsukemen-1280.webp",
    credit: "hirotomo t",
    license: "CC BY-SA 2.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Hiroshima_tsukemen_-_flickr_4868018529_14936dc677_o.jpg",
    srcSet: [
      { w: 640, url: "/images/spots/tsukemen-640.webp" },
      { w: 1280, url: "/images/spots/tsukemen-1280.webp" },
    ],
    ratio: 1.339,
  },
  "grilled-oysters": {
    src: "/images/spots/grilled-oysters-1280.webp",
    credit: "Daderot",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Grilled_oysters_Food_in_Miyajima_-_DSC02189.JPG",
    srcSet: [
      { w: 640, url: "/images/spots/grilled-oysters-640.webp" },
      { w: 1280, url: "/images/spots/grilled-oysters-1280.webp" },
    ],
    ratio: 1.333,
  },
  // 宇品の牡蠣小屋そのものの自由利用可能な写真が見つからないため、殻付き牡蠣を焼く様子の写真を使用
  "kaki-goya": {
    src: "/images/spots/kaki-goya-1280.webp",
    credit: "Rog01",
    license: "CC BY-SA 2.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:2012-04-15_Grilling_oysters_at_Miyajima.jpg",
    srcSet: [
      { w: 640, url: "/images/spots/kaki-goya-640.webp" },
      { w: 1280, url: "/images/spots/kaki-goya-1280.webp" },
    ],
    ratio: 1.504,
  },
  "anagomeshi": {
    src: "/images/spots/anagomeshi-1280.webp",
    credit: "くろふね",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:%E5%AE%AE%E5%B3%B6%E5%8F%A3%E6%A1%9F%E6%A9%8B%E3%81%82%E3%81%AA%E3%81%94%E3%82%81%E3%81%97%EF%BC%88%E5%AE%AE%E5%B3%B6%E5%8F%A3%E9%A7%85%EF%BC%89.jpg",
    srcSet: [
      { w: 640, url: "/images/spots/anagomeshi-640.webp" },
      { w: 1280, url: "/images/spots/anagomeshi-1280.webp" },
    ],
    ratio: 1.497,
  },
  "momiji-manju": {
    src: "/images/spots/momiji-manju-1280.webp",
    credit: "Ocdp",
    license: "CC0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Momiji_manj%C5%AB_001.jpg",
    srcSet: [
      { w: 640, url: "/images/spots/momiji-manju-640.webp" },
      { w: 1280, url: "/images/spots/momiji-manju-1280.webp" },
    ],
    ratio: 1.778,
  },
  "shirunashi": {
    src: "/images/spots/shirunashi-1280.webp",
    credit: "くろふね",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:%E5%BA%83%E5%B3%B6%E5%BC%8F%E6%B1%81%E3%81%AA%E3%81%97%E6%8B%85%E6%8B%85%E9%BA%BA%EF%BC%88%E6%B1%81%E3%81%AA%E3%81%97%E6%8B%85%E6%8B%85%E9%BA%BA%E5%B0%82%E9%96%80%E3%82%AD%E3%83%B3%E3%82%B0%E8%BB%92%E4%B8%AD%E9%87%8E%E5%BA%97%EF%BC%8920230303-P1023689.jpg",
    srcSet: [
      { w: 640, url: "/images/spots/shirunashi-640.webp" },
      { w: 1280, url: "/images/spots/shirunashi-1280.webp" },
    ],
    ratio: 1.333,
  },
  "hiroshima-ramen": {
    src: "/images/spots/hiroshima-ramen-1280.webp",
    credit: "Naocchi",
    license: "CC BY-SA 3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Hiroshima_Ramen.jpg",
    srcSet: [
      { w: 640, url: "/images/spots/hiroshima-ramen-640.webp" },
      { w: 1280, url: "/images/spots/hiroshima-ramen-1280.webp" },
    ],
    ratio: 1.333,
  },
  "hondori": {
    src: "/images/spots/hondori-1280.webp",
    credit: "そらみみ",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Hiroshima-Hondori_Shopping_Street_at_dusk.jpg",
    srcSet: [
      { w: 640, url: "/images/spots/hondori-640.webp" },
      { w: 1280, url: "/images/spots/hondori-1280.webp" },
    ],
    ratio: 1.333,
  },
  "hiroshima-station": {
    src: "/images/spots/hiroshima-station-1280.webp",
    credit: "Sashimiteishoku",
    license: "CC0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Hiroshima_Station_minamoa_ticket_gate.jpg",
    srcSet: [
      { w: 640, url: "/images/spots/hiroshima-station-640.webp" },
      { w: 1280, url: "/images/spots/hiroshima-station-1280.webp" },
    ],
    ratio: 1.333,
  },
  "etajima-island": {
    src: "/images/spots/etajima-island-1280.webp",
    credit: "田村淳",
    license: "CC BY 3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Okimicho_Okadaio,_Etajima,_Hiroshima_Prefecture_737-2311,_Japan_-_panoramio.jpg",
    srcSet: [
      { w: 640, url: "/images/spots/etajima-island-640.webp" },
      { w: 1280, url: "/images/spots/etajima-island-1280.webp" },
    ],
    ratio: 1.333,
  },
  "kure": {
    src: "/images/spots/kure-1280.webp",
    credit: "TRJN",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Alley-Karasukojima.JPG",
    srcSet: [
      { w: 640, url: "/images/spots/kure-640.webp" },
      { w: 1280, url: "/images/spots/kure-1280.webp" },
    ],
    ratio: 1.333,
  },
  "takehara": {
    src: "/images/spots/takehara-1280.webp",
    credit: "Kzaral",
    license: "CC BY 2.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Takehara,_Hiroshima_-_8408956222.jpg",
    srcSet: [
      { w: 640, url: "/images/spots/takehara-640.webp" },
      { w: 1280, url: "/images/spots/takehara-1280.webp" },
    ],
    ratio: 1.333,
  },
  "izakaya": {
    src: "/images/spots/izakaya-960.webp",
    credit: "Frodogaleana",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Restaurante_en_Hiroshima_durante_la_noche.jpg",
    srcSet: [
      { w: 640, url: "/images/spots/izakaya-640.webp" },
      { w: 960, url: "/images/spots/izakaya-960.webp" },
    ],
    ratio: 0.750,
  },
  "omotesando": {
    src: "/images/spots/omotesando-1280.webp",
    credit: "Daderot",
    license: "CC0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Evening_shops,_Miyajima_-_DSC02522.JPG",
    srcSet: [
      { w: 640, url: "/images/spots/omotesando-640.webp" },
      { w: 1280, url: "/images/spots/omotesando-1280.webp" },
    ],
    ratio: 1.333,
  },
  // 12/28 の表紙（原爆ドームの写真はスポットの写真として残し、「Where my story began.」には街と川の風景を合わせる）
  "hiroshima-river": {
    src: "/images/spots/hiroshima-river-1280.webp",
    credit: "DimiTalen",
    license: "CC0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Looking_up_the_Kyobashi_River_from_Inario_Bridge,_Hiroshima,_2016.jpg",
    srcSet: [
      { w: 640, url: "/images/spots/hiroshima-river-640.webp" },
      { w: 1280, url: "/images/spots/hiroshima-river-1280.webp" },
    ],
    ratio: 1.504,
    focus: "50% 55%",
    caption: { ja: "京橋川（12/28 の表紙）", ko: "교바시강 (12/28 표지)" },
  },
  // 12/29 の表紙（大鳥居の写真はホーム・厳島神社の項目で使うため、表紙は五重塔にして重複を減らす）
  "miyajima-pagoda": {
    src: "/images/spots/miyajima-pagoda-1280.webp",
    credit: "Winniepix",
    license: "CC BY 2.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:The_five-storey_pagoda_on_Miyajima_Island_(53621201124).jpg",
    srcSet: [
      { w: 640, url: "/images/spots/miyajima-pagoda-640.webp" },
      { w: 1280, url: "/images/spots/miyajima-pagoda-1280.webp" },
    ],
    ratio: 0.667,
    focus: "50% 30%",
    caption: { ja: "宮島・五重塔（12/29 の表紙）", ko: "미야지마 오층탑 (12/29 표지)" },
  },
};
