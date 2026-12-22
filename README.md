**Türkçe** · [English](README.en.md)

# Son Kalan

![Son Kalan](assets/img/cover.webp)

Gökyüzündeki platformlarda kısa turlar. Yer kayar, kollar döner, arkadaşların seni iter. En son kalan turu alır, en çok puanı toplayan maçı kazanır.

## Oyunlar

- **Petek:** Bastığın taş yarım saniye sonra düşer. Üç kat var, altı boşluk.
- **Renk:** Bir renk söylenir, o renge koşarsın. Diğer taşlar düşer ve süre her seferinde kısalır.
- **Sumo:** Atılarak rakiplerini ringden it. Ring gittikçe küçülür.
- **Dönen Kol:** Alçak kolun üstünden atla, yüksek kol geçerken yerde kal.

## Nasıl oynanır

- **Klavye:** WASD ya da oklarla koş, Boşluk ile zıpla, Shift ya da E ile atıl.
- **Oyun kolu:** Sol çubukla koş, A ile zıpla, X ya da B ile atıl.
- **Dokunmatik:** Solda sürükleyerek koş, sağdaki düğmelerle zıpla ve atıl.

## Kimlerle

- Botlara karşı tek başına, üç zorlukta.
- Aynı cihazda 4 kişiye kadar. İkinci oyuncu ok tuşlarını, diğerleri oyun kolunu kullanır.
- Çevrimiçi odalarda 8 kişiye kadar. Maç sürerken de katılabilirsin.

Dayanma'da üç canın var ve aşamalar bitmez. Oynadıkça yeni kıyafetler açılır.

## Geliştiriciler için

Derleme gerekmez, statik dosyalardır. game.cayadev.com'da SDK sitenin kendisinden gelir. SDK yoksa oyun yalnız çevrimdışı açılır.

Yerelde çalıştırmak için klasörü bir yerel sunucuyla aç: `npx serve .`

Testler (Node 20+): `npm test`. `GAMECAYADEV_PATH` ortam değişkeni site deposunu gösterirse `cayagame.json` sitenin denetleyicisinden de geçer.

| Dosya | İş |
|---|---|
| `js/data.js` | Tür, renk ve kıyafet tanımları |
| `js/sim.js` | Kurallar, hareket, itme, botlar, anlık görüntü |
| `js/view.js` | Arenalar, kamera, etkiler |
| `js/game.js` | Seçenekler, gösterge, istatistik, başarımlar |
| `js/kit/` | Ortak altyapı: menü, ağ, giriş, ses, 3D sahne |

Görseller ve sesler kodla üretilir. Kullanılanlar: [three.js](https://threejs.org) (MIT), [Geist](https://vercel.com/font) (SIL OFL 1.1).

## Lisans

MIT. Ayrıntı için `LICENSE` dosyasına bak.
