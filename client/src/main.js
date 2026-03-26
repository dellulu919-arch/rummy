import './style.css';
import { Network } from './network.js';
import { GameController } from './gameController.js';
import { FirebaseWrapper } from './firebase.js';

// DOM Elements
const screens = {
  splash: document.getElementById('splash-screen'),
  login: document.getElementById('login-screen'),
  home: document.getElementById('home-screen'),
  game: document.getElementById('game-screen'),
  leaderboard: document.getElementById('leaderboard-screen'),
  profile: document.getElementById('profile-screen'),
  wallet: document.getElementById('wallet-modal')
};

const buttons = {
  guestLogin: document.getElementById('btn-guest'),
  quickMatch: document.getElementById('btn-quick-match'),
  practice: document.getElementById('btn-practice'),
  tournament: document.getElementById('btn-tournament'),
  leaderboard: document.getElementById('btn-leaderboard'),
  addCash: document.getElementById('btn-add-cash'),
  profile: document.getElementById('btn-profile'),
  backLeaderboard: document.getElementById('btn-back-leaderboard'),
  backProfile: document.getElementById('btn-back-profile'),
  leaveGame: document.getElementById('btn-leave-game'),
  getOtp: document.getElementById('btn-otp'),
  verifyOtp: document.getElementById('btn-verify'),
  walletTrigger: document.getElementById('wallet-trigger'),
  closeWallet: document.getElementById('btn-close-wallet'),
  tabAdd: document.getElementById('tab-add'),
  tabWithdraw: document.getElementById('tab-withdraw'),
  payUpi: document.getElementById('btn-pay-upi'),
  withdrawConfirm: document.getElementById('btn-withdraw-confirm'),
  drop: document.getElementById('btn-drop')
};

// State
let currentUser = {
  id: null,
  name: 'Guest',
  coins: 1000,
  level: 1,
  cashBalance: 0
};

// Initialization
function initApp() {
  // Simulate splash screen delay
  setTimeout(() => {
    switchScreen('login');
  }, 2000);

  setupEventListeners();
}

// Screen Management
function switchScreen(screenId) {
  Object.values(screens).forEach(screen => {
    if (screen) screen.classList.remove('active');
  });
  if (screens[screenId]) {
    screens[screenId].classList.add('active');
  }
}

// Event Listeners
function setupEventListeners() {
  let windowConfirmResult = null;

  if (buttons.getOtp) {
    buttons.getOtp.addEventListener('click', async () => {
      const mobileInput = document.getElementById('mobile-number').value;
      if (mobileInput.length >= 10) {
        try {
          const appVerifier = FirebaseWrapper.setupRecaptcha('recaptcha-container');
          windowConfirmResult = await FirebaseWrapper.sendOTP('+91' + mobileInput, appVerifier);

          document.getElementById('mobile-group').style.display = 'none';
          document.getElementById('otp-group').style.display = 'flex';
          document.getElementById('otp-input').value = '1234';
        } catch (e) {
          alert('Error sending OTP: ' + e.message);
        }
      } else {
        alert('Please enter a valid 10-digit mobile number.');
      }
    });
  }

  if (buttons.verifyOtp) {
    buttons.verifyOtp.addEventListener('click', async () => {
      const otpInput = document.getElementById('otp-input').value;
      if (otpInput.length === 6 && windowConfirmResult) { // Real Firebase OTP is usually 6 digits
        try {
          const result = await windowConfirmResult.confirm(otpInput);
          const user = result.user;
          const mobileNumber = document.getElementById('mobile-number').value;

          currentUser.id = user.uid;
          currentUser.name = mobileNumber;

          // Fetch or Create Profile in Firestore
          const profile = await FirebaseWrapper.getUserProfile(user.uid);
          
          currentUser.coins = profile.coins ?? 1000;
          currentUser.level = profile.level ?? 1;
          currentUser.cashBalance = profile.cash_balance ?? 0;

          // Sync UI
          document.getElementById('welcome-user').innerText = `Hello, ${mobileNumber}!`;
          if (document.getElementById('user-coins')) document.getElementById('user-coins').innerText = currentUser.coins;
          document.getElementById('user-level').innerText = currentUser.level;
          if (document.getElementById('user-cash')) document.getElementById('user-cash').innerText = currentUser.cashBalance.toFixed(2);

          switchScreen('home');
          Network.init(currentUser.id);
        } catch (e) {
          alert('Invalid OTP.');
        }
      } else {
        alert('Please enter a valid 4-digit OTP.');
      }
    });
  }

  if (buttons.guestLogin) {
    buttons.guestLogin.addEventListener('click', async () => {
      try {
        const result = await FirebaseWrapper.signInGuest();
        const user = result.user;

        currentUser.id = user.uid;
        currentUser.cashBalance = 50.00; // Give guests some starting cash for demo
        document.getElementById('welcome-user').innerText = `Guest_${user.uid.substr(-4)}`;
        if (document.getElementById('user-cash')) document.getElementById('user-cash').innerText = currentUser.cashBalance.toFixed(2);
        switchScreen('home');

        Network.init(currentUser.id);
      } catch (e) {
        alert("Failed to authenticate as guest.");
      }
    });
  }

  const joinGameWithEntryFee = (fee, modeName) => {
    if (currentUser.cashBalance < fee) {
      alert(`Insufficient Cash Balance! You need \u20B9${fee} to play ${modeName}. Please Add Cash.`);
      openWalletModal();
      return false;
    }

    const confirmJoin = confirm(`Join ${modeName} for \u20B9${fee}? This will be deducted from your wallet.`);
    if (confirmJoin) {
      currentUser.cashBalance -= fee;
      if (document.getElementById('user-cash')) document.getElementById('user-cash').innerText = currentUser.cashBalance.toFixed(2);
      FirebaseWrapper.updateCashBalance(currentUser.id, currentUser.cashBalance);
      return true;
    }
    return false;
  };

  if (buttons.quickMatch) {
    buttons.quickMatch.addEventListener('click', () => {
      if (joinGameWithEntryFee(10, 'Quick Match (\u20B910)')) {
        console.log('Starting Quick Match...');
        switchScreen('game');
        Network.joinQuickMatch();
      }
    });
  }

  if (buttons.tournament) {
    buttons.tournament.addEventListener('click', () => {
      if (joinGameWithEntryFee(50, 'Tournament (\u20B950)')) {
        console.log('Starting Tournament...');
        switchScreen('game');
        Network.joinQuickMatch();
      }
    });
  }

  if (buttons.practice) {
    buttons.practice.addEventListener('click', () => {
      console.log('Starting Practice Mode...');
      switchScreen('game');
      GameController.startPracticeMatch();
    });
  }

  // Navigation Buttons
  if (buttons.leaderboard) buttons.leaderboard.addEventListener('click', () => switchScreen('leaderboard'));
  if (buttons.profile) buttons.profile.addEventListener('click', () => switchScreen('profile'));
  if (buttons.backLeaderboard) buttons.backLeaderboard.addEventListener('click', () => switchScreen('home'));
  if (buttons.backProfile) buttons.backProfile.addEventListener('click', () => switchScreen('home'));
  if (buttons.leaveGame) buttons.leaveGame.addEventListener('click', () => switchScreen('home'));

  // Wallet Methods
  const openWalletModal = () => {
    document.getElementById('wallet-balance').innerText = currentUser.cashBalance.toFixed(2);
    if (screens.wallet) screens.wallet.classList.add('active');
  };

  if (buttons.walletTrigger) buttons.walletTrigger.addEventListener('click', openWalletModal);
  if (buttons.addCash) buttons.addCash.addEventListener('click', openWalletModal);
  if (buttons.closeWallet) buttons.closeWallet.addEventListener('click', () => {
    if (screens.wallet) screens.wallet.classList.remove('active');
  });

  const addSection = document.getElementById('add-cash-section');
  const withdrawSection = document.getElementById('withdraw-section');

  if (buttons.tabAdd) {
    buttons.tabAdd.addEventListener('click', () => {
      addSection.style.display = 'block';
      withdrawSection.style.display = 'none';
      buttons.tabAdd.className = 'btn btn-primary';
      buttons.tabWithdraw.className = 'btn btn-secondary flex-1';
    });
  }

  if (buttons.tabWithdraw) {
    buttons.tabWithdraw.addEventListener('click', () => {
      addSection.style.display = 'none';
      withdrawSection.style.display = 'block';
      buttons.tabWithdraw.className = 'btn btn-primary';
      buttons.tabAdd.className = 'btn btn-secondary flex-1';
    });
  }

  // UPI Payment Logic
  if (buttons.payUpi) {
    buttons.payUpi.addEventListener('click', async () => {
      const amount = parseFloat(document.getElementById('cash-amount').value);
      if (isNaN(amount) || amount <= 0) {
        alert("Please enter a valid amount.");
        return;
      }

      buttons.payUpi.innerText = "Processing...";
      buttons.payUpi.disabled = true;

      try {
        const result = await FirebaseWrapper.simulateUPIPayment(amount);
        if (result.success) {
          currentUser.cashBalance += amount;
          await FirebaseWrapper.updateCashBalance(currentUser.id, currentUser.cashBalance);

          document.getElementById('wallet-balance').innerText = currentUser.cashBalance.toFixed(2);
          if (document.getElementById('user-cash')) document.getElementById('user-cash').innerText = currentUser.cashBalance.toFixed(2);

          alert(`Success! \u20B9${amount} added via UPI. TransID: ${result.transactionId}`);
        }
      } catch (e) {
        alert("Payment failed: " + e.message);
      } finally {
        buttons.payUpi.innerText = "Pay via UPI";
        buttons.payUpi.disabled = false;
      }
    });
  }

  // Withdrawal Logic
  if (buttons.withdrawConfirm) {
    buttons.withdrawConfirm.addEventListener('click', async () => {
      const amount = parseFloat(document.getElementById('withdraw-amount').value);
      const upiId = document.getElementById('upi-id').value;

      if (!upiId.includes('@')) {
        alert("Please enter a valid UPI ID (e.g. user@okhdfc).");
        return;
      }

      if (isNaN(amount) || amount <= 0) {
        alert("Please enter a valid amount.");
        return;
      }

      if (amount > currentUser.cashBalance) {
        alert("Insufficient balance.");
        return;
      }

      buttons.withdrawConfirm.innerText = "Processing...";
      buttons.withdrawConfirm.disabled = true;

      try {
        // Mock withdrawal delay
        await new Promise(r => setTimeout(r, 1500));

        currentUser.cashBalance -= amount;
        await FirebaseWrapper.updateCashBalance(currentUser.id, currentUser.cashBalance);

        document.getElementById('wallet-balance').innerText = currentUser.cashBalance.toFixed(2);
        if (document.getElementById('user-cash')) document.getElementById('user-cash').innerText = currentUser.cashBalance.toFixed(2);

        alert(`Withdrawal Request of \u20B9${amount} to ${upiId} submitted successfully!`);
      } catch (e) {
        alert("Withdrawal failed: " + e.message);
      } finally {
        buttons.withdrawConfirm.innerText = "Confirm Withdrawal";
        buttons.withdrawConfirm.disabled = false;
      }
    });
  }

}

// Start
initApp();
