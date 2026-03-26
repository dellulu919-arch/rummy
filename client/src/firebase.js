import { initializeApp } from "firebase/app";
import { getAuth, signInWithPhoneNumber, RecaptchaVerifier, signInAnonymously } from "firebase/auth";
import { getFirestore, doc, getDoc, setDoc, updateDoc, increment } from "firebase/firestore";

// firebaseConfig - USER: Replace with your actual project config
const firebaseConfig = {
    apiKey: "AIzaSyC7iJS616TymUinKw1VnCOo3jywLudh9sM",
    authDomain: "rummy-be249.firebaseapp.com",
    projectId: "rummy-be249",
    storageBucket: "rummy-be249.firebasestorage.app",
    messagingSenderId: "515323270671",
    appId: "1:515323270671:web:12c54a054cd0b4c9c0757a"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

auth.languageCode = 'en';

export const FirebaseWrapper = {
    // Setup Recaptcha for Phone Auth
    setupRecaptcha(elementId) {
        window.recaptchaVerifier = new RecaptchaVerifier(auth, elementId, {
            'size': 'invisible',
            'callback': (response) => {
                console.log("Recaptcha resolved");
            }
        });
        return window.recaptchaVerifier;
    },

    // Send OTP to phone
    async sendOTP(phoneNumber, appVerifier) {
        try {
            const confirmationResult = await signInWithPhoneNumber(auth, phoneNumber, appVerifier);
            console.log("OTP Sent successfully");
            return confirmationResult;
        } catch (error) {
            console.error("SMS Sending Error:", error);
            throw error;
        }
    },

    // Guest Login (Anonymous)
    async signInGuest() {
        try {
            const result = await signInAnonymously(auth);
            return result;
        } catch (error) {
            console.error("Guest Sign-in Error:", error);
            throw error;
        }
    },

    // Save/Update user profile in Firestore
    async saveUserProfile(userId, data) {
        const userRef = doc(db, "users", userId);
        return setDoc(userRef, data, { merge: true });
    },

    // Fetch user profile from Firestore
    async getUserProfile(userId) {
        const userRef = doc(db, "users", userId);
        const docSnap = await getDoc(userRef);
        
        if (docSnap.exists()) {
            return docSnap.data();
        } else {
            // Initialize default profile for new user
            const defaultProfile = {
                coins: 1000,
                cash_balance: 0,
                level: 1,
                created_at: new Date().toISOString()
            };
            await setDoc(userRef, defaultProfile);
            return defaultProfile;
        }
    },

    // Update cash balance safely
    async updateCashBalance(userId, delta) {
        const userRef = doc(db, "users", userId);
        return updateDoc(userRef, {
            cash_balance: increment(delta)
        });
    },

    // Simulate UPI Payment (Mock for demo)
    async simulateUPIPayment(amount) {
        console.log(`Simulating Mock UPI Payment for ₹${amount}...`);
        return new Promise((resolve) => {
            setTimeout(() => {
                resolve({ success: true, transactionId: 'TXN' + Date.now() });
            }, 2000);
        });
    }
};

