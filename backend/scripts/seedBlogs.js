const { sequelize, Blog, Author } = require("../models");
const slugify = require("slugify");

const seed = async () => {
  try {
    await sequelize.authenticate();
    console.log("Database connected for seeding...");

    // 1. Ensure we have at least one author
    let author = await Author.findOne();
    if (!author) {
      author = await Author.create({
        name: "Dr. Rajesh Kumar",
        designation: "Principal Embedded Systems Architect",
        bio: "Specializes in IoT, robotics, and hardware prototyping.",
        image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150"
      });
      console.log("Created default author:", author.name);
    }

    // 2. Clear existing public blogs to start fresh (optional, but good for demo)
    // We won't destroy everything unless necessary, but we'll add 5 fresh posts.

    const blogData = [
      {
        title: "Introduction to ESP32 Mesh Networking",
        category: "IoT & Wireless",
        excerpt: "Learn how to build a self-healing mesh network using ESP32 microcontrollers for smart home automation.",
        readTime: "8 min read",
        tags: ["ESP32", "Mesh", "IoT", "Networking"],
        isFeatured: true
      },
      {
        title: "Designing Custom PCBs with KiCAD: A Beginner's Guide",
        category: "Electronics Projects",
        excerpt: "Step-by-step tutorial on schema design, routing tracks, and exporting Gerber files for fabrication.",
        readTime: "12 min read",
        tags: ["KiCAD", "PCB", "Hardware", "DIY"],
        isFeatured: false
      },
      {
        title: "How to Build a Gesture-Controlled Robot Arm",
        category: "Robotics & Automation",
        excerpt: "Combine Arduino, MPU6050 Accelerometer, and servo motors to build a robot arm that mirrors your hand gestures.",
        readTime: "10 min read",
        tags: ["Arduino", "Robotics", "Servo", "Sensors"],
        isFeatured: false
      },
      {
        title: "Understanding Li-Ion Battery Management Systems (BMS)",
        category: "Electrical Projects",
        excerpt: "An engineering deep-dive into cell balancing, thermal safety protocols, and BMS selections for battery packs.",
        readTime: "7 min read",
        tags: ["Battery", "BMS", "Power", "Safety"],
        isFeatured: false
      },
      {
        title: "Deploying Edge AI Models on Raspberry Pi",
        category: "Computer Science",
        excerpt: "Optimize TensorFlow Lite models and run high-efficiency object detection at the edge using Python.",
        readTime: "15 min read",
        tags: ["AI", "Raspberry Pi", "TensorFlow", "Edge"],
        isFeatured: false
      }
    ];

    console.log("Seeding blogs...");
    for (const data of blogData) {
      const slug = slugify(data.title, { lower: true, strict: true });

      // Prevent duplicates by checking slug
      const exists = await Blog.findOne({ where: { slug } });
      if (exists) {
        console.log(`Blog "${data.title}" already exists. Skipping.`);
        continue;
      }

      await Blog.create({
        title: data.title,
        slug: slug,
        category: data.category,
        excerpt: data.excerpt,
        content: [
          { type: "heading", level: 2, text: `Overview of ${data.title}` },
          { type: "paragraph", text: "This is a detailed guide on project fabrication. You will find schematic diagrams, assembly steps, code snippets, and calibration details." }
        ],
        featuredImage: `https://images.unsplash.com/photo-1517059224940-d4af9eec41b7?auto=format&fit=crop&q=80&w=500`,
        authorId: author.id,
        publishedAt: new Date(),
        readTime: data.readTime,
        tags: data.tags,
        status: "published",
        isFeatured: data.isFeatured
      });
      console.log(`Created: ${data.title}`);
    }

    console.log("✅ Seeding completed successfully!");
    process.exit(0);
  } catch (error) {
    console.error("❌ Seeding failed:", error);
    process.exit(1);
  }
};

seed();
