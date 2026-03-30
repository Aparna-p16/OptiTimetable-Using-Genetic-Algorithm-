import { FaTwitter, FaLinkedin, FaFacebook, FaMapMarkerAlt } from "react-icons/fa";

export default function Footer() {
  return (
    <footer className="w-full bg-white border-t border-gray-50 py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-12">
        {/* Detailed Address Section - Single Line */}
        <div className="flex flex-col gap-6 w-full md:w-auto">
          <div className="flex items-center gap-4">
            <div className="bg-gray-50 p-3 rounded-xl flex-shrink-0">
              <FaMapMarkerAlt className="text-[#cba25d] text-xl" />
            </div>
            <div className="space-y-1">
              <h4 className="text-[#1e3a8a] font-black text-sm uppercase tracking-widest">Location</h4>
              <p className="text-gray-400 font-bold text-sm leading-relaxed">
                D Y Patil Knowledge City, Charholi Bk. Via Lohegaon, Pune - 411081, Maharashtra (India)
              </p>
            </div>
          </div>
        </div>

        {/* Social & Contact */}
        <div className="flex flex-col items-start md:items-end gap-6 flex-shrink-0">
          <h4 className="text-[#1e3a8a] font-black text-sm uppercase tracking-widest">Connect with us</h4>
          <div className="flex gap-6 text-2xl text-gray-400">
            {[FaTwitter, FaLinkedin, FaFacebook].map((Icon, idx) => (
              <a key={idx} href="#" className="hover:text-[#1e3a8a] transition-all hover:scale-110">
                <Icon />
              </a>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-16 pt-8 border-t border-gray-50 text-center px-4">
        <p className="text-gray-300 font-black text-[10px] uppercase tracking-[0.3em]">
          © {new Date().getFullYear()} Ajeenkya D Y Patil University. All rights reserved.
        </p>
      </div>
    </footer>
  );
}