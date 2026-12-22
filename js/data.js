/* Son Kalan: ayar sabitleri. DOM bilmez; sim, görünüm ve testler ortak kullanır. */
(function (root) {
  'use strict';
  const SON = root.SON || (root.SON = {});
  SON.TYPES = ['petek', 'renk', 'sumo', 'kol'];
  SON.POINTS = [10, 7, 5, 4, 3, 2, 1, 0];
  SON.COLORS = ['#ff5a5f', '#ffc93c', '#38c976', '#3f8efc', '#b46bff'];
  SON.SYMBOLS = ['circle', 'triangle', 'square', 'star', 'heart'];
  // Kıyafetler: extra, görünümde karaktere takılan parçayı seçer.
  SON.LOOKS = [
    { img: 'assets/img/look-0.webp', css: 'linear-gradient(180deg,#ff6b5e 62%,#ffffff 62%)', shirt: '#ff6b5e', shorts: '#ffffff', style: 4, hat: '#ff6b5e', sock: '#ffffff', extra: 'propeller' },
    { img: 'assets/img/look-1.webp', css: 'linear-gradient(180deg,#3b9dff 62%,#ffd166 62%)', shirt: '#3b9dff', shorts: '#ffd166', style: 3, hair: '#3a2417', sock: '#3b9dff', extra: 'pack' },
    { img: 'assets/img/look-2.webp', css: 'linear-gradient(180deg,#46cf6b 62%,#e8ffd8 62%)', shirt: '#46cf6b', shorts: '#2d9d4d', style: 4, hat: '#46cf6b', sock: '#e8ffd8', extra: 'frog', need: ['games', 3] },
    { img: 'assets/img/look-3.webp', css: 'linear-gradient(180deg,#ff8fc7 62%,#ffffff 62%)', shirt: '#ff8fc7', shorts: '#ffffff', style: 1, hair: '#ffffff', sock: '#ff8fc7', extra: 'bunny', need: ['rounds', 5] },
    { img: 'assets/img/look-4.webp', css: 'linear-gradient(180deg,#ffc62e 62%,#2b2b35 62%)', shirt: '#ffc62e', shorts: '#2b2b35', style: 0, hair: '#2b2b35', sock: '#ffc62e', extra: 'bee', need: ['ko', 15] },
    { img: 'assets/img/look-5.webp', css: 'linear-gradient(180deg,#8b5cf6 62%,#fde68a 62%)', shirt: '#8b5cf6', shorts: '#4c2a9e', style: 0, hair: '#e5e7eb', sock: '#fde68a', extra: 'wizard', need: ['wins', 3] },
    { img: 'assets/img/look-6.webp', css: 'linear-gradient(180deg,#eef2f7 62%,#ff8a3d 62%)', shirt: '#eef2f7', shorts: '#cfd8e6', style: 0, hair: '#5b3a21', sock: '#ff8a3d', extra: 'astro', need: ['stage', 6] },
    { img: 'assets/img/look-7.webp', css: 'linear-gradient(180deg,#ffd84d 62%,#b91c1c 62%)', shirt: '#b91c1c', shorts: '#ffd84d', style: 5, hair: '#3a2417', sock: '#ffd84d', extra: 'cape', need: ['wins', 10] },
  ];
  if (typeof module === 'object' && module.exports) module.exports = SON;
})(typeof window !== 'undefined' ? window : globalThis);
