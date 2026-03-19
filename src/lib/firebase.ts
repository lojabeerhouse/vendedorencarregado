import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getAnalytics } from 'firebase/analytics';

const firebaseConfig = {
  apiKey: 'AIzaSyA6zlLjpxucnzrmUJaSIMjMzIumh3u4Yvs',
  authDomain: 'vendedorencarregado.firebaseapp.com',
  projectId: 'vendedorencarregado',
  storageBucket: 'vendedorencarregado.firebasestorage.app',
  messagingSenderId: '768352344993',
  appId: '1:768352344993:web:a7e95708323ce9fd3909e0',
  measurementId: 'G-723Y0TB7BC',
};

export const app       = initializeApp(firebaseConfig);
export const auth      = getAuth(app);
export const db        = getFirestore(app);
export const analytics = getAnalytics(app);
