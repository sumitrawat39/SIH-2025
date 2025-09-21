import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  getAuth,
  onAuthStateChanged,
  signOut,
  signInWithPopup,
} from "firebase/auth";
import { useState, useEffect } from "react";

export default function Header() {
  const [user, setUser] = useState(null);
  const auth = getAuth();
  const navigate = useNavigate();

  useEffect(() => {
   
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    
    return () => unsubscribe();
  }, [auth]);

  const handleSignOut = () => {
    signOut(auth)
      .then(() => {
        navigate("/");
      })
      .catch((error) => {
        console.error("Sign out error:", error);
      });
  };
  const handleFormSubmit = (event) => {
    signInWithEmailAndPassword(auth, email, password)
      .then((userCredential) => {
        console.log("Login success:", userCredential.user);
        continueurl
        navigate("/"); 
      })
      .catch((error) => {
        alert(`Login failed: ${error.code}`);
      });
  };
  const handleGoogleLogin = () => {
    signInWithPopup(auth, googleProvider)
      .then((result) => {
        console.log("Google sign-in success:", result.user);
        navigate("/"); 
      })
      .catch((error) => {
        alert(`Google login failed: ${error.code}`);
      });
  };
  return (
    <header className="shadow sticky z-50 top-0">
      <nav className="bg-white border-gray-200 px-4 lg:px-6 py-2.5">
        <div className="flex flex-wrap justify-between items-center mx-auto max-w-screen-xl">
          <Link to="/" className="flex items-center">
            <img
              src="https://upload.wikimedia.org/wikipedia/commons/a/a9/Jharkhand_Rajakiya_Chihna.svg"
              className="mr-3 h-15" 
              alt="Logo"
            />
            <div>
              <h2 className="font-semibold text-base">
                Government of Jharkhand
              </h2>
              <p className="text-sm font-medium">झारखंड सरकार</p>
            </div>
          </Link>

          <div className="flex items-center lg:order-2">
            {user ? (
              <>
                <span className="text-gray-800 text-sm font-medium mr-4 hidden sm:block">
                  Welcome, {user.email}
                </span>
                <button
                  onClick={handleSignOut}
                  className="text-white bg-red-600 hover:bg-red-700 focus:ring-4 focus:ring-red-300 font-medium rounded-lg text-sm px-4 lg:px-5 py-2 lg:py-2.5 focus:outline-none"
                >
                  SIGN OUT
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/Login"
                  className="text-gray-800 hover:bg-gray-50 focus:ring-4 focus:ring-gray-300 font-medium rounded-lg text-sm px-4 lg:px-5 py-2 lg:py-2.5 mr-2 focus:outline-none"
                >
                  LOG IN
                </Link>
                <Link
                  to="/signup"
                  className="text-white bg-orange-700 hover:bg-orange-800 focus:ring-4 focus:ring-orange-300 font-medium rounded-lg text-sm px-4 lg:px-5 py-2 lg:py-2.5 mr-2 focus:outline-none"
                >
                  SIGN UP
                </Link>
              </>
            )}
          </div>

          <div
            className="hidden justify-between items-center w-full lg:flex lg:w-auto lg:order-1"
            id="mobile-menu-2"
          >
            <ul className="flex flex-col mt-4 font-medium lg:flex-row lg:space-x-8 lg:mt-0">
              <li>
                <NavLink
                  to="/"
                  className={({ isActive }) =>
                    `block py-2 pr-4 pl-3 ${
                      isActive ? "text-orange-700" : "text-gray-700"
                    } duration-200 border-b border-gray-100 hover:bg-gray-50 lg:hover:bg-transparent lg:border-0 hover:text-orange-700 lg:p-0`
                  }
                >
                  Home
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/SmartTimetableApp"
                  className={({ isActive }) =>
                    `block py-2 pr-4 pl-3 ${
                      isActive ? "text-orange-700" : "text-gray-700"
                    } duration-200 border-b border-gray-100 hover:bg-gray-50 lg:hover:bg-transparent lg:border-0 hover:text-orange-700 lg:p-0`
                  }
                >
                  Create Timetable
                </NavLink>
              </li>

              <li>
                <select
                  className="block py-0 pr-4 pl-3 transition-normal  focus:outline-none "
                  onChange={(e) => {
                    if (e.target.value) {
                      window.location.href = e.target.value;
                    }
                  }}
                >
                  <option value="">Resources</option>
                  <option value="/guidelines">Guidelines</option>
                  <option value="/help">Help</option>
                  <option value="/about">About</option>
                </select>
              </li>
            </ul>
          </div>
        </div>
      </nav>
    </header>
  );
}