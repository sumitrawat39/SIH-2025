// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBbFxWCe3UwDoOaz-rtIJS8k4B2K3gYiT8",
  authDomain: "timetable-6d57c.firebaseapp.com",
  projectId: "timetable-6d57c",
  storageBucket: "timetable-6d57c.firebasestorage.app",
  messagingSenderId: "68746475869",
  appId: "1:68746475869:web:7a3999ee93b3a2e9ae50b4",
  measurementId: "G-MEBQW59RPY",
  databaseURL: "https://timetable-6d57c-default-rtdb.firebaseio.com",
};

// Initialize Firebase
export const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
