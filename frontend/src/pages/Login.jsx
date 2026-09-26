import React, { useState, useEffect } from "react";
import { useNavigate, Link, useLocation, useSearchParams } from "react-router-dom";
import { Button } from "../components/ui/Botton";
import { Input } from "../components/ui/Input";
import { Label } from "../components/ui/Label";
import { Mail, Phone, Lock, Eye, EyeOff, Sparkles, ArrowRight, KeyRound, ShieldCheck } from "lucide-react";
import api from "../api";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const [loginMethod, setLoginMethod] = useState("email"); // "email" | "phone" | "otp"
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState(null);
  const [otpSent, setOtpSent] = useState(false);
  const [error, setError] = useState("");

  // Forgot Password state
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [forgotInput, setForgotInput] = useState("");
  const [forgotOtp, setForgotOtp] = useState("");
  const [forgotNewPassword, setForgotNewPassword] = useState("");
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState("");
  const [showForgotNewPassword, setShowForgotNewPassword] = useState(false);
  const [showForgotConfirmPassword, setShowForgotConfirmPassword] = useState(false);
  const [forgotOtpSent, setForgotOtpSent] = useState(false);
  const [forgotMaskedPhone, setForgotMaskedPhone] = useState("");
  const [forgotCountdown, setForgotCountdown] = useState(0);
  const [forgotSuccess, setForgotSuccess] = useState("");

  useEffect(() => {
    let timer;
    if (forgotCountdown > 0) {
      timer = setTimeout(() => setForgotCountdown((c) => c - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [forgotCountdown]);
  
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { login } = useAuth();

  const getRedirectUrl = () => {
    const fromLocation = location.state?.from?.pathname
      ? location.state.from.pathname + (location.state.from.search || "")
      : null;
    const redirectParam = searchParams.get("redirect");
    return fromLocation || redirectParam || "/";
  };

  const handleSuccessRedirect = (user, token) => {
    login(user, token);
    const target = getRedirectUrl();
    const preservedState = location.state?.from?.state || (location.state?.buyNowProduct ? location.state : undefined);
    navigate(target, { replace: true, state: preservedState });
  };

  // 1. Email + Password Login
  const handleEmailLogin = async (e) => {
    if (e) e.preventDefault();
    setError("");

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address");
      return;
    }
    if (!password) {
      setError("Please enter your password");
      return;
    }

    try {
      setLoading(true);
      const res = await api.post("/api/auth/login", {
        email: email.trim().toLowerCase(),
        password,
      });

      alert("✅ Login successful! Welcome back.");
      handleSuccessRedirect(res.data.user, res.data.token);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || "Invalid email or password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // 2. Phone + Password Login
  const handlePhonePasswordLogin = async (e) => {
    if (e) e.preventDefault();
    setError("");

    if (!/^\d{10}$/.test(phoneNumber.replace(/\D/g, ""))) {
      setError("Please enter a valid 10-digit phone number");
      return;
    }
    if (!password) {
      setError("Please enter your password");
      return;
    }

    try {
      setLoading(true);
      const res = await api.post("/api/auth/login-phone-password", {
        phoneNumber: phoneNumber.replace(/\D/g, ""),
        password,
      });

      alert("✅ Login successful! Welcome back.");
      handleSuccessRedirect(res.data.user, res.data.token);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || "Login failed. Check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  // 3. Send Phone OTP
  const handleSendPhoneOtp = async () => {
    setError("");
    const cleanPhone = phoneNumber.replace(/\D/g, "");
    if (!/^\d{10}$/.test(cleanPhone)) {
      setError("Please enter a valid 10-digit phone number");
      return;
    }

    try {
      setLoading(true);
      const res = await api.post("/api/auth/send-otp", { phoneNumber: cleanPhone });
      setUserId(res.data.userId);
      setOtpSent(true);
      alert(`OTP sent to +91 ${cleanPhone}`);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || "Failed to send OTP");
    } finally {
      setLoading(false);
    }
  };

  // 4. Verify Phone OTP
  const handleVerifyPhoneOtp = async () => {
    setError("");
    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter a valid 6-digit OTP");
      return;
    }

    try {
      setLoading(true);
      const res = await api.post("/api/auth/verify-otp", {
        userId,
        phoneNumber: phoneNumber.replace(/\D/g, ""),
        otp,
      });

      alert("✅ Login successful!");
      handleSuccessRedirect(res.data.user, res.data.token);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || "Invalid OTP code. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // 5. Send Forgot Password OTP
  const handleSendForgotPasswordOtp = async (e) => {
    if (e) e.preventDefault();
    setError("");
    setForgotSuccess("");

    const trimmed = forgotInput.trim();
    if (!trimmed) {
      setError("Please enter your registered mobile number or email");
      return;
    }

    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
    const cleanPhone = trimmed.replace(/\D/g, "").slice(-10);

    if (!isEmail && cleanPhone.length !== 10) {
      setError("Please enter a valid 10-digit mobile number or registered email");
      return;
    }

    try {
      setLoading(true);
      const payload = isEmail ? { email: trimmed } : { phoneNumber: cleanPhone };
      const res = await api.post("/api/auth/send-password-otp", payload);
      setForgotOtpSent(true);
      setForgotCountdown(60);
      setForgotMaskedPhone(res.data.maskedPhone || (isEmail ? trimmed : `+91 ******${cleanPhone.slice(-4)}`));
      setForgotSuccess(res.data.message || `Verification OTP sent to ${res.data.maskedPhone || cleanPhone}`);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || "Failed to send reset OTP. Please check your details.");
    } finally {
      setLoading(false);
    }
  };

  // 6. Verify OTP & Reset Password
  const handleResetPassword = async (e) => {
    if (e) e.preventDefault();
    setError("");
    setForgotSuccess("");

    if (!forgotOtp || !/^\d{6}$/.test(forgotOtp.trim())) {
      setError("Please enter a valid 6-digit OTP code");
      return;
    }
    if (!forgotNewPassword || forgotNewPassword.length < 6) {
      setError("New password must be at least 6 characters long");
      return;
    }
    if (forgotNewPassword !== forgotConfirmPassword) {
      setError("New password and confirm password do not match");
      return;
    }

    const trimmed = forgotInput.trim();
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
    const cleanPhone = trimmed.replace(/\D/g, "").slice(-10);

    try {
      setLoading(true);
      const res = await api.post("/api/auth/verify-and-update-password", {
        email: isEmail ? trimmed : undefined,
        phoneNumber: !isEmail ? cleanPhone : undefined,
        otp: forgotOtp.trim(),
        newPassword: forgotNewPassword,
      });

      alert("✅ Password updated successfully! Signing you in...");
      handleSuccessRedirect(res.data.user, res.data.token);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || "Failed to reset password. Please check the OTP and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-orange-50/20 flex items-center justify-center py-10 px-4">
      <div className="w-full max-w-md">
        <div className="bg-white/95 backdrop-blur-xl border border-gray-100 shadow-2xl rounded-2xl overflow-hidden p-6 sm:p-8">
          
          {/* Logo & Header */}
          <div className="text-center mb-6">
            <div className="flex justify-center mb-3">
              <img
                src="/logo-kitsindia.png"
                alt="KitsIndia"
                className="h-10 w-auto object-contain"
              />
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
              Customer Sign In
            </h1>
            <p className="text-xs text-gray-500 mt-1">
              Access your saved addresses, cart, and engineering kits
            </p>
          </div>

          {isForgotPassword ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3 mb-2">
                <span className="text-xs font-black text-[#003e8b] flex items-center gap-1.5 uppercase tracking-wide">
                  <KeyRound className="w-4 h-4 text-[#003e8b]" /> Reset Password via OTP
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setIsForgotPassword(false);
                    setForgotOtpSent(false);
                    setError("");
                    setForgotSuccess("");
                  }}
                  className="text-xs font-bold text-gray-500 hover:text-gray-800 bg-transparent border-0 cursor-pointer"
                >
                  ← Back to Sign In
                </button>
              </div>

              {forgotSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold">
                  ✅ {forgotSuccess}
                </div>
              )}

              {!forgotOtpSent ? (
                <form onSubmit={handleSendForgotPasswordOtp} className="space-y-4">
                  <div>
                    <Label htmlFor="forgotInput" className="text-xs font-semibold text-gray-700">
                      Registered Mobile Number or Email
                    </Label>
                    <input
                      id="forgotInput"
                      type="text"
                      placeholder="e.g. 9876543210 or yourname@gmail.com"
                      value={forgotInput}
                      onChange={(e) => setForgotInput(e.target.value)}
                      required
                      className="w-full mt-1 px-3.5 py-2.5 text-xs rounded-lg border border-gray-200 focus:outline-none focus:border-[#003e8b]"
                    />
                    <p className="text-[11px] text-gray-400 mt-1">
                      We'll send a 6-digit one-time password (OTP) to your registered mobile number.
                    </p>
                  </div>

                  <Button
                    type="submit"
                    className="w-full bg-[#003e8b] hover:bg-[#002e66] text-white font-bold h-10 rounded-lg shadow-sm transition-all cursor-pointer border-0 text-xs"
                    disabled={loading || !forgotInput.trim()}
                  >
                    {loading ? "Sending OTP..." : "Send Verification OTP"}
                  </Button>
                </form>
              ) : (
                <form onSubmit={handleResetPassword} className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <Label htmlFor="forgotOtp" className="text-xs font-bold text-[#003e8b]">
                        6-Digit Verification OTP
                      </Label>
                      <button
                        type="button"
                        disabled={forgotCountdown > 0 || loading}
                        onClick={handleSendForgotPasswordOtp}
                        className="text-[11px] font-bold text-[#003e8b] hover:underline bg-transparent border-0 cursor-pointer disabled:text-gray-400 disabled:no-underline"
                      >
                        {forgotCountdown > 0 ? `Resend OTP in ${forgotCountdown}s` : "Resend OTP"}
                      </button>
                    </div>
                    <input
                      id="forgotOtp"
                      type="text"
                      maxLength={6}
                      placeholder="000000"
                      value={forgotOtp}
                      onChange={(e) => setForgotOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      className="w-full mt-1 text-center text-xl tracking-widest font-mono py-2 rounded-lg border border-blue-200 focus:outline-none focus:border-[#003e8b]"
                      autoFocus
                    />
                    <p className="text-[11px] text-gray-400 mt-1 text-center">
                      OTP sent to {forgotMaskedPhone || forgotInput} (valid for 10 min)
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="forgotNewPassword" className="text-xs font-semibold text-gray-700">
                      New Password (min 6 characters)
                    </Label>
                    <div className="mt-1 relative">
                      <input
                        id="forgotNewPassword"
                        type={showForgotNewPassword ? "text" : "password"}
                        placeholder="Enter new password"
                        value={forgotNewPassword}
                        onChange={(e) => setForgotNewPassword(e.target.value)}
                        required
                        className="w-full px-3.5 py-2.5 pr-10 text-xs rounded-lg border border-gray-200 focus:outline-none focus:border-[#003e8b]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowForgotNewPassword(!showForgotNewPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 bg-transparent border-0 cursor-pointer"
                      >
                        {showForgotNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="forgotConfirmPassword" className="text-xs font-semibold text-gray-700">
                      Confirm New Password
                    </Label>
                    <div className="mt-1 relative">
                      <input
                        id="forgotConfirmPassword"
                        type={showForgotConfirmPassword ? "text" : "password"}
                        placeholder="Re-enter new password"
                        value={forgotConfirmPassword}
                        onChange={(e) => setForgotConfirmPassword(e.target.value)}
                        required
                        className="w-full px-3.5 py-2.5 pr-10 text-xs rounded-lg border border-gray-200 focus:outline-none focus:border-[#003e8b]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowForgotConfirmPassword(!showForgotConfirmPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 bg-transparent border-0 cursor-pointer"
                      >
                        {showForgotConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-10 rounded-lg shadow-sm transition-all cursor-pointer border-0 text-xs"
                    disabled={loading || forgotOtp.length !== 6 || !forgotNewPassword || !forgotConfirmPassword}
                  >
                    {loading ? "Resetting Password..." : "Verify OTP & Reset Password"}
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    className="w-full text-xs font-bold text-gray-500 hover:text-gray-800 cursor-pointer h-9"
                    onClick={() => {
                      setForgotOtpSent(false);
                      setForgotOtp("");
                    }}
                  >
                    ← Change Mobile / Email
                  </Button>
                </form>
              )}
            </div>
          ) : (
            <>
              {/* Login Method Tabs */}
              <div className="flex rounded-lg bg-gray-100 p-1 mb-6 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => { setLoginMethod("email"); setOtpSent(false); setError(""); }}
                  className={`flex-1 py-2 rounded-md transition-all cursor-pointer ${
                    loginMethod === "email" ? "bg-white text-[#003e8b] shadow-sm" : "text-gray-500 hover:text-gray-800"
                  }`}
                >
                  Email & Password
                </button>
                <button
                  type="button"
                  onClick={() => { setLoginMethod("phone"); setOtpSent(false); setError(""); }}
                  className={`flex-1 py-2 rounded-md transition-all cursor-pointer ${
                    loginMethod === "phone" ? "bg-white text-[#003e8b] shadow-sm" : "text-gray-500 hover:text-gray-800"
                  }`}
                >
                  Mobile & OTP / Pass
                </button>
              </div>

              {/* Tab 1: Email + Password Login */}
              {loginMethod === "email" && (
                <form onSubmit={handleEmailLogin} className="space-y-4">
                  <div>
                    <Label htmlFor="email" className="text-xs font-semibold text-gray-700">Email Address</Label>
                    <div className="mt-1 relative">
                      <input
                        id="email"
                        type="email"
                        placeholder="Enter your registered email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-gray-200 focus:outline-none focus:border-[#003e8b]"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password" className="text-xs font-semibold text-gray-700">Password</Label>
                      <button
                        type="button"
                        onClick={() => {
                          setIsForgotPassword(true);
                          setForgotInput(email || "");
                          setError("");
                        }}
                        className="text-[11px] font-bold text-[#003e8b] hover:underline bg-transparent border-0 cursor-pointer"
                      >
                        Forgot Password?
                      </button>
                    </div>
                    <div className="mt-1 relative">
                      <input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        className="w-full px-3.5 py-2.5 pr-10 text-xs rounded-lg border border-gray-200 focus:outline-none focus:border-[#003e8b]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    className="w-full bg-[#003e8b] hover:bg-[#002e66] text-white font-bold h-10 rounded-lg shadow-sm transition-all cursor-pointer border-0 text-xs"
                    disabled={loading}
                  >
                    {loading ? "Signing in..." : "Sign In with Email"}
                  </Button>
                </form>
              )}

              {/* Tab 2: Mobile Login (Password or OTP) */}
              {loginMethod === "phone" && (
                <div className="space-y-4">
                  {!otpSent ? (
                    <>
                      <div>
                        <Label htmlFor="phone" className="text-xs font-semibold text-gray-700">Mobile Number</Label>
                        <div className="flex mt-1">
                          <span className="inline-flex items-center px-3 bg-gray-50 text-gray-500 text-xs font-bold border border-r-0 border-gray-200 rounded-l-lg">
                            +91
                          </span>
                          <input
                            id="phone"
                            type="tel"
                            maxLength={10}
                            placeholder="10-digit number"
                            value={phoneNumber}
                            onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, "").slice(0, 10))}
                            className="w-full px-3.5 py-2.5 text-xs border border-gray-200 rounded-r-lg focus:outline-none focus:border-[#003e8b]"
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between">
                          <Label htmlFor="phone-password" className="text-xs font-semibold text-gray-700">Password</Label>
                          <button
                            type="button"
                            onClick={() => {
                              setIsForgotPassword(true);
                              setForgotInput(phoneNumber || "");
                              setError("");
                            }}
                            className="text-[11px] font-bold text-[#003e8b] hover:underline bg-transparent border-0 cursor-pointer"
                          >
                            Forgot Password?
                          </button>
                        </div>
                        <input
                          id="phone-password"
                          type="password"
                          placeholder="••••••••"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full mt-1 px-3.5 py-2.5 text-xs rounded-lg border border-gray-200 focus:outline-none focus:border-[#003e8b]"
                        />
                      </div>

                      <Button
                        className="w-full bg-[#003e8b] hover:bg-[#002e66] text-white font-bold h-10 rounded-lg shadow-sm transition-all cursor-pointer border-0 text-xs"
                        onClick={handlePhonePasswordLogin}
                        disabled={loading || phoneNumber.length !== 10 || !password}
                      >
                        {loading ? "Logging in..." : "Sign In with Mobile Password"}
                      </Button>

                      <div className="flex items-center gap-3 my-1">
                        <div className="flex-1 border-t border-gray-200"></div>
                        <span className="text-[10px] text-gray-400 font-bold uppercase">OR</span>
                        <div className="flex-1 border-t border-gray-200"></div>
                      </div>

                      <Button
                        type="button"
                        className="w-full bg-white text-[#003e8b] border border-[#003e8b] hover:bg-blue-50/50 font-bold h-10 rounded-lg shadow-sm transition-all cursor-pointer text-xs"
                        onClick={handleSendPhoneOtp}
                        disabled={loading || phoneNumber.length !== 10}
                      >
                        {loading ? "Sending OTP..." : "Sign In with Mobile OTP"}
                      </Button>
                    </>
                  ) : (
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="otp" className="text-xs font-bold text-[#003e8b]">Enter 6-Digit OTP</Label>
                        <input
                          id="otp"
                          type="text"
                          maxLength={6}
                          placeholder="000000"
                          value={otp}
                          onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                          className="w-full mt-1 text-center text-xl tracking-widest font-mono py-2 rounded-lg border border-blue-200 focus:outline-none focus:border-[#003e8b]"
                          autoFocus
                        />
                        <p className="text-[11px] text-gray-400 mt-1 text-center">
                          OTP sent to +91 {phoneNumber}
                        </p>
                      </div>

                      <Button
                        className="w-full bg-[#003e8b] hover:bg-[#002e66] text-white font-bold h-10 rounded-lg shadow-sm transition-all cursor-pointer border-0 text-xs"
                        onClick={handleVerifyPhoneOtp}
                        disabled={loading || otp.length !== 6}
                      >
                        {loading ? "Verifying..." : "Verify & Sign In"}
                      </Button>

                      <Button
                        variant="ghost"
                        className="w-full text-xs font-bold text-gray-500 hover:text-gray-800 cursor-pointer h-9"
                        onClick={() => {
                          setOtpSent(false);
                          setOtp("");
                        }}
                      >
                        ← Change Mobile Number
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* New Customer / Registration Callout */}
          <div className="border-t border-gray-100 mt-6 pt-5 text-center space-y-2">
            <p className="text-xs text-gray-500">First-time shopping with us?</p>
            <Link
              to="/auth/register"
              state={location.state}
              className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 px-4 bg-orange-50 hover:bg-orange-100 text-[#fb7b02] hover:text-[#e06c00] font-bold text-xs rounded-lg border border-orange-200 transition-all shadow-sm"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Create Account (Mandatory Registration)</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

        </div>
      </div>
    </div>
  );
}
