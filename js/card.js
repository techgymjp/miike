// 共有する画像：坑底を歩く人の1枚と、今日の最小の段差
export function dayCard(photo, { big, secs, label, title, rtl, url }) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const g = c.getContext('2d'), serif = '"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",Georgia,serif', sans = 'system-ui,"Hiragino Sans","Noto Sans JP",sans-serif';
  const line = (text, y, size, font, weight, color) => {
    do g.font = `${weight} ${size}px ${font}`; while (g.measureText(text).width > 980 && (size -= 2) > 20);
    g.fillStyle = color; g.fillText(text, 540, y);
  };
  g.fillStyle = '#f3e6c8'; g.fillRect(0, 0, 1080, 1350);
  if (photo) g.drawImage(photo, 0, 0);
  g.fillStyle = '#d9a53f'; g.fillRect(0, 900, 1080, 14);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.direction = rtl ? 'rtl' : 'ltr';
  line(label, 985, 42, sans, 700, '#241811');
  g.direction = 'ltr'; 
  if (secs) { // 段差の横に、少し小さく秒数
    const f1 = `800 150px ${serif}`, f2 = `700 80px ${serif}`;
    g.font = f1; const a = g.measureText(big).width; g.font = f2; const b = g.measureText(secs).width, x = 540 - (a + 50 + b) / 2;
    g.textAlign = 'left'; g.font = f1; g.fillStyle = '#241811'; g.fillText(big, x, 1140);
    g.font = f2; g.fillStyle = '#8a5a1c'; g.fillText(secs, x + a + 50, 1140); g.textAlign = 'center';
  } else line(big, 1140, 150, serif, 800, '#241811');
  g.direction = rtl ? 'rtl' : 'ltr';
  line(title, 1228, 54, serif, 800, '#8a432f');
  g.direction = 'ltr'; line(`#techgym　${url.replace('https://', '')}`, 1300, 32, sans, 600, '#241811');
  return new Promise(r => c.toBlob(r, 'image/png'));
}
