import React, { useState } from "react";
import { useNavigate, Link, useLocation, useSearchParams } from "react-router-dom";
import { User, Mail, Lock, Phone, MapPin, CheckCircle2, ArrowRight, Eye, EyeOff, ShieldCheck, ShoppingBag, Sparkles } from "lucide-react";
import api from "../api";
import { useAuth } from "../context/AuthContext";

const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand",
  "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur",
  "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab",
  "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal", "Delhi", "Chandigarh"
];

export default function UserRegister() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { login } = useAuth();

  // --- Form State ---
  const [formData, setFormData] = useState({
    name: "",
    lastname: "",
    email: "",
    otp: "",
    password: "",
    confirmPassword: "",
    phoneNumber: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    district: "",
    state: "Maharashtra",
    country: "India",
    pincode: "",
    dob: "",
    gender: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  // --- Send Email Verification Code ---
  const handleSendEmailOtp = async () => {
    if (!formData.name.trim()) {
      setErrors((prev) => ({ ...prev, name: "Please enter your first name first" }));
      return;
    }
    if (!formData.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      setErrors((prev) => ({ ...prev, email: "Please enter a valid email address" }));
      return;
    }

    setOtpSending(true);
    setGeneralError("");
    try {
      const res = await api.post("/api/auth/register-send-otp", {
        email: formData.email.trim(),
        name: formData.name.trim(),
      });
      setOtpSent(true);
      setSuccessMessage(res.data.message || `Verification code sent to ${formData.email}`);
    } catch (err) {
      console.error(err);
      if (err.response?.data?.alreadyRegistered) {
        setGeneralError("This email is already registered. Please sign in.");
      } else {
        setGeneralError(err.response?.data?.error || "Failed to send verification code. Please try again.");
      }
    } finally {
      setOtpSending(false);
    }
  };

  // --- Form Validation ---
  const validate = () => {
    const newErrors = {};

    if (!formData.name.trim()) newErrors.name = "First name is mandatory";
    if (!formData.lastname.trim()) newErrors.lastname = "Last name is mandatory";
    if (!formData.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      newErrors.email = "Valid email is mandatory";
    }
    if (!formData.otp.trim() || formData.otp.trim().length !== 6) {
      newErrors.otp = "6-digit email verification code is mandatory";
    }
    if (!formData.password || formData.password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }
    if (!formData.phoneNumber.trim() || !/^\d{10}$/.test(formData.phoneNumber.replace(/\D/g, ""))) {
      newErrors.phoneNumber = "Valid 10-digit mobile number is mandatory";
    }

    // Address fields (all mandatory)
    if (!formData.addressLine1.trim()) newErrors.addressLine1 = "Address Line 1 (House/Street) is mandatory";
    if (!formData.addressLine2.trim()) newErrors.addressLine2 = "Address Line 2 (Area/Landmark) is mandatory";
    if (!formData.city.trim()) newErrors.city = "City is mandatory";
    if (!formData.district.trim()) newErrors.district = "District is mandatory";
    if (!formData.state.trim()) newErrors.state = "State is mandatory";
    if (!formData.pincode.trim() || !/^\d{6}$/.test(formData.pincode.trim())) {
      newErrors.pincode = "Valid 6-digit Pincode is mandatory";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // --- Submit Registration ---
  const handleSubmit = async (e) => {
    e.preventDefault();
    setGeneralError("");

    if (!otpSent) {
      setGeneralError("Please click 'Send Code' to verify your email address before registering.");
      return;
    }

    if (!validate()) {
      setGeneralError("Please complete all mandatory fields marked with * before continuing.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: formData.name.trim(),
        lastname: formData.lastname.trim(),
        email: formData.email.trim().toLowerCase(),
        otp: formData.otp.trim(),
        password: formData.password,
        phoneNumber: formData.phoneNumber.replace(/\D/g, ""),
        addressLine1: formData.addressLine1.trim(),
        addressLine2: formData.addressLine2.trim(),
        city: formData.city.trim(),
        district: formData.district.trim(),
        state: formData.state.trim(),
        country: formData.country.trim() || "India",
        pincode: formData.pincode.trim(),
        dob: formData.dob || null,
        gender: formData.gender || null,
      };

      const res = await api.post("/api/auth/register-complete", payload);

      if (res.data.success || res.data.token) {
        login(res.data.user, res.data.token);
        
        // Determine target redirection
        const fromLocation = location.state?.from?.pathname
          ? location.state.from.pathname + (location.state.from.search || "")
          : null;
        const redirectParam = searchParams.get("redirect");
        const target = fromLocation || redirectParam || "/";

        alert("🎉 Registration successful! Welcome to KitsIndia.");
        navigate(target, { replace: true, state: location.state?.from?.state || location.state });
      }
    } catch (err) {
      console.error("Registration error:", err);
      setGeneralError(err.response?.data?.error || "Registration failed. Please review your details and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-gradient-to-br from-blue-50/50 via-slate-50 to-orange-50/30 min-h-screen py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">

        {/* Header Title */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center p-2 bg-[#003e8b]/10 rounded-full mb-3 text-[#003e8b]">
            <Sparkles className="h-6 w-6" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">
            Create Your Customer Account
          </h1>
          <p className="text-xs sm:text-sm text-gray-600 mt-1 max-w-lg mx-auto">
            Join thousands of engineering students and makers across India. Complete your mandatory registration to start shopping and tracking your orders.
          </p>
        </div>

        {/* Form Card */}
        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
          
          {/* Accent top banner */}
          <div className="bg-gradient-to-r from-[#003e8b] via-blue-700 to-[#fb7b02] h-2"></div>

          <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-8">

            {generalError && (
              <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs font-semibold animate-fade-in flex items-center justify-between">
                <span>❌ {generalError}</span>
              </div>
            )}

            {successMessage && (
              <div className="p-4 bg-green-50 border border-green-200 text-green-700 rounded-lg text-xs font-semibold animate-fade-in flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{successMessage}</span>
              </div>
            )}

            {/* SECTION 1: Personal & Account Details */}
            <div>
              <h2 className="text-sm font-bold text-gray-800 uppercase tracking-wider flex items-center gap-2 mb-4 pb-2 border-b border-gray-100">
                <User className="h-4 w-4 text-[#003e8b]" />
                1. Personal & Contact Information
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* First Name */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    First Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Enter first name"
                    className={`w-full px-3.5 py-2.5 text-xs rounded-lg border focus:outline-none transition-colors ${
                      errors.name ? "border-red-500 bg-red-50/20" : "border-gray-200 focus:border-[#003e8b]"
                    }`}
                  />
                  {errors.name && <p className="text-[11px] text-red-500 mt-1">{errors.name}</p>}
                </div>

                {/* Last Name */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Last Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="lastname"
                    value={formData.lastname}
                    onChange={handleChange}
                    placeholder="Enter last name"
                    className={`w-full px-3.5 py-2.5 text-xs rounded-lg border focus:outline-none transition-colors ${
                      errors.lastname ? "border-red-500 bg-red-50/20" : "border-gray-200 focus:border-[#003e8b]"
                    }`}
                  />
                  {errors.lastname && <p className="text-[11px] text-red-500 mt-1">{errors.lastname}</p>}
                </div>

                {/* Phone Number */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Mobile Number <span className="text-red-500">*</span>
                  </label>
                  <div className="flex">
                    <span className="inline-flex items-center px-3 rounded-l-lg border border-r-0 border-gray-200 bg-gray-50 text-gray-500 text-xs font-bold">
                      +91
                    </span>
                    <input
                      type="tel"
                      name="phoneNumber"
                      maxLength={10}
                      value={formData.phoneNumber}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          phoneNumber: e.target.value.replace(/\D/g, "").slice(0, 10),
                        }))
                      }
                      placeholder="10-digit mobile number"
                      className={`w-full px-3.5 py-2.5 text-xs rounded-r-lg border focus:outline-none transition-colors ${
                        errors.phoneNumber ? "border-red-500 bg-red-50/20" : "border-gray-200 focus:border-[#003e8b]"
                      }`}
                    />
                  </div>
                  {errors.phoneNumber && <p className="text-[11px] text-red-500 mt-1">{errors.phoneNumber}</p>}
                </div>
              </div>
            </div>

            {/* SECTION 2: Email Verification & Security */}
            <div>
              <h2 className="text-sm font-bold text-gray-800 uppercase tracking-wider flex items-center gap-2 mb-4 pb-2 border-b border-gray-100">
                <Mail className="h-4 w-4 text-[#003e8b]" />
                2. Email Verification & Security
              </h2>

              <div className="space-y-4">
                {/* Email Address + Send Code Button */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="e.g. rahul.sharma@gmail.com"
                      className={`flex-1 px-3.5 py-2.5 text-xs rounded-lg border focus:outline-none transition-colors ${
                        errors.email ? "border-red-500 bg-red-50/20" : "border-gray-200 focus:border-[#003e8b]"
                      }`}
                    />
                    <button
                      type="button"
                      onClick={handleSendEmailOtp}
                      disabled={otpSending}
                      className="bg-[#003e8b] hover:bg-[#002e66] text-white px-4 py-2.5 text-xs font-bold rounded-lg transition-colors shrink-0 disabled:opacity-50 cursor-pointer"
                    >
                      {otpSending ? "Sending..." : otpSent ? "Resend Code" : "Send Code"}
                    </button>
                  </div>
                  {errors.email && <p className="text-[11px] text-red-500 mt-1">{errors.email}</p>}
                  <p className="text-[11px] text-gray-400 mt-1">
                    A 6-digit verification code will be sent to your email.
                  </p>
                </div>

                {/* OTP Input */}
                {otpSent && (
                  <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100 space-y-2 animate-fade-in">
                    <label className="block text-xs font-bold text-[#003e8b]">
                      Enter 6-Digit Email Verification Code <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="otp"
                      maxLength={6}
                      value={formData.otp}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          otp: e.target.value.replace(/\D/g, "").slice(0, 6),
                        }))
                      }
                      placeholder="000000"
                      className="w-full text-center text-lg tracking-widest font-mono py-2 bg-white rounded-lg border border-blue-200 focus:outline-none focus:border-[#003e8b]"
                    />
                    {errors.otp && <p className="text-[11px] text-red-500">{errors.otp}</p>}
                  </div>
                )}

                {/* Password Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Create Password <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        placeholder="Min 6 characters"
                        className={`w-full px-3.5 py-2.5 pr-10 text-xs rounded-lg border focus:outline-none transition-colors ${
                          errors.password ? "border-red-500 bg-red-50/20" : "border-gray-200 focus:border-[#003e8b]"
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {errors.password && <p className="text-[11px] text-red-500 mt-1">{errors.password}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Confirm Password <span className="text-red-500">*</span>
                    </label>
                    <input
                      type={showPassword ? "text" : "password"}
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      placeholder="Re-enter password"
                      className={`w-full px-3.5 py-2.5 text-xs rounded-lg border focus:outline-none transition-colors ${
                        errors.confirmPassword ? "border-red-500 bg-red-50/20" : "border-gray-200 focus:border-[#003e8b]"
                      }`}
                    />
                    {errors.confirmPassword && (
                      <p className="text-[11px] text-red-500 mt-1">{errors.confirmPassword}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION 3: Mandatory Complete Address */}
            <div>
              <h2 className="text-sm font-bold text-gray-800 uppercase tracking-wider flex items-center gap-2 mb-4 pb-2 border-b border-gray-100">
                <MapPin className="h-4 w-4 text-[#003e8b]" />
                3. Mandatory Delivery Address
              </h2>

              <div className="space-y-4">
                {/* Address Line 1 */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Address Line 1 (Flat, House No., Building, Street) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="addressLine1"
                    value={formData.addressLine1}
                    onChange={handleChange}
                    placeholder="e.g. Flat 402, Sai Residency, MG Road"
                    className={`w-full px-3.5 py-2.5 text-xs rounded-lg border focus:outline-none transition-colors ${
                      errors.addressLine1 ? "border-red-500 bg-red-50/20" : "border-gray-200 focus:border-[#003e8b]"
                    }`}
                  />
                  {errors.addressLine1 && <p className="text-[11px] text-red-500 mt-1">{errors.addressLine1}</p>}
                </div>

                {/* Address Line 2 */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Address Line 2 (Area, Landmark, Locality) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="addressLine2"
                    value={formData.addressLine2}
                    onChange={handleChange}
                    placeholder="e.g. Near City Hospital, Shivajinagar"
                    className={`w-full px-3.5 py-2.5 text-xs rounded-lg border focus:outline-none transition-colors ${
                      errors.addressLine2 ? "border-red-500 bg-red-50/20" : "border-gray-200 focus:border-[#003e8b]"
                    }`}
                  />
                  {errors.addressLine2 && <p className="text-[11px] text-red-500 mt-1">{errors.addressLine2}</p>}
                </div>

                {/* City & District */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      City <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="city"
                      value={formData.city}
                      onChange={handleChange}
                      placeholder="e.g. Pune"
                      className={`w-full px-3.5 py-2.5 text-xs rounded-lg border focus:outline-none transition-colors ${
                        errors.city ? "border-red-500 bg-red-50/20" : "border-gray-200 focus:border-[#003e8b]"
                      }`}
                    />
                    {errors.city && <p className="text-[11px] text-red-500 mt-1">{errors.city}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      District <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="district"
                      value={formData.district}
                      onChange={handleChange}
                      placeholder="e.g. Pune District"
                      className={`w-full px-3.5 py-2.5 text-xs rounded-lg border focus:outline-none transition-colors ${
                        errors.district ? "border-red-500 bg-red-50/20" : "border-gray-200 focus:border-[#003e8b]"
                      }`}
                    />
                    {errors.district && <p className="text-[11px] text-red-500 mt-1">{errors.district}</p>}
                  </div>
                </div>

                {/* State, Pincode & Country */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      State <span className="text-red-500">*</span>
                    </label>
                    <select
                      name="state"
                      value={formData.state}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-gray-200 focus:outline-none focus:border-[#003e8b] bg-white"
                    >
                      {INDIAN_STATES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    {errors.state && <p className="text-[11px] text-red-500 mt-1">{errors.state}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Pincode <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="pincode"
                      maxLength={6}
                      value={formData.pincode}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          pincode: e.target.value.replace(/\D/g, "").slice(0, 6),
                        }))
                      }
                      placeholder="6-digit PIN"
                      className={`w-full px-3.5 py-2.5 text-xs rounded-lg border focus:outline-none transition-colors ${
                        errors.pincode ? "border-red-500 bg-red-50/20" : "border-gray-200 focus:border-[#003e8b]"
                      }`}
                    />
                    {errors.pincode && <p className="text-[11px] text-red-500 mt-1">{errors.pincode}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Country <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="country"
                      disabled
                      value={formData.country}
                      className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-gray-200 bg-gray-50 text-gray-600 font-bold"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION 4: Optional Profile Details */}
            <div>
              <h2 className="text-sm font-bold text-gray-800 uppercase tracking-wider flex items-center gap-2 mb-4 pb-2 border-b border-gray-100">
                <ShieldCheck className="h-4 w-4 text-gray-400" />
                4. Optional Profile Information
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Date of Birth (Optional)
                  </label>
                  <input
                    type="date"
                    name="dob"
                    value={formData.dob}
                    onChange={handleChange}
                    className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-gray-200 focus:outline-none focus:border-[#003e8b]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Gender (Optional)
                  </label>
                  <select
                    name="gender"
                    value={formData.gender}
                    onChange={handleChange}
                    className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-gray-200 focus:outline-none focus:border-[#003e8b] bg-white"
                  >
                    <option value="">Select Gender</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Register Submit Button */}
            <div className="pt-4">
              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-[#003e8b] hover:bg-[#002e66] text-white py-3.5 rounded-xl font-bold text-sm shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Creating Your Account & Verifying...</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-4 w-4" />
                    <span>Complete Registration & Start Shopping</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>

            {/* Already registered */}
            <div className="text-center pt-2">
              <p className="text-xs text-gray-600">
                Already registered?{" "}
                <Link
                  to="/auth/login"
                  className="text-[#003e8b] font-bold hover:underline"
                >
                  Sign In to your account
                </Link>
              </p>
            </div>

          </form>
        </div>
      </div>
    </div>
  );
}
