module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define(
    "User",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      googleId: {
        type: DataTypes.STRING,
        unique: true,
        allowNull: true,
      },
      email: {
        type: DataTypes.STRING,
        unique: true,
        allowNull: false,
        validate: {
          isEmail: true,
        },
      },
      email_verified: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      emailVerificationCode: {
        type: DataTypes.STRING(6),
        allowNull: true,
      },
      emailVerificationExpires: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      password: {
        type: DataTypes.STRING,
        allowNull: true, // allow for Google auth users
        validate: {
          len: [6, 100],
        },
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      lastname: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "",
      },
      phoneNumber: {
        type: DataTypes.STRING(20),
        allowNull: true,
        unique: false,
        validate: {
          is: /^\+?[\d\s\-\(\)]{10,}$/,
        },
      },

      // Mandatory Address Components
      addressLine1: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      addressLine2: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      city: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      district: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      state: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      country: {
        type: DataTypes.STRING(100),
        allowNull: true,
        defaultValue: "India",
      },
      pincode: {
        type: DataTypes.STRING(20),
        allowNull: true,
      },
      address: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      primaryAddress: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      addresses: {
        type: DataTypes.JSON,
        allowNull: true,
        defaultValue: [],
      },

      // Profile avatar and provider
      avatar: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      provider: {
        type: DataTypes.ENUM("google", "local", "otp"),
        defaultValue: "local",
      },

      // Optional profile fields
      dob: {
        type: DataTypes.DATEONLY,
        allowNull: true,
      },
      gender: {
        type: DataTypes.ENUM("male", "female", "other"),
        allowNull: true,
      },

      // Phone OTP verification fields
      otpCode: {
        type: DataTypes.STRING(6),
        allowNull: true,
      },
      otpExpiryTime: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      otpVerified: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },

      // Wishlist
      wishlist: {
        type: DataTypes.JSON,
        allowNull: true,
        defaultValue: [],
      },
    },
    {
      tableName: "users",
      timestamps: true,
    }
  );

  return User;
};
