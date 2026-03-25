// ============================================================
// OCR-trans Content Script
// Phase 2: Overlay + Rectangle Selection
// Phase 4: Result popup display
// ============================================================

let isSelecting = false;

// Listen for activation message from service worker
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'startSelection') {
    startSelection();
  }
  if (message.action === 'showResult') {
    showResultPopup(message.data, message.anchorRect);
  }
  if (message.action === 'showError') {
    showErrorPopup(message.error, message.anchorRect);
  }
});

// ============================================================
// Selection Overlay
// ============================================================

function startSelection() {
  if (isSelecting) return;
  isSelecting = true;

  const overlay = document.createElement('div');
  overlay.id = 'ocr-trans-overlay';
  overlay.className = 'ocr-trans-overlay';

  const selectionBox = document.createElement('div');
  selectionBox.className = 'ocr-trans-selection';
  selectionBox.style.display = 'none';
  overlay.appendChild(selectionBox);

  document.body.appendChild(overlay);

  let startX = 0;
  let startY = 0;
  let isDragging = false;
  let currentRect = null;

  function onMouseDown(e) {
    isDragging = true;
    startX = e.clientX;
    startY = e.clientY;
    selectionBox.style.display = 'block';
    selectionBox.style.left = startX + 'px';
    selectionBox.style.top = startY + 'px';
    selectionBox.style.width = '0px';
    selectionBox.style.height = '0px';
    e.preventDefault();
  }

  function onMouseMove(e) {
    if (!isDragging) return;
    const x = Math.min(e.clientX, startX);
    const y = Math.min(e.clientY, startY);
    const w = Math.abs(e.clientX - startX);
    const h = Math.abs(e.clientY - startY);
    selectionBox.style.left = x + 'px';
    selectionBox.style.top = y + 'px';
    selectionBox.style.width = w + 'px';
    selectionBox.style.height = h + 'px';
    e.preventDefault();
  }

  function onMouseUp(e) {
    if (!isDragging) return;
    isDragging = false;

    const x = Math.min(e.clientX, startX);
    const y = Math.min(e.clientY, startY);
    const w = Math.abs(e.clientX - startX);
    const h = Math.abs(e.clientY - startY);

    currentRect = { x, y, width: w, height: h };

    cleanup();

    // Minimum size check
    if (w < 20 || h < 10) {
      showErrorPopup('框選範圍太小，請重新選取', currentRect);
      return;
    }

    // Send to background for capture + OCR
    chrome.runtime.sendMessage({
      action: 'captureAndOCR',
      rect: currentRect,
      devicePixelRatio: window.devicePixelRatio,
    }, (response) => {
      if (!response) return;
      if (response.error) {
        showErrorPopup(response.error, currentRect);
      } else if (response.data) {
        showResultPopup(response.data, currentRect);
      }
    });
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') {
      cleanup();
    }
  }

  function cleanup() {
    overlay.remove();
    isSelecting = false;
    document.removeEventListener('keydown', onKeyDown);
  }

  overlay.addEventListener('mousedown', onMouseDown);
  overlay.addEventListener('mousemove', onMouseMove);
  overlay.addEventListener('mouseup', onMouseUp);
  document.addEventListener('keydown', onKeyDown);
}

// ============================================================
// Result Popup (MVP: simple floating panel with Shadow DOM)
// ============================================================

function removeResultPopup() {
  document.getElementById('ocr-trans-popup-host')?.remove();
}

function showResultPopup(wordData, anchorRect) {
  removeResultPopup();

  const host = document.createElement('div');
  host.id = 'ocr-trans-popup-host';
  const shadow = host.attachShadow({ mode: 'closed' });

  shadow.innerHTML = `
    <style>
      :host {
        all: initial;
      }
      .popup {
        position: fixed;
        z-index: 2147483646;
        background: #fff;
        border-radius: 10px;
        padding: 16px 18px;
        box-shadow: 0 4px 24px rgba(0,0,0,0.16);
        max-width: 340px;
        font-family: system-ui, -apple-system, sans-serif;
        font-size: 14px;
        color: #1a1a1a;
        line-height: 1.5;
        border: 1px solid #e8e8e8;
      }
      .header {
        display: flex;
        align-items: baseline;
        gap: 8px;
        margin-bottom: 6px;
      }
      .word {
        font-size: 20px;
        font-weight: 700;
        color: #1a1a1a;
      }
      .pos {
        font-size: 13px;
        color: #888;
        font-style: italic;
      }
      .translation {
        font-size: 16px;
        color: #2563eb;
        font-weight: 600;
        margin-bottom: 10px;
      }
      .divider {
        border: none;
        border-top: 1px solid #f0f0f0;
        margin: 10px 0;
      }
      .example {
        font-size: 13px;
        color: #444;
      }
      .example-zh {
        font-size: 13px;
        color: #777;
        margin-top: 2px;
      }
      .close {
        position: absolute;
        top: 8px;
        right: 10px;
        background: none;
        border: none;
        font-size: 18px;
        color: #aaa;
        cursor: pointer;
        line-height: 1;
        padding: 2px 4px;
      }
      .close:hover {
        color: #333;
      }
      .loading {
        text-align: center;
        color: #888;
        padding: 8px 0;
      }
    </style>
    <div class="popup">
      <button class="close">&times;</button>
      <div class="header">
        <span class="word">${escapeHtml(wordData.word)}</span>
        <span class="pos">${escapeHtml(wordData.partOfSpeech)}</span>
      </div>
      <div class="translation">${escapeHtml(wordData.translation)}</div>
      <hr class="divider">
      <div class="example">${escapeHtml(wordData.exampleSentence)}</div>
      <div class="example-zh">${escapeHtml(wordData.exampleTranslation)}</div>
    </div>
  `;

  document.body.appendChild(host);

  // Position near the selection area
  const popup = shadow.querySelector('.popup');
  requestAnimationFrame(() => {
    const popupRect = popup.getBoundingClientRect();
    let top = anchorRect.y + anchorRect.height + 8;
    let left = anchorRect.x;

    if (top + popupRect.height > window.innerHeight) {
      top = anchorRect.y - popupRect.height - 8;
    }
    if (left + popupRect.width > window.innerWidth) {
      left = window.innerWidth - popupRect.width - 8;
    }

    popup.style.top = Math.max(8, top) + 'px';
    popup.style.left = Math.max(8, left) + 'px';
  });

  // Close handlers
  shadow.querySelector('.close').addEventListener('click', () => host.remove());

  setTimeout(() => {
    document.addEventListener('click', function handler(e) {
      if (!host.contains(e.target)) {
        host.remove();
        document.removeEventListener('click', handler);
      }
    });
  }, 100);
}

function showErrorPopup(message, anchorRect) {
  removeResultPopup();

  const host = document.createElement('div');
  host.id = 'ocr-trans-popup-host';
  const shadow = host.attachShadow({ mode: 'closed' });

  shadow.innerHTML = `
    <style>
      :host { all: initial; }
      .popup {
        position: fixed;
        z-index: 2147483646;
        background: #fff;
        border-radius: 10px;
        padding: 14px 18px;
        box-shadow: 0 4px 24px rgba(0,0,0,0.16);
        max-width: 300px;
        font-family: system-ui, -apple-system, sans-serif;
        font-size: 14px;
        color: #dc2626;
        border: 1px solid #fecaca;
      }
      .close {
        position: absolute;
        top: 6px;
        right: 10px;
        background: none;
        border: none;
        font-size: 18px;
        color: #aaa;
        cursor: pointer;
        line-height: 1;
      }
    </style>
    <div class="popup">
      <button class="close">&times;</button>
      ${escapeHtml(message)}
    </div>
  `;

  document.body.appendChild(host);

  const popup = shadow.querySelector('.popup');
  requestAnimationFrame(() => {
    let top = anchorRect.y + anchorRect.height + 8;
    let left = anchorRect.x;
    if (top + 60 > window.innerHeight) top = anchorRect.y - 60;
    popup.style.top = Math.max(8, top) + 'px';
    popup.style.left = Math.max(8, left) + 'px';
  });

  shadow.querySelector('.close').addEventListener('click', () => host.remove());
  setTimeout(() => {
    document.addEventListener('click', function handler(e) {
      if (!host.contains(e.target)) {
        host.remove();
        document.removeEventListener('click', handler);
      }
    });
  }, 100);

  // Auto-dismiss after 4 seconds
  setTimeout(() => host.remove(), 4000);
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str || '';
  return div.innerHTML;
}
