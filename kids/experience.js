const get = id => document.getElementById(id);
const source = get('content');
let content;
try {
  if (source.dataset.src) {
    const response = await fetch(source.dataset.src);
    if (!response.ok) throw new Error('Content request failed');
    content = await response.json();
  } else {
    content = JSON.parse(source.textContent);
  }
} catch {
  get('summary').textContent = '콘텐츠를 불러오지 못했습니다. 잠시 뒤 새로고침해 주세요.';
  throw new Error('Reading Jesus content could not be loaded');
}
const kids = document.body.classList.contains('kids');
const formatDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit'
});
function todayInKorea() {
  const parts = Object.fromEntries(formatDate.formatToParts().map(part => [part.type, part.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}
function currentIndex(today) {
  return Math.max(0, content.findLastIndex(row => (row.date || row.start) <= today));
}
const chooser = get('chooser');
const participationKey = 'rj-kids-participation-2027';
let participation = {};
try { participation = JSON.parse(localStorage.getItem(participationKey)) || {}; } catch {}
let index = 0;
let followsToday = true;
function addPanel(parent, label, body) {
  const panel = document.createElement('section');
  panel.className = 'panel';
  const heading = document.createElement('h3');
  heading.textContent = label;
  panel.append(heading);
  const paragraph = document.createElement('p');
  paragraph.textContent = body;
  panel.append(paragraph);
  parent.append(panel);
  return panel;
}
function show(indexToShow) {
  index = indexToShow;
  const row = content[index];
  chooser.selectedIndex = index;
  get('range').textContent = row.range;
  get('title').textContent = row.title;
  get('summary').textContent = row.summary || row.date || '';
  get('reference').textContent = row.verse.ref + ' · 개역개정';
  get('reference').href = row.verse.url;
  get('verse').textContent = row.verse.text;
  const panels = get('panels');
  panels.replaceChildren();
  if (kids) {
    const art = row.art || row.week;
    const descriptions = ['해가 비치는 창조의 동산', '별빛 아래에서 꿈꾸는 야곱', '바다를 건너는 이스라엘 백성', '요단강과 언덕', '해질녘 들판의 목자', '언덕에서 바라본 예루살렘', '어린이들과 함께하시는 예수님', '새벽 바다를 지나가는 배'];
    get('art').src = get('art-' + art).textContent;
    get('art').alt = descriptions[art - 1];
    addPanel(panels, '성경 이야기', row.story);
    addPanel(panels, '말씀 속에서 만나는 예수님', row.gospel);
    const questions = addPanel(panels, '함께 생각해요', '');
    questions.lastChild.remove();
    const list = document.createElement('ol');
    for (const question of row.questions) {
      const item = document.createElement('li');
      item.textContent = question;
      list.append(item);
    }
    questions.append(list);
    addPanel(panels, '말씀을 살아내는 작은 예수', row.activity);
    get('record').textContent = participation[row.week] ? '참여 기록 취소' : '말씀여행 참여 기록';
    get('sticker').textContent = participation[row.week] ? row.sticker + ' 스티커를 받았어요!' : '';
    for (const button of get('map').children) {
      const week = Number(button.dataset.week);
      button.setAttribute('aria-current', String(row.week === week));
      button.lastChild.textContent = participation[week] ? '★' : '';
    }
  } else {
    addPanel(panels, '오늘의 묵상', row.meditation);
    addPanel(panels, '삶의 적용', row.practice);
  }
  addPanel(panels, '함께 기도해요', row.prayer);
  get('prev').disabled = index === 0;
  get('next').disabled = index === content.length - 1;
}
function select(target) {
  followsToday = false;
  show(target);
}
content.forEach((row, i) => chooser.add(new Option(row.date || `${row.week}주 · ${row.start}–${row.end.slice(5)}`, i)));
chooser.addEventListener('change', () => select(Number(chooser.value)));
get('prev').onclick = () => select(index - 1);
get('next').onclick = () => select(index + 1);
get('today').onclick = () => { followsToday = true; show(currentIndex(todayInKorea())); };
if (kids) {
  for (let week = 1; week <= 45; week++) {
    const button = document.createElement('button');
    const available = content.some(row => row.week === week);
    button.type = 'button';
    button.dataset.week = week;
    button.textContent = week + '주';
    button.setAttribute('aria-disabled', String(!available));
    button.append(document.createElement('span'));
    if (available) button.onclick = () => select(content.findIndex(row => row.week === week));
    get('map').append(button);
  }
  get('record').onclick = () => {
    const week = content[index].week;
    const updated = {...participation, [week]: !participation[week]};
    try {
      localStorage.setItem(participationKey, JSON.stringify(updated));
      participation = updated;
      show(index);
    } catch { get('sticker').textContent = '이 브라우저에서 참여 기록을 저장할 수 없어요.'; }
  };
}
function cardFile() {
  const row = content[index];
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1080;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = kids ? '#fff3d8' : '#e6eddf';
  ctx.fillRect(0, 0, 1080, 1080);
  if (kids && get('art').complete && get('art').naturalWidth) {
    ctx.drawImage(get('art'), 0, 0, get('art').naturalWidth, 520, 0, 0, 1080, 355);
  }
  ctx.strokeStyle = '#788c79';
  ctx.strokeRect(44, 44, 992, 992);
  ctx.fillStyle = '#243e33';
  ctx.textAlign = 'center';
  ctx.font = '700 31px system-ui, "Malgun Gothic", sans-serif';
  ctx.fillText(kids ? '전성교회학교 · 어린이 말씀여행' : '리딩지저스 · 오늘의 말씀묵상', 540, kids ? 420 : 155);
  function write(text, font, y, spacing) {
    ctx.font = font;
    let line = '';
    for (const word of text.split(/\s+/)) {
      const candidate = line ? line + ' ' + word : word;
      if (line && ctx.measureText(candidate).width > 850) {
        ctx.fillText(line, 540, y);
        y += spacing;
        line = word;
      } else line = candidate;
    }
    ctx.fillText(line, 540, y);
    return y;
  }
  const last = write(row.verse.text, '50px "Nanum Myeongjo", Batang, serif', kids ? 525 : 290, 73);
  ctx.font = '29px system-ui, "Malgun Gothic", sans-serif';
  ctx.fillText(row.verse.ref + ' · 개역개정', 540, last + 75);
  if (!kids) {
    const short = row.practice;
    ctx.textAlign = 'center';
    write(short, '32px system-ui, "Malgun Gothic", sans-serif', last + 180, 47);
  }
  ctx.fillText(kids ? row.week + '주 · ' + row.range : row.date + ' · ' + row.range, 540, 968);
  const name = 'reading-jesus-' + (row.date || 'kids-' + row.week) + '.png';
  const url = canvas.toDataURL('image/png');
  const bytes = Uint8Array.from(atob(url.split(',')[1]), char => char.charCodeAt(0));
  return {url, file: new File([bytes], name, {type:'image/png'})};
}
function saveCard(card) {
  const link = document.createElement('a');
  link.download = card.file.name;
  link.href = card.url;
  document.body.append(link);
  link.click();
  link.remove();
}
get('save').onclick = () => saveCard(cardFile());
get('share').onclick = async () => {
  const card = cardFile();
  try {
    const shareData = {files:[card.file], url:get('public-url').textContent};
    if (navigator.canShare?.(shareData)) {
      await navigator.share(shareData);
      return;
    }
  } catch (error) {
    if (error.name === 'AbortError') return;
  }
  saveCard(card);
  get('share-status').textContent = '저장한 PNG를 카톡이나 SNS에 첨부할 수 있어요.';
};
let day = todayInKorea();
show(currentIndex(day));
setInterval(() => {
  const current = todayInKorea();
  if (day === current) return;
  day = current;
  if (followsToday) show(currentIndex(day));
}, 30000);
