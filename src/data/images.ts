import type { SpotImage } from "./types";

/**
 * 候補ごとの写真（Wikimedia Commons）。
 * src は Commons API (imageinfo) が返したサムネイルURLをそのまま使用している。
 * 写真がない候補はキーを省略すると絵文字のプレースホルダーになる。
 */
export const SPOT_IMAGES: Record<string, SpotImage> = {
  "atomic-bomb-dome": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fd/Atomic_Bomb_Dome_and_Motoyaso_River%2C_Hiroshima%2C_Northwest_view_20190417_1.jpg/960px-Atomic_Bomb_Dome_and_Motoyaso_River%2C_Hiroshima%2C_Northwest_view_20190417_1.jpg",
    credit: "DXR",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Atomic_Bomb_Dome_and_Motoyaso_River,_Hiroshima,_Northwest_view_20190417_1.jpg",
    srcSet: [
      { w: 960, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fd/Atomic_Bomb_Dome_and_Motoyaso_River%2C_Hiroshima%2C_Northwest_view_20190417_1.jpg/960px-Atomic_Bomb_Dome_and_Motoyaso_River%2C_Hiroshima%2C_Northwest_view_20190417_1.jpg" },
      { w: 1280, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fd/Atomic_Bomb_Dome_and_Motoyaso_River%2C_Hiroshima%2C_Northwest_view_20190417_1.jpg/1280px-Atomic_Bomb_Dome_and_Motoyaso_River%2C_Hiroshima%2C_Northwest_view_20190417_1.jpg" },
    ],
    ratio: 1.556,
  },
  "peace-park": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8e/Peace_Memorial_Park_and_Cenotaph%2C_Hiroshima%2C_South_view_20190417_1.jpg/960px-Peace_Memorial_Park_and_Cenotaph%2C_Hiroshima%2C_South_view_20190417_1.jpg",
    credit: "DXR",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Peace_Memorial_Park_and_Cenotaph,_Hiroshima,_South_view_20190417_1.jpg",
    srcSet: [
      { w: 960, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8e/Peace_Memorial_Park_and_Cenotaph%2C_Hiroshima%2C_South_view_20190417_1.jpg/960px-Peace_Memorial_Park_and_Cenotaph%2C_Hiroshima%2C_South_view_20190417_1.jpg" },
      { w: 1280, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8e/Peace_Memorial_Park_and_Cenotaph%2C_Hiroshima%2C_South_view_20190417_1.jpg/1280px-Peace_Memorial_Park_and_Cenotaph%2C_Hiroshima%2C_South_view_20190417_1.jpg" },
    ],
    ratio: 1.778,
  },
  "peace-museum": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9e/Hiroshima_Peace_Memorial_Museum%2C_20240817_0829_4208.jpg/960px-Hiroshima_Peace_Memorial_Museum%2C_20240817_0829_4208.jpg",
    credit: "Jakub Hałun",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Hiroshima_Peace_Memorial_Museum,_20240817_0829_4208.jpg",
    srcSet: [
      { w: 960, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9e/Hiroshima_Peace_Memorial_Museum%2C_20240817_0829_4208.jpg/960px-Hiroshima_Peace_Memorial_Museum%2C_20240817_0829_4208.jpg" },
      { w: 1280, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9e/Hiroshima_Peace_Memorial_Museum%2C_20240817_0829_4208.jpg/1280px-Hiroshima_Peace_Memorial_Museum%2C_20240817_0829_4208.jpg" },
    ],
    ratio: 2.277,
  },
  "hiroshima-castle": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/17/Keep%2C_Hiroshima_Castle%2C_South_view_20190417_2.jpg/960px-Keep%2C_Hiroshima_Castle%2C_South_view_20190417_2.jpg",
    credit: "DXR",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Keep,_Hiroshima_Castle,_South_view_20190417_2.jpg",
    srcSet: [
      { w: 960, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/17/Keep%2C_Hiroshima_Castle%2C_South_view_20190417_2.jpg/960px-Keep%2C_Hiroshima_Castle%2C_South_view_20190417_2.jpg" },
      { w: 1280, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/17/Keep%2C_Hiroshima_Castle%2C_South_view_20190417_2.jpg/1280px-Keep%2C_Hiroshima_Castle%2C_South_view_20190417_2.jpg" },
    ],
    ratio: 1.454,
  },
  "shukkeien": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/33/20100722_Hiroshima_Shukkeien_4387.jpg/960px-20100722_Hiroshima_Shukkeien_4387.jpg",
    credit: "Jakub Hałun",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:20100722_Hiroshima_Shukkeien_4387.jpg",
    srcSet: [
      { w: 960, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/33/20100722_Hiroshima_Shukkeien_4387.jpg/960px-20100722_Hiroshima_Shukkeien_4387.jpg" },
      { w: 1280, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/33/20100722_Hiroshima_Shukkeien_4387.jpg/1280px-20100722_Hiroshima_Shukkeien_4387.jpg" },
    ],
    ratio: 1.506,
  },
  "orizuru-tower": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ae/HIROSHIMA_ORIZURU_TOWER_2016-0923-1.jpg/960px-HIROSHIMA_ORIZURU_TOWER_2016-0923-1.jpg",
    credit: "Taisyo",
    license: "CC BY 3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:HIROSHIMA_ORIZURU_TOWER_2016-0923-1.jpg",
    srcSet: [
      { w: 960, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ae/HIROSHIMA_ORIZURU_TOWER_2016-0923-1.jpg/960px-HIROSHIMA_ORIZURU_TOWER_2016-0923-1.jpg" },
      { w: 1280, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ae/HIROSHIMA_ORIZURU_TOWER_2016-0923-1.jpg/1280px-HIROSHIMA_ORIZURU_TOWER_2016-0923-1.jpg" },
    ],
    ratio: 1.778,
  },
  "dreamination": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8b/Hiroshima_Dreamination_-_1.jpg/960px-Hiroshima_Dreamination_-_1.jpg",
    credit: "warabi hatogaya",
    license: "CC BY 3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Hiroshima_Dreamination_-_1.jpg",
    srcSet: [
      { w: 960, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8b/Hiroshima_Dreamination_-_1.jpg/960px-Hiroshima_Dreamination_-_1.jpg" },
      { w: 1280, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8b/Hiroshima_Dreamination_-_1.jpg/1280px-Hiroshima_Dreamination_-_1.jpg" },
    ],
    ratio: 1.333,
  },
  "ujina-port": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b8/Port_of_Hiroshima%2C_Ujina_01.jpg/960px-Port_of_Hiroshima%2C_Ujina_01.jpg",
    credit: "full moon",
    license: "CC BY 3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Port_of_Hiroshima,_Ujina_01.jpg",
    srcSet: [
      { w: 960, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b8/Port_of_Hiroshima%2C_Ujina_01.jpg/960px-Port_of_Hiroshima%2C_Ujina_01.jpg" },
      { w: 1280, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b8/Port_of_Hiroshima%2C_Ujina_01.jpg/1280px-Port_of_Hiroshima%2C_Ujina_01.jpg" },
    ],
    ratio: 1.333,
  },
  "itsukushima": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b1/Itsukushima-jinja_torii_at_sunset%2C_Miyajima%2C_Japan%2C_20240816_1812_4144.jpg/960px-Itsukushima-jinja_torii_at_sunset%2C_Miyajima%2C_Japan%2C_20240816_1812_4144.jpg",
    credit: "Jakub Hałun",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Itsukushima-jinja_torii_at_sunset,_Miyajima,_Japan,_20240816_1812_4144.jpg",
    srcSet: [
      { w: 960, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b1/Itsukushima-jinja_torii_at_sunset%2C_Miyajima%2C_Japan%2C_20240816_1812_4144.jpg/960px-Itsukushima-jinja_torii_at_sunset%2C_Miyajima%2C_Japan%2C_20240816_1812_4144.jpg" },
      { w: 1280, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b1/Itsukushima-jinja_torii_at_sunset%2C_Miyajima%2C_Japan%2C_20240816_1812_4144.jpg/1280px-Itsukushima-jinja_torii_at_sunset%2C_Miyajima%2C_Japan%2C_20240816_1812_4144.jpg" },
    ],
    ratio: 1.498,
  },
  "deer": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a7/Sika_deer_on_Miyajima_island%2C_Japan%2C_20240816_1749_4103.jpg/960px-Sika_deer_on_Miyajima_island%2C_Japan%2C_20240816_1749_4103.jpg",
    credit: "Jakub Hałun",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Sika_deer_on_Miyajima_island,_Japan,_20240816_1749_4103.jpg",
    srcSet: [
      { w: 960, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a7/Sika_deer_on_Miyajima_island%2C_Japan%2C_20240816_1749_4103.jpg/960px-Sika_deer_on_Miyajima_island%2C_Japan%2C_20240816_1749_4103.jpg" },
      { w: 1280, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a7/Sika_deer_on_Miyajima_island%2C_Japan%2C_20240816_1749_4103.jpg/1280px-Sika_deer_on_Miyajima_island%2C_Japan%2C_20240816_1749_4103.jpg" },
    ],
    ratio: 1.498,
  },
  "misen": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6f/Miyajima_Ropeway%2C_Momijidani_Line_001.jpg/960px-Miyajima_Ropeway%2C_Momijidani_Line_001.jpg",
    credit: "Naokijp",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Miyajima_Ropeway,_Momijidani_Line_001.jpg",
    srcSet: [
      { w: 960, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6f/Miyajima_Ropeway%2C_Momijidani_Line_001.jpg/960px-Miyajima_Ropeway%2C_Momijidani_Line_001.jpg" },
      { w: 1280, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6f/Miyajima_Ropeway%2C_Momijidani_Line_001.jpg/1280px-Miyajima_Ropeway%2C_Momijidani_Line_001.jpg" },
    ],
    ratio: 1.5,
  },
  "miyajima-cafe": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9e/Machiya_street._Miyajima.jpg/960px-Machiya_street._Miyajima.jpg",
    credit: "さかおり",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Machiya_street._Miyajima.jpg",
    srcSet: [
      { w: 960, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9e/Machiya_street._Miyajima.jpg/960px-Machiya_street._Miyajima.jpg" },
      { w: 1280, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9e/Machiya_street._Miyajima.jpg/1280px-Machiya_street._Miyajima.jpg" },
    ],
    ratio: 1.5,
  },
  "onomichi": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3d/View_of_Onomichi_Bridge_and_Onomichi_Channel_near_Senkoji_Temple.jpg/960px-View_of_Onomichi_Bridge_and_Onomichi_Channel_near_Senkoji_Temple.jpg",
    credit: "そらみみ",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:View_of_Onomichi_Bridge_and_Onomichi_Channel_near_Senkoji_Temple.jpg",
    srcSet: [
      { w: 960, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3d/View_of_Onomichi_Bridge_and_Onomichi_Channel_near_Senkoji_Temple.jpg/960px-View_of_Onomichi_Bridge_and_Onomichi_Channel_near_Senkoji_Temple.jpg" },
      { w: 1280, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3d/View_of_Onomichi_Bridge_and_Onomichi_Channel_near_Senkoji_Temple.jpg/1280px-View_of_Onomichi_Bridge_and_Onomichi_Channel_near_Senkoji_Temple.jpg" },
    ],
    ratio: 1.333,
  },
  "yamato-museum": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/40/Yamato_Museum_and_Kure_Central_Pier_from_Yamato_Wharf.jpg/960px-Yamato_Museum_and_Kure_Central_Pier_from_Yamato_Wharf.jpg",
    credit: "そらみみ",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Yamato_Museum_and_Kure_Central_Pier_from_Yamato_Wharf.jpg",
    srcSet: [
      { w: 960, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/40/Yamato_Museum_and_Kure_Central_Pier_from_Yamato_Wharf.jpg/960px-Yamato_Museum_and_Kure_Central_Pier_from_Yamato_Wharf.jpg" },
      { w: 1280, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/40/Yamato_Museum_and_Kure_Central_Pier_from_Yamato_Wharf.jpg/1280px-Yamato_Museum_and_Kure_Central_Pier_from_Yamato_Wharf.jpg" },
    ],
    ratio: 1.333,
  },
  "kintaikyo": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7f/Iwakuni%2C_ponte_kintai-kyo%2C_11.jpg/960px-Iwakuni%2C_ponte_kintai-kyo%2C_11.jpg",
    credit: "Sailko",
    license: "CC BY 3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Iwakuni,_ponte_kintai-kyo,_11.jpg",
    srcSet: [
      { w: 960, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7f/Iwakuni%2C_ponte_kintai-kyo%2C_11.jpg/960px-Iwakuni%2C_ponte_kintai-kyo%2C_11.jpg" },
      { w: 1280, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7f/Iwakuni%2C_ponte_kintai-kyo%2C_11.jpg/1280px-Iwakuni%2C_ponte_kintai-kyo%2C_11.jpg" },
    ],
    ratio: 1.5,
  },
  "okonomiyaki": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9b/Hiroshima-Style_Okonomiyaki_%2840283556800%29.jpg/960px-Hiroshima-Style_Okonomiyaki_%2840283556800%29.jpg",
    credit: "Ajay Suresh from New York, NY, USA",
    license: "CC BY 2.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Hiroshima-Style_Okonomiyaki_(40283556800).jpg",
    srcSet: [
      { w: 960, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9b/Hiroshima-Style_Okonomiyaki_%2840283556800%29.jpg/960px-Hiroshima-Style_Okonomiyaki_%2840283556800%29.jpg" },
      { w: 1280, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9b/Hiroshima-Style_Okonomiyaki_%2840283556800%29.jpg/1280px-Hiroshima-Style_Okonomiyaki_%2840283556800%29.jpg" },
    ],
    ratio: 1.333,
  },
  "tsukemen": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/76/Hiroshima_tsukemen_-_flickr_4868018529_14936dc677_o.jpg/960px-Hiroshima_tsukemen_-_flickr_4868018529_14936dc677_o.jpg",
    credit: "hirotomo t",
    license: "CC BY-SA 2.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Hiroshima_tsukemen_-_flickr_4868018529_14936dc677_o.jpg",
    srcSet: [
      { w: 960, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/76/Hiroshima_tsukemen_-_flickr_4868018529_14936dc677_o.jpg/960px-Hiroshima_tsukemen_-_flickr_4868018529_14936dc677_o.jpg" },
      { w: 1280, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/76/Hiroshima_tsukemen_-_flickr_4868018529_14936dc677_o.jpg/1280px-Hiroshima_tsukemen_-_flickr_4868018529_14936dc677_o.jpg" },
    ],
    ratio: 1.339,
  },
  "grilled-oysters": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/09/Grilled_oysters_Food_in_Miyajima_-_DSC02189.JPG/960px-Grilled_oysters_Food_in_Miyajima_-_DSC02189.JPG",
    credit: "Daderot",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Grilled_oysters_Food_in_Miyajima_-_DSC02189.JPG",
    srcSet: [
      { w: 960, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/09/Grilled_oysters_Food_in_Miyajima_-_DSC02189.JPG/960px-Grilled_oysters_Food_in_Miyajima_-_DSC02189.JPG" },
      { w: 1280, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/09/Grilled_oysters_Food_in_Miyajima_-_DSC02189.JPG/1280px-Grilled_oysters_Food_in_Miyajima_-_DSC02189.JPG" },
    ],
    ratio: 1.333,
  },
  // 宇品の牡蠣小屋そのものの自由利用可能な写真が見つからないため、殻付き牡蠣を焼く様子の写真を使用
  "kaki-goya": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3e/2012-04-15_Grilling_oysters_at_Miyajima.jpg/960px-2012-04-15_Grilling_oysters_at_Miyajima.jpg",
    credit: "Rog01",
    license: "CC BY-SA 2.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:2012-04-15_Grilling_oysters_at_Miyajima.jpg",
    srcSet: [
      { w: 960, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3e/2012-04-15_Grilling_oysters_at_Miyajima.jpg/960px-2012-04-15_Grilling_oysters_at_Miyajima.jpg" },
      { w: 1280, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3e/2012-04-15_Grilling_oysters_at_Miyajima.jpg/1280px-2012-04-15_Grilling_oysters_at_Miyajima.jpg" },
    ],
    ratio: 1.503,
  },
  "anagomeshi": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/09/%E5%AE%AE%E5%B3%B6%E5%8F%A3%E6%A1%9F%E6%A9%8B%E3%81%82%E3%81%AA%E3%81%94%E3%82%81%E3%81%97%EF%BC%88%E5%AE%AE%E5%B3%B6%E5%8F%A3%E9%A7%85%EF%BC%89.jpg/960px-%E5%AE%AE%E5%B3%B6%E5%8F%A3%E6%A1%9F%E6%A9%8B%E3%81%82%E3%81%AA%E3%81%94%E3%82%81%E3%81%97%EF%BC%88%E5%AE%AE%E5%B3%B6%E5%8F%A3%E9%A7%85%EF%BC%89.jpg",
    credit: "くろふね",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:%E5%AE%AE%E5%B3%B6%E5%8F%A3%E6%A1%9F%E6%A9%8B%E3%81%82%E3%81%AA%E3%81%94%E3%82%81%E3%81%97%EF%BC%88%E5%AE%AE%E5%B3%B6%E5%8F%A3%E9%A7%85%EF%BC%89.jpg",
    srcSet: [
      { w: 960, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/09/%E5%AE%AE%E5%B3%B6%E5%8F%A3%E6%A1%9F%E6%A9%8B%E3%81%82%E3%81%AA%E3%81%94%E3%82%81%E3%81%97%EF%BC%88%E5%AE%AE%E5%B3%B6%E5%8F%A3%E9%A7%85%EF%BC%89.jpg/960px-%E5%AE%AE%E5%B3%B6%E5%8F%A3%E6%A1%9F%E6%A9%8B%E3%81%82%E3%81%AA%E3%81%94%E3%82%81%E3%81%97%EF%BC%88%E5%AE%AE%E5%B3%B6%E5%8F%A3%E9%A7%85%EF%BC%89.jpg" },
      { w: 1280, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/09/%E5%AE%AE%E5%B3%B6%E5%8F%A3%E6%A1%9F%E6%A9%8B%E3%81%82%E3%81%AA%E3%81%94%E3%82%81%E3%81%97%EF%BC%88%E5%AE%AE%E5%B3%B6%E5%8F%A3%E9%A7%85%EF%BC%89.jpg/1280px-%E5%AE%AE%E5%B3%B6%E5%8F%A3%E6%A1%9F%E6%A9%8B%E3%81%82%E3%81%AA%E3%81%94%E3%82%81%E3%81%97%EF%BC%88%E5%AE%AE%E5%B3%B6%E5%8F%A3%E9%A7%85%EF%BC%89.jpg" },
    ],
    ratio: 1.497,
  },
  "momiji-manju": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f1/Momiji_manj%C5%AB_001.jpg/960px-Momiji_manj%C5%AB_001.jpg",
    credit: "Ocdp",
    license: "CC0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Momiji_manj%C5%AB_001.jpg",
    srcSet: [
      { w: 960, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f1/Momiji_manj%C5%AB_001.jpg/960px-Momiji_manj%C5%AB_001.jpg" },
      { w: 1280, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f1/Momiji_manj%C5%AB_001.jpg/1280px-Momiji_manj%C5%AB_001.jpg" },
    ],
    ratio: 1.778,
  },
  "shirunashi": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a7/%E5%BA%83%E5%B3%B6%E5%BC%8F%E6%B1%81%E3%81%AA%E3%81%97%E6%8B%85%E6%8B%85%E9%BA%BA%EF%BC%88%E6%B1%81%E3%81%AA%E3%81%97%E6%8B%85%E6%8B%85%E9%BA%BA%E5%B0%82%E9%96%80%E3%82%AD%E3%83%B3%E3%82%B0%E8%BB%92%E4%B8%AD%E9%87%8E%E5%BA%97%EF%BC%8920230303-P1023689.jpg/960px-%E5%BA%83%E5%B3%B6%E5%BC%8F%E6%B1%81%E3%81%AA%E3%81%97%E6%8B%85%E6%8B%85%E9%BA%BA%EF%BC%88%E6%B1%81%E3%81%AA%E3%81%97%E6%8B%85%E6%8B%85%E9%BA%BA%E5%B0%82%E9%96%80%E3%82%AD%E3%83%B3%E3%82%B0%E8%BB%92%E4%B8%AD%E9%87%8E%E5%BA%97%EF%BC%8920230303-P1023689.jpg",
    credit: "くろふね",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:%E5%BA%83%E5%B3%B6%E5%BC%8F%E6%B1%81%E3%81%AA%E3%81%97%E6%8B%85%E6%8B%85%E9%BA%BA%EF%BC%88%E6%B1%81%E3%81%AA%E3%81%97%E6%8B%85%E6%8B%85%E9%BA%BA%E5%B0%82%E9%96%80%E3%82%AD%E3%83%B3%E3%82%B0%E8%BB%92%E4%B8%AD%E9%87%8E%E5%BA%97%EF%BC%8920230303-P1023689.jpg",
    srcSet: [
      { w: 960, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a7/%E5%BA%83%E5%B3%B6%E5%BC%8F%E6%B1%81%E3%81%AA%E3%81%97%E6%8B%85%E6%8B%85%E9%BA%BA%EF%BC%88%E6%B1%81%E3%81%AA%E3%81%97%E6%8B%85%E6%8B%85%E9%BA%BA%E5%B0%82%E9%96%80%E3%82%AD%E3%83%B3%E3%82%B0%E8%BB%92%E4%B8%AD%E9%87%8E%E5%BA%97%EF%BC%8920230303-P1023689.jpg/960px-%E5%BA%83%E5%B3%B6%E5%BC%8F%E6%B1%81%E3%81%AA%E3%81%97%E6%8B%85%E6%8B%85%E9%BA%BA%EF%BC%88%E6%B1%81%E3%81%AA%E3%81%97%E6%8B%85%E6%8B%85%E9%BA%BA%E5%B0%82%E9%96%80%E3%82%AD%E3%83%B3%E3%82%B0%E8%BB%92%E4%B8%AD%E9%87%8E%E5%BA%97%EF%BC%8920230303-P1023689.jpg" },
      { w: 1280, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a7/%E5%BA%83%E5%B3%B6%E5%BC%8F%E6%B1%81%E3%81%AA%E3%81%97%E6%8B%85%E6%8B%85%E9%BA%BA%EF%BC%88%E6%B1%81%E3%81%AA%E3%81%97%E6%8B%85%E6%8B%85%E9%BA%BA%E5%B0%82%E9%96%80%E3%82%AD%E3%83%B3%E3%82%B0%E8%BB%92%E4%B8%AD%E9%87%8E%E5%BA%97%EF%BC%8920230303-P1023689.jpg/1280px-%E5%BA%83%E5%B3%B6%E5%BC%8F%E6%B1%81%E3%81%AA%E3%81%97%E6%8B%85%E6%8B%85%E9%BA%BA%EF%BC%88%E6%B1%81%E3%81%AA%E3%81%97%E6%8B%85%E6%8B%85%E9%BA%BA%E5%B0%82%E9%96%80%E3%82%AD%E3%83%B3%E3%82%B0%E8%BB%92%E4%B8%AD%E9%87%8E%E5%BA%97%EF%BC%8920230303-P1023689.jpg" },
    ],
    ratio: 1.333,
  },
  "hiroshima-ramen": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/aa/Hiroshima_Ramen.jpg/960px-Hiroshima_Ramen.jpg",
    credit: "Naocchi",
    license: "CC BY-SA 3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Hiroshima_Ramen.jpg",
    srcSet: [
      { w: 960, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/aa/Hiroshima_Ramen.jpg/960px-Hiroshima_Ramen.jpg" },
      { w: 1280, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/aa/Hiroshima_Ramen.jpg/1280px-Hiroshima_Ramen.jpg" },
    ],
    ratio: 1.333,
  },
  "hondori": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2e/Hiroshima-Hondori_Shopping_Street_at_dusk.jpg/960px-Hiroshima-Hondori_Shopping_Street_at_dusk.jpg",
    credit: "そらみみ",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Hiroshima-Hondori_Shopping_Street_at_dusk.jpg",
    srcSet: [
      { w: 960, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2e/Hiroshima-Hondori_Shopping_Street_at_dusk.jpg/960px-Hiroshima-Hondori_Shopping_Street_at_dusk.jpg" },
      { w: 1280, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2e/Hiroshima-Hondori_Shopping_Street_at_dusk.jpg/1280px-Hiroshima-Hondori_Shopping_Street_at_dusk.jpg" },
    ],
    ratio: 1.333,
  },
  "hiroshima-station": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bc/Hiroshima_Station_minamoa_ticket_gate.jpg/960px-Hiroshima_Station_minamoa_ticket_gate.jpg",
    credit: "Sashimiteishoku",
    license: "CC0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Hiroshima_Station_minamoa_ticket_gate.jpg",
    srcSet: [
      { w: 960, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bc/Hiroshima_Station_minamoa_ticket_gate.jpg/960px-Hiroshima_Station_minamoa_ticket_gate.jpg" },
      { w: 1280, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bc/Hiroshima_Station_minamoa_ticket_gate.jpg/1280px-Hiroshima_Station_minamoa_ticket_gate.jpg" },
    ],
    ratio: 1.333,
  },
  "etajima-island": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7f/Okimicho_Okadaio%2C_Etajima%2C_Hiroshima_Prefecture_737-2311%2C_Japan_-_panoramio.jpg/960px-Okimicho_Okadaio%2C_Etajima%2C_Hiroshima_Prefecture_737-2311%2C_Japan_-_panoramio.jpg",
    credit: "田村淳",
    license: "CC BY 3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Okimicho_Okadaio,_Etajima,_Hiroshima_Prefecture_737-2311,_Japan_-_panoramio.jpg",
    srcSet: [
      { w: 960, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7f/Okimicho_Okadaio%2C_Etajima%2C_Hiroshima_Prefecture_737-2311%2C_Japan_-_panoramio.jpg/960px-Okimicho_Okadaio%2C_Etajima%2C_Hiroshima_Prefecture_737-2311%2C_Japan_-_panoramio.jpg" },
      { w: 1280, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7f/Okimicho_Okadaio%2C_Etajima%2C_Hiroshima_Prefecture_737-2311%2C_Japan_-_panoramio.jpg/1280px-Okimicho_Okadaio%2C_Etajima%2C_Hiroshima_Prefecture_737-2311%2C_Japan_-_panoramio.jpg" },
    ],
    ratio: 1.333,
  },
  "kure": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f0/Alley-Karasukojima.JPG/960px-Alley-Karasukojima.JPG",
    credit: "TRJN",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Alley-Karasukojima.JPG",
    srcSet: [
      { w: 960, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f0/Alley-Karasukojima.JPG/960px-Alley-Karasukojima.JPG" },
      { w: 1280, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f0/Alley-Karasukojima.JPG/1280px-Alley-Karasukojima.JPG" },
    ],
    ratio: 1.333,
  },
  "takehara": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c1/Takehara%2C_Hiroshima_-_8408956222.jpg/960px-Takehara%2C_Hiroshima_-_8408956222.jpg",
    credit: "Kzaral",
    license: "CC BY 2.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Takehara,_Hiroshima_-_8408956222.jpg",
    srcSet: [
      { w: 960, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c1/Takehara%2C_Hiroshima_-_8408956222.jpg/960px-Takehara%2C_Hiroshima_-_8408956222.jpg" },
      { w: 1280, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c1/Takehara%2C_Hiroshima_-_8408956222.jpg/1280px-Takehara%2C_Hiroshima_-_8408956222.jpg" },
    ],
    ratio: 1.333,
  },
  "izakaya": {
    src: "https://upload.wikimedia.org/wikipedia/commons/c/c6/Restaurante_en_Hiroshima_durante_la_noche.jpg",
    credit: "Frodogaleana",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Restaurante_en_Hiroshima_durante_la_noche.jpg",
    srcSet: [
      { w: 960, url: "https://upload.wikimedia.org/wikipedia/commons/c/c6/Restaurante_en_Hiroshima_durante_la_noche.jpg" },
    ],
    ratio: 0.75,
  },
  "omotesando": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/19/Evening_shops%2C_Miyajima_-_DSC02522.JPG/960px-Evening_shops%2C_Miyajima_-_DSC02522.JPG",
    credit: "Daderot",
    license: "CC0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Evening_shops,_Miyajima_-_DSC02522.JPG",
    srcSet: [
      { w: 960, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/19/Evening_shops%2C_Miyajima_-_DSC02522.JPG/960px-Evening_shops%2C_Miyajima_-_DSC02522.JPG" },
      { w: 1280, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/19/Evening_shops%2C_Miyajima_-_DSC02522.JPG/1280px-Evening_shops%2C_Miyajima_-_DSC02522.JPG" },
    ],
    ratio: 1.333,
  },

  // ── ストーリー用の情景写真（候補カードには使わない） ──
  "scene-river": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c0/Motoyasu-River-1.jpg/960px-Motoyasu-River-1.jpg",
    credit: "Evelyn-rose",
    license: "CC0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Motoyasu-River-1.jpg",
    srcSet: [
      { w: 960, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c0/Motoyasu-River-1.jpg/960px-Motoyasu-River-1.jpg" },
      { w: 1280, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c0/Motoyasu-River-1.jpg/1280px-Motoyasu-River-1.jpg" },
    ],
    ratio: 1.333,
  },
  "scene-river-2": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fe/Motoyasugawa_River_from_Hiroshima_Peace_Memorial_Park_2.jpg/960px-Motoyasugawa_River_from_Hiroshima_Peace_Memorial_Park_2.jpg",
    credit: "そらみみ",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Motoyasugawa_River_from_Hiroshima_Peace_Memorial_Park_2.jpg",
    srcSet: [
      { w: 960, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fe/Motoyasugawa_River_from_Hiroshima_Peace_Memorial_Park_2.jpg/960px-Motoyasugawa_River_from_Hiroshima_Peace_Memorial_Park_2.jpg" },
      { w: 1280, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fe/Motoyasugawa_River_from_Hiroshima_Peace_Memorial_Park_2.jpg/1280px-Motoyasugawa_River_from_Hiroshima_Peace_Memorial_Park_2.jpg" },
    ],
    ratio: 1.333,
  },
  "scene-ferry": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2a/Ono_Strait_and_JR_Miyajima_Ferry.JPG/960px-Ono_Strait_and_JR_Miyajima_Ferry.JPG",
    credit: "そらみみ",
    license: "CC BY-SA 3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Ono_Strait_and_JR_Miyajima_Ferry.JPG",
    srcSet: [
      { w: 960, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2a/Ono_Strait_and_JR_Miyajima_Ferry.JPG/960px-Ono_Strait_and_JR_Miyajima_Ferry.JPG" },
      { w: 1280, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2a/Ono_Strait_and_JR_Miyajima_Ferry.JPG/1280px-Ono_Strait_and_JR_Miyajima_Ferry.JPG" },
    ],
    ratio: 1.333,
  },
  "scene-ferry-2": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/75/JR_Ferry%2C_Miyajima_Maru_001.jpg/960px-JR_Ferry%2C_Miyajima_Maru_001.jpg",
    credit: "Naokijp",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:JR_Ferry,_Miyajima_Maru_001.jpg",
    srcSet: [
      { w: 960, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/75/JR_Ferry%2C_Miyajima_Maru_001.jpg/960px-JR_Ferry%2C_Miyajima_Maru_001.jpg" },
      { w: 1280, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/75/JR_Ferry%2C_Miyajima_Maru_001.jpg/1280px-JR_Ferry%2C_Miyajima_Maru_001.jpg" },
    ],
    ratio: 1.5,
  },
  "scene-torii-night": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6f/MY_-_Great_torii_of_Itsukushima_Shrine_at_night%2C_Miyajima%2C_Japan%2C_2015.jpg/960px-MY_-_Great_torii_of_Itsukushima_Shrine_at_night%2C_Miyajima%2C_Japan%2C_2015.jpg",
    credit: "Josep M. Gracia",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:MY_-_Great_torii_of_Itsukushima_Shrine_at_night,_Miyajima,_Japan,_2015.jpg",
    srcSet: [
      { w: 960, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6f/MY_-_Great_torii_of_Itsukushima_Shrine_at_night%2C_Miyajima%2C_Japan%2C_2015.jpg/960px-MY_-_Great_torii_of_Itsukushima_Shrine_at_night%2C_Miyajima%2C_Japan%2C_2015.jpg" },
      { w: 1280, url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6f/MY_-_Great_torii_of_Itsukushima_Shrine_at_night%2C_Miyajima%2C_Japan%2C_2015.jpg/1280px-MY_-_Great_torii_of_Itsukushima_Shrine_at_night%2C_Miyajima%2C_Japan%2C_2015.jpg" },
    ],
    ratio: 1.506,
  },
};
