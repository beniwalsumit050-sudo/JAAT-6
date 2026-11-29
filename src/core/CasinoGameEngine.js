/**
 * CasinoGameEngine: Complete game logic, card evaluation, and payouts
 * for CASA TOPKA (European Roulette, Blackjack, Poker, and Slot Machine).
 * 
 * Uses in-game currency only (JAAT-6 Wallet).
 */

export class CasinoGameEngine {
  constructor(missionManager, audioManager) {
    this.missionManager = missionManager;
    this.audioManager = audioManager;

    // Track total casino activity for mission objectives
    this.stats = {
      gamesPlayed: 0,
      differentGamesPlayed: new Set(),
      totalWon: 0,
      highestWin: 0
    };

    // Card Deck Helpers
    this.suits = ['♠', '♥', '♦', '♣'];
    this.suitColors = { '♠': '#1e293b', '♥': '#dc2626', '♦': '#dc2626', '♣': '#1e293b' };
    this.ranks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

    // European Roulette Wheel Order (0 to 36)
    this.rouletteWheelNumbers = [
      0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10,
      5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26
    ];

    this.redNumbers = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

    // Active Game States
    this.blackjackState = null;
    this.pokerState = null;
  }

  getPlayerBalance() {
    return this.missionManager ? this.missionManager.cash : 0;
  }

  canAfford(amount) {
    return this.getPlayerBalance() >= amount && amount > 0;
  }

  deductCash(amount) {
    if (!this.canAfford(amount)) return false;
    this.missionManager.cash -= amount;
    this.missionManager.saveGame();
    return true;
  }

  awardCash(amount) {
    if (amount <= 0) return;
    this.missionManager.cash += amount;
    this.missionManager.saveGame();
    this.stats.totalWon += amount;
    if (amount > this.stats.highestWin) {
      this.stats.highestWin = amount;
    }
  }

  recordGamePlayed(gameType) {
    this.stats.gamesPlayed++;
    this.stats.differentGamesPlayed.add(gameType);
  }

  // ==========================================
  // 1. EUROPEAN ROULETTE
  // ==========================================

  /**
   * Spin European Roulette Wheel
   * bets: array of { type: 'NUMBER'|'RED'|'BLACK'|'EVEN'|'ODD'|'LOW'|'HIGH'|'DOZEN_1'|'DOZEN_2'|'DOZEN_3', value: number|string, amount: number }
   */
  playRoulette(bets) {
    const totalBet = bets.reduce((sum, b) => sum + b.amount, 0);
    if (!this.deductCash(totalBet)) {
      return { success: false, error: 'INSUFFICIENT WALLET BALANCE' };
    }

    this.audioManager?.playChipBet();
    this.recordGamePlayed('ROULETTE');

    // Generate random winning number 0-36
    const winningNumber = Math.floor(Math.random() * 37);
    const isRed = this.redNumbers.has(winningNumber);
    const isGreen = winningNumber === 0;
    const color = isGreen ? 'GREEN' : (isRed ? 'RED' : 'BLACK');

    let totalPayout = 0;
    const betResults = [];

    bets.forEach((bet) => {
      let win = false;
      let multiplier = 0;

      switch (bet.type) {
        case 'NUMBER':
          if (Number(bet.value) === winningNumber) {
            win = true;
            multiplier = 36; // 35:1 profit + 1x original bet
          }
          break;
        case 'RED':
          if (color === 'RED') {
            win = true;
            multiplier = 2; // 1:1
          }
          break;
        case 'BLACK':
          if (color === 'BLACK') {
            win = true;
            multiplier = 2; // 1:1
          }
          break;
        case 'EVEN':
          if (winningNumber > 0 && winningNumber % 2 === 0) {
            win = true;
            multiplier = 2; // 1:1
          }
          break;
        case 'ODD':
          if (winningNumber > 0 && winningNumber % 2 === 1) {
            win = true;
            multiplier = 2; // 1:1
          }
          break;
        case 'LOW': // 1-18
          if (winningNumber >= 1 && winningNumber <= 18) {
            win = true;
            multiplier = 2;
          }
          break;
        case 'HIGH': // 19-36
          if (winningNumber >= 19 && winningNumber <= 36) {
            win = true;
            multiplier = 2;
          }
          break;
        case 'DOZEN_1': // 1-12
          if (winningNumber >= 1 && winningNumber <= 12) {
            win = true;
            multiplier = 3; // 2:1
          }
          break;
        case 'DOZEN_2': // 13-24
          if (winningNumber >= 13 && winningNumber <= 24) {
            win = true;
            multiplier = 3;
          }
          break;
        case 'DOZEN_3': // 25-36
          if (winningNumber >= 25 && winningNumber <= 36) {
            win = true;
            multiplier = 3;
          }
          break;
      }

      const payout = win ? bet.amount * multiplier : 0;
      totalPayout += payout;
      betResults.push({ ...bet, win, payout });
    });

    if (totalPayout > 0) {
      this.awardCash(totalPayout);
      this.audioManager?.playRouletteWin();
    }

    return {
      success: true,
      winningNumber,
      color,
      totalBet,
      totalPayout,
      netProfit: totalPayout - totalBet,
      betResults,
      newBalance: this.getPlayerBalance()
    };
  }

  // ==========================================
  // 2. BLACKJACK (21)
  // ==========================================

  createDeck() {
    const deck = [];
    for (const suit of this.suits) {
      for (const rank of this.ranks) {
        deck.push({ rank, suit, color: this.suitColors[suit] });
      }
    }
    // Fisher-Yates Shuffle
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }

  calculateHandValue(cards) {
    let value = 0;
    let aces = 0;

    for (const card of cards) {
      if (['K', 'Q', 'J'].includes(card.rank)) {
        value += 10;
      } else if (card.rank === 'A') {
        aces += 1;
        value += 11;
      } else {
        value += parseInt(card.rank, 10);
      }
    }

    while (value > 21 && aces > 0) {
      value -= 10;
      aces -= 1;
    }

    return {
      value,
      isBust: value > 21,
      isBlackjack: cards.length === 2 && value === 21
    };
  }

  startBlackjack(betAmount) {
    if (!this.deductCash(betAmount)) {
      return { success: false, error: 'INSUFFICIENT WALLET BALANCE' };
    }

    this.audioManager?.playChipBet();
    this.audioManager?.playCardDeal();
    this.recordGamePlayed('BLACKJACK');

    const deck = this.createDeck();
    const playerCards = [deck.pop(), deck.pop()];
    const dealerCards = [deck.pop(), deck.pop()];

    const playerEval = this.calculateHandValue(playerCards);
    const dealerEval = this.calculateHandValue([dealerCards[0]]); // Dealer shows 1 card

    this.blackjackState = {
      betAmount,
      deck,
      playerCards,
      dealerCards,
      isFinished: false
    };

    // Check for natural Blackjack
    if (playerEval.isBlackjack) {
      const dealerFull = this.calculateHandValue(dealerCards);
      let payout = 0;
      let outcome = '';

      if (dealerFull.isBlackjack) {
        payout = betAmount; // Push
        outcome = 'PUSH (BOTH BLACKJACK)';
      } else {
        payout = Math.floor(betAmount * 2.5); // 3:2 payout (returns 2.5x)
        outcome = 'NATURAL BLACKJACK!';
        this.audioManager?.playRouletteWin();
      }

      this.awardCash(payout);
      this.blackjackState.isFinished = true;

      return {
        success: true,
        playerCards,
        dealerCards,
        playerValue: 21,
        dealerValue: dealerFull.value,
        isFinished: true,
        outcome,
        payout,
        netProfit: payout - betAmount,
        newBalance: this.getPlayerBalance()
      };
    }

    return {
      success: true,
      playerCards,
      dealerCards: [dealerCards[0], { rank: '?', suit: '?', hidden: true }],
      playerValue: playerEval.value,
      dealerVisibleValue: dealerEval.value,
      isFinished: false,
      canDouble: this.canAfford(betAmount)
    };
  }

  blackjackHit() {
    if (!this.blackjackState || this.blackjackState.isFinished) {
      return { success: false, error: 'NO ACTIVE BLACKJACK GAME' };
    }

    this.audioManager?.playCardFlip();
    const newCard = this.blackjackState.deck.pop();
    this.blackjackState.playerCards.push(newCard);

    const playerEval = this.calculateHandValue(this.blackjackState.playerCards);

    if (playerEval.isBust) {
      this.blackjackState.isFinished = true;
      return {
        success: true,
        playerCards: this.blackjackState.playerCards,
        dealerCards: this.blackjackState.dealerCards,
        playerValue: playerEval.value,
        dealerValue: this.calculateHandValue(this.blackjackState.dealerCards).value,
        isFinished: true,
        outcome: 'BUST! (OVER 21)',
        payout: 0,
        netProfit: -this.blackjackState.betAmount,
        newBalance: this.getPlayerBalance()
      };
    }

    return {
      success: true,
      playerCards: this.blackjackState.playerCards,
      dealerCards: [this.blackjackState.dealerCards[0], { rank: '?', suit: '?', hidden: true }],
      playerValue: playerEval.value,
      isFinished: false,
      canDouble: false
    };
  }

  blackjackStand() {
    if (!this.blackjackState || this.blackjackState.isFinished) {
      return { success: false, error: 'NO ACTIVE BLACKJACK GAME' };
    }

    this.audioManager?.playCardDeal();

    // Dealer hits on soft 17 or below
    while (this.calculateHandValue(this.blackjackState.dealerCards).value < 17) {
      this.blackjackState.dealerCards.push(this.blackjackState.deck.pop());
    }

    const playerEval = this.calculateHandValue(this.blackjackState.playerCards);
    const dealerEval = this.calculateHandValue(this.blackjackState.dealerCards);

    let payout = 0;
    let outcome = '';

    if (dealerEval.isBust) {
      payout = this.blackjackState.betAmount * 2;
      outcome = 'DEALER BUST! YOU WIN!';
      this.audioManager?.playRouletteWin();
    } else if (playerEval.value > dealerEval.value) {
      payout = this.blackjackState.betAmount * 2;
      outcome = `YOU WIN! (${playerEval.value} vs ${dealerEval.value})`;
      this.audioManager?.playRouletteWin();
    } else if (playerEval.value === dealerEval.value) {
      payout = this.blackjackState.betAmount; // Push
      outcome = `PUSH (${playerEval.value} - TIE)`;
    } else {
      payout = 0;
      outcome = `DEALER WINS (${dealerEval.value} vs ${playerEval.value})`;
    }

    this.awardCash(payout);
    this.blackjackState.isFinished = true;

    return {
      success: true,
      playerCards: this.blackjackState.playerCards,
      dealerCards: this.blackjackState.dealerCards,
      playerValue: playerEval.value,
      dealerValue: dealerEval.value,
      isFinished: true,
      outcome,
      payout,
      netProfit: payout - this.blackjackState.betAmount,
      newBalance: this.getPlayerBalance()
    };
  }

  blackjackDouble() {
    if (!this.blackjackState || this.blackjackState.isFinished) {
      return { success: false, error: 'NO ACTIVE BLACKJACK GAME' };
    }

    if (!this.deductCash(this.blackjackState.betAmount)) {
      return { success: false, error: 'INSUFFICIENT FUNDS TO DOUBLE' };
    }

    this.blackjackState.betAmount *= 2;
    this.audioManager?.playChipBet();
    this.audioManager?.playCardFlip();

    // Receive exactly one card and immediately stand
    this.blackjackState.playerCards.push(this.blackjackState.deck.pop());
    const playerEval = this.calculateHandValue(this.blackjackState.playerCards);

    if (playerEval.isBust) {
      this.blackjackState.isFinished = true;
      return {
        success: true,
        playerCards: this.blackjackState.playerCards,
        dealerCards: this.blackjackState.dealerCards,
        playerValue: playerEval.value,
        dealerValue: this.calculateHandValue(this.blackjackState.dealerCards).value,
        isFinished: true,
        outcome: 'BUST ON DOUBLE! (OVER 21)',
        payout: 0,
        netProfit: -this.blackjackState.betAmount,
        newBalance: this.getPlayerBalance()
      };
    }

    return this.blackjackStand();
  }

  // ==========================================
  // 3. TEXAS / 3-CARD POKER CHALLENGE
  // ==========================================

  getCardRankValue(rank) {
    const map = { '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14 };
    return map[rank] || 0;
  }

  evaluate3CardHand(cards) {
    const vals = cards.map(c => this.getCardRankValue(c.rank)).sort((a, b) => b - a);
    const suits = cards.map(c => c.suit);
    const isFlush = suits[0] === suits[1] && suits[1] === suits[2];

    // Check Straight (including A-2-3 wheel)
    const isStraight = (vals[0] - vals[1] === 1 && vals[1] - vals[2] === 1) ||
                       (vals[0] === 14 && vals[1] === 3 && vals[2] === 2);

    const isThreeOfAKind = vals[0] === vals[1] && vals[1] === vals[2];
    const isPair = vals[0] === vals[1] || vals[1] === vals[2];

    let rankScore = 0;
    let handName = 'HIGH CARD';

    if (isStraight && isFlush) {
      rankScore = 6;
      handName = 'STRAIGHT FLUSH';
    } else if (isThreeOfAKind) {
      rankScore = 5;
      handName = 'THREE OF A KIND';
    } else if (isStraight) {
      rankScore = 4;
      handName = 'STRAIGHT';
    } else if (isFlush) {
      rankScore = 3;
      handName = 'FLUSH';
    } else if (isPair) {
      rankScore = 2;
      handName = 'PAIR';
    } else {
      rankScore = 1;
      handName = `HIGH CARD (${cards[0].rank})`;
    }

    return { rankScore, handName, vals };
  }

  startPoker(anteAmount) {
    if (!this.deductCash(anteAmount)) {
      return { success: false, error: 'INSUFFICIENT WALLET BALANCE' };
    }

    this.audioManager?.playChipBet();
    this.audioManager?.playCardDeal();
    this.recordGamePlayed('POKER');

    const deck = this.createDeck();
    const playerCards = [deck.pop(), deck.pop(), deck.pop()];
    const dealerCards = [deck.pop(), deck.pop(), deck.pop()];

    const playerHand = this.evaluate3CardHand(playerCards);

    this.pokerState = {
      anteAmount,
      deck,
      playerCards,
      dealerCards,
      playerHand,
      isFinished: false
    };

    return {
      success: true,
      playerCards,
      dealerCards: [{ rank: '?', suit: '?' }, { rank: '?', suit: '?' }, { rank: '?', suit: '?' }],
      playerHandName: playerHand.handName,
      anteAmount,
      isFinished: false,
      canPlay: this.canAfford(anteAmount)
    };
  }

  pokerPlay() {
    if (!this.pokerState || this.pokerState.isFinished) {
      return { success: false, error: 'NO ACTIVE POKER GAME' };
    }

    const playBet = this.pokerState.anteAmount;
    if (!this.deductCash(playBet)) {
      return { success: false, error: 'INSUFFICIENT FUNDS FOR PLAY BET' };
    }

    this.audioManager?.playChipBet();
    this.audioManager?.playCardFlip();

    const dealerHand = this.evaluate3CardHand(this.pokerState.dealerCards);
    const playerHand = this.pokerState.playerHand;

    // Dealer qualifies with Queen-high or better (Queen rank value = 12)
    const dealerQualifies = dealerHand.rankScore > 1 || dealerHand.vals[0] >= 12;

    let payout = 0;
    let outcome = '';

    // Compare hands
    let playerWon = false;
    let tie = false;

    if (playerHand.rankScore > dealerHand.rankScore) {
      playerWon = true;
    } else if (playerHand.rankScore < dealerHand.rankScore) {
      playerWon = false;
    } else {
      // Tie breaker by high cards
      for (let i = 0; i < 3; i++) {
        if (playerHand.vals[i] > dealerHand.vals[i]) {
          playerWon = true;
          break;
        } else if (playerHand.vals[i] < dealerHand.vals[i]) {
          playerWon = false;
          break;
        }
      }
      if (!playerWon && playerHand.vals[0] === dealerHand.vals[0] && playerHand.vals[1] === dealerHand.vals[1] && playerHand.vals[2] === dealerHand.vals[2]) {
        tie = true;
      }
    }

    const totalInvested = this.pokerState.anteAmount * 2;

    if (!dealerQualifies) {
      // Ante pays 1:1 (returns 2x Ante), Play bet pushes (returns 1x Play)
      payout = this.pokerState.anteAmount * 2 + playBet;
      outcome = `DEALER DOES NOT QUALIFY! YOU WIN (ANTE 1:1, PLAY PUSH)`;
      this.audioManager?.playRouletteWin();
    } else if (playerWon) {
      // Ante and Play both pay 1:1
      payout = totalInvested * 2;
      outcome = `YOU WIN! (${playerHand.handName} BEATS ${dealerHand.handName})`;
      this.audioManager?.playRouletteWin();
    } else if (tie) {
      payout = totalInvested;
      outcome = 'TIE HAND - PUSH';
    } else {
      payout = 0;
      outcome = `DEALER WINS (${dealerHand.handName} BEATS ${playerHand.handName})`;
    }

    this.awardCash(payout);
    this.pokerState.isFinished = true;

    return {
      success: true,
      playerCards: this.pokerState.playerCards,
      dealerCards: this.pokerState.dealerCards,
      playerHandName: playerHand.handName,
      dealerHandName: dealerHand.handName,
      dealerQualifies,
      outcome,
      payout,
      netProfit: payout - totalInvested,
      isFinished: true,
      newBalance: this.getPlayerBalance()
    };
  }

  pokerFold() {
    if (!this.pokerState || this.pokerState.isFinished) {
      return { success: false, error: 'NO ACTIVE POKER GAME' };
    }

    this.pokerState.isFinished = true;
    return {
      success: true,
      dealerCards: this.pokerState.dealerCards,
      outcome: 'FOLDED (ANTE SURRENDERED)',
      payout: 0,
      netProfit: -this.pokerState.anteAmount,
      isFinished: true,
      newBalance: this.getPlayerBalance()
    };
  }

  // ==========================================
  // 4. HODAL GOLD 777 SLOTS
  // ==========================================

  playSlots(betAmount) {
    if (!this.deductCash(betAmount)) {
      return { success: false, error: 'INSUFFICIENT WALLET BALANCE' };
    }

    this.audioManager?.playChipBet();
    this.audioManager?.playSlotSpin();
    this.recordGamePlayed('SLOTS');

    const symbols = [
      { id: 'seven', label: '7️⃣', name: 'LUCKY 7', weight: 8, payout3: 50 },
      { id: 'diamond', label: '💎', name: 'DIAMOND', weight: 12, payout3: 25 },
      { id: 'bell', label: '🔔', name: 'GOLD BELL', weight: 18, payout3: 15 },
      { id: 'crown', label: '👑', name: 'CROWN', weight: 22, payout3: 10 },
      { id: 'grapes', label: '🍇', name: 'GRAPES', weight: 28, payout3: 5 },
      { id: 'cherry', label: '🍒', name: 'CHERRY', weight: 34, payout3: 3 }
    ];

    const pickSymbol = () => {
      const totalWeight = symbols.reduce((sum, s) => sum + s.weight, 0);
      let rand = Math.floor(Math.random() * totalWeight);
      for (const sym of symbols) {
        if (rand < sym.weight) return sym;
        rand -= sym.weight;
      }
      return symbols[symbols.length - 1];
    };

    const r1 = pickSymbol();
    const r2 = pickSymbol();
    const r3 = pickSymbol();

    let multiplier = 0;
    let winReason = '';

    if (r1.id === r2.id && r2.id === r3.id) {
      multiplier = r1.payout3;
      winReason = `JACKPOT! TRIPLE ${r1.name} (${multiplier}x)`;
    } else if (r1.id === 'cherry' || r2.id === 'cherry' || r3.id === 'cherry') {
      const cherryCount = [r1, r2, r3].filter(s => s.id === 'cherry').length;
      if (cherryCount === 2) {
        multiplier = 2;
        winReason = 'DOUBLE CHERRIES (2x)';
      } else if (cherryCount === 1) {
        multiplier = 1;
        winReason = 'SINGLE CHERRY (1x REFUND)';
      }
    }

    const payout = betAmount * multiplier;
    if (payout > 0) {
      this.awardCash(payout);
      if (multiplier >= 15) {
        this.audioManager?.playSlotJackpot();
      } else {
        this.audioManager?.playRouletteWin();
      }
    }

    return {
      success: true,
      reels: [r1, r2, r3],
      multiplier,
      winReason: winReason || 'NO WIN',
      betAmount,
      payout,
      netProfit: payout - betAmount,
      newBalance: this.getPlayerBalance()
    };
  }
}
