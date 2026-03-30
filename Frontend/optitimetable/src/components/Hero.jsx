import { Link } from "react-router-dom";
import homeImage from "../assets/Home.png";

export default function Hero() {
  return (
    <section className="relative w-full bg-[#f8fafc] overflow-hidden py-8 md:py-12">
      <div className="w-full px-4 sm:px-6 md:px-8 relative z-10">
        <div className="bg-white rounded-[2rem] shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-2 border border-gray-100">
          <div className="p-8 md:p-16 lg:p-20 flex flex-col justify-center space-y-8 text-center lg:text-left">
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-black text-[#1e3a8a] leading-[1.1] tracking-tight">
              OptiTimetable Scheduling & <br />
              <span className="text-[#cba25d]">Management System</span>
            </h1>

            <p className="text-lg sm:text-xl md:text-2xl text-gray-400 font-bold tracking-widest uppercase mb-12">
              Efficient. Intelligent. Seamless.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              <Link to="/login" className="bg-[#1e3a8a] hover:bg-[#152a5c] text-white px-10 py-4 rounded-xl text-lg font-black shadow-lg transition-all hover:-translate-y-1 active:scale-95 uppercase tracking-widest text-center">
                Login
              </Link>
              <button className="bg-[#cba25d] hover:bg-[#b88f4a] text-white px-10 py-4 rounded-xl text-lg font-black shadow-lg transition-all hover:-translate-y-1 active:scale-95 uppercase tracking-widest leading-none flex items-center justify-center">
                Explore Features
              </button>
            </div>
          </div>

          <div className="w-full grid place-items-center p-8 md:p-16 lg:p-20 bg-gray-50/50 dot-grid relative">
            <div className="relative group max-w-sm lg:max-w-md w-full grid place-items-center z-10">
              <div className="absolute -inset-10 bg-gradient-to-r from-blue-100/30 to-indigo-100/30 rounded-full blur-[80px] opacity-50 group-hover:opacity-100 transition-opacity"></div>
              <img
                src={homeImage}
                alt="Academic Management"
                className="w-full h-auto drop-shadow-2xl rounded-3xl relative z-10 transition-transform duration-700 group-hover:scale-[1.05]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Subtle decorative elements */}
      <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/4 w-[600px] h-[600px] bg-blue-50/20 rounded-full blur-[100px]"></div>
      <div className="absolute bottom-0 left-0 translate-y-1/2 -translate-x-1/4 w-[400px] h-[400px] bg-yellow-50/10 rounded-full blur-[100px]"></div>
    </section>
  );
}