const navCard = document.getElementById('nav-card');
const navManage = document.getElementById('nav-manage');
const viewCard = document.getElementById('view-card');
const viewManage = document.getElementById('view-manage');
const vocabCard = document.getElementById('vocab-card');
const cardFront = document.getElementById('card-front');
const cardBack = document.getElementById('card-back');
const wordFront = document.getElementById('word-front');
const wordTranslation = document.getElementById('word-translation');
const wordPos = document.getElementById('word-pos');
const wordExample = document.getElementById('word-example');
const wordRoot = document.getElementById('word-root');
const prevWordBtn = document.getElementById('prev-word');
const nextWordBtn = document.getElementById('next-word');
const flipCardBtn = document.getElementById('flip-card');
const inputWord = document.getElementById('input-word');
const inputTranslation = document.getElementById('input-translation');
const inputPos = document.getElementById('input-pos');
const inputExample = document.getElementById('input-example');
const inputRoot = document.getElementById('input-root');
const autoFillBtn = document.getElementById('auto-fill');
const addWordBtn = document.getElementById('add-word');
const manageMessage = document.getElementById('manage-message');
const wordListEl = document.getElementById('word-list');

let vocabCards = [];
let activeIndex = 0;
let isFlipped = false;

const STORAGE_KEY = 'vocabCardsData';
const defaultCards = [
  {
    word: 'example',
    translation: '範例',
    pos: 'noun',
    example: 'This is a good example of the design.',
    root: 'ex- (out) + ample (take, use)'
  },
  {
    word: 'create',
    translation: '創造',
    pos: 'verb',
    example: 'She wants to create a beautiful project.',
    root: 'cre- (make)'
  }
];

function loadWords() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      vocabCards = JSON.parse(stored);
    } catch {
      vocabCards = [...defaultCards];
    }
  } else {
    vocabCards = [...defaultCards];
  }
}

function saveWords() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(vocabCards));
}

function updateCard() {
  if (!vocabCards.length) {
    wordFront.textContent = '請新增單字';
    wordTranslation.textContent = '-';
    wordPos.textContent = '-';
    wordExample.textContent = '-';
    wordRoot.textContent = '-';
    return;
  }

  const item = vocabCards[activeIndex];
  wordFront.textContent = item.word;
  wordTranslation.textContent = item.translation || '暫無資料';
  wordPos.textContent = item.pos || '暫無資料';
  wordExample.textContent = item.example || '暫無資料';
  wordRoot.textContent = item.root || '暫無資料';
}

function renderWordList() {
  wordListEl.innerHTML = '';
  if (!vocabCards.length) {
    wordListEl.textContent = '目前尚未新增任何單字。';
    return;
  }

  vocabCards.forEach((item, index) => {
    const card = document.createElement('div');
    card.className = 'word-card';
    card.innerHTML = `
      <div>
        <strong>${item.word}</strong>
        <span>${item.translation || '暫無翻譯'} · ${item.pos || '暫無詞性'}</span>
      </div>
      <button class="delete-btn" data-index="${index}">刪除</button>
    `;
    wordListEl.appendChild(card);
  });
}

function showView(view) {
  navCard.classList.toggle('active', view === 'card');
  navManage.classList.toggle('active', view === 'manage');
  viewCard.classList.toggle('active-view', view === 'card');
  viewManage.classList.toggle('active-view', view === 'manage');
}

function changeCard(index) {
  if (!vocabCards.length) return;
  activeIndex = (index + vocabCards.length) % vocabCards.length;
  isFlipped = false;
  vocabCard.classList.remove('flipped');
  updateCard();
}

function extractRootAnalysis(word) {
  const roots = {
    tele: 'tele- (遠)',
    auto: 'auto- (自動)',
    photo: 'photo- (光)',
    micro: 'micro- (小)',
    bio: 'bio- (生命)',
    post: 'post- (後)',
    pre: 'pre- (前)',
    trans: 'trans- (跨越)',
    super: 'super- (超過)',
    inter: 'inter- (相互)',
    un: 'un- (不)',
    re: 're- (再、重新)',
    dis: 'dis- (否定)',
    in: 'in- (不、進入)',
    mis: 'mis- (錯誤)'
  };

  const lower = word.toLowerCase();
  const found = Object.keys(roots).find(root => lower.startsWith(root));
  if (found) {
    return `${roots[found]} + ${word.slice(found.length)}`;
  }

  if (lower.endsWith('ing')) {
    return `現在分詞構成：${word.slice(0, -3)} + ing`;
  }

  return '暫無字根分析資料';
}

function showManageMessage(text, type = 'success') {
  manageMessage.textContent = text;
  manageMessage.style.color = type === 'success' ? '#d1fae5' : '#fca5a5';
}

async function autoFillFields() {
  const word = inputWord.value.trim();
  if (!word) {
    showManageMessage('請先輸入英文單字。', 'error');
    return;
  }

  showManageMessage('自動填入中，請稍候...');
  inputTranslation.value = '';
  inputPos.value = '';
  inputExample.value = '';
  inputRoot.value = '';

  const [translation, dictionary] = await Promise.all([
    fetchTranslation(word),
    fetchDictionary(word)
  ]);

  if (translation) {
    inputTranslation.value = translation;
  }
  if (dictionary.pos) {
    inputPos.value = dictionary.pos;
  }
  if (dictionary.example) {
    inputExample.value = dictionary.example;
  }
  if (!inputRoot.value) {
    inputRoot.value = extractRootAnalysis(word);
  }

  showManageMessage('已嘗試自動填入欄位，請確認內容再新增。');
}

async function fetchTranslation(word) {
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(word)}&langpair=en|zh-TW`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('translation fail');
    const data = await res.json();
    return data.responseData?.translatedText || '';
  } catch (error) {
    console.warn('translation error', error);
    return '';
  }
}

async function fetchDictionary(word) {
  const result = { pos: '', example: '' };
  try {
    const url = `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('dictionary fail');
    const data = await res.json();
    const entry = Array.isArray(data) ? data[0] : data;
    if (entry && entry.meanings && entry.meanings.length) {
      const meaning = entry.meanings[0];
      result.pos = meaning.partOfSpeech || '';
      const example = meaning.definitions?.find(def => def.example)?.example;
      result.example = example || meaning.definitions?.[0]?.definition || '';
    }
  } catch (error) {
    console.warn('dictionary error', error);
  }
  return result;
}

function addWord() {
  const word = inputWord.value.trim();
  const translation = inputTranslation.value.trim();
  const pos = inputPos.value.trim();
  const example = inputExample.value.trim();
  const root = inputRoot.value.trim();

  if (!word) {
    showManageMessage('英文單字為必填欄位。', 'error');
    return;
  }

  vocabCards.push({ word, translation, pos, example, root });
  saveWords();
  renderWordList();
  showManageMessage(`已新增「${word}」。`);
  inputWord.value = '';
  inputTranslation.value = '';
  inputPos.value = '';
  inputExample.value = '';
  inputRoot.value = '';

  if (vocabCards.length === 1) {
    changeCard(0);
  }
}

function deleteWord(index) {
  vocabCards.splice(index, 1);
  if (activeIndex >= vocabCards.length) {
    activeIndex = Math.max(vocabCards.length - 1, 0);
  }
  saveWords();
  renderWordList();
  updateCard();
}

function bindEvents() {
  navCard.addEventListener('click', () => showView('card'));
  navManage.addEventListener('click', () => showView('manage'));
  vocabCard.addEventListener('click', () => {
    isFlipped = !isFlipped;
    vocabCard.classList.toggle('flipped', isFlipped);
  });
  flipCardBtn.addEventListener('click', () => {
    isFlipped = !isFlipped;
    vocabCard.classList.toggle('flipped', isFlipped);
  });
  prevWordBtn.addEventListener('click', () => changeCard(activeIndex - 1));
  nextWordBtn.addEventListener('click', () => changeCard(activeIndex + 1));
  autoFillBtn.addEventListener('click', autoFillFields);
  addWordBtn.addEventListener('click', addWord);
  wordListEl.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const index = Number(button.dataset.index);
    if (Number.isInteger(index)) {
      deleteWord(index);
    }
  });
}

function init() {
  loadWords();
  bindEvents();
  renderWordList();
  updateCard();
}

init();
