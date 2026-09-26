const { sequelize, DiyShort, Tutorial, Testimonial, CustomService } = require("../models");

async function seedHomeSections() {
  try {
    await sequelize.sync();
    console.log("🌱 Syncing database tables for Home Sections...");

    // 1. Seed DIY Shorts
    const diyShortsData = [
      { youtubeId: "uJ1T64w6-n0", title: "DIY Automatic Plant Waterer in 60s", views: "45k views", likes: "2.4k likes", isActive: true },
      { youtubeId: "3lBEEkL4Msc", title: "Building a Micro Drone at Home!", views: "120k views", likes: "8.5k likes", isActive: true },
      { youtubeId: "S3T_uH0vK8o", title: "ESP32 WiFi Scanner Project Guide", views: "85k views", likes: "5.1k likes", isActive: true },
      { youtubeId: "pCspgBIPw2M", title: "Arduino Gesture Control Robotic Arm", views: "65k views", likes: "3.8k likes", isActive: true },
    ];

    for (const short of diyShortsData) {
      await DiyShort.findOrCreate({
        where: { youtubeId: short.youtubeId },
        defaults: short,
      });
    }
    console.log("✅ DIY Shorts seeded");

    // 2. Seed Tutorials
    const tutorialsData = [
      { youtubeId: "d8_xXNcGYgo", title: "Getting Started with Arduino Uno: Complete Guide for Beginners", views: "15k views", duration: "12:45", category: "Microcontrollers", isActive: true },
      { youtubeId: "3P_WjK16C9Y", title: "ESP32 Web Server Tutorial: Control LEDs from Anywhere", views: "8.5k views", duration: "18:20", category: "IoT", isActive: true },
      { youtubeId: "7-z4XF3MhM4", title: "How to Design a Custom PCB Layout in EasyEDA", views: "22k views", duration: "25:10", category: "Hardware Design", isActive: true },
      { youtubeId: "9U6GDonDYPA", title: "Introduction to ROS (Robot Operating System) with Python", views: "11k views", duration: "30:15", category: "Robotics", isActive: true },
    ];

    for (const tut of tutorialsData) {
      await Tutorial.findOrCreate({
        where: { youtubeId: tut.youtubeId },
        defaults: tut,
      });
    }
    console.log("✅ Learn & Build Tutorials seeded");

    // 3. Seed Student Testimonials
    const testimonialsData = [
      {
        author: "Rahul Deshmukh",
        college: "Pune University",
        rating: 5,
        date: "2026.07.12",
        text: "I was worried if the kit sent would match my college project synopsis, but it was exactly the same! The ESP32 code compiled on the first try and the circuit diagrams were crystal clear.",
        isActive: true,
      },
      {
        author: "Priya Sen",
        college: "VIT Vellore",
        rating: 5,
        date: "2026.06.28",
        text: "Perfect for final year submissions! The project kit matched the hardware shown in the demo video 100%. Highly recommend their custom design service.",
        isActive: true,
      },
      {
        author: "Arjun Nair",
        college: "NIT Trichy",
        rating: 5,
        date: "2026.05.15",
        text: "I customized the ESP32 code they provided for my IoT project. It's the same robust quality as promised. Customer support helped me configure the sensors over WhatsApp.",
        isActive: true,
      },
    ];

    for (const test of testimonialsData) {
      await Testimonial.findOrCreate({
        where: { author: test.author, college: test.college },
        defaults: test,
      });
    }
    console.log("✅ Student Testimonials seeded");

    // 4. Seed Custom Services
    const servicesData = [
      { name: "Online FDM 3D Printing", desc: "Industrial grade PLA/ABS prototyping", icon: "🖨️", isActive: true },
      { name: "Non-Metal Laser Cutting", desc: "Precision cuts on Acrylic & MDF", icon: "📐", isActive: true },
      { name: "PCB Prototyping Service", desc: "Double-sided high speed circuit manufacturing", icon: "📟", isActive: true },
      { name: "Custom Battery Pack Assembly", desc: "Lithium-Ion arrays with smart BMS boards", icon: "🔋", isActive: true },
    ];

    for (const service of servicesData) {
      await CustomService.findOrCreate({
        where: { name: service.name },
        defaults: service,
      });
    }
    console.log("✅ Custom Engineering Services seeded");

    console.log("🎉 All Home Section data successfully seeded!");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error seeding home sections:", error);
    process.exit(1);
  }
}

seedHomeSections();
