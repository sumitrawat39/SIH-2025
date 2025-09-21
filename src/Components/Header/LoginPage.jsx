import { Link } from "react-router-dom";
import React, { useState } from "react";
import { FcGoogle } from "react-icons/fc";
import { useNavigate } from "react-router-dom";
import {
  getAuth,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
} from "firebase/auth";
import { app } from "../../../firebase";
function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const auth = getAuth(app);
  const googleProvider = new GoogleAuthProvider();
  const handleFormSubmit = (event) => {
    console.log("Attempting to log in with:", { email, password });
    alert(`Login submitted for ${email}`);
  };

  const loginClick = () => {
    signInWithEmailAndPassword(auth, email, password)
      .then((value) => console.log("signin success"))
      .catch((err) => console.log(err));
  };
  const handleGoogleLogin = () => {
    signInWithPopup(auth, googleProvider).then((result) => {
      const user = result.user;
      console.log("User signed in:", user);
      navigate("/");
    });
  };

  const navigate = useNavigate();
  const handleClick = () => {
    navigate("/signup");
  };

  return (
    <>
      <div className="flex items-center justify-center min-h-screen bg-slate-100 font-sans">
        <div className="w-full max-w-sm p-8 space-y-6 bg-white rounded-xl shadow-lg">
          <h2 className="text-2xl font-bold text-center text-gray-800">
            Login
          </h2>
          <form onSubmit={handleFormSubmit} className="space-y-6">
            <div>
              <label
                htmlFor="email"
                className="block mb-2 text-sm font-semibold text-gray-600 text-left"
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
                className="w-full px-4 py-3 text-base border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block mb-2 text-sm font-semibold text-gray-600 text-left"
              >
                Password
              </label>
              <input
                type="password"
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
                className="w-full px-4 py-3 text-base border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <button
              type="submit"
              onClick={loginClick}
              className="w-full px-4 py-3 font-bold text-white bg-blue-600 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-300"
            >
              Login
            </button>
          </form>

          <div className="relative flex items-center">
            <div className="flex-grow border-t border-gray-300"></div>
            <span className="flex-shrink mx-4 text-sm font-semibold text-gray-400">
              OR
            </span>
            <div className="flex-grow border-t border-gray-300"></div>
          </div>

          <button
            onClick={handleGoogleLogin}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 font-semibold text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-400 transition-colors duration-300"
          >
            <FcGoogle size={24} />
            <span>Login with Google</span>
          </button>

          <p className="text-sm text-center text-gray-600">
            Don't have an account?{" "}
            <Link
              onClick={handleClick}
              className="font-semibold text-blue-600 no-underline hover:underline"
            >
              Register here
            </Link>
          </p>
        </div>
      </div>
    </>
  );
}

export default LoginPage;
