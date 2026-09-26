const sequelize = require('./config/db');

async function syncTable() {
  try {
    await sequelize.authenticate();
    console.log('✅ Database connected');
    
    const queryInterface = sequelize.getQueryInterface();
    const tableInfo = await queryInterface.describeTable('users');

    const columnsToAdd = {
      email_verified: { type: 'BOOLEAN DEFAULT FALSE' },
      emailVerificationCode: { type: 'VARCHAR(6)' },
      emailVerificationExpires: { type: 'TIMESTAMP WITH TIME ZONE' },
      addressLine1: { type: 'VARCHAR(255)' },
      addressLine2: { type: 'VARCHAR(255)' },
      district: { type: 'VARCHAR(100)' },
      primaryAddress: { type: 'TEXT' },
      addresses: { type: 'JSON DEFAULT \'[]\'' },
      wishlist: { type: 'JSON DEFAULT \'[]\'' },
      otpCode: { type: 'VARCHAR(6)' },
      otpExpiryTime: { type: 'TIMESTAMP WITH TIME ZONE' },
      otpVerified: { type: 'BOOLEAN DEFAULT FALSE' },
    };

    for (const [col, def] of Object.entries(columnsToAdd)) {
      if (!tableInfo[col]) {
        console.log(`➕ Adding column "${col}" to users table...`);
        await sequelize.query(`ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "${col}" ${def.type};`);
      } else {
        console.log(`✓ Column "${col}" already exists`);
      }
    }

    console.log('✅ All registration, address, and verification fields synced in users table!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Sync error:', err);
    process.exit(1);
  }
}

syncTable();
