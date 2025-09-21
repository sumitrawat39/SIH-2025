import React from "react";
// For social icons, you might need to install react-icons: npm install react-icons
import { FaGithub, FaLinkedin, FaTwitter } from "react-icons/fa";

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-slate-800 text-slate-300 font-sans">
      <div className="container mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 px-6 py-10">
        {/* Section 1: About the Project */}
        <div>
          <h3 className="text-lg font-semibold text-white mb-3">
            Smart Timetable Generator
          </h3>
          <p className="text-sm text-slate-400">
            Effortless and intelligent scheduling for educational institutions.
            Simplify complexity, save time, and eliminate clashes.
          </p>
        </div>

        {/* Section 2: Quick Links */}
        <div>
          <h3 className="text-lg font-semibold text-white mb-3">Quick Links</h3>
          <ul className="space-y-2 text-sm">
            <li>
              <a href="#" className="hover:text-indigo-400 transition-colors">
                Home
              </a>
            </li>
            <li>
              <a href="#" className="hover:text-indigo-400 transition-colors">
                Dashboard
              </a>
            </li>
            <li>
              <a href="#" className="hover:text-indigo-400 transition-colors">
                Documentation
              </a>
            </li>
          </ul>
        </div>

        {/* Section 3: Social Links */}
        <div>
          <h3 className="text-lg font-semibold text-white mb-3">Follow Us</h3>
          <div className="flex items-center space-x-4">
            <a
              href="#"
              aria-label="GitHub"
              className="text-slate-400 hover:text-indigo-400 transition-colors"
            >
              <FaGithub size={24} />
            </a>
            <a
              href="#"
              aria-label="LinkedIn"
              className="text-slate-400 hover:text-indigo-400 transition-colors"
            >
              <FaLinkedin size={24} />
            </a>
            <a
              href="#"
              aria-label="Twitter"
              className="text-slate-400 hover:text-indigo-400 transition-colors"
            >
              <FaTwitter size={24} />
            </a>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-slate-700 mt-8">
        <div className="container mx-auto px-6 py-4 text-center text-sm text-slate-500">
          <p>
            &copy; {currentYear} Smart Timetable Generator. All Rights Reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
