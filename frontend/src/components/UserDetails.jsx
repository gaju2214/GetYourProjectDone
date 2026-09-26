import React, { useState, useEffect } from "react";
import { 
  X, 
  Phone, 
  User, 
  Mail, 
  MapPin, 
  Building, 
  ChevronRight, 
  ChevronLeft, 
  Check, 
  CheckCircle2, 
  ShieldCheck, 
  Truck 
} from "lucide-react";
import api from "../api";

const BillingFormPopup = ({ isPopupOpen, setIsPopupOpen, profile, onConfirm }) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    user_id: profile?.id || 1,
    phoneNumber: profile?.phoneNumber || "",
    email: profile?.email || "",
    name: profile?.name || "",
    lastname: profile?.lastname || "",
    address: profile?.address || "",
    city: profile?.city || "",
    pincode: profile?.pincode || "",
    state: profile?.state || "Maharashtra",
    country: profile?.country || "India",
  });
  const [errors, setErrors] = useState({});

  // Sync formData when profile changes
  useEffect(() => {
    if (profile) {
      setFormData({
        user_id: profile.id || 1,
        phoneNumber: profile.phoneNumber || "",
        email: profile.email || "",
        name: profile.name || "",
        lastname: profile.lastname || "",
        address: profile.address || "",
        city: profile.city || "",
        pincode: profile.pincode || "",
        state: profile.state || "Maharashtra",
        country: profile.country || "India",
      });
    }
  }, [profile]);

  if (!isPopupOpen) return null;

  const closePopup = () => {
    setIsPopupOpen(false);
    setCurrentStep(1);
    setErrors({});
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const validateStep = (step) => {
    const newErrors = {};
    if (step === 1) {
      const cleanPhone = formData.phoneNumber.replace(/\D/g, "");
      if (!cleanPhone) {
        newErrors.phoneNumber = "Mobile number is required";
      } else if (cleanPhone.length < 10) {
        newErrors.phoneNumber = "Please enter a valid 10-digit mobile number";
      }
    }
    if (step === 2) {
      if (!formData.name.trim()) newErrors.name = "First name is required";
      if (!formData.lastname.trim()) newErrors.lastname = "Last name is required";
      if (!formData.email.trim()) {
        newErrors.email = "Email is required";
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
        newErrors.email = "Please enter a valid email address";
      }
    }
    if (step === 3) {
      if (!formData.address.trim()) newErrors.address = "Full street address is required";
      if (!formData.city.trim()) newErrors.city = "City is required";
      const cleanPin = formData.pincode.replace(/\D/g, "");
      if (!cleanPin || cleanPin.length !== 6) {
        newErrors.pincode = "Enter a valid 6-digit PIN code";
      }
      if (!formData.state.trim()) newErrors.state = "State is required";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const nextStep = () => {
    if (validateStep(currentStep) && currentStep < 3) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!validateStep(3)) return;

    setSaving(true);
    let updatedProfile = {
      ...formData,
      phoneNumber: formData.phoneNumber.replace(/\D/g, "").slice(-10),
    };

    try {
      const token = localStorage.getItem("token");
      const res = await api.put("/api/auth/profile", updatedProfile, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.data?.user || res.data) {
        const returnedUser = res.data.user || res.data;
        updatedProfile = {
          ...updatedProfile,
          ...returnedUser,
        };
      }
    } catch (err) {
      console.warn("Profile API update fallback to local state:", err?.message);
    } finally {
      setSaving(false);
      if (onConfirm) onConfirm(updatedProfile);
      closePopup();
    }
  };

  const stepsMeta = [
    { num: 1, title: "Phone", subtitle: "SMS / WhatsApp updates" },
    { num: 2, title: "Personal", subtitle: "Name & Email" },
    { num: 3, title: "Address", subtitle: "Pan-India delivery" },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-gray-100 flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#003e8b] to-[#00285a] p-5 text-white relative">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center border border-white/20">
                <Truck className="w-5 h-5 text-[#fb7b02]" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-extrabold tracking-tight">
                  Delivery & Billing Information
                </h2>
                <p className="text-[11px] text-blue-100/80">
                  Step {currentStep} of 3 • {stepsMeta[currentStep - 1].subtitle}
                </p>
              </div>
            </div>
            <button
              onClick={closePopup}
              type="button"
              className="text-white/80 hover:text-white hover:bg-white/10 p-1.5 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Stepper Tabs */}
          <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-white/15">
            {stepsMeta.map((s) => {
              const isPassed = currentStep > s.num;
              const isCurrent = currentStep === s.num;
              return (
                <div
                  key={s.num}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg transition-all ${
                    isCurrent
                      ? "bg-white/20 text-white font-bold"
                      : isPassed
                      ? "bg-white/10 text-green-300 font-semibold"
                      : "text-white/50"
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-extrabold shrink-0 ${
                      isPassed
                        ? "bg-green-400 text-gray-900"
                        : isCurrent
                        ? "bg-[#fb7b02] text-white"
                        : "bg-white/20 text-white"
                    }`}
                  >
                    {isPassed ? <Check className="w-3 h-3 stroke-[3]" /> : s.num}
                  </div>
                  <span className="text-xs truncate">{s.title}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Form Body */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          {/* STEP 1: Phone */}
          {currentStep === 1 && (
            <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-200">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Mobile Number for Order Updates & OTP <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                    <span className="text-xs font-bold text-gray-500 flex items-center gap-1 border-r border-gray-300 pr-2">
                      🇮🇳 +91
                    </span>
                  </div>
                  <input
                    type="tel"
                    name="phoneNumber"
                    maxLength={10}
                    value={formData.phoneNumber}
                    onChange={handleInputChange}
                    placeholder="e.g. 9699456731"
                    className={`w-full pl-20 pr-4 py-3 rounded-xl border text-sm font-semibold tracking-wider text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#003e8b]/20 focus:border-[#003e8b] transition-all ${
                      errors.phoneNumber ? "border-red-500 bg-red-50/30" : "border-gray-200 hover:border-gray-300"
                    }`}
                  />
                  <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-gray-400">
                    <Phone className="w-4 h-4" />
                  </div>
                </div>
                {errors.phoneNumber && (
                  <p className="text-[11px] text-red-500 font-semibold mt-1.5 flex items-center gap-1">
                    • {errors.phoneNumber}
                  </p>
                )}
              </div>

              <div className="bg-blue-50/70 border border-blue-100 rounded-xl p-3.5 flex items-start gap-3">
                <ShieldCheck className="w-4 h-4 text-[#003e8b] shrink-0 mt-0.5" />
                <p className="text-xs text-gray-600 leading-relaxed">
                  We use your phone number strictly for courier delivery coordination, AWB tracking SMS, and order verification.
                </p>
              </div>
            </div>
          )}

          {/* STEP 2: Name & Email */}
          {currentStep === 2 && (
            <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-200">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    First Name <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      placeholder="e.g. Rahul"
                      className={`w-full pl-9 pr-3 py-2.5 rounded-xl border text-xs text-gray-900 font-medium focus:outline-none focus:ring-2 focus:ring-[#003e8b]/20 focus:border-[#003e8b] ${
                        errors.name ? "border-red-500 bg-red-50/30" : "border-gray-200"
                      }`}
                    />
                    <User className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-3.5 pointer-events-none" />
                  </div>
                  {errors.name && (
                    <p className="text-[10px] text-red-500 font-semibold mt-1">• {errors.name}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Last Name <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      name="lastname"
                      value={formData.lastname}
                      onChange={handleInputChange}
                      placeholder="e.g. Deshmukh"
                      className={`w-full pl-9 pr-3 py-2.5 rounded-xl border text-xs text-gray-900 font-medium focus:outline-none focus:ring-2 focus:ring-[#003e8b]/20 focus:border-[#003e8b] ${
                        errors.lastname ? "border-red-500 bg-red-50/30" : "border-gray-200"
                      }`}
                    />
                    <User className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-3.5 pointer-events-none" />
                  </div>
                  {errors.lastname && (
                    <p className="text-[10px] text-red-500 font-semibold mt-1">• {errors.lastname}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Email Address for GST Invoice & Receipt <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="e.g. rahul.deshmukh@gmail.com"
                    className={`w-full pl-9 pr-3 py-2.5 rounded-xl border text-xs text-gray-900 font-medium focus:outline-none focus:ring-2 focus:ring-[#003e8b]/20 focus:border-[#003e8b] ${
                      errors.email ? "border-red-500 bg-red-50/30" : "border-gray-200"
                    }`}
                  />
                  <Mail className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-3.5 pointer-events-none" />
                </div>
                {errors.email && (
                  <p className="text-[10px] text-red-500 font-semibold mt-1">• {errors.email}</p>
                )}
                <p className="text-[11px] text-gray-400 mt-1">
                  Tax invoice with GST breakdown and warranty certificate will be emailed here.
                </p>
              </div>
            </div>
          )}

          {/* STEP 3: Address */}
          {currentStep === 3 && (
            <div className="space-y-3.5 animate-in fade-in slide-in-from-right-4 duration-200">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  House / Flat No., Building & Street Address <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <textarea
                    rows={2}
                    name="address"
                    value={formData.address}
                    onChange={handleInputChange}
                    placeholder="e.g. Flat 402, Shivam Apts, Shivaji Nagar, Near COEP College"
                    className={`w-full pl-9 pr-3 py-2.5 rounded-xl border text-xs text-gray-900 font-medium focus:outline-none focus:ring-2 focus:ring-[#003e8b]/20 focus:border-[#003e8b] ${
                      errors.address ? "border-red-500 bg-red-50/30" : "border-gray-200"
                    }`}
                  />
                  <MapPin className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-3 pointer-events-none" />
                </div>
                {errors.address && (
                  <p className="text-[10px] text-red-500 font-semibold mt-1">• {errors.address}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    City / Town <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      name="city"
                      value={formData.city}
                      onChange={handleInputChange}
                      placeholder="e.g. Pune / Jalgaon"
                      className={`w-full pl-9 pr-3 py-2.5 rounded-xl border text-xs text-gray-900 font-medium focus:outline-none focus:ring-2 focus:ring-[#003e8b]/20 focus:border-[#003e8b] ${
                        errors.city ? "border-red-500 bg-red-50/30" : "border-gray-200"
                      }`}
                    />
                    <Building className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-3.5 pointer-events-none" />
                  </div>
                  {errors.city && (
                    <p className="text-[10px] text-red-500 font-semibold mt-1">• {errors.city}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    PIN Code <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    name="pincode"
                    value={formData.pincode}
                    onChange={handleInputChange}
                    placeholder="e.g. 411005"
                    className={`w-full px-3 py-2.5 rounded-xl border text-xs font-semibold text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#003e8b]/20 focus:border-[#003e8b] ${
                      errors.pincode ? "border-red-500 bg-red-50/30" : "border-gray-200"
                    }`}
                  />
                  {errors.pincode && (
                    <p className="text-[10px] text-red-500 font-semibold mt-1">• {errors.pincode}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    State <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="state"
                    value={formData.state}
                    onChange={handleInputChange}
                    placeholder="e.g. Maharashtra"
                    className={`w-full px-3 py-2.5 rounded-xl border text-xs text-gray-900 font-medium focus:outline-none focus:ring-2 focus:ring-[#003e8b]/20 focus:border-[#003e8b] ${
                      errors.state ? "border-red-500 bg-red-50/30" : "border-gray-200"
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Country
                  </label>
                  <input
                    type="text"
                    disabled
                    name="country"
                    value="India"
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs text-gray-600 font-semibold cursor-not-allowed"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="bg-gray-50 p-4 border-t border-gray-100 flex items-center justify-between">
          <button
            type="button"
            onClick={prevStep}
            disabled={currentStep === 1 || saving}
            className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
              currentStep === 1
                ? "text-gray-300 bg-transparent cursor-not-allowed"
                : "text-gray-700 bg-white border border-gray-200 hover:bg-gray-100 shadow-2xs cursor-pointer"
            }`}
          >
            <ChevronLeft className="w-4 h-4" /> Previous
          </button>

          {currentStep < 3 ? (
            <button
              type="button"
              onClick={nextStep}
              className="flex items-center gap-1.5 bg-[#003e8b] hover:bg-[#002e66] text-white px-5 py-2.5 rounded-xl text-xs font-bold shadow-md transition-all cursor-pointer"
            >
              Continue <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={saving}
              className="flex items-center gap-2 bg-[#fb7b02] hover:bg-[#e06d00] text-white px-6 py-2.5 rounded-xl text-xs font-extrabold shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              {saving ? (
                <span>Saving Details...</span>
              ) : (
                <>
                  <Check className="w-4 h-4 stroke-[3]" />
                  Save & Apply Address
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default BillingFormPopup;
