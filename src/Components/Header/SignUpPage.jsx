import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom"; 
import { FcGoogle } from "react-icons/fc";
import {
  getAuth,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
} from "firebase/auth";
import { getFirestore, doc, setDoc } from "firebase/firestore";
import { app } from "../../../firebase";

function SignUpPage() {
  const auth = getAuth(app);
  const db = getFirestore(app);
  const navigate = useNavigate(); 
  const googleProvider = new GoogleAuthProvider();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [college, setCollege] = useState("");

  const collegeOptions = [
    { value: "", label: "Select your college...", disabled: true },
    { value: "iit-ism-dhanbad", label: "IIT (ISM) Dhanbad" },
    { value: "nit-jamshedpur", label: "NIT Jamshedpur" },
    { value: "bit-mesra", label: "BIT Mesra" },
    { value: "xlri-jamshedpur", label: "XLRI Jamshedpur" },
    { value: "ranchi-university", label: "Ranchi University" },
    { value: "other", label: "Other" },
  ];
  const createUser = () => {
    if (!college) {
      alert("Please select a college.");
      return;
    }

    createUserWithEmailAndPassword(auth, email, password)
      .then(async (userCredential) => {
        const user = userCredential.user;
        await setDoc(doc(db, "users", user.uid), {
          fullName: fullName,
          email: user.email,
          college: college,
        });

        console.log("User created and data saved to Firestore!");
        alert(`Welcome, ${fullName}!`);
        navigate("/"); 
      })
      .catch((error) => {
        console.error("Error signing up:", error.message);
        alert(`Error: ${error.message}`);
      });
  };
  const handleGoogleLogin = () => {
    signInWithPopup(auth, googleProvider)
      .then(async (result) => {
        const user = result.user;
        await setDoc(doc(db, "users", user.uid), {
          fullName: user.displayName, 
          email: user.email,
        });

        console.log("User signed in with Google and data saved:", user);
        alert(`Welcome, ${user.displayName}!`);
        navigate("/"); 
      })
      .catch((error) => {
        console.error("Error with Google sign-in:", error.message);
        alert(`Google Sign-in Error: ${error.message}`);
      });
  };

  const handleFormSubmit = (event) => {
    event.preventDefault();
    createUser();
  };

  return (
    <>
      <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4 font-sans">
        <div className="w-full max-w-md space-y-6 rounded-xl bg-white p-8 shadow-lg">
          <h2 className="text-center text-2xl font-bold text-gray-800">
            Create an Account
          </h2>
          <form onSubmit={handleFormSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="fullName"
                className="mb-2 block text-left text-sm font-semibold text-gray-600"
              >
                Full Name
              </label>
              <input
                type="text"
                id="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your fullname"
                required
                className="w-full rounded-lg border border-gray-300 bg-white p-3 text-base focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-left text-sm font-semibold text-gray-600"
              >
                Email
              </label>
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                required
                className="w-full rounded-lg border border-gray-300 bg-white p-3 text-base focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-left text-sm font-semibold text-gray-600"
              >
                Password
              </label>
              <input
                type="password"
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                minLength="8"
                required
                className="w-full rounded-lg border border-gray-300 bg-white p-3 text-base focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
            <div>
              <label
                htmlFor="college"
                className="mb-2 block text-left text-sm font-semibold text-gray-600"
              >
                College
              </label>
              <select
                id="college"
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                required
                className="w-full rounded-lg border border-gray-300 bg-white p-3 text-base focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              >
                {collegeOptions.map((option) => (
                  <option
                    key={option.value}
                    value={option.value}
                    disabled={option.disabled}
                  >
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-indigo-600 py-3 font-bold text-white transition-colors duration-300 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              Sign Up
            </button>
          </form>

          <div className="text-center font-semibold text-gray-500">OR</div>

          <button
            onClick={handleGoogleLogin}
            className="flex w-full items-center justify-center gap-3 rounded-lg border border-gray-300 bg-white py-3 font-bold text-gray-700 shadow-sm transition-all duration-300 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-2"
          >
            <FcGoogle size={24} />
            <span>Sign Up with Google</span>
          </button>

          <p className="text-center text-sm text-gray-600">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-semibold text-indigo-600 no-underline hover:underline"
            >
              Log in
            </Link>
          </p>
        </div>
      </div>
    </>
  );
}
export default SignUpPage;
