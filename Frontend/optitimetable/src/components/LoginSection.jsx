import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { FaUserShield, FaUserTie, FaEye, FaEyeSlash, FaGoogle } from "react-icons/fa";
import { useAuth } from "../context/AuthContext";

export default function LoginSection() {
  const navigate = useNavigate();
  const { user, login, signup, loginWithGoogle } = useAuth();
  const [role, setRole] = useState("admin");
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Auto-redirect if user is already logged in
  useEffect(() => {
    if (user) {
      navigate("/admin/dashboard");
    }
  }, [user, navigate]);

  const handleAuth = async () => {
    setError("");
    setLoading(true);
    try {
      if (isLogin) {
        const { error: loginError } = await login(email, password);
        if (loginError) {
          if (loginError.message.includes("Invalid login credentials")) {
            throw new Error("Invalid email or password. If you don't have an account, please Sign Up first.");
          }
          throw loginError;
        }
        navigate("/admin/dashboard");
      } else {
        const { error: signupError } = await signup(email, password, {
          data: { full_name: fullName, role: role }
        });
        if (signupError) throw signupError;
        alert("Verification email sent! Please check your inbox and verify your email before logging in.");
        setIsLogin(true);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      const { error: googleError } = await loginWithGoogle();
      if (googleError) throw googleError;
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="w-full py-12 md:py-24 px-4 sm:px-6 lg:px-8 bg-gray-50/30">
      <div className="max-w-6xl mx-auto flex flex-col lg:flex-row bg-white rounded-3xl shadow-2xl overflow-hidden border border-gray-100">

        {/* Left Quote Section */}
        <div className="hidden lg:flex flex-1 relative min-h-[600px]">
          <img
            src="https://images.unsplash.com/photo-1541339907198-e08756ebafe3?ixlib=rb-1.2.1&auto=format&fit=crop&w=1200&q=80"
            alt="Campus View"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-[#1e3a8a]/60 backdrop-blur-[1px]"></div>

          <div className="absolute inset-0 flex items-center justify-center p-12">
            <div className="text-white space-y-8">
              <p className="text-3xl font-serif italic leading-relaxed">
                “{isLogin
                  ? "Education is the most powerful weapon which you can use to change the world."
                  : "The beautiful thing about learning is that no one can take it away from you."}”
              </p>
              <div className="flex items-center gap-4">
                <div className="w-12 h-0.5 bg-white/50"></div>
                <p className="text-xl font-bold tracking-widest opacity-90 uppercase">
                  {isLogin ? "Nelson Mandela" : "B.B. King"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Form Section */}
        <div className="flex-1 p-8 sm:p-12 md:p-16 flex flex-col justify-center">
          <div className="w-full space-y-10">
            <div className="text-center space-y-2">
              <h2 className="text-3xl sm:text-4xl font-black text-[#1e3a8a] tracking-tight">
                {isLogin ? "Academic Portal" : "Join the Portal"}
              </h2>
              <p className="text-lg text-gray-400 font-bold uppercase tracking-widest">
                {isLogin ? "Sign in to continue" : "Create your account"}
              </p>
            </div>

            <div className="flex bg-gray-50 border border-gray-100 p-1.5 rounded-xl shadow-inner">
              <button
                onClick={() => setRole("admin")}
                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg transition-all uppercase tracking-widest font-black text-sm ${role === "admin"
                  ? "bg-[#1e3a8a] text-white shadow-lg"
                  : "text-gray-400 hover:text-[#1e3a8a]"
                  }`}
              >
                <FaUserShield className="text-lg" /> Admin
              </button>
              <button
                onClick={() => setRole("professor")}
                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg transition-all uppercase tracking-widest font-black text-sm ${role === "professor"
                  ? "bg-[#1e3a8a] text-white shadow-lg"
                  : "text-gray-400 hover:text-[#1e3a8a]"
                  }`}
              >
                <FaUserTie className="text-lg" /> Professor
              </button>
            </div>

            <div className="space-y-6">
              {error && (
                <div className="p-3 bg-red-50 border border-red-100 text-red-600 text-sm font-bold rounded-xl text-center">
                  {error}
                </div>
              )}

              {!isLogin && (
                <div className="space-y-2">
                  <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">Full Name</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full p-4 bg-gray-50 border-2 border-transparent focus:border-[#1e3a8a] focus:bg-white rounded-xl outline-none transition-all font-bold text-gray-700 shadow-inner"
                    placeholder="John Doe"
                  />
                </div>
              )}

              <div className="space-y-2">
                <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">
                  {role === "admin" ? "Admin Email" : "Professor ID / Email"}
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full p-4 bg-gray-50 border-2 border-transparent focus:border-[#1e3a8a] focus:bg-white rounded-xl outline-none transition-all font-bold text-gray-700 shadow-inner"
                  placeholder={role === "admin" ? "admin@university.edu" : "prof.name@university.edu"}
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full p-4 bg-gray-50 border-2 border-transparent focus:border-[#1e3a8a] focus:bg-white rounded-xl outline-none transition-all font-bold text-gray-700 shadow-inner pr-12"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#1e3a8a] transition-colors"
                  >
                    {showPassword ? <FaEyeSlash className="text-xl" /> : <FaEye className="text-xl" />}
                  </button>
                </div>
              </div>

              {isLogin && (
                <div className="flex items-center justify-between px-1">
                  <label className="flex items-center gap-2 text-gray-400 font-bold text-sm cursor-pointer group uppercase tracking-widest">
                    <input type="checkbox" className="w-4 h-4 rounded border-gray-300 text-[#1e3a8a] focus:ring-[#1e3a8a] transition-all" />
                    <span className="group-hover:text-[#1e3a8a] transition-colors">Remember Me</span>
                  </label>
                </div>
              )}

              <button
                onClick={handleAuth}
                disabled={loading}
                className="w-full bg-[#cba25d] hover:bg-[#b88f4a] disabled:opacity-50 text-white py-4 rounded-xl font-black text-lg shadow-xl shadow-[#cba25d]/20 transition-all hover:-translate-y-0.5 active:scale-95 uppercase tracking-widest mt-4"
              >
                {loading ? "Processing..." : (isLogin ? `Login as ${role.toUpperCase()}` : "Create Account")}
              </button>

              <div className="relative flex items-center justify-center py-4">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-100"></div>
                </div>
                <span className="relative px-4 bg-white text-xs font-black text-gray-300 uppercase tracking-widest">Or continue with</span>
              </div>

              <button
                onClick={handleGoogleLogin}
                className="w-full bg-white border-2 border-gray-100 hover:border-[#1e3a8a]/30 text-gray-600 py-4 rounded-xl font-black text-sm shadow-sm transition-all hover:-translate-y-0.5 active:scale-95 uppercase tracking-widest flex items-center justify-center gap-3"
              >
                <FaGoogle className="text-lg text-[#4285F4]" />
                Google Account
              </button>

              <div className="text-center space-y-4 pt-2">
                {isLogin ? (
                  <>
                    <p className="text-gray-400 font-bold text-sm uppercase tracking-widest">
                      Don't have an account?{" "}
                      <button
                        onClick={() => setIsLogin(false)}
                        className="text-[#1e3a8a] hover:underline decoration-2"
                      >
                        Sign Up
                      </button>
                    </p>
                    <a href="#" className="block text-[#1e3a8a] font-black text-sm hover:underline underline-offset-4 decoration-2 uppercase tracking-widest">
                      Forgot Password?
                    </a>
                  </>
                ) : (
                  <p className="text-gray-400 font-bold text-sm uppercase tracking-widest">
                    Already have an account?{" "}
                    <button
                      onClick={() => setIsLogin(true)}
                      className="text-[#1e3a8a] hover:underline decoration-2"
                    >
                      Login
                    </button>
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}