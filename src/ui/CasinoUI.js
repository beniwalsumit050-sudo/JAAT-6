/**
 * CasinoUI: Interactive Graphical User Interface for CASA TOPKA
 * Handles Roulette, Blackjack, Poker, and Slot Machine interactions
 * with native Three.js / DOM integration, in-game currency validation,
 * sound effects, and responsive mobile/desktop controls.
 */

export class CasinoUI {
  constructor(gameEngine, missionManager, audioManager, hud = null) {
    this.gameEngine = gameEngine;
    this.missionManager = missionManager;
    this.audioManager = audioManager;
    this.hud = hud;

    this.activeTab = 'SLOTS'; // 'SLOTS' | 'ROULETTE' | 'BLACKJACK' | 'POKER'
    this.selectedBet = 500;
    this.isActionInProgress = false;

    // Roulette state
    this.rouletteBets = [];
    this.rouletteWheelAngle = 0;
    this.rouletteBallAngle = 0;

    this.modalEl = null;
    this.isOpen = false;

    this.initDOM();
  }

  initDOM() {
    let modal = document.getElementById('casa-topka-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'casa-topka-modal';
      modal.className = 'casino-modal-backdrop casino-hidden';
      document.body.appendChild(modal);
    }
    this.modalEl = modal;
    this.renderModal();
    this.attachEventListeners();
  }

  renderModal() {
    if (!this.modalEl) return;
    const balance = this.gameEngine ? this.gameEngine.getPlayerBalance() : 0;

    this.modalEl.innerHTML = `
      <div class="casino-dialog-card">
        <!-- Header -->
        <div class="casino-header">
          <div class="casino-branding">
            <span class="casino-crown">👑</span>
            <div class="casino-titles">
              <h2 class="casino-main-title">CASA TOPKA</h2>
              <span class="casino-sub-title">ROYAL CASINO &amp; HIGH-STAKES VIP LOUNGE</span>
            </div>
          </div>
          <div class="casino-balance-box">
            <span class="balance-label">WALLET CHIPS</span>
            <span class="balance-val" id="casino-wallet-val">₹ ${Number(balance).toLocaleString('en-IN')}</span>
          </div>
          <button class="casino-close-btn" id="casino-close-btn" title="Exit Casino (Esc)">&times;</button>
        </div>

        <!-- Navigation Tabs -->
        <div class="casino-nav-tabs">
          <button class="casino-tab ${this.activeTab === 'SLOTS' ? 'active' : ''}" data-tab="SLOTS">🎰 SLOTS (777)</button>
          <button class="casino-tab ${this.activeTab === 'ROULETTE' ? 'active' : ''}" data-tab="ROULETTE">🎡 ROULETTE</button>
          <button class="casino-tab ${this.activeTab === 'BLACKJACK' ? 'active' : ''}" data-tab="BLACKJACK">♠️ BLACKJACK (21)</button>
          <button class="casino-tab ${this.activeTab === 'POKER' ? 'active' : ''}" data-tab="POKER">🃏 POKER (3-CARD)</button>
        </div>

        <!-- Notification Banner -->
        <div class="casino-alert-banner" id="casino-alert-box">
          <span id="casino-alert-msg">Welcome to CASA TOPKA! Select your game and place your bets.</span>
        </div>

        <!-- Tab Content Viewport -->
        <div class="casino-viewport" id="casino-viewport">
          <!-- Dynamic Content Rendered Here -->
        </div>

        <!-- Chip Denomination Selector Footer -->
        <div class="casino-footer">
          <div class="chip-selector-group">
            <span class="chip-label">BET CHIP:</span>
            <button class="chip-btn ${this.selectedBet === 100 ? 'selected' : ''}" data-amount="100">₹ 100</button>
            <button class="chip-btn ${this.selectedBet === 500 ? 'selected' : ''}" data-amount="500">₹ 500</button>
            <button class="chip-btn ${this.selectedBet === 1000 ? 'selected' : ''}" data-amount="1000">₹ 1,000</button>
            <button class="chip-btn ${this.selectedBet === 5000 ? 'selected' : ''}" data-amount="5000">₹ 5,000</button>
            <button class="chip-btn btn-max" id="btn-max-bet">MAX</button>
          </div>
          <div class="casino-rules-tag">Virtual Currency Only • 100% In-Game Wallet</div>
        </div>
      </div>
    `;

    this.renderCurrentTab();
  }

  attachEventListeners() {
    this.modalEl.addEventListener('click', (e) => {
      // Tab Switching
      const tabBtn = e.target.closest('.casino-tab');
      if (tabBtn && !this.isActionInProgress) {
        const tab = tabBtn.dataset.tab;
        if (tab && tab !== this.activeTab) {
          this.activeTab = tab;
          this.audioManager?.playHover();
          this.renderModal();
          this.attachEventListeners();
        }
        return;
      }

      // Close Button
      if (e.target.id === 'casino-close-btn') {
        this.close();
        return;
      }

      // Chip Selector
      const chipBtn = e.target.closest('.chip-btn');
      if (chipBtn && !this.isActionInProgress) {
        if (chipBtn.id === 'btn-max-bet') {
          const bal = this.gameEngine.getPlayerBalance();
          this.selectedBet = Math.min(25000, Math.max(100, Math.floor(bal / 100) * 100));
        } else {
          this.selectedBet = Number(chipBtn.dataset.amount) || 500;
        }
        this.audioManager?.playChipBet();
        this.modalEl.querySelectorAll('.chip-btn').forEach(b => b.classList.remove('selected'));
        chipBtn.classList.add('selected');
        return;
      }

      // Slots Spin Button
      if (e.target.id === 'btn-spin-slots') {
        this.handleSpinSlots();
        return;
      }

      // Roulette Spin Button
      if (e.target.id === 'btn-spin-roulette') {
        this.handleSpinRoulette();
        return;
      }

      // Roulette Bet Buttons
      const rBetBtn = e.target.closest('.roulette-bet-cell');
      if (rBetBtn && !this.isActionInProgress) {
        const type = rBetBtn.dataset.type;
        const val = rBetBtn.dataset.value;
        this.addRouletteBet(type, val);
        return;
      }

      // Roulette Clear Bets
      if (e.target.id === 'btn-clear-roulette') {
        this.rouletteBets = [];
        this.audioManager?.playChipsCollect();
        this.renderRouletteBetsList();
        return;
      }

      // Blackjack Actions
      if (e.target.id === 'btn-bj-deal') {
        this.handleBlackjackDeal();
        return;
      }
      if (e.target.id === 'btn-bj-hit') {
        this.handleBlackjackHit();
        return;
      }
      if (e.target.id === 'btn-bj-stand') {
        this.handleBlackjackStand();
        return;
      }
      if (e.target.id === 'btn-bj-double') {
        this.handleBlackjackDouble();
        return;
      }

      // Poker Actions
      if (e.target.id === 'btn-poker-deal') {
        this.handlePokerDeal();
        return;
      }
      if (e.target.id === 'btn-poker-play') {
        this.handlePokerPlay();
        return;
      }
      if (e.target.id === 'btn-poker-fold') {
        this.handlePokerFold();
        return;
      }
    });

    // Close on Escape
    window.addEventListener('keydown', (e) => {
      if (this.isOpen && e.key === 'Escape') {
        this.close();
      }
    });
  }

  showAlert(msg, isSuccess = false, isError = false) {
    const alertBox = document.getElementById('casino-alert-box');
    const alertMsg = document.getElementById('casino-alert-msg');
    if (!alertBox || !alertMsg) return;

    alertMsg.textContent = msg;
    alertBox.className = 'casino-alert-banner';
    if (isSuccess) alertBox.classList.add('alert-success');
    if (isError) alertBox.classList.add('alert-error');
  }

  updateBalance() {
    const el = document.getElementById('casino-wallet-val');
    if (el && this.gameEngine) {
      el.textContent = `₹ ${Number(this.gameEngine.getPlayerBalance()).toLocaleString('en-IN')}`;
    }
    if (this.hud && this.gameEngine) {
      this.hud.updateWallet(this.gameEngine.getPlayerBalance());
    }
  }

  notifyMission(gameType, payout = 0) {
    const casinoMission = this.missionManager?.getMission('the_casino_mission');
    if (casinoMission && typeof casinoMission.recordGameActivity === 'function') {
      casinoMission.recordGameActivity(gameType, payout);
    }
  }

  // ==========================================
  // TAB RENDERING
  // ==========================================

  renderCurrentTab() {
    const viewport = document.getElementById('casino-viewport');
    if (!viewport) return;

    switch (this.activeTab) {
      case 'SLOTS':
        this.renderSlotsTab(viewport);
        break;
      case 'ROULETTE':
        this.renderRouletteTab(viewport);
        break;
      case 'BLACKJACK':
        this.renderBlackjackTab(viewport);
        break;
      case 'POKER':
        this.renderPokerTab(viewport);
        break;
    }
  }

  // --- 1. SLOTS TAB ---
  renderSlotsTab(container) {
    container.innerHTML = `
      <div class="slots-container">
        <div class="slots-machine-housing">
          <div class="slots-marquee-top">
            <span>⭐ HODAL GOLD 777 ⭐</span>
            <div class="jackpot-counter">JACKPOT: 50x BET</div>
          </div>
          <div class="slots-reels-stage">
            <div class="slots-reel" id="reel-1"><span class="reel-symbol">7️⃣</span></div>
            <div class="slots-reel" id="reel-2"><span class="reel-symbol">7️⃣</span></div>
            <div class="slots-reel" id="reel-3"><span class="reel-symbol">7️⃣</span></div>
            <div class="slots-payline-indicator"></div>
          </div>
          <div class="slots-controls-bar">
            <button class="casino-action-btn btn-gold-large" id="btn-spin-slots">
              🎰 SPIN REELS (₹ ${Number(this.selectedBet).toLocaleString('en-IN')})
            </button>
          </div>
        </div>

        <div class="slots-paytable-panel">
          <h4 class="paytable-title">ROYAL PAYTABLE</h4>
          <div class="paytable-row"><span class="sym">7️⃣ 7️⃣ 7️⃣</span> <span class="mult">50x (JACKPOT)</span></div>
          <div class="paytable-row"><span class="sym">💎 💎 💎</span> <span class="mult">25x</span></div>
          <div class="paytable-row"><span class="sym">🔔 🔔 🔔</span> <span class="mult">15x</span></div>
          <div class="paytable-row"><span class="sym">👑 👑 👑</span> <span class="mult">10x</span></div>
          <div class="paytable-row"><span class="sym">🍇 🍇 🍇</span> <span class="mult">5x</span></div>
          <div class="paytable-row"><span class="sym">🍒 🍒 🍒</span> <span class="mult">3x</span></div>
          <div class="paytable-row"><span class="sym">🍒 🍒 ✖</span> <span class="mult">2x</span></div>
          <div class="paytable-row"><span class="sym">🍒 ✖ ✖</span> <span class="mult">1x (REFUND)</span></div>
        </div>
      </div>
    `;
  }

  handleSpinSlots() {
    if (this.isActionInProgress) return;
    if (!this.gameEngine.canAfford(this.selectedBet)) {
      this.showAlert('⚠️ INSUFFICIENT WALLET BALANCE TO SPIN!', false, true);
      this.audioManager?.playHover();
      return;
    }

    this.isActionInProgress = true;
    const spinBtn = document.getElementById('btn-spin-slots');
    if (spinBtn) {
      spinBtn.disabled = true;
      spinBtn.textContent = 'SPINNING...';
    }

    const r1 = document.getElementById('reel-1');
    const r2 = document.getElementById('reel-2');
    const r3 = document.getElementById('reel-3');

    // Add CSS spinning blur
    [r1, r2, r3].forEach(r => r?.classList.add('reel-spinning'));
    this.showAlert('Reels spinning... Good luck!');

    // Execute game engine spin
    const result = this.gameEngine.playSlots(this.selectedBet);
    this.updateBalance();

    // Staggered reel stop animation
    setTimeout(() => {
      if (r1) {
        r1.classList.remove('reel-spinning');
        r1.innerHTML = `<span class="reel-symbol">${result.reels[0].label}</span>`;
      }
    }, 600);

    setTimeout(() => {
      if (r2) {
        r2.classList.remove('reel-spinning');
        r2.innerHTML = `<span class="reel-symbol">${result.reels[1].label}</span>`;
      }
    }, 1100);

    setTimeout(() => {
      if (r3) {
        r3.classList.remove('reel-spinning');
        r3.innerHTML = `<span class="reel-symbol">${result.reels[2].label}</span>`;
      }

      this.isActionInProgress = false;
      if (spinBtn) {
        spinBtn.disabled = false;
        spinBtn.textContent = `🎰 SPIN REELS (₹ ${Number(this.selectedBet).toLocaleString('en-IN')})`;
      }

      if (result.payout > 0) {
        this.showAlert(`🎉 WINNER! ${result.winReason} • WON ₹ ${result.payout.toLocaleString('en-IN')}!`, true);
      } else {
        this.showAlert('No win this spin. Try again!', false);
      }

      this.updateBalance();
      this.notifyMission('SLOTS', result.payout);
    }, 1600);
  }

  // --- 2. ROULETTE TAB ---
  renderRouletteTab(container) {
    container.innerHTML = `
      <div class="roulette-container">
        <!-- Canvas Wheel Area -->
        <div class="roulette-wheel-box">
          <canvas id="roulette-canvas" width="220" height="220"></canvas>
          <div class="roulette-last-win" id="roulette-last-win">READY</div>
        </div>

        <!-- Betting Board -->
        <div class="roulette-board-box">
          <div class="roulette-grid-actions">
            <button class="casino-action-btn btn-gold" id="btn-spin-roulette">🎡 SPIN (BETS: <span id="r-total-bet">₹ 0</span>)</button>
            <button class="casino-action-btn btn-secondary" id="btn-clear-roulette">CLEAR BETS</button>
          </div>

          <!-- Outside Bets -->
          <div class="roulette-outside-bets">
            <button class="roulette-bet-cell btn-outside btn-red" data-type="RED" data-value="RED">RED (1:1)</button>
            <button class="roulette-bet-cell btn-outside btn-black" data-type="BLACK" data-value="BLACK">BLACK (1:1)</button>
            <button class="roulette-bet-cell btn-outside" data-type="EVEN" data-value="EVEN">EVEN (1:1)</button>
            <button class="roulette-bet-cell btn-outside" data-type="ODD" data-value="ODD">ODD (1:1)</button>
            <button class="roulette-bet-cell btn-outside" data-type="LOW" data-value="LOW">1-18 (1:1)</button>
            <button class="roulette-bet-cell btn-outside" data-type="HIGH" data-value="HIGH">19-36 (1:1)</button>
            <button class="roulette-bet-cell btn-outside" data-type="DOZEN_1" data-value="1ST12">1ST 12 (2:1)</button>
            <button class="roulette-bet-cell btn-outside" data-type="DOZEN_2" data-value="2ND12">2ND 12 (2:1)</button>
            <button class="roulette-bet-cell btn-outside" data-type="DOZEN_3" data-value="3RD12">3RD 12 (2:1)</button>
          </div>

          <!-- Inside Numbers Grid -->
          <div class="roulette-numbers-grid">
            <button class="roulette-bet-cell num-zero" data-type="NUMBER" data-value="0">0</button>
            <div class="roulette-36-grid">
              ${Array.from({ length: 36 }, (_, i) => i + 1).map(n => {
                const isRed = this.gameEngine.redNumbers.has(n);
                return `<button class="roulette-bet-cell num-box ${isRed ? 'num-red' : 'num-black'}" data-type="NUMBER" data-value="${n}">${n}</button>`;
              }).join('')}
            </div>
          </div>

          <!-- Placed Bets Summary -->
          <div class="placed-bets-tray" id="placed-bets-tray">
            <span class="empty-bets">Click board cells above to place your chips.</span>
          </div>
        </div>
      </div>
    `;

    this.drawRouletteCanvas(0, null);
    this.renderRouletteBetsList();
  }

  drawRouletteCanvas(angle = 0, winningNum = null) {
    const canvas = document.getElementById('roulette-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const cx = 110;
    const cy = 110;
    const radius = 100;

    ctx.clearRect(0, 0, 220, 220);

    // Outer brass rim
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = '#b45309';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#facc15';
    ctx.stroke();

    // Wheel segments (37 numbers)
    const numbers = this.gameEngine.rouletteWheelNumbers;
    const sliceAngle = (Math.PI * 2) / numbers.length;

    numbers.forEach((num, i) => {
      const segAngle = angle + i * sliceAngle;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius - 8, segAngle, segAngle + sliceAngle);
      ctx.closePath();

      if (num === 0) {
        ctx.fillStyle = '#15803d'; // Green 0
      } else if (this.gameEngine.redNumbers.has(num)) {
        ctx.fillStyle = '#b91c1c'; // Red
      } else {
        ctx.fillStyle = '#0f172a'; // Black
      }
      ctx.fill();

      // Number text
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(segAngle + sliceAngle / 2);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px Arial';
      ctx.textAlign = 'right';
      ctx.fillText(String(num), radius - 14, 3);
      ctx.restore();
    });

    // Center brass cone
    ctx.beginPath();
    ctx.arc(cx, cy, 28, 0, Math.PI * 2);
    ctx.fillStyle = '#d97706';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#fef08a';
    ctx.stroke();

    // Center turret finial
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#facc15';
    ctx.fill();
  }

  addRouletteBet(type, value) {
    const totalCurrentBets = this.rouletteBets.reduce((s, b) => s + b.amount, 0);
    if (!this.gameEngine.canAfford(totalCurrentBets + this.selectedBet)) {
      this.showAlert('⚠️ INSUFFICIENT WALLET CHIPS FOR ADDITIONAL BET!', false, true);
      this.audioManager?.playHover();
      return;
    }

    this.rouletteBets.push({ type, value, amount: this.selectedBet });
    this.audioManager?.playChipBet();
    this.renderRouletteBetsList();
  }

  renderRouletteBetsList() {
    const tray = document.getElementById('placed-bets-tray');
    const totalEl = document.getElementById('r-total-bet');
    const total = this.rouletteBets.reduce((s, b) => s + b.amount, 0);

    if (totalEl) totalEl.textContent = `₹ ${total.toLocaleString('en-IN')}`;

    if (!tray) return;
    if (this.rouletteBets.length === 0) {
      tray.innerHTML = `<span class="empty-bets">Click board cells above to place your chips.</span>`;
      return;
    }

    tray.innerHTML = this.rouletteBets.map((b, idx) => `
      <span class="chip-badge">
        ${b.value}: ₹${b.amount.toLocaleString('en-IN')}
      </span>
    `).join('');
  }

  handleSpinRoulette() {
    if (this.isActionInProgress) return;
    if (this.rouletteBets.length === 0) {
      this.showAlert('⚠️ PLACE AT LEAST ONE BET ON THE BOARD FIRST!', false, true);
      this.audioManager?.playHover();
      return;
    }

    this.isActionInProgress = true;
    const spinBtn = document.getElementById('btn-spin-roulette');
    if (spinBtn) spinBtn.disabled = true;

    this.showAlert('Roulette wheel spinning...');
    this.audioManager?.playRouletteSpin();

    const result = this.gameEngine.playRoulette(this.rouletteBets);
    if (!result.success) {
      this.showAlert(`⚠️ ${result.error}`, false, true);
      this.isActionInProgress = false;
      if (spinBtn) spinBtn.disabled = false;
      return;
    }

    this.updateBalance();

    // Animate wheel spinning with deceleration
    let curAngle = 0;
    let speed = 0.45;
    const animInterval = setInterval(() => {
      curAngle += speed;
      speed *= 0.96;
      this.drawRouletteCanvas(curAngle);

      if (speed <= 0.005) {
        clearInterval(animInterval);
        this.isActionInProgress = false;
        if (spinBtn) spinBtn.disabled = false;

        const winBadge = document.getElementById('roulette-last-win');
        if (winBadge) {
          winBadge.textContent = `${result.winningNumber} (${result.color})`;
          winBadge.style.color = result.color === 'RED' ? '#ef4444' : (result.color === 'BLACK' ? '#94a3b8' : '#22c55e');
        }

        if (result.totalPayout > 0) {
          this.showAlert(`🎉 WINNER! NUMBER ${result.winningNumber} (${result.color}) • WON ₹ ${result.totalPayout.toLocaleString('en-IN')}!`, true);
        } else {
          this.showAlert(`Landed on ${result.winningNumber} (${result.color}). Better luck next spin!`, false);
        }

        this.updateBalance();
        this.notifyMission('ROULETTE', result.totalPayout);
      }
    }, 35);
  }

  // --- 3. BLACKJACK TAB ---
  renderBlackjackTab(container) {
    container.innerHTML = `
      <div class="blackjack-container">
        <!-- Dealer Stage -->
        <div class="bj-hand-box">
          <div class="bj-hand-header">
            <span>DEALER'S HAND</span>
            <span class="bj-value-badge" id="bj-dealer-val">?</span>
          </div>
          <div class="bj-cards-row" id="bj-dealer-cards">
            <div class="bj-card card-empty">DEAL TO PLAY</div>
          </div>
        </div>

        <!-- Outcome Banner -->
        <div class="bj-outcome-banner" id="bj-outcome-banner">Place your bet and press DEAL</div>

        <!-- Player Stage -->
        <div class="bj-hand-box">
          <div class="bj-hand-header">
            <span>YOUR HAND</span>
            <span class="bj-value-badge" id="bj-player-val">0</span>
          </div>
          <div class="bj-cards-row" id="bj-player-cards">
            <div class="bj-card card-empty">NO CARDS</div>
          </div>
        </div>

        <!-- Controls -->
        <div class="bj-controls-bar">
          <button class="casino-action-btn btn-gold" id="btn-bj-deal">♠️ DEAL (₹ ${Number(this.selectedBet).toLocaleString('en-IN')})</button>
          <button class="casino-action-btn btn-blue" id="btn-bj-hit" disabled>HIT</button>
          <button class="casino-action-btn btn-purple" id="btn-bj-stand" disabled>STAND</button>
          <button class="casino-action-btn btn-gold" id="btn-bj-double" disabled>DOUBLE DOWN</button>
        </div>
      </div>
    `;
  }

  renderCardHTML(card) {
    if (!card) return '';
    if (card.hidden) {
      return `<div class="bj-card card-back"><span>🂠</span></div>`;
    }
    const isRed = card.suit === '♥' || card.suit === '♦';
    return `
      <div class="bj-card ${isRed ? 'card-red' : 'card-black'}">
        <div class="card-corner top-left">${card.rank}<br>${card.suit}</div>
        <div class="card-center">${card.suit}</div>
        <div class="card-corner btm-right">${card.rank}<br>${card.suit}</div>
      </div>
    `;
  }

  handleBlackjackDeal() {
    if (!this.gameEngine.canAfford(this.selectedBet)) {
      this.showAlert('⚠️ INSUFFICIENT WALLET BALANCE FOR BLACKJACK BET!', false, true);
      this.audioManager?.playHover();
      return;
    }

    const res = this.gameEngine.startBlackjack(this.selectedBet);
    this.updateBalance();

    const dVal = document.getElementById('bj-dealer-val');
    const pVal = document.getElementById('bj-player-val');
    const dCards = document.getElementById('bj-dealer-cards');
    const pCards = document.getElementById('bj-player-cards');
    const outcome = document.getElementById('bj-outcome-banner');

    const btnDeal = document.getElementById('btn-bj-deal');
    const btnHit = document.getElementById('btn-bj-hit');
    const btnStand = document.getElementById('btn-bj-stand');
    const btnDouble = document.getElementById('btn-bj-double');

    if (pCards) pCards.innerHTML = res.playerCards.map(c => this.renderCardHTML(c)).join('');
    if (dCards) dCards.innerHTML = res.dealerCards.map(c => this.renderCardHTML(c)).join('');

    if (pVal) pVal.textContent = res.playerValue;
    if (dVal) dVal.textContent = res.isFinished ? res.dealerValue : `${res.dealerVisibleValue} + ?`;

    if (res.isFinished) {
      if (outcome) outcome.textContent = res.outcome;
      this.showAlert(res.outcome, res.payout > 0, res.payout === 0);
      if (btnDeal) btnDeal.disabled = false;
      if (btnHit) btnHit.disabled = true;
      if (btnStand) btnStand.disabled = true;
      if (btnDouble) btnDouble.disabled = true;
      this.notifyMission('BLACKJACK', res.payout);
    } else {
      if (outcome) outcome.textContent = 'Hit, Stand, or Double Down';
      this.showAlert('Cards dealt. Make your move!');
      if (btnDeal) btnDeal.disabled = true;
      if (btnHit) btnHit.disabled = false;
      if (btnStand) btnStand.disabled = false;
      if (btnDouble) btnDouble.disabled = !res.canDouble;
    }
  }

  handleBlackjackHit() {
    const res = this.gameEngine.blackjackHit();
    if (!res.success) return;

    const pVal = document.getElementById('bj-player-val');
    const pCards = document.getElementById('bj-player-cards');
    const outcome = document.getElementById('bj-outcome-banner');
    const btnDeal = document.getElementById('btn-bj-deal');
    const btnHit = document.getElementById('btn-bj-hit');
    const btnStand = document.getElementById('btn-bj-stand');
    const btnDouble = document.getElementById('btn-bj-double');

    if (pCards) pCards.innerHTML = res.playerCards.map(c => this.renderCardHTML(c)).join('');
    if (pVal) pVal.textContent = res.playerValue;
    if (btnDouble) btnDouble.disabled = true;

    if (res.isFinished) {
      // Player busted
      const dCards = document.getElementById('bj-dealer-cards');
      const dVal = document.getElementById('bj-dealer-val');
      if (dCards) dCards.innerHTML = res.dealerCards.map(c => this.renderCardHTML(c)).join('');
      if (dVal) dVal.textContent = res.dealerValue;

      if (outcome) outcome.textContent = res.outcome;
      this.showAlert(res.outcome, false, true);

      if (btnDeal) btnDeal.disabled = false;
      if (btnHit) btnHit.disabled = true;
      if (btnStand) btnStand.disabled = true;
      this.notifyMission('BLACKJACK', 0);
    }
  }

  handleBlackjackStand() {
    const res = this.gameEngine.blackjackStand();
    if (!res.success) return;

    const dVal = document.getElementById('bj-dealer-val');
    const dCards = document.getElementById('bj-dealer-cards');
    const outcome = document.getElementById('bj-outcome-banner');

    const btnDeal = document.getElementById('btn-bj-deal');
    const btnHit = document.getElementById('btn-bj-hit');
    const btnStand = document.getElementById('btn-bj-stand');
    const btnDouble = document.getElementById('btn-bj-double');

    if (dCards) dCards.innerHTML = res.dealerCards.map(c => this.renderCardHTML(c)).join('');
    if (dVal) dVal.textContent = res.dealerValue;

    if (outcome) outcome.textContent = res.outcome;
    this.showAlert(res.outcome, res.payout > 0, res.payout === 0);

    if (btnDeal) btnDeal.disabled = false;
    if (btnHit) btnHit.disabled = true;
    if (btnStand) btnStand.disabled = true;
    if (btnDouble) btnDouble.disabled = true;

    this.updateBalance();
    this.notifyMission('BLACKJACK', res.payout);
  }

  handleBlackjackDouble() {
    const res = this.gameEngine.blackjackDouble();
    if (!res.success) return;

    this.updateBalance();
    const dVal = document.getElementById('bj-dealer-val');
    const pVal = document.getElementById('bj-player-val');
    const dCards = document.getElementById('bj-dealer-cards');
    const pCards = document.getElementById('bj-player-cards');
    const outcome = document.getElementById('bj-outcome-banner');

    const btnDeal = document.getElementById('btn-bj-deal');
    const btnHit = document.getElementById('btn-bj-hit');
    const btnStand = document.getElementById('btn-bj-stand');
    const btnDouble = document.getElementById('btn-bj-double');

    if (pCards) pCards.innerHTML = res.playerCards.map(c => this.renderCardHTML(c)).join('');
    if (dCards) dCards.innerHTML = res.dealerCards.map(c => this.renderCardHTML(c)).join('');
    if (pVal) pVal.textContent = res.playerValue;
    if (dVal) dVal.textContent = res.dealerValue;

    if (outcome) outcome.textContent = res.outcome;
    this.showAlert(res.outcome, res.payout > 0, res.payout === 0);

    if (btnDeal) btnDeal.disabled = false;
    if (btnHit) btnHit.disabled = true;
    if (btnStand) btnStand.disabled = true;
    if (btnDouble) btnDouble.disabled = true;

    this.notifyMission('BLACKJACK', res.payout);
  }

  // --- 4. POKER TAB ---
  renderPokerTab(container) {
    container.innerHTML = `
      <div class="poker-container">
        <!-- Dealer Stage -->
        <div class="poker-hand-box">
          <div class="poker-hand-header">
            <span>DEALER'S 3-CARD HAND</span>
            <span class="poker-rank-badge" id="poker-dealer-rank">?</span>
          </div>
          <div class="poker-cards-row" id="poker-dealer-cards">
            <div class="bj-card card-empty">DEAL TO PLAY</div>
          </div>
        </div>

        <!-- Outcome Banner -->
        <div class="poker-outcome-banner" id="poker-outcome-banner">Place Ante bet to deal 3 cards</div>

        <!-- Player Stage -->
        <div class="poker-hand-box">
          <div class="poker-hand-header">
            <span>YOUR 3-CARD HAND</span>
            <span class="poker-rank-badge" id="poker-player-rank">-</span>
          </div>
          <div class="poker-cards-row" id="poker-player-cards">
            <div class="bj-card card-empty">NO CARDS</div>
          </div>
        </div>

        <!-- Controls -->
        <div class="poker-controls-bar">
          <button class="casino-action-btn btn-gold" id="btn-poker-deal">🃏 DEAL ANTE (₹ ${Number(this.selectedBet).toLocaleString('en-IN')})</button>
          <button class="casino-action-btn btn-blue" id="btn-poker-play" disabled>PLAY (MATCH ANTE)</button>
          <button class="casino-action-btn btn-secondary" id="btn-poker-fold" disabled>FOLD</button>
        </div>
      </div>
    `;
  }

  handlePokerDeal() {
    if (!this.gameEngine.canAfford(this.selectedBet)) {
      this.showAlert('⚠️ INSUFFICIENT WALLET BALANCE FOR POKER ANTE!', false, true);
      this.audioManager?.playHover();
      return;
    }

    const res = this.gameEngine.startPoker(this.selectedBet);
    this.updateBalance();

    const dRank = document.getElementById('poker-dealer-rank');
    const pRank = document.getElementById('poker-player-rank');
    const dCards = document.getElementById('poker-dealer-cards');
    const pCards = document.getElementById('poker-player-cards');
    const outcome = document.getElementById('poker-outcome-banner');

    const btnDeal = document.getElementById('btn-poker-deal');
    const btnPlay = document.getElementById('btn-poker-play');
    const btnFold = document.getElementById('btn-poker-fold');

    if (pCards) pCards.innerHTML = res.playerCards.map(c => this.renderCardHTML(c)).join('');
    if (dCards) dCards.innerHTML = res.dealerCards.map(() => this.renderCardHTML({ hidden: true })).join('');

    if (pRank) pRank.textContent = res.playerHandName;
    if (dRank) dRank.textContent = 'QUEEN HIGH TO QUALIFY';

    if (outcome) outcome.textContent = `You hold ${res.playerHandName}. Play or Fold?`;
    this.showAlert(`Hand dealt: ${res.playerHandName}. Choose Play or Fold.`);

    if (btnDeal) btnDeal.disabled = true;
    if (btnPlay) btnPlay.disabled = !res.canPlay;
    if (btnFold) btnFold.disabled = false;
  }

  handlePokerPlay() {
    const res = this.gameEngine.pokerPlay();
    if (!res.success) return;

    this.updateBalance();
    const dRank = document.getElementById('poker-dealer-rank');
    const dCards = document.getElementById('poker-dealer-cards');
    const outcome = document.getElementById('poker-outcome-banner');

    const btnDeal = document.getElementById('btn-poker-deal');
    const btnPlay = document.getElementById('btn-poker-play');
    const btnFold = document.getElementById('btn-poker-fold');

    if (dCards) dCards.innerHTML = res.dealerCards.map(c => this.renderCardHTML(c)).join('');
    if (dRank) dRank.textContent = res.dealerHandName;

    if (outcome) outcome.textContent = res.outcome;
    this.showAlert(res.outcome, res.payout > 0, res.payout === 0);

    if (btnDeal) btnDeal.disabled = false;
    if (btnPlay) btnPlay.disabled = true;
    if (btnFold) btnFold.disabled = true;

    this.notifyMission('POKER', res.payout);
  }

  handlePokerFold() {
    const res = this.gameEngine.pokerFold();
    if (!res.success) return;

    const dCards = document.getElementById('poker-dealer-cards');
    const outcome = document.getElementById('poker-outcome-banner');

    const btnDeal = document.getElementById('btn-poker-deal');
    const btnPlay = document.getElementById('btn-poker-play');
    const btnFold = document.getElementById('btn-poker-fold');

    if (dCards) dCards.innerHTML = res.dealerCards.map(c => this.renderCardHTML(c)).join('');
    if (outcome) outcome.textContent = res.outcome;
    this.showAlert('You folded this hand. Ante surrendered.', false, true);

    if (btnDeal) btnDeal.disabled = false;
    if (btnPlay) btnPlay.disabled = true;
    if (btnFold) btnFold.disabled = true;

    this.notifyMission('POKER', 0);
  }

  // ==========================================
  // MODAL CONTROLS
  // ==========================================

  open(initialGame = 'SLOTS') {
    if (['SLOTS', 'ROULETTE', 'BLACKJACK', 'POKER'].includes(initialGame)) {
      this.activeTab = initialGame;
    }
    this.renderModal();
    this.attachEventListeners();
    this.modalEl?.classList.remove('casino-hidden');
    this.isOpen = true;
    this.audioManager?.playConfirm();
  }

  close() {
    this.modalEl?.classList.add('casino-hidden');
    this.isOpen = false;
    this.audioManager?.playHover();
  }
}
