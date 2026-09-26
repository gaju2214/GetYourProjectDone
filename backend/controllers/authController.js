const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { Op } = require('sequelize');
const { sendOTP } = require('../utils/sendOtp');

// Generate 6-digit OTP
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Generate JWT token
const generateToken = (user) => {
  return jwt.sign(
    { userId: user.id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
};

// Check if user exists and what auth methods are available
exports.checkUser = async (req, res) => {
  try {
    const { phoneNumber } = req.body;

    if (!phoneNumber || !/^\d{10}$/.test(phoneNumber.toString().trim())) {
      return res.status(400).json({ error: 'Valid 10-digit phone number is required' });
    }

    const cleanPhone = phoneNumber.toString().trim();
    const user = await User.findOne({ where: { phoneNumber: cleanPhone } });

    if (!user) {
      // New user
      return res.status(200).json({
        isNewUser: true,
        message: 'New user - please register',
      });
    }

    // Existing user - determine available auth methods
    const availableAuth = [];
    if (user.password && user.password.trim() !== '') {
      availableAuth.push('password');
    }
    availableAuth.push('otp');

    res.status(200).json({
      isNewUser: false,
      userId: user.id,
      availableAuth,
      message: 'User found',
    });
  } catch (error) {
    console.error('Check user error:', error);
    res.status(500).json({ error: 'Failed to check user' });
  }
};

// Login with phone number and password
exports.loginWithPhonePassword = async (req, res) => {
  try {
    const { phoneNumber, password } = req.body;

    if (!phoneNumber || !password) {
      return res.status(400).json({ error: 'Phone number and password are required' });
    }

    const cleanPhone = phoneNumber.toString().trim();
    const user = await User.findOne({ where: { phoneNumber: cleanPhone } });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!user.password) {
      return res.status(400).json({ error: 'This account does not have a password set' });
    }

    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      return res.status(401).json({ error: 'Invalid password' });
    }

    const token = generateToken(user);

    res.status(200).json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        phoneNumber: user.phoneNumber,
        email: user.email,
      },
    });
  } catch (error) {
    console.error('Login with phone password error:', error);
    res.status(500).json({ error: 'Failed to login' });
  }
};

const { sendEmailOtp } = require('../utils/sendEmail');

// Send Email OTP for first-time registration
exports.sendEmailOtpForRegistration = async (req, res) => {
  try {
    const { email, name } = req.body;

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.toString().trim())) {
      return res.status(400).json({ error: 'A valid email address is required' });
    }

    const cleanEmail = email.toString().trim().toLowerCase();

    // Check if user already exists and verified
    const existingUser = await User.findOne({ where: { email: cleanEmail } });
    if (existingUser && existingUser.email_verified && existingUser.password) {
      return res.status(400).json({
        error: 'This email is already registered and verified. Please sign in instead.',
        alreadyRegistered: true,
      });
    }

    const otp = generateOTP();
    const expiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    if (existingUser) {
      existingUser.emailVerificationCode = otp;
      existingUser.emailVerificationExpires = expiry;
      if (name) existingUser.name = name;
      await existingUser.save();
    } else {
      await User.create({
        email: cleanEmail,
        name: name || 'Valued Customer',
        lastname: '',
        emailVerificationCode: otp,
        emailVerificationExpires: expiry,
        email_verified: false,
        provider: 'local',
      });
    }

    await sendEmailOtp(cleanEmail, otp, name || 'Valued Customer');

    res.status(200).json({
      success: true,
      message: `Verification code sent to ${cleanEmail}`,
    });
  } catch (error) {
    console.error('Send email OTP error:', error);
    res.status(500).json({ error: error.message || 'Failed to send verification code' });
  }
};

// Complete mandatory registration with all verified details
exports.completeRegistration = async (req, res) => {
  try {
    const {
      name,
      lastname,
      email,
      otp,
      password,
      phoneNumber,
      addressLine1,
      addressLine2,
      city,
      district,
      state,
      country = 'India',
      pincode,
      dob,
      gender,
    } = req.body;

    // 1. Mandatory Field Validations
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'First Name is required' });
    }
    if (!lastname || !lastname.trim()) {
      return res.status(400).json({ error: 'Last Name is required' });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ error: 'A valid Email address is required' });
    }
    if (!otp || !/^\d{6}$/.test(otp.trim())) {
      return res.status(400).json({ error: 'Valid 6-digit email verification code is required' });
    }
    if (!password || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }
    if (!phoneNumber || !/^\d{10}$/.test(phoneNumber.replace(/\D/g, ''))) {
      return res.status(400).json({ error: 'Valid 10-digit Phone Number is required' });
    }
    if (!addressLine1 || !addressLine1.trim()) {
      return res.status(400).json({ error: 'Address Line 1 (House/Building/Street) is mandatory' });
    }
    if (!addressLine2 || !addressLine2.trim()) {
      return res.status(400).json({ error: 'Address Line 2 (Area/Landmark) is mandatory' });
    }
    if (!city || !city.trim()) {
      return res.status(400).json({ error: 'City is mandatory' });
    }
    if (!district || !district.trim()) {
      return res.status(400).json({ error: 'District is mandatory' });
    }
    if (!state || !state.trim()) {
      return res.status(400).json({ error: 'State is mandatory' });
    }
    if (!pincode || !/^\d{6}$/.test(pincode.trim())) {
      return res.status(400).json({ error: 'Valid 6-digit Pincode is mandatory' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phoneNumber.replace(/\D/g, '');

    // 2. Lookup user and verify email OTP
    const user = await User.findOne({ where: { email: cleanEmail } });
    if (!user) {
      return res.status(404).json({ error: 'Registration session not found. Please request a new verification code.' });
    }

    if (user.emailVerificationExpires && new Date() > new Date(user.emailVerificationExpires)) {
      return res.status(400).json({ error: 'Email verification code has expired. Please request a new code.' });
    }

    if (user.emailVerificationCode !== otp.trim()) {
      return res.status(400).json({ error: 'Invalid verification code. Please check your email.' });
    }

    // 3. Hash Password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 4. Build Full Address
    const formattedAddress = `${addressLine1.trim()}, ${addressLine2.trim()}, ${city.trim()}, ${district.trim()}, ${state.trim()} - ${pincode.trim()}, ${country.trim()}`;

    const defaultAddressObject = {
      id: `addr_${Date.now()}`,
      tag: 'Home',
      isPrimary: true,
      name: `${name.trim()} ${lastname.trim()}`,
      phoneNumber: cleanPhone,
      addressLine1: addressLine1.trim(),
      addressLine2: addressLine2.trim(),
      city: city.trim(),
      district: district.trim(),
      state: state.trim(),
      country: country.trim(),
      pincode: pincode.trim(),
      address: formattedAddress,
    };

    // 5. Update user record
    user.name = name.trim();
    user.lastname = lastname.trim();
    user.phoneNumber = cleanPhone;
    user.password = hashedPassword;
    user.email_verified = true;
    user.emailVerificationCode = null;
    user.emailVerificationExpires = null;
    user.otpVerified = true;
    user.addressLine1 = addressLine1.trim();
    user.addressLine2 = addressLine2.trim();
    user.city = city.trim();
    user.district = district.trim();
    user.state = state.trim();
    user.country = country.trim();
    user.pincode = pincode.trim();
    user.address = formattedAddress;
    user.primaryAddress = formattedAddress;
    user.addresses = [defaultAddressObject];
    if (dob) user.dob = dob;
    if (gender) user.gender = gender;

    await user.save();

    // 6. Generate JWT Token
    const token = generateToken(user);

    res.status(201).json({
      success: true,
      message: 'Registration completed successfully! Welcome to KitsIndia.',
      token,
      user: {
        id: user.id,
        name: user.name,
        lastname: user.lastname,
        email: user.email,
        phoneNumber: user.phoneNumber,
        email_verified: user.email_verified,
        address: user.address,
        addressLine1: user.addressLine1,
        addressLine2: user.addressLine2,
        city: user.city,
        district: user.district,
        state: user.state,
        country: user.country,
        pincode: user.pincode,
        primaryAddress: user.primaryAddress,
        addresses: user.addresses,
        wishlist: user.wishlist || [],
      },
    });
  } catch (error) {
    console.error('Complete registration error:', error);
    res.status(500).json({ error: error.message || 'Failed to complete registration' });
  }
};

exports.register = async (req, res) => {
  return exports.completeRegistration(req, res);
};

exports.login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const cleanEmail = email.toString().trim().toLowerCase();
    const user = await User.findOne({ where: { email: cleanEmail } });
    if (!user) {
      return res.status(404).json({ error: 'No account found with this email address' });
    }

    if (!user.password) {
      return res.status(400).json({ error: 'This account does not have a password set. Please log in using OTP.' });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ error: 'Incorrect password. Please try again.' });
    }

    const token = generateToken(user);

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        lastname: user.lastname,
        email: user.email,
        phoneNumber: user.phoneNumber,
        email_verified: user.email_verified,
        address: user.address,
        addressLine1: user.addressLine1,
        addressLine2: user.addressLine2,
        city: user.city,
        district: user.district,
        state: user.state,
        country: user.country,
        pincode: user.pincode,
        primaryAddress: user.primaryAddress,
        addresses: user.addresses || [],
        wishlist: user.wishlist || [],
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Something went wrong during login' });
  }
};

// Send OTP to phone number
exports.sendOtp = async (req, res) => {
  try {
    const { phoneNumber, name } = req.body;

    console.log(`\n📝 Send OTP Request:`);
    console.log(`   Name: ${name || '<none>'}`);
    console.log(`   Phone: ${phoneNumber}`);
    console.log(`   Phone Length: ${phoneNumber?.length}`);

    if (!phoneNumber) {
      return res.status(400).json({ error: 'Phone number is required' });
    }

    // Trim and validate phone number
    const cleanPhone = phoneNumber.toString().trim();
    
    if (!/^\d{10}$/.test(cleanPhone)) {
      console.error(`❌ Invalid phone format: "${cleanPhone}" (length: ${cleanPhone.length})`);
      return res.status(400).json({ 
        error: 'Invalid phone number format. Must be exactly 10 digits.',
        received: cleanPhone,
        length: cleanPhone.length
      });
    }

    console.log(`✅ Phone validation passed: ${cleanPhone}`);

    // Generate OTP
    const otp = generateOTP();
    const expiryTime = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    // Check if user exists
    let user = await User.findOne({ where: { phoneNumber: cleanPhone } });

    if (!user) {
      // Create new user with OTP (name optional)
      console.log(`👤 Creating new user with phone: ${cleanPhone}`);
      user = await User.create({
        phoneNumber: cleanPhone,
        name: name || null,
        email: `${cleanPhone}@temp.local`, // Temporary email for non-Google users
        otpCode: otp,
        otpExpiryTime: expiryTime,
        otpVerified: false,
        provider: 'otp',
      });
    } else {
      // Update existing user with new OTP
      console.log(`👤 Updating existing user with phone: ${cleanPhone}`);
      user.otpCode = otp;
      user.otpExpiryTime = expiryTime;
      user.otpVerified = false;
      await user.save();
    }

    console.log(`🔐 Generated OTP: ${otp} (expires in 5 minutes)`);

    // Send OTP via SMS
    await sendOTP(cleanPhone, otp);

    res.status(200).json({
      message: 'OTP sent successfully',
      userId: user.id,
      phoneNumber: cleanPhone,
    });
  } catch (error) {
    console.error('❌ Send OTP error:', error.message);
    res.status(500).json({ error: error.message || 'Failed to send OTP' });
  }
};

// Verify OTP
exports.verifyOtp = async (req, res) => {
  try {
    const { userId, phoneNumber, otp } = req.body;

    if (!otp) {
      return res.status(400).json({ error: 'OTP is required' });
    }

    let user;
    if (userId) {
      user = await User.findOne({ where: { id: userId } });
    } else if (phoneNumber) {
      const cleanPhone = phoneNumber.toString().trim();
      user = await User.findOne({ where: { phoneNumber: cleanPhone } });
    }

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if OTP has expired
    if (user.otpExpiryTime && new Date() > new Date(user.otpExpiryTime)) {
      return res.status(400).json({ error: 'OTP has expired' });
    }

    // Check if OTP is correct
    if (user.otpCode !== otp.toString().trim()) {
      return res.status(400).json({ error: 'Invalid OTP' });
    }

    // Mark OTP as verified in database table
    user.otpVerified = true;
    user.otpCode = null; // Clear OTP
    user.otpExpiryTime = null;

    // If email was temporary, generate a proper one
    if (user.email && user.email.includes('@temp.local')) {
      user.email = `${user.phoneNumber}@getyourprojectdone.local`;
    }

    await user.save();

    // Generate JWT token
    const token = generateToken(user);

    res.status(200).json({
      success: true,
      message: 'OTP verified successfully',
      token,
      user: {
        id: user.id,
        name: user.name,
        lastname: user.lastname,
        phoneNumber: user.phoneNumber,
        email: user.email,
        address: user.address,
        city: user.city,
        pincode: user.pincode,
        state: user.state,
        country: user.country,
        primaryAddress: user.primaryAddress,
        addresses: user.addresses || [],
        wishlist: user.wishlist || [],
        otpVerified: user.otpVerified,
      },
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({ error: 'Failed to verify OTP' });
  }
};

// Update password
exports.updatePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user?.userId || req.body.userId;

    // Validate input
    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    if (!newPassword) {
      return res.status(400).json({ error: 'New password is required' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters long' });
    }

    // Find user
    const user = await User.findOne({ where: { id: userId } });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // If user already has a password, verify the current password
    if (user.password && user.password.trim() !== '') {
      if (!currentPassword) {
        return res.status(400).json({ error: 'Current password is required' });
      }

      const passwordMatch = await bcrypt.compare(currentPassword, user.password);
      if (!passwordMatch) {
        return res.status(401).json({ error: 'Current password is incorrect' });
      }
    }
    // If user doesn't have a password, it's a new user setting password for the first time

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password
    user.password = hashedPassword;
    await user.save();

    res.status(200).json({
      message: 'Password updated successfully',
      user: {
        id: user.id,
        name: user.name,
        phoneNumber: user.phoneNumber,
        email: user.email,
      },
    });
  } catch (error) {
    console.error('Update password error:', error);
    res.status(500).json({ error: 'Failed to update password' });
  }
};

// Send OTP for updating password (Security tab) or resetting forgotten password
exports.sendPasswordOtp = async (req, res) => {
  try {
    const { phoneNumber, email } = req.body;
    let userId = req.user?.id || req.user?.userId;
    let user = null;

    if (userId) {
      user = await User.findByPk(userId);
    } else if (phoneNumber) {
      const rawPhone = phoneNumber.toString().replace(/\D/g, "");
      const last10 = rawPhone.slice(-10);
      user = await User.findOne({
        where: {
          [Op.or]: [
            { phoneNumber: rawPhone },
            { phoneNumber: last10 },
            { phoneNumber: `+91${last10}` },
            { phoneNumber: `91${last10}` },
          ]
        }
      });
    } else if (email) {
      user = await User.findOne({ where: { email: email.toString().trim().toLowerCase() } });
    }

    if (!user) {
      return res.status(404).json({ error: "No registered account found with these details." });
    }

    // Determine target phone to receive OTP
    const cleanPhone = user.phoneNumber ? user.phoneNumber.replace(/\D/g, "").slice(-10) : null;
    if (!cleanPhone || cleanPhone.length !== 10) {
      return res.status(400).json({ error: "No valid 10-digit mobile number associated with this account to receive OTP." });
    }

    // Generate 6-digit OTP
    const otp = generateOTP();
    const expiryTime = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    user.otpCode = otp;
    user.otpExpiryTime = expiryTime;
    user.otpVerified = false;
    await user.save();

    console.log(`🔐 Password Verification OTP for user ${user.id} (+91${cleanPhone}): ${otp}`);

    // Send OTP via SMS
    try {
      await sendOTP(cleanPhone, otp);
    } catch (smsErr) {
      console.warn("SMS gateway notice for password OTP:", smsErr.message);
    }

    const maskedPhone = `+91 ******${cleanPhone.slice(-4)}`;

    res.status(200).json({
      success: true,
      message: `OTP sent successfully to ${maskedPhone}`,
      phoneNumber: cleanPhone,
      maskedPhone,
      hasPassword: Boolean(user.password && user.password.trim() !== ""),
    });
  } catch (error) {
    console.error("Send password OTP error:", error);
    res.status(500).json({ error: error.message || "Failed to send password verification OTP" });
  }
};

// Verify OTP & Update / Reset Password
exports.verifyAndUpdatePassword = async (req, res) => {
  try {
    const { phoneNumber, email, otp, newPassword } = req.body;
    let userId = req.user?.id || req.user?.userId;
    let user = null;

    if (userId) {
      user = await User.findByPk(userId);
    } else if (phoneNumber) {
      const rawPhone = phoneNumber.toString().replace(/\D/g, "");
      const last10 = rawPhone.slice(-10);
      user = await User.findOne({
        where: {
          [Op.or]: [
            { phoneNumber: rawPhone },
            { phoneNumber: last10 },
            { phoneNumber: `+91${last10}` },
            { phoneNumber: `91${last10}` },
          ]
        }
      });
    } else if (email) {
      user = await User.findOne({ where: { email: email.toString().trim().toLowerCase() } });
    }

    if (!user) {
      return res.status(404).json({ error: "Account not found." });
    }

    if (!otp) {
      return res.status(400).json({ error: "OTP code is required." });
    }

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: "New password must be at least 6 characters long." });
    }

    // Check expiry
    if (user.otpExpiryTime && new Date() > new Date(user.otpExpiryTime)) {
      return res.status(400).json({ error: "OTP has expired. Please request a new one." });
    }

    // Verify OTP
    if (!user.otpCode || user.otpCode !== otp.toString().trim()) {
      return res.status(400).json({ error: "Invalid OTP code. Please check and try again." });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    user.password = hashedPassword;
    user.otpCode = null;
    user.otpExpiryTime = null;
    user.otpVerified = true;
    await user.save();

    // Generate fresh JWT token
    const token = generateToken(user);

    res.status(200).json({
      success: true,
      message: "Password updated successfully! You can now log in with your new password.",
      user: {
        id: user.id,
        name: user.name,
        lastname: user.lastname,
        email: user.email,
        phoneNumber: user.phoneNumber,
        hasPassword: true,
      },
      token,
    });
  } catch (error) {
    console.error("Verify & update password error:", error);
    res.status(500).json({ error: error.message || "Failed to update password." });
  }
};

