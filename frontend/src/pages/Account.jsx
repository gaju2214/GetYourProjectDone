import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  User,
  PackageCheck,
  MapPin,
  HelpCircle,
  LogOut,
  Phone,
  Mail,
  Calendar,
  Pencil,
  Save,
  XCircle,
  Home,
  Building,
  Navigation,
  Lock,
  X,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Eye,
  EyeOff,
  ShoppingBag,
  ShieldCheck,
  KeyRound,
} from "lucide-react";
import { Button } from "../components/ui/Botton";
import api from "../api";
import { Label } from "../components/ui/Label";
import { Input } from "../components/ui/Input";
import { useAuth } from "../context/AuthContext";

export default function Account() {
  const navigate = useNavigate();
  const { login: updateAuthUser, logout } = useAuth() || {};

  const [activeTab, setActiveTab] = useState("profile");
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [user, setUser] = useState(null);

  // Orders state
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState(null);
  const [selectedOrderDetails, setSelectedOrderDetails] = useState(null);
  const [cancelOrderModal, setCancelOrderModal] = useState(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelSubmitting, setCancelSubmitting] = useState(false);

  // Password update fields (OTP verification flow)
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordOtp, setPasswordOtp] = useState("");
  const [passwordOtpSent, setPasswordOtpSent] = useState(false);
  const [sendingPasswordOtp, setSendingPasswordOtp] = useState(false);
  const [passwordOtpCountdown, setPasswordOtpCountdown] = useState(0);
  const [maskedPhone, setMaskedPhone] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");

  // OTP resend countdown
  useEffect(() => {
    let timer;
    if (passwordOtpCountdown > 0) {
      timer = setTimeout(() => setPasswordOtpCountdown((c) => c - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [passwordOtpCountdown]);

  // Profile fields
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("male");
  const [emailVerified, setEmailVerified] = useState(false);

  // Address fields
  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [state, setState] = useState("");
  const [pincode, setPincode] = useState("");
  const [country, setCountry] = useState("India");
  const [fullAddress, setFullAddress] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");

  // Populate data helper
  const populateData = (u) => {
    if (!u) return;
    setUser(u);

    // Profile fields
    const parts = (u.name || "").trim().split(" ");
    const fName = u.firstName || parts[0] || "";
    const lName = u.lastname || (parts.length > 1 ? parts.slice(1).join(" ") : "");

    setFirstName(fName);
    setLastName(lName);
    setEmail(u.email || "");
    setPhone(u.phoneNumber || "");
    setDob(u.dob || "");
    setGender(u.gender || "male");
    setEmailVerified(Boolean(u.email_verified));

    // Address fields
    setAddressLine1(u.addressLine1 || "");
    setAddressLine2(u.addressLine2 || "");
    setDistrict(u.district || "");
    setCity(u.city || "");
    setState(u.state || "");
    setPincode(u.pincode || "");
    setCountry(u.country || "India");
    setFullAddress(u.address || "");
  };

  // Fetch profile
  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/api/auth/profile`);
        const u = res.data;
        populateData(u);
        setError(null);
      } catch (err) {
        console.error("Profile fetch failed:", err);
        // Fallback to localStorage user if available
        try {
          const cached = JSON.parse(localStorage.getItem("user"));
          if (cached) {
            populateData(cached);
          } else {
            setError("You must be logged in to view your profile.");
          }
        } catch {
          setError("You must be logged in to view your profile.");
        }
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  // Fetch orders when orders tab is active
  useEffect(() => {
    if (activeTab === "orders" && user && user.id) {
      fetchUserOrders();
    }
  }, [activeTab, user]);

  const fetchUserOrders = async () => {
    if (!user || !user.id) return;
    setOrdersLoading(true);
    setOrdersError(null);

    try {
      const response = await api.get(`/api/orders/user/${user.id}`);
      const ordersData = Array.isArray(response.data) ? response.data : [];
      setOrders(ordersData);
    } catch (err) {
      console.error("Error fetching orders:", err);
      const errorMessage =
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        "Failed to fetch orders";
      setOrdersError(errorMessage);
    } finally {
      setOrdersLoading(false);
    }
  };

  // Mandatory fields check
  const mandatoryFields = [
    { key: "firstName", label: "First Name", val: firstName, tab: "profile" },
    { key: "lastName", label: "Last Name", val: lastName, tab: "profile" },
    { key: "email", label: "Email Address", val: email, tab: "profile" },
    { key: "phone", label: "Phone Number", val: phone, tab: "profile" },
    { key: "addressLine1", label: "Address Line 1", val: addressLine1, tab: "addresses" },
    { key: "addressLine2", label: "Address Line 2", val: addressLine2, tab: "addresses" },
    { key: "city", label: "City", val: city, tab: "addresses" },
    { key: "district", label: "District", val: district, tab: "addresses" },
    { key: "state", label: "State", val: state, tab: "addresses" },
    { key: "pincode", label: "Pincode", val: pincode, tab: "addresses" },
  ];

  const missingFields = mandatoryFields.filter((f) => !f.val || !String(f.val).trim());
  const isProfileIncomplete = missingFields.length > 0;
  const missingProfileFields = missingFields.filter((f) => f.tab === "profile");
  const missingAddressFields = missingFields.filter((f) => f.tab === "addresses");

  // Save Profile handler
  const handleSaveProfile = async () => {
    if (!firstName.trim() || !lastName.trim() || !email.trim() || !phone.trim()) {
      alert("Please fill in all mandatory profile fields (First Name, Last Name, Email, Phone).");
      return;
    }

    try {
      setLoading(true);
      const updatedUserPayload = {
        name: firstName.trim(),
        lastname: lastName.trim(),
        email: email.trim().toLowerCase(),
        phoneNumber: phone.trim(),
        dob: dob || null,
        gender: gender || "male",
      };

      const res = await api.put(`/api/auth/profile`, updatedUserPayload);
      const updated = res.data.user || res.data;
      populateData(updated);

      if (updateAuthUser) {
        const token = localStorage.getItem("token");
        updateAuthUser(updated, token);
      }
      localStorage.setItem("user", JSON.stringify(updated));

      setIsEditingProfile(false);
      setSuccessMessage("Profile details updated successfully!");
      setTimeout(() => setSuccessMessage(""), 4000);
    } catch (err) {
      console.error("Profile update failed:", err);
      alert(err.response?.data?.error || "Failed to update profile.");
    } finally {
      setLoading(false);
    }
  };

  // Save Address handler
  const handleSaveAddress = async () => {
    if (!addressLine1.trim() || !addressLine2.trim() || !city.trim() || !district.trim() || !state.trim() || !pincode.trim()) {
      alert("Please fill in all mandatory address fields (Address Line 1, Line 2, City, District, State, Pincode).");
      return;
    }

    try {
      setLoading(true);
      const formattedAddress = `${addressLine1.trim()}, ${addressLine2.trim()}, ${city.trim()}, ${district.trim()}, ${state.trim()} - ${pincode.trim()}, ${country.trim()}`;

      const updatedUserPayload = {
        addressLine1: addressLine1.trim(),
        addressLine2: addressLine2.trim(),
        city: city.trim(),
        district: district.trim(),
        state: state.trim(),
        pincode: pincode.trim(),
        country: country.trim() || "India",
        address: formattedAddress,
        primaryAddress: formattedAddress,
      };

      const res = await api.put(`/api/auth/profile`, updatedUserPayload);
      const updated = res.data.user || res.data;
      populateData(updated);

      if (updateAuthUser) {
        const token = localStorage.getItem("token");
        updateAuthUser(updated, token);
      }
      localStorage.setItem("user", JSON.stringify(updated));

      setIsEditingAddress(false);
      setSuccessMessage("Delivery address updated successfully!");
      setTimeout(() => setSuccessMessage(""), 4000);
    } catch (err) {
      console.error("Address update failed:", err);
      alert(err.response?.data?.error || "Failed to update address.");
    } finally {
      setLoading(false);
    }
  };

  // Save All Mandatory handler
  const handleSaveAll = async () => {
    if (isProfileIncomplete) {
      alert(`Please fill the remaining mandatory fields: ${missingFields.map((f) => f.label).join(", ")}`);
      return;
    }

    try {
      setLoading(true);
      const formattedAddress = `${addressLine1.trim()}, ${addressLine2.trim()}, ${city.trim()}, ${district.trim()}, ${state.trim()} - ${pincode.trim()}, ${country.trim()}`;

      const updatedUserPayload = {
        name: firstName.trim(),
        lastname: lastName.trim(),
        email: email.trim().toLowerCase(),
        phoneNumber: phone.trim(),
        dob: dob || null,
        gender: gender || "male",
        addressLine1: addressLine1.trim(),
        addressLine2: addressLine2.trim(),
        city: city.trim(),
        district: district.trim(),
        state: state.trim(),
        pincode: pincode.trim(),
        country: country.trim() || "India",
        address: formattedAddress,
        primaryAddress: formattedAddress,
      };

      const res = await api.put(`/api/auth/profile`, updatedUserPayload);
      const updated = res.data.user || res.data;
      populateData(updated);

      if (updateAuthUser) {
        const token = localStorage.getItem("token");
        updateAuthUser(updated, token);
      }
      localStorage.setItem("user", JSON.stringify(updated));

      setIsEditingProfile(false);
      setIsEditingAddress(false);
      setSuccessMessage("All profile & address information saved successfully!");
      setTimeout(() => setSuccessMessage(""), 4000);
    } catch (err) {
      console.error("Save all failed:", err);
      alert(err.response?.data?.error || "Failed to save details.");
    } finally {
      setLoading(false);
    }
  };

  const handleCancelProfile = () => {
    populateData(user);
    setIsEditingProfile(false);
  };

  const handleCancelAddress = () => {
    populateData(user);
    setIsEditingAddress(false);
  };

  const handleLogout = async () => {
    if (logout) {
      await logout();
    } else {
      try {
        await api.post(`/api/auth/logout`, {});
      } catch (err) {}
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      sessionStorage.clear();
    }
    navigate("/auth/login");
  };

  const handleSendPasswordOtp = async () => {
    setPasswordError("");
    setPasswordSuccess("");
    setSendingPasswordOtp(true);
    try {
      const res = await api.post("/api/auth/send-password-otp", {
        phoneNumber: user?.phoneNumber,
        email: user?.email,
      });
      setPasswordOtpSent(true);
      setPasswordOtpCountdown(60);
      setMaskedPhone(res.data.maskedPhone || `+91 ******${(user?.phoneNumber || "").slice(-4)}`);
      setPasswordSuccess(res.data.message || "Verification OTP sent to your registered mobile number.");
    } catch (err) {
      const errorMsg = err.response?.data?.error || "Failed to send verification OTP. Please try again.";
      setPasswordError(errorMsg);
    } finally {
      setSendingPasswordOtp(false);
    }
  };

  const handleVerifyAndUpdatePassword = async (e) => {
    if (e) e.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");

    if (!passwordOtp || !/^\d{6}$/.test(passwordOtp.trim())) {
      setPasswordError("Please enter the 6-digit verification OTP code");
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      setPasswordError("New password must be at least 6 characters long");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("New password and confirm password do not match");
      return;
    }

    try {
      setLoading(true);
      const res = await api.post("/api/auth/verify-and-update-password", {
        phoneNumber: user?.phoneNumber,
        email: user?.email,
        otp: passwordOtp.trim(),
        newPassword,
      });

      if (res.data.token) {
        localStorage.setItem("token", res.data.token);
      }
      if (res.data.user) {
        setUser((prev) => ({ ...prev, ...res.data.user, hasPassword: true }));
        try {
          const stored = JSON.parse(localStorage.getItem("user") || "{}");
          localStorage.setItem("user", JSON.stringify({ ...stored, ...res.data.user, hasPassword: true }));
        } catch (e) {}
      } else {
        setUser((prev) => ({ ...prev, hasPassword: true }));
      }

      setPasswordSuccess(res.data.message || "Password updated successfully via OTP verification!");
      setPasswordOtp("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordOtpSent(false);
      setIsChangingPassword(false);
      setTimeout(() => setPasswordSuccess(""), 6000);
    } catch (err) {
      const errorMsg = err.response?.data?.error || "Failed to update password. Please check the OTP and try again.";
      setPasswordError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "Date not available";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: "bg-yellow-100 text-yellow-800",
      confirmed: "bg-blue-100 text-blue-800",
      processing: "bg-indigo-100 text-indigo-900",
      delivered: "bg-green-100 text-green-800",
      cancelled: "bg-red-100 text-red-800",
    };
    return colors[status?.toLowerCase()] || "bg-gray-100 text-gray-800";
  };

  if (loading && !user) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#003e8b] border-t-transparent"></div>
        <p className="mt-4 text-sm font-semibold text-gray-600">Loading your account details...</p>
      </div>
    );
  }

  if (error && !user) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 bg-white shadow-xl rounded-2xl border border-red-100 text-center">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-gray-900 mb-2">Authentication Required</h3>
        <p className="mb-6 text-sm text-gray-600">{error}</p>
        <button
          onClick={() => navigate("/auth/login")}
          className="w-full bg-[#003e8b] hover:bg-[#002e66] text-white px-6 py-2.5 rounded-xl font-bold text-sm shadow-md transition-all cursor-pointer border-0"
        >
          Go to Login
        </button>
      </div>
    );
  }

  const sidebarItems = [
    { tab: "profile", label: "Profile", icon: User },
    { tab: "addresses", label: "Addresses", icon: MapPin },
    { tab: "orders", label: "Orders", icon: PackageCheck },
    { tab: "security", label: "Security", icon: Lock },
    { tab: "faq", label: "FAQ", icon: HelpCircle },
    { tab: "support", label: "Support", icon: Phone },
  ];

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-3 sm:px-6 flex justify-center">
      <div className="w-full max-w-6xl space-y-6">
        {/* SUCCESS NOTIFICATION */}
        {successMessage && (
          <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl flex items-center gap-3 text-emerald-800 text-sm font-semibold shadow-sm animate-fadeIn">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* MANDATORY FIELDS INCOMPLETE BANNER */}
        {isProfileIncomplete ? (
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 p-5 rounded-2xl shadow-sm">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-amber-100 rounded-xl text-amber-700 shrink-0 mt-0.5">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-amber-900 flex items-center gap-2">
                    Action Required: Mandatory Details Incomplete
                    <span className="text-[11px] px-2 py-0.5 bg-amber-200 text-amber-900 rounded-full font-bold">
                      {missingFields.length} field{missingFields.length > 1 ? "s" : ""} missing
                    </span>
                  </h3>
                  <p className="text-xs text-amber-800 mt-1">
                    To place orders and ensure fast doorstep delivery, please complete the following required fields:
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-2.5">
                    {missingFields.map((f) => (
                      <span
                        key={f.key}
                        className="px-2.5 py-1 bg-white border border-amber-300 rounded-lg text-[11px] font-bold text-amber-900 flex items-center gap-1 shadow-xs"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                        {f.label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 shrink-0 w-full md:w-auto">
                {missingProfileFields.length > 0 && (
                  <button
                    onClick={() => {
                      setActiveTab("profile");
                      setIsEditingProfile(true);
                    }}
                    className="flex-1 md:flex-none px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer border-0"
                  >
                    Fill Profile ({missingProfileFields.length})
                  </button>
                )}
                {missingAddressFields.length > 0 && (
                  <button
                    onClick={() => {
                      setActiveTab("addresses");
                      setIsEditingAddress(true);
                    }}
                    className="flex-1 md:flex-none px-4 py-2 bg-[#003e8b] hover:bg-[#002e66] text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer border-0"
                  >
                    Fill Address ({missingAddressFields.length})
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-gradient-to-r from-emerald-50 via-teal-50/70 to-emerald-50 border border-emerald-200/90 p-4 rounded-2xl flex items-center justify-between text-xs font-semibold text-emerald-900 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-100 flex items-center justify-center shrink-0 text-emerald-700">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs sm:text-sm font-extrabold text-emerald-950">
                    Your Profile is Completed!
                  </span>
                  <span className="px-2 py-0.5 bg-emerald-200/80 text-emerald-900 rounded-full font-bold text-[10px] uppercase tracking-wider">
                    100% Complete
                  </span>
                </div>
                <p className="text-[11px] text-emerald-700 font-medium mt-0.5">
                  All your profile information and delivery address details are up to date and ready for seamless ordering.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* MAIN CONTAINER */}
        <div className="bg-white shadow-sm border border-slate-200 rounded-2xl overflow-hidden">
          <div className="flex flex-col md:flex-row">
            {/* SIDEBAR */}
            <div className="w-full md:w-1/4 border-b md:border-b-0 md:border-r border-slate-100 p-4 sm:p-5 space-y-1.5 bg-slate-50/50 shrink-0">
              <div className="pb-3 border-b border-slate-200/80 mb-3 px-2">
                <h2 className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">My Account</h2>
                <p className="text-sm font-bold text-slate-800 truncate mt-0.5">
                  {firstName ? `${firstName} ${lastName}`.trim() : "Welcome"}
                </p>
                <p className="text-[11px] text-slate-400 truncate">{email || phone || "Customer"}</p>
              </div>

              {sidebarItems.map(({ tab, label, icon: Icon }) => {
                const hasMissing =
                  tab === "profile"
                    ? missingProfileFields.length > 0
                    : tab === "addresses"
                    ? missingAddressFields.length > 0
                    : false;

                return (
                  <div
                    key={tab}
                    onClick={() =>
                      tab === "support"
                        ? window.open(
                            "https://wa.me/917030023573?text=Hi%20Support%2C%20I%20need%20help",
                            "_blank"
                          )
                        : setActiveTab(tab)
                    }
                    className={`flex items-center justify-between p-3 rounded-xl cursor-pointer transition-all duration-150 text-xs font-bold ${
                      activeTab === tab
                        ? "bg-[#003e8b] text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-[#003e8b]"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 ${activeTab === tab ? "text-white" : "text-slate-400"}`} />
                      <span>{label}</span>
                    </div>
                    {hasMissing && (
                      <span
                        className={`w-2 h-2 rounded-full ${
                          activeTab === tab ? "bg-amber-300" : "bg-amber-500"
                        }`}
                        title="Mandatory fields missing"
                      ></span>
                    )}
                  </div>
                );
              })}

              <div className="pt-4 border-t border-slate-200/80 mt-4">
                <Button
                  onClick={handleLogout}
                  className="w-full bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors text-xs"
                >
                  <LogOut className="w-3.5 h-3.5" /> Logout
                </Button>
              </div>
            </div>

            {/* CONTENT AREA */}
            <div className="w-full md:w-3/4 p-6 sm:p-8 space-y-6 min-h-[550px]">
              {/* TAB 1: PROFILE */}
              {activeTab === "profile" && (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4">
                    <div>
                      <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
                        👤 Personal Profile
                        {missingProfileFields.length === 0 ? (
                          <span className="text-[11px] font-bold px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-full flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Complete
                          </span>
                        ) : (
                          <span className="text-[11px] font-bold px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" /> Incomplete
                          </span>
                        )}
                      </h2>
                      <p className="text-xs text-slate-400 mt-1">
                        Manage your verified identity and contact information
                      </p>
                    </div>

                    <div className="mt-3 sm:mt-0">
                      {!isEditingProfile ? (
                        <button
                          onClick={() => setIsEditingProfile(true)}
                          className="bg-[#003e8b] hover:bg-[#002e66] text-white flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-xs shadow-sm cursor-pointer border-0 transition-all"
                        >
                          <Pencil className="w-3.5 h-3.5" /> Edit Profile
                        </button>
                      ) : (
                        <div className="flex gap-2">
                          <button
                            onClick={handleSaveProfile}
                            disabled={loading}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-xs shadow-sm cursor-pointer border-0 transition-all disabled:opacity-50"
                          >
                            <Save className="w-3.5 h-3.5" /> {loading ? "Saving..." : "Save Profile"}
                          </button>
                          <button
                            onClick={handleCancelProfile}
                            className="bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-xs cursor-pointer transition-all"
                          >
                            <XCircle className="w-3.5 h-3.5" /> Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Profile Form */}
                  <div className="bg-slate-50/70 border border-slate-200/80 p-6 rounded-2xl space-y-4">
                    <h3 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                      Identity & Contact Info
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* First Name */}
                      <div>
                        <div className="flex justify-between items-center">
                          <label className="text-xs font-bold text-slate-600">
                            First Name <span className="text-red-500">*</span>
                          </label>
                          {!firstName && (
                            <span className="text-[10px] text-red-500 font-bold">Mandatory</span>
                          )}
                        </div>
                        <input
                          type="text"
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          readOnly={!isEditingProfile}
                          placeholder="e.g. Rahul"
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-xs mt-1 transition-all ${
                            isEditingProfile
                              ? !firstName.trim()
                                ? "border-amber-400 bg-amber-50/30 focus:border-[#003e8b] focus:ring-1 focus:ring-[#003e8b] outline-none"
                                : "border-slate-300 bg-white focus:border-[#003e8b] outline-none"
                              : "bg-slate-100/80 border-slate-200 text-slate-800 font-medium"
                          }`}
                        />
                      </div>

                      {/* Last Name */}
                      <div>
                        <div className="flex justify-between items-center">
                          <label className="text-xs font-bold text-slate-600">
                            Last Name <span className="text-red-500">*</span>
                          </label>
                          {!lastName && (
                            <span className="text-[10px] text-red-500 font-bold">Mandatory</span>
                          )}
                        </div>
                        <input
                          type="text"
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          readOnly={!isEditingProfile}
                          placeholder="e.g. Sharma"
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-xs mt-1 transition-all ${
                            isEditingProfile
                              ? !lastName.trim()
                                ? "border-amber-400 bg-amber-50/30 focus:border-[#003e8b] focus:ring-1 focus:ring-[#003e8b] outline-none"
                                : "border-slate-300 bg-white focus:border-[#003e8b] outline-none"
                              : "bg-slate-100/80 border-slate-200 text-slate-800 font-medium"
                          }`}
                        />
                      </div>

                      {/* Email */}
                      <div>
                        <div className="flex justify-between items-center">
                          <label className="text-xs font-bold text-slate-600 flex items-center gap-1">
                            <Mail className="w-3.5 h-3.5 text-slate-400" /> Email Address{" "}
                            <span className="text-red-500">*</span>
                          </label>
                          {emailVerified ? (
                            <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-0.5">
                              ✓ Verified
                            </span>
                          ) : (
                            <span className="text-[10px] text-amber-600 font-bold">Unverified</span>
                          )}
                        </div>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          readOnly={!isEditingProfile}
                          placeholder="e.g. rahul@example.com"
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-xs mt-1 transition-all ${
                            isEditingProfile
                              ? !email.trim()
                                ? "border-amber-400 bg-amber-50/30 focus:border-[#003e8b] focus:ring-1 focus:ring-[#003e8b] outline-none"
                                : "border-slate-300 bg-white focus:border-[#003e8b] outline-none"
                              : "bg-slate-100/80 border-slate-200 text-slate-800 font-medium"
                          }`}
                        />
                      </div>

                      {/* Phone Number */}
                      <div>
                        <div className="flex justify-between items-center">
                          <label className="text-xs font-bold text-slate-600 flex items-center gap-1">
                            <Phone className="w-3.5 h-3.5 text-slate-400" /> Phone Number{" "}
                            <span className="text-red-500">*</span>
                          </label>
                          {!phone && (
                            <span className="text-[10px] text-red-500 font-bold">Mandatory</span>
                          )}
                        </div>
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          readOnly={!isEditingProfile}
                          placeholder="e.g. 9876543210"
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-xs mt-1 transition-all ${
                            isEditingProfile
                              ? !phone.trim()
                                ? "border-amber-400 bg-amber-50/30 focus:border-[#003e8b] focus:ring-1 focus:ring-[#003e8b] outline-none"
                                : "border-slate-300 bg-white focus:border-[#003e8b] outline-none"
                              : "bg-slate-100/80 border-slate-200 text-slate-800 font-medium"
                          }`}
                        />
                      </div>

                      {/* Date of Birth */}
                      <div>
                        <label className="text-xs font-bold text-slate-600 flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" /> Date of Birth (Optional)
                        </label>
                        <input
                          type="date"
                          value={dob}
                          onChange={(e) => setDob(e.target.value)}
                          readOnly={!isEditingProfile}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-xs mt-1 transition-all ${
                            isEditingProfile
                              ? "border-slate-300 bg-white focus:border-[#003e8b] outline-none"
                              : "bg-slate-100/80 border-slate-200 text-slate-800 font-medium"
                          }`}
                        />
                      </div>

                      {/* Gender */}
                      <div>
                        <label className="text-xs font-bold text-slate-600">Gender (Optional)</label>
                        <div className="mt-3 flex items-center space-x-6">
                          {["male", "female", "other"].map((g) => (
                            <label
                              key={g}
                              className="inline-flex items-center gap-2 text-xs text-slate-700 font-semibold cursor-pointer"
                            >
                              <input
                                type="radio"
                                value={g}
                                name="gender"
                                checked={gender === g}
                                onChange={() => setGender(g)}
                                disabled={!isEditingProfile}
                                className="accent-[#003e8b] w-4 h-4 cursor-pointer"
                              />
                              {g.charAt(0).toUpperCase() + g.slice(1)}
                            </label>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* TAB 2: ADDRESSES */}
              {activeTab === "addresses" && (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4">
                    <div>
                      <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
                        🏠 Delivery Address
                        {missingAddressFields.length === 0 ? (
                          <span className="text-[11px] font-bold px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-full flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Complete
                          </span>
                        ) : (
                          <span className="text-[11px] font-bold px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" /> Incomplete ({missingAddressFields.length} missing)
                          </span>
                        )}
                      </h2>
                      <p className="text-xs text-slate-400 mt-1">
                        Manage your primary shipping address for hassle-free delivery
                      </p>
                    </div>

                    <div className="mt-3 sm:mt-0">
                      {!isEditingAddress ? (
                        <button
                          onClick={() => setIsEditingAddress(true)}
                          className="bg-[#003e8b] hover:bg-[#002e66] text-white flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-xs shadow-sm cursor-pointer border-0 transition-all"
                        >
                          <Pencil className="w-3.5 h-3.5" /> Edit Address
                        </button>
                      ) : (
                        <div className="flex gap-2">
                          <button
                            onClick={handleSaveAddress}
                            disabled={loading}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-xs shadow-sm cursor-pointer border-0 transition-all disabled:opacity-50"
                          >
                            <Save className="w-3.5 h-3.5" /> {loading ? "Saving..." : "Save Address"}
                          </button>
                          <button
                            onClick={handleCancelAddress}
                            className="bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-xs cursor-pointer transition-all"
                          >
                            <XCircle className="w-3.5 h-3.5" /> Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Address Form */}
                  <div className="bg-slate-50/70 border border-slate-200/80 p-6 rounded-2xl space-y-4">
                    <h3 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                      Shipping Details
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Address Line 1 */}
                      <div className="sm:col-span-2">
                        <div className="flex justify-between items-center">
                          <label className="text-xs font-bold text-slate-600 flex items-center gap-1">
                            <Home className="w-3.5 h-3.5 text-slate-400" /> Address Line 1 (Flat, House no., Building, Street){" "}
                            <span className="text-red-500">*</span>
                          </label>
                          {!addressLine1 && (
                            <span className="text-[10px] text-red-500 font-bold">Mandatory</span>
                          )}
                        </div>
                        <input
                          type="text"
                          value={addressLine1}
                          onChange={(e) => setAddressLine1(e.target.value)}
                          readOnly={!isEditingAddress}
                          placeholder="e.g. Flat 402, Shivam Residency, MG Road"
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-xs mt-1 transition-all ${
                            isEditingAddress
                              ? !addressLine1.trim()
                                ? "border-amber-400 bg-amber-50/30 focus:border-[#003e8b] outline-none"
                                : "border-slate-300 bg-white focus:border-[#003e8b] outline-none"
                              : "bg-slate-100/80 border-slate-200 text-slate-800 font-medium"
                          }`}
                        />
                      </div>

                      {/* Address Line 2 */}
                      <div className="sm:col-span-2">
                        <div className="flex justify-between items-center">
                          <label className="text-xs font-bold text-slate-600 flex items-center gap-1">
                            <Building className="w-3.5 h-3.5 text-slate-400" /> Address Line 2 (Area, Colony, Landmark){" "}
                            <span className="text-red-500">*</span>
                          </label>
                          {!addressLine2 && (
                            <span className="text-[10px] text-red-500 font-bold">Mandatory</span>
                          )}
                        </div>
                        <input
                          type="text"
                          value={addressLine2}
                          onChange={(e) => setAddressLine2(e.target.value)}
                          readOnly={!isEditingAddress}
                          placeholder="e.g. Near City Garden, Sector 15"
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-xs mt-1 transition-all ${
                            isEditingAddress
                              ? !addressLine2.trim()
                                ? "border-amber-400 bg-amber-50/30 focus:border-[#003e8b] outline-none"
                                : "border-slate-300 bg-white focus:border-[#003e8b] outline-none"
                              : "bg-slate-100/80 border-slate-200 text-slate-800 font-medium"
                          }`}
                        />
                      </div>

                      {/* City */}
                      <div>
                        <div className="flex justify-between items-center">
                          <label className="text-xs font-bold text-slate-600 flex items-center gap-1">
                            <Navigation className="w-3.5 h-3.5 text-slate-400" /> City{" "}
                            <span className="text-red-500">*</span>
                          </label>
                          {!city && (
                            <span className="text-[10px] text-red-500 font-bold">Mandatory</span>
                          )}
                        </div>
                        <input
                          type="text"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          readOnly={!isEditingAddress}
                          placeholder="e.g. Pune"
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-xs mt-1 transition-all ${
                            isEditingAddress
                              ? !city.trim()
                                ? "border-amber-400 bg-amber-50/30 focus:border-[#003e8b] outline-none"
                                : "border-slate-300 bg-white focus:border-[#003e8b] outline-none"
                              : "bg-slate-100/80 border-slate-200 text-slate-800 font-medium"
                          }`}
                        />
                      </div>

                      {/* District */}
                      <div>
                        <div className="flex justify-between items-center">
                          <label className="text-xs font-bold text-slate-600">
                            District <span className="text-red-500">*</span>
                          </label>
                          {!district && (
                            <span className="text-[10px] text-red-500 font-bold">Mandatory</span>
                          )}
                        </div>
                        <input
                          type="text"
                          value={district}
                          onChange={(e) => setDistrict(e.target.value)}
                          readOnly={!isEditingAddress}
                          placeholder="e.g. Pune"
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-xs mt-1 transition-all ${
                            isEditingAddress
                              ? !district.trim()
                                ? "border-amber-400 bg-amber-50/30 focus:border-[#003e8b] outline-none"
                                : "border-slate-300 bg-white focus:border-[#003e8b] outline-none"
                              : "bg-slate-100/80 border-slate-200 text-slate-800 font-medium"
                          }`}
                        />
                      </div>

                      {/* State */}
                      <div>
                        <div className="flex justify-between items-center">
                          <label className="text-xs font-bold text-slate-600">
                            State <span className="text-red-500">*</span>
                          </label>
                          {!state && (
                            <span className="text-[10px] text-red-500 font-bold">Mandatory</span>
                          )}
                        </div>
                        <input
                          type="text"
                          value={state}
                          onChange={(e) => setState(e.target.value)}
                          readOnly={!isEditingAddress}
                          placeholder="e.g. Maharashtra"
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-xs mt-1 transition-all ${
                            isEditingAddress
                              ? !state.trim()
                                ? "border-amber-400 bg-amber-50/30 focus:border-[#003e8b] outline-none"
                                : "border-slate-300 bg-white focus:border-[#003e8b] outline-none"
                              : "bg-slate-100/80 border-slate-200 text-slate-800 font-medium"
                          }`}
                        />
                      </div>

                      {/* Pincode */}
                      <div>
                        <div className="flex justify-between items-center">
                          <label className="text-xs font-bold text-slate-600">
                            Pincode (6 Digits) <span className="text-red-500">*</span>
                          </label>
                          {!pincode && (
                            <span className="text-[10px] text-red-500 font-bold">Mandatory</span>
                          )}
                        </div>
                        <input
                          type="text"
                          maxLength={6}
                          value={pincode}
                          onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
                          readOnly={!isEditingAddress}
                          placeholder="e.g. 411001"
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-xs mt-1 transition-all ${
                            isEditingAddress
                              ? !pincode.trim()
                                ? "border-amber-400 bg-amber-50/30 focus:border-[#003e8b] outline-none"
                                : "border-slate-300 bg-white focus:border-[#003e8b] outline-none"
                              : "bg-slate-100/80 border-slate-200 text-slate-800 font-medium"
                          }`}
                        />
                      </div>

                      {/* Country */}
                      <div className="sm:col-span-2">
                        <label className="text-xs font-bold text-slate-600">Country</label>
                        <input
                          type="text"
                          value={country}
                          onChange={(e) => setCountry(e.target.value)}
                          readOnly={!isEditingAddress}
                          className="w-full px-3.5 py-2.5 rounded-xl border text-xs mt-1 bg-slate-100/80 border-slate-200 text-slate-800 font-medium"
                        />
                      </div>
                    </div>

                    {/* Preview of Formatted Full Address */}
                    {fullAddress && (
                      <div className="pt-4 border-t border-slate-200">
                        <span className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider block mb-1">
                          Full Shipping Address Preview:
                        </span>
                        <p className="text-xs text-slate-700 bg-white p-3 rounded-xl border border-slate-200 leading-relaxed font-medium">
                          📍 {fullAddress}
                        </p>
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* TAB 3: ORDERS */}
              {activeTab === "orders" && (
                <div>
                  <div className="flex justify-between items-center border-b border-slate-100 pb-4 mb-5">
                    <div>
                      <h2 className="text-xl font-extrabold text-slate-800">📦 Your Orders</h2>
                      <p className="text-xs text-slate-400 mt-1">Track and manage your project kits and hardware orders</p>
                    </div>
                    <button
                      onClick={fetchUserOrders}
                      disabled={ordersLoading}
                      className="px-4 py-2 bg-[#003e8b] hover:bg-[#002e66] text-white rounded-xl font-bold text-xs cursor-pointer border-0 transition-all flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${ordersLoading ? "animate-spin" : ""}`} />
                      {ordersLoading ? "Loading..." : "Refresh"}
                    </button>
                  </div>

                  {ordersLoading && (
                    <div className="bg-slate-50 border border-slate-200 p-8 rounded-2xl text-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-3 border-[#003e8b] border-t-transparent mx-auto mb-3"></div>
                      <p className="text-xs text-slate-500 font-semibold">Fetching your orders...</p>
                    </div>
                  )}

                  {ordersError && (
                    <div className="bg-red-50 border border-red-200 p-4 rounded-xl text-center mb-4">
                      <p className="text-xs text-red-600 font-bold mb-2">Error: {ordersError}</p>
                      <button
                        onClick={fetchUserOrders}
                        className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold text-xs border-0 cursor-pointer"
                      >
                        Try Again
                      </button>
                    </div>
                  )}

                  {!ordersLoading && !ordersError && orders.length === 0 && (
                    <div className="bg-slate-50 border border-slate-200 p-12 rounded-2xl text-center space-y-3">
                      <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
                        <ShoppingBag className="w-6 h-6" />
                      </div>
                      <h3 className="text-sm font-bold text-slate-700">No orders found</h3>
                      <p className="text-xs text-slate-400 max-w-sm mx-auto">
                        You haven't placed any orders yet. Browse our verified Engineering Kits and DIY Projects to get started!
                      </p>
                      <button
                        onClick={() => navigate("/category/engineering-kits")}
                        className="mt-2 px-5 py-2.5 bg-[#003e8b] hover:bg-[#002e66] text-white rounded-xl font-bold text-xs border-0 cursor-pointer transition-all shadow-sm"
                      >
                        Explore Projects
                      </button>
                    </div>
                  )}

                  {!ordersLoading && !ordersError && orders.length > 0 && (
                    <div className="space-y-4">
                      {orders.map((order) => (
                        <div
                          key={order.id}
                          className="bg-white p-5 rounded-2xl shadow-xs border border-slate-200 hover:border-slate-300 transition-all"
                        >
                          {/* Order Header */}
                          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4 pb-4 border-b border-slate-100">
                            <div>
                              <h3 className="font-bold text-sm text-slate-800">
                                Order #{order.orderId || order.id}
                              </h3>
                              <p className="text-[10px] text-slate-400 mt-0.5">
                                Placed on {formatDate(order.createdAt)}
                              </p>
                            </div>
                            <div className="flex sm:flex-col items-center sm:items-end gap-2 justify-between w-full sm:w-auto">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase ${getStatusColor(
                                  order.status
                                )}`}
                              >
                                {order.status || "PENDING"}
                              </span>
                              <span className="text-base font-extrabold text-[#003e8b]">
                                ₹{order.totalAmount || 0}
                              </span>
                            </div>
                          </div>

                          {/* Order Items */}
                          {order.OrderItems && order.OrderItems.length > 0 && (
                            <div className="bg-slate-50/70 border border-slate-100 rounded-xl p-3 mb-4 space-y-2">
                              {order.OrderItems.map((item, idx) => (
                                <div key={idx} className="flex justify-between items-center text-xs">
                                  <div className="flex items-center gap-2">
                                    {item.Project?.image && (
                                      <img
                                        src={item.Project.image}
                                        alt={item.Project.title}
                                        className="w-10 h-10 rounded-lg border object-contain bg-white shrink-0"
                                      />
                                    )}
                                    <div>
                                      <p className="font-bold text-slate-800 truncate max-w-[200px] sm:max-w-md">
                                        {item.Project?.title || "Project Kit"}
                                      </p>
                                      <p className="text-[10px] text-slate-400">
                                        Qty: {item.quantity} × ₹{item.price}
                                      </p>
                                    </div>
                                  </div>
                                  <span className="font-bold text-slate-800">₹{item.price * item.quantity}</span>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Order Actions */}
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => setSelectedOrderDetails(order)}
                              className="px-4 py-2 text-xs text-[#003e8b] border border-[#003e8b] hover:bg-blue-50 font-bold rounded-xl cursor-pointer transition-colors bg-white"
                            >
                              View Details
                            </button>
                            {order.status === "delivered" && (
                              <button
                                onClick={() => navigate("/category/engineering-kits")}
                                className="px-4 py-2 text-xs bg-[#003e8b] text-white hover:bg-[#002e66] font-bold rounded-xl cursor-pointer border-0 transition-colors"
                              >
                                Reorder
                              </button>
                            )}
                            {order.status === "pending" && (
                              <button
                                onClick={() => setCancelOrderModal(order)}
                                className="px-4 py-2 text-xs bg-red-600 text-white hover:bg-red-700 font-bold rounded-xl cursor-pointer border-0 transition-colors"
                              >
                                Cancel Order
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: SECURITY */}
              {activeTab === "security" && (
                <>
                  <div className="border-b border-slate-100 pb-4 mb-5">
                    <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-[#003e8b]" /> Security & Password
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">Manage and update your login password credentials via secure OTP verification</p>
                  </div>

                  {(() => {
                    const hasPassword = Boolean(user?.hasPassword || (user?.password && user.password.trim() !== ""));
                    return (
                      <div className="bg-slate-50/70 border border-slate-200/80 p-6 rounded-2xl space-y-5">
                        {/* Status Card */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border bg-white shadow-xs">
                          <div className="flex items-start gap-3">
                            <div className={`p-2.5 rounded-xl ${hasPassword ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"}`}>
                              <KeyRound className="w-5 h-5" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-black uppercase tracking-wider text-slate-700">Account Password Status</span>
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${hasPassword ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                                  {hasPassword ? "Password Active" : "No Password Set"}
                                </span>
                              </div>
                              <p className="text-xs text-slate-500 mt-1">
                                {hasPassword
                                  ? "You have a password configured. You can update it anytime using mobile OTP verification."
                                  : "No password set yet. You can create a password via OTP verification to enable password-based sign in."}
                              </p>
                              {user?.phoneNumber && (
                                <p className="text-[11px] text-slate-400 mt-0.5">
                                  Registered mobile for OTP: <span className="font-semibold text-slate-600">+91 ******{user.phoneNumber.slice(-4)}</span>
                                </p>
                              )}
                            </div>
                          </div>

                          {!isChangingPassword && (
                            <div>
                              <button
                                type="button"
                                onClick={() => {
                                  setIsChangingPassword(true);
                                  setPasswordError("");
                                  setPasswordSuccess("");
                                  handleSendPasswordOtp();
                                }}
                                className="bg-[#003e8b] hover:bg-[#002e66] text-white flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl shadow-xs transition-all text-xs font-bold border-0 cursor-pointer whitespace-nowrap"
                              >
                                <Lock className="w-3.5 h-3.5" />
                                {hasPassword ? "Update Password" : "Set Password"}
                              </button>
                            </div>
                          )}
                        </div>

                        {passwordSuccess && (
                          <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl text-xs font-semibold text-emerald-800 flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>{passwordSuccess}</span>
                          </div>
                        )}

                        {passwordError && (
                          <div className="bg-red-50 border border-red-200 p-4 rounded-xl text-xs font-semibold text-red-700 flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                            <span>{passwordError}</span>
                          </div>
                        )}

                        {/* Change / Set Password Panel */}
                        {isChangingPassword && (
                          <div className="bg-white border border-blue-100 rounded-xl p-5 shadow-xs space-y-4 max-w-lg">
                            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                              <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                                <Lock className="w-3.5 h-3.5 text-[#003e8b]" />
                                {hasPassword ? "Update Password via OTP" : "Set Password via OTP"}
                              </h4>
                              <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                                OTP Verification
                              </span>
                            </div>

                            {!passwordOtpSent ? (
                              <div className="py-2 text-center space-y-3">
                                <p className="text-xs text-slate-600">
                                  A 6-digit OTP verification code will be sent to your registered mobile number:
                                </p>
                                <div className="inline-block px-4 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-700">
                                  +91 ******{(user?.phoneNumber || "").slice(-4)}
                                </div>
                                <div className="flex justify-center gap-2 pt-2">
                                  <button
                                    type="button"
                                    onClick={handleSendPasswordOtp}
                                    disabled={sendingPasswordOtp}
                                    className="bg-[#003e8b] hover:bg-[#002e66] text-white px-5 py-2.5 rounded-xl font-bold text-xs transition-colors border-0 cursor-pointer disabled:opacity-50"
                                  >
                                    {sendingPasswordOtp ? "Sending OTP..." : "Send Verification OTP"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setIsChangingPassword(false);
                                      setPasswordError("");
                                    }}
                                    className="bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 px-4 py-2.5 rounded-xl font-bold text-xs transition-colors cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <form onSubmit={handleVerifyAndUpdatePassword} className="space-y-4">
                                {/* OTP Code Input */}
                                <div>
                                  <div className="flex items-center justify-between">
                                    <Label htmlFor="passwordOtp" className="text-xs font-bold text-slate-700">
                                      6-Digit Verification OTP <span className="text-red-500">*</span>
                                    </Label>
                                    <button
                                      type="button"
                                      disabled={passwordOtpCountdown > 0 || sendingPasswordOtp}
                                      onClick={handleSendPasswordOtp}
                                      className="text-[11px] font-bold text-[#003e8b] hover:underline border-0 bg-transparent cursor-pointer disabled:text-slate-400 disabled:no-underline"
                                    >
                                      {passwordOtpCountdown > 0
                                        ? `Resend OTP in ${passwordOtpCountdown}s`
                                        : "Resend OTP"}
                                    </button>
                                  </div>
                                  <div className="relative mt-1">
                                    <Input
                                      id="passwordOtp"
                                      type="text"
                                      maxLength={6}
                                      placeholder="Enter 6-digit OTP"
                                      value={passwordOtp}
                                      onChange={(e) => setPasswordOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                                      className="text-center font-mono font-bold tracking-widest text-sm px-3.5 py-2.5 rounded-xl border border-blue-200 focus:border-[#003e8b]"
                                      autoFocus
                                    />
                                  </div>
                                  <p className="text-[10px] text-slate-400 mt-1">
                                    OTP sent to {maskedPhone || `+91 ******${(user?.phoneNumber || "").slice(-4)}`} (valid for 10 minutes)
                                  </p>
                                </div>

                                {/* New Password */}
                                <div>
                                  <Label htmlFor="newPassword" className="text-xs font-bold text-slate-700">
                                    New Password (min 6 characters) <span className="text-red-500">*</span>
                                  </Label>
                                  <div className="relative mt-1">
                                    <Input
                                      id="newPassword"
                                      type={showNewPassword ? "text" : "password"}
                                      placeholder="Enter new strong password"
                                      value={newPassword}
                                      onChange={(e) => setNewPassword(e.target.value)}
                                      className="text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 pr-10"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => setShowNewPassword(!showNewPassword)}
                                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 border-0 bg-transparent cursor-pointer"
                                    >
                                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                  </div>
                                </div>

                                {/* Confirm New Password */}
                                <div>
                                  <Label htmlFor="confirmPassword" className="text-xs font-bold text-slate-700">
                                    Confirm New Password <span className="text-red-500">*</span>
                                  </Label>
                                  <div className="relative mt-1">
                                    <Input
                                      id="confirmPassword"
                                      type={showConfirmPassword ? "text" : "password"}
                                      placeholder="Re-enter new password"
                                      value={confirmPassword}
                                      onChange={(e) => setConfirmPassword(e.target.value)}
                                      className="text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 pr-10"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 border-0 bg-transparent cursor-pointer"
                                    >
                                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                  </div>
                                </div>

                                <div className="flex gap-2.5 pt-2">
                                  <button
                                    type="submit"
                                    disabled={loading || passwordOtp.length !== 6 || !newPassword || !confirmPassword}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl font-bold text-xs transition-colors border-0 cursor-pointer disabled:opacity-50"
                                  >
                                    {loading ? "Verifying & Updating..." : hasPassword ? "Verify & Update Password" : "Verify & Set Password"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setIsChangingPassword(false);
                                      setPasswordOtp("");
                                      setNewPassword("");
                                      setConfirmPassword("");
                                      setPasswordError("");
                                      setPasswordOtpSent(false);
                                    }}
                                    className="bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 px-4 py-2.5 rounded-xl font-bold text-xs transition-colors cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </form>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </>
              )}

              {/* TAB 5: FAQ */}
              {activeTab === "faq" && (
                <div>
                  <h2 className="text-xl font-extrabold text-slate-800 border-b border-slate-100 pb-4 mb-5">
                    ❓ Frequently Asked Questions
                  </h2>
                  <div className="bg-slate-50/70 border border-slate-200/80 p-6 rounded-2xl space-y-4">
                    <div className="border-b border-slate-200 pb-3">
                      <h3 className="font-bold text-xs text-slate-800 mb-1">How do I update my delivery address?</h3>
                      <p className="text-slate-500 text-xs leading-relaxed">
                        Navigate to the Addresses tab on your account page and click 'Edit Address' to update your doorstep shipping address.
                      </p>
                    </div>
                    <div className="border-b border-slate-200 pb-3">
                      <h3 className="font-bold text-xs text-slate-800 mb-1">Where can I track my project orders?</h3>
                      <p className="text-slate-500 text-xs leading-relaxed">
                        Go to the Orders tab to view all past and current orders along with real-time delivery statuses.
                      </p>
                    </div>
                    <div className="border-b border-slate-200 pb-3">
                      <h3 className="font-bold text-xs text-slate-800 mb-1">How do I change my password?</h3>
                      <p className="text-slate-500 text-xs leading-relaxed">
                        Click on Security in the sidebar menu and select 'Change Password' to update your credentials.
                      </p>
                    </div>
                    <div>
                      <h3 className="font-bold text-xs text-slate-800 mb-1">How do I reach customer support?</h3>
                      <p className="text-slate-500 text-xs leading-relaxed">
                        Click on Support in the sidebar to chat directly with our engineering team on WhatsApp.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ORDER DETAILS MODAL */}
      {selectedOrderDetails && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200">
            <div className="sticky top-0 bg-[#003e8b] text-white p-5 flex justify-between items-center z-10">
              <div>
                <h2 className="text-base font-bold">Order #{selectedOrderDetails.orderId || selectedOrderDetails.id}</h2>
                <p className="text-[10px] text-blue-200 mt-0.5">{formatDate(selectedOrderDetails.createdAt)}</p>
              </div>
              <button
                onClick={() => setSelectedOrderDetails(null)}
                className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors bg-transparent border-0 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div>
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Order Status</h3>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold tracking-wide uppercase ${getStatusColor(
                    selectedOrderDetails.status
                  )}`}
                >
                  {selectedOrderDetails.status || "PENDING"}
                </span>
              </div>

              <div>
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Items Ordered</h3>
                <div className="space-y-2 border border-slate-200 rounded-xl overflow-hidden">
                  {selectedOrderDetails.OrderItems &&
                    selectedOrderDetails.OrderItems.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex justify-between items-center p-3 bg-slate-50 border-b border-slate-200 last:border-b-0 text-xs"
                      >
                        <p className="font-bold text-slate-800">{item.Project?.title || "Project Kit"}</p>
                        <p className="text-slate-500">
                          Qty: {item.quantity} × ₹{item.price}
                        </p>
                      </div>
                    ))}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Delivery Address</h3>
                <div className="bg-slate-50 p-4 rounded-xl text-xs text-slate-700 leading-relaxed border border-slate-200">
                  <p className="font-medium">
                    {[
                      selectedOrderDetails.address,
                      selectedOrderDetails.city,
                      selectedOrderDetails.state,
                      selectedOrderDetails.pincode,
                      selectedOrderDetails.country,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4 flex justify-between items-center">
                <p className="text-xs text-slate-400">
                  Payment: {selectedOrderDetails.paymentMethod === "cod" ? "Cash on Delivery" : "Online"} (
                  {selectedOrderDetails.paymentStatus || "Pending"})
                </p>
                <div className="flex items-baseline gap-2">
                  <span className="text-xs font-bold text-slate-500">Total:</span>
                  <span className="text-xl font-extrabold text-[#003e8b]">₹{selectedOrderDetails.totalAmount || 0}</span>
                </div>
              </div>
            </div>

            <div className="bg-slate-50 p-4 flex justify-end gap-2 border-t border-slate-200">
              <button
                onClick={() => setSelectedOrderDetails(null)}
                className="px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-100 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CANCEL ORDER MODAL */}
      {cancelOrderModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl">
            <div className="bg-red-600 text-white p-5 flex justify-between items-center">
              <h2 className="text-base font-bold">Cancel Order Request</h2>
              <button
                onClick={() => {
                  setCancelOrderModal(null);
                  setCancelReason("");
                }}
                className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors bg-transparent border-0 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="pb-3 border-b border-slate-100 text-xs">
                <h3 className="font-bold text-slate-800">Order #{cancelOrderModal.orderId || cancelOrderModal.id}</h3>
                <p className="text-slate-500 mt-1">
                  Amount: <span className="font-extrabold text-[#003e8b]">₹{cancelOrderModal.totalAmount || 0}</span>
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  Reason for Cancellation <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Please state why you wish to cancel this order..."
                  rows={4}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs focus:border-[#003e8b] outline-none resize-none"
                />
              </div>
            </div>

            <div className="bg-slate-50 p-4 flex justify-end gap-2 border-t border-slate-200">
              <button
                onClick={() => {
                  setCancelOrderModal(null);
                  setCancelReason("");
                }}
                className="px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-100 cursor-pointer"
              >
                Keep Order
              </button>
              <button
                onClick={async () => {
                  if (!cancelReason.trim()) {
                    alert("Please provide a reason for cancellation");
                    return;
                  }
                  try {
                    setCancelSubmitting(true);
                    await api.post(`/api/orders/${cancelOrderModal.id}/cancel`, {
                      reason: cancelReason,
                    });
                    alert("Order cancellation request submitted successfully!");
                    setCancelOrderModal(null);
                    setCancelReason("");
                    fetchUserOrders();
                  } catch (error) {
                    console.error("Error cancelling order:", error);
                    alert("Failed to cancel order. Please try again.");
                  } finally {
                    setCancelSubmitting(false);
                  }
                }}
                disabled={cancelSubmitting || !cancelReason.trim()}
                className="px-4 py-2 bg-red-600 text-white rounded-xl text-xs font-bold hover:bg-red-700 transition-colors border-0 cursor-pointer disabled:opacity-50"
              >
                {cancelSubmitting ? "Submitting..." : "Submit Cancel"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}