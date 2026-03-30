import { FaBars, FaSignOutAlt } from "react-icons/fa";
import { Link } from "react-router-dom";
import { useState } from "react";
import logo from "../assets/logo.png";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const { user, logout } = useAuth();

  return (
    <nav className="w-full bg-white sticky top-0 z-50 shadow-sm border-b border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
        <Link to="/" className="flex items-center transition-transform hover:scale-[1.02]">
          <img
            src={logo}
            alt="Ajeenkya D Y Patil University"
            className="h-12 sm:h-16 md:h-20 w-auto object-contain"
          />
        </Link>

        {/* Desktop Menu */}
        <div className="hidden lg:flex items-center space-x-8">
          <Link to="/" className="text-[#1e3a8a] border-b-2 border-[#1e3a8a] pb-0.5 font-bold text-sm uppercase tracking-widest">Home</Link>
          <Link to="/departments" className="hover:text-[#1e3a8a] text-gray-400 font-bold text-sm uppercase tracking-widest transition-all">Departments</Link>
          <Link to="/faculty" className="hover:text-[#1e3a8a] text-gray-400 font-bold text-sm uppercase tracking-widest transition-all">Faculty</Link>
          {['About', 'Contact'].map((item) => (
            <a key={item} href="#" className="hover:text-[#1e3a8a] text-gray-400 font-bold text-sm uppercase tracking-widest transition-all">
              {item}
            </a>
          ))}
          {user ? (
            <button
              onClick={logout}
              className="bg-red-500 hover:bg-red-600 px-8 py-2.5 rounded-lg text-white font-black text-sm uppercase tracking-widest transition-all shadow-lg active:scale-95 flex items-center gap-2"
            >
              <FaSignOutAlt /> Logout
            </button>
          ) : (
            <Link to="/login" className="bg-[#cba25d] hover:bg-[#b88f4a] px-8 py-2.5 rounded-lg text-white font-black text-sm uppercase tracking-widest transition-all shadow-lg active:scale-95">
              Login
            </Link>
          )}
        </div>

        {/* Mobile menu button */}
        <div className="lg:hidden flex items-center">
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="text-[#1e3a8a] p-2 focus:outline-none"
          >
            <FaBars className="text-2xl" />
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="lg:hidden bg-white border-t border-gray-100 py-4 px-6 space-y-4 shadow-xl animate-in slide-in-from-top duration-300">
          <Link to="/" onClick={() => setIsOpen(false)} className="block text-[#1e3a8a] font-bold text-sm uppercase tracking-widest">Home</Link>
          <Link to="/departments" onClick={() => setIsOpen(false)} className="block hover:text-[#1e3a8a] text-gray-500 font-bold text-sm uppercase tracking-widest">Departments</Link>
          <Link to="/faculty" onClick={() => setIsOpen(false)} className="block hover:text-[#1e3a8a] text-gray-500 font-bold text-sm uppercase tracking-widest">Faculty</Link>
          {['About', 'Contact'].map((item) => (
            <a key={item} href="#" className="block hover:text-[#1e3a8a] text-gray-500 font-bold text-sm uppercase tracking-widest">
              {item}
            </a>
          ))}
          {user ? (
            <button
              onClick={() => {
                logout();
                setIsOpen(false);
              }}
              className="block w-full bg-red-500 text-white text-center py-3 rounded-lg font-black text-sm uppercase tracking-widest"
            >
              Logout
            </button>
          ) : (
            <Link to="/login" onClick={() => setIsOpen(false)} className="block bg-[#cba25d] text-white text-center py-3 rounded-lg font-black text-sm uppercase tracking-widest">
              Login
            </Link>
          )}
        </div>
      )}
    </nav>
  );
}