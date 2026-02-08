// X Article Reader - Content Script
// Injects reader controls into X posts

class XArticleReader {
  constructor() {
    this.synth = window.speechSynthesis;
    this.utterance = null;
    this.isPlaying = false;
    this.isPaused = false;
    this.currentText = '';
    this.sentences = [];
    this.currentSentenceIndex = 0;
    this.rate = 1.0;
    this.panel = null;
    
    // Load saved settings
    chrome.storage.local.get(['rate', 'voice'], (data) => {
      if (data.rate) this.rate = data.rate;
    });
  }

  init() {
    // Add reader buttons to posts
    this.observePosts();
    console.log('[X Reader] Initialized');
  }

  observePosts() {
    // Watch for new posts being loaded
    const observer = new MutationObserver(() => {
      this.addReaderButtons();
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    // Initial scan
    this.addReaderButtons();
  }

  addReaderButtons() {
    // Find all articles/posts without a reader button
    const articles = document.querySelectorAll('article[data-testid="tweet"]');
    
    articles.forEach(article => {
      if (article.querySelector('.x-reader-btn')) return; // Already has button
      
      const actionBar = article.querySelector('[role="group"]');
      if (!actionBar) return;
      
      // Create reader button
      const btn = document.createElement('button');
      btn.className = 'x-reader-btn';
      btn.innerHTML = '🎧';
      btn.title = 'Listen to this post';
      btn.style.cssText = `
        background: none;
        border: none;
        color: rgb(113, 118, 123);
        cursor: pointer;
        font-size: 18px;
        padding: 8px;
        margin: 0 4px;
        border-radius: 50%;
        transition: background-color 0.2s;
      `;
      
      btn.onmouseover = () => {
        btn.style.backgroundColor = 'rgba(29, 155, 240, 0.1)';
        btn.style.color = 'rgb(29, 155, 240)';
      };
      btn.onmouseout = () => {
        btn.style.backgroundColor = 'transparent';
        btn.style.color = 'rgb(113, 118, 123)';
      };
      
      btn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.readArticle(article);
      };
      
      actionBar.appendChild(btn);
    });
  }

  readArticle(article) {
    // Extract text from the post
    const textElements = article.querySelectorAll('[data-testid="tweetText"]');
    let text = '';
    
    textElements.forEach(el => {
      text += el.innerText + '\n';
    });
    
    if (!text.trim()) {
      alert('No text found to read');
      return;
    }
    
    this.currentText = text.trim();
    this.sentences = this.splitIntoSentences(this.currentText);
    this.currentSentenceIndex = 0;
    
    // Show control panel
    this.showControlPanel(article);
    
    // Start reading
    this.play();
  }

  splitIntoSentences(text) {
    // Simple sentence splitter
    return text.match(/[^\.!\?]+[\.!\?]+/g) || [text];
  }

  showControlPanel(article) {
    // Remove existing panel
    if (this.panel) {
      this.panel.remove();
    }
    
    // Create floating control panel
    this.panel = document.createElement('div');
    this.panel.className = 'x-reader-panel';
    this.panel.innerHTML = `
      <div class="x-reader-header">
        <span>🎧 Article Reader</span>
        <button class="x-reader-close">✕</button>
      </div>
      <div class="x-reader-progress">
        <div class="x-reader-progress-bar"></div>
      </div>
      <div class="x-reader-text"></div>
      <div class="x-reader-controls">
        <button class="x-reader-rewind" title="Back 10s">⏪</button>
        <button class="x-reader-play" title="Play/Pause">▶️</button>
        <button class="x-reader-forward" title="Forward 10s">⏩</button>
        <button class="x-reader-stop" title="Stop">⏹️</button>
      </div>
      <div class="x-reader-speed">
        <label>Speed: <span class="speed-value">${this.rate}x</span></label>
        <input type="range" class="speed-slider" min="0.5" max="2.0" step="0.1" value="${this.rate}">
      </div>
    `;
    
    document.body.appendChild(this.panel);
    
    // Event listeners
    this.panel.querySelector('.x-reader-close').onclick = () => this.closePanel();
    this.panel.querySelector('.x-reader-play').onclick = () => this.togglePlayPause();
    this.panel.querySelector('.x-reader-stop').onclick = () => this.stop();
    this.panel.querySelector('.x-reader-rewind').onclick = () => this.skipBackward();
    this.panel.querySelector('.x-reader-forward').onclick = () => this.skipForward();
    
    const speedSlider = this.panel.querySelector('.speed-slider');
    speedSlider.oninput = (e) => {
      this.rate = parseFloat(e.target.value);
      this.panel.querySelector('.speed-value').textContent = this.rate + 'x';
      chrome.storage.local.set({ rate: this.rate });
      if (this.utterance) {
        this.utterance.rate = this.rate;
      }
    };
    
    // Update text display
    this.updateTextDisplay();
  }

  closePanel() {
    this.stop();
    if (this.panel) {
      this.panel.remove();
      this.panel = null;
    }
  }

  play() {
    if (this.isPaused) {
      this.synth.resume();
      this.isPaused = false;
      this.isPlaying = true;
      this.updatePlayButton('⏸️');
      return;
    }
    
    if (this.currentSentenceIndex >= this.sentences.length) {
      this.currentSentenceIndex = 0;
    }
    
    this.speakCurrentSentence();
  }

  speakCurrentSentence() {
    if (this.currentSentenceIndex >= this.sentences.length) {
      this.stop();
      return;
    }
    
    const sentence = this.sentences[this.currentSentenceIndex];
    
    this.utterance = new SpeechSynthesisUtterance(sentence);
    this.utterance.rate = this.rate;
    
    this.utterance.onstart = () => {
      this.isPlaying = true;
      this.updatePlayButton('⏸️');
      this.highlightCurrentSentence();
    };
    
    this.utterance.onend = () => {
      this.currentSentenceIndex++;
      this.updateProgress();
      
      if (this.currentSentenceIndex < this.sentences.length) {
        this.speakCurrentSentence();
      } else {
        this.stop();
      }
    };
    
    this.utterance.onerror = (e) => {
      console.error('[X Reader] Speech error:', e);
    };
    
    this.synth.speak(this.utterance);
    this.updateProgress();
  }

  pause() {
    this.synth.pause();
    this.isPaused = true;
    this.isPlaying = false;
    this.updatePlayButton('▶️');
  }

  togglePlayPause() {
    if (this.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
  }

  stop() {
    this.synth.cancel();
    this.isPlaying = false;
    this.isPaused = false;
    this.currentSentenceIndex = 0;
    this.updatePlayButton('▶️');
    this.updateProgress();
  }

  skipForward() {
    this.synth.cancel();
    this.currentSentenceIndex = Math.min(
      this.currentSentenceIndex + 1,
      this.sentences.length - 1
    );
    if (this.isPlaying || this.isPaused) {
      this.isPaused = false;
      this.play();
    }
    this.updateTextDisplay();
  }

  skipBackward() {
    this.synth.cancel();
    this.currentSentenceIndex = Math.max(this.currentSentenceIndex - 1, 0);
    if (this.isPlaying || this.isPaused) {
      this.isPaused = false;
      this.play();
    }
    this.updateTextDisplay();
  }

  updatePlayButton(icon) {
    if (this.panel) {
      this.panel.querySelector('.x-reader-play').textContent = icon;
    }
  }

  updateProgress() {
    if (!this.panel) return;
    
    const progress = (this.currentSentenceIndex / this.sentences.length) * 100;
    this.panel.querySelector('.x-reader-progress-bar').style.width = progress + '%';
  }

  updateTextDisplay() {
    if (!this.panel) return;
    
    const textDiv = this.panel.querySelector('.x-reader-text');
    textDiv.innerHTML = this.sentences.map((sentence, i) => {
      const className = i === this.currentSentenceIndex ? 'current' : '';
      return `<span class="${className}">${sentence}</span>`;
    }).join(' ');
  }

  highlightCurrentSentence() {
    this.updateTextDisplay();
  }
}

// Initialize when page loads
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    const reader = new XArticleReader();
    reader.init();
  });
} else {
  const reader = new XArticleReader();
  reader.init();
}
