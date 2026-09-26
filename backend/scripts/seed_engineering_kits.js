const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const { sequelize, EngineeringSubcategory, EngineeringKit, Category, Subcategory, Project } = require('../models');

async function seedData() {
  try {
    console.log('🔄 Authenticating database connection...');
    await sequelize.authenticate();
    console.log('✅ Database connected.');

    // 1. Seed Categories (both singular & plural slugs)
    console.log('🌱 Seeding Categories...');
    const [catEngSingular] = await Category.findOrCreate({
      where: { slug: 'engineering-kit' },
      defaults: { name: 'Engineering Kit', slug: 'engineering-kit' }
    });

    const [catEngPlural] = await Category.findOrCreate({
      where: { slug: 'engineering-kits' },
      defaults: { name: 'Engineering Kits', slug: 'engineering-kits' }
    });

    const [catDiy] = await Category.findOrCreate({
      where: { slug: 'diy-project-kit' },
      defaults: { name: 'DIY Project Kit', slug: 'diy-project-kit' }
    });

    await Category.findOrCreate({
      where: { slug: 'diy-kits' },
      defaults: { name: 'DIY Kits', slug: 'diy-kits' }
    });

    // 2. Seed Engineering Subcategories
    console.log('🌱 Seeding Engineering Subcategories...');
    const [subRobotics] = await EngineeringSubcategory.findOrCreate({
      where: { slug: 'eng-sub-robotics' },
      defaults: { name: 'Robotics & Mechatronics', slug: 'eng-sub-robotics' }
    });

    const [subMicro] = await EngineeringSubcategory.findOrCreate({
      where: { slug: 'eng-sub-microcontrollers' },
      defaults: { name: 'Microcontrollers & Embedded', slug: 'eng-sub-microcontrollers' }
    });

    const [subWireless] = await EngineeringSubcategory.findOrCreate({
      where: { slug: 'eng-sub-wireless' },
      defaults: { name: 'Wireless & Communication', slug: 'eng-sub-wireless' }
    });

    // 3. Seed Subcategories under Categories
    const [subCatElec] = await Subcategory.findOrCreate({
      where: { slug: 'eng-electronics' },
      defaults: { name: 'Electronics', slug: 'eng-electronics', categoryId: catEngSingular.id }
    });

    // 4. Seed Engineering Kits
    console.log('🌱 Seeding Engineering Kits...');
    const engineeringKitsData = [
      {
        title: 'Industrial PLC & SCADA Trainer Kit',
        slug: 'industrial-plc-scada-trainer-kit',
        description: 'Complete modular industrial trainer kit with programmable logic controller simulation, Modbus RTU communication, and HMI dashboard panel for factory automation training.',
        price: 8999.00,
        image: 'https://images.unsplash.com/photo-1581092335397-9583fe92d232?w=500',
        components: ['STM32 Microcontroller', 'Modbus RS485 Transceiver', 'Industrial Relays', '7 inch TFT Touchscreen'],
        technologies: ['STM32', 'Modbus', 'C++', 'HMI'],
        block_diagram: 'https://placehold.co/600x400?text=SCADA+Diagram',
        abstract_file: 'dummy-abstract.pdf',
        details: 'Includes RS485 communication protocols, Ladder logic simulation software, and industrial enclosure assembly.',
        review: 'High grade industrial quality components.',
        difficulty: 'Advanced',
        engineeringSubcategoryId: subMicro.id
      },
      {
        title: 'LoRaWAN Environmental Telemetry Monitoring Kit',
        slug: 'lorawan-environmental-telemetry-monitoring-kit',
        description: 'Long-range (up to 10km) wireless sensor node and gateway kit utilizing SX1276 LoRa transceiver for smart agriculture and remote telemetry.',
        price: 6499.00,
        image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=500',
        components: ['SX1276 LoRa Module', 'ESP32 Gateway', 'Soil Moisture Sensor', 'Solar Panel & LiFePO4 Charger'],
        technologies: ['LoRa', 'ESP32', 'Sensors', 'C++'],
        block_diagram: 'https://placehold.co/600x400?text=LoRa+Diagram',
        abstract_file: 'dummy-abstract.pdf',
        details: 'Complete end-to-end telemetry setup with ThingsNetwork and Chirpstack cloud integration instructions.',
        review: 'Achieved over 6km line-of-sight range in open field tests!',
        difficulty: 'Intermediate',
        engineeringSubcategoryId: subWireless.id
      },
      {
        title: 'Autonomous 6-DOF Robotic Arm Trainer Kit',
        slug: 'autonomous-6-dof-robotic-arm-trainer-kit',
        description: 'Advanced 6 Axis metal robotic arm kit with high torque MG996R digital servos, inverse kinematics solver firmware, and Bluetooth joystick controller.',
        price: 11999.00,
        image: 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=500',
        components: ['6x MG996R Servo Motors', 'Aluminum Alloy Frame', 'Arduino Mega 2560', 'HC-05 Bluetooth Module'],
        technologies: ['Arduino', 'Robotics', 'C++', 'Bluetooth'],
        block_diagram: 'https://placehold.co/600x400?text=Robotic+Arm+Diagram',
        abstract_file: 'dummy-abstract.pdf',
        details: 'Full inverse kinematics C++ library provided with GUI control software for Windows and Android.',
        review: 'Heavy duty aluminum body and very stable movement.',
        difficulty: 'Advanced',
        engineeringSubcategoryId: subRobotics.id
      }
    ];

    for (const kit of engineeringKitsData) {
      await EngineeringKit.findOrCreate({
        where: { slug: kit.slug },
        defaults: kit
      });
    }

    console.log('🎉 Seeding successfully completed!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error during seeding:', err);
    process.exit(1);
  }
}

seedData();
