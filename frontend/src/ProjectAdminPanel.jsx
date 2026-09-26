import React, { useState, useEffect } from "react";
import api from "./api";
import { useNavigate } from "react-router-dom";
import * as blogService from "./services/blogService";
import { 
  Check, X, Trash2, Edit2, Plus, ArrowUp, ArrowDown, ExternalLink,
  Tag, ShoppingBag, Layers, RefreshCw, Search, Eye, Filter, DollarSign,
  Cpu, Truck, ShieldCheck, Heart, FileText, Settings, Sparkles
} from "lucide-react";

const ProjectAdminPanel = () => {
  // -------------------- Navigation Tabs --------------------
  const [activeTab, setActiveTab] = useState("projects"); // "projects", "orders", "discounts", "home-sections", "blogs"

  // -------------------- Existing Shop States --------------------
  const [categoryName, setCategoryName] = useState("");
  const [subcategoryName, setSubcategoryName] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const [projectData, setProjectData] = useState({
    title: "",
    description: "",
    price: "",
    categoryId: "",
    subcategoryId: "",
    components: [],
    technologies: [],
    difficulty: "",
    details: "",
  });

  const [imageFile, setImageFile] = useState(null);
  const [blockDiagramFile, setBlockDiagramFile] = useState(null);
  const [abstractFile, setAbstractFile] = useState(null);
  const [isAddingProject, setIsAddingProject] = useState(false);

  const navigate = useNavigate();

  // -------------------- NEW: Projects List & Price Management States --------------------
  const [projectsList, setProjectsList] = useState([]);
  const [projectSearchQuery, setProjectSearchQuery] = useState("");
  const [editingProject, setEditingProject] = useState(null);
  const [editPriceValue, setEditPriceValue] = useState("");
  const [isUpdatingProject, setIsUpdatingProject] = useState(false);

  // -------------------- NEW: Orders & Checkouts States --------------------
  const [ordersList, setOrdersList] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [orderSearchQuery, setOrderSearchQuery] = useState("");
  const [updatingOrderId, setUpdatingOrderId] = useState(null);

  // -------------------- NEW: Discounts Management States --------------------
  const [globalDiscountData, setGlobalDiscountData] = useState({
    label: "20% OFF",
    discountValue: 20,
    backgroundColor: "#ef4444",
    textColor: "#ffffff",
    isActive: true,
  });
  const [savingDiscount, setSavingDiscount] = useState(false);

  // -------------------- NEW: Home Content Sections States --------------------
  const [diyShorts, setDiyShorts] = useState([]);
  const [tutorials, setTutorials] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [customServices, setCustomServices] = useState([]);

  // Form states for adding home section items
  const [newShort, setNewShort] = useState({ youtubeId: "", title: "", views: "45k views", likes: "2.4k likes" });
  const [newTutorial, setNewTutorial] = useState({ youtubeId: "", title: "", category: "IoT", duration: "15:00", views: "10k views" });
  const [newTestimonial, setNewTestimonial] = useState({ author: "", college: "", rating: 5, date: "2026.09.24", text: "" });
  const [newService, setNewService] = useState({ name: "", desc: "", icon: "🖨️" });

  // -------------------- Existing Blog States --------------------
  const [blogs, setBlogs] = useState([]);
  const [authors, setAuthors] = useState([]);
  const [comments, setComments] = useState([]);

  // Blog Editor & Form States
  const [showBlogForm, setShowBlogForm] = useState(false);
  const [editingBlogId, setEditingBlogId] = useState(null);
  const [blogFormData, setBlogFormData] = useState({
    title: "",
    category: "IoT & Wireless",
    excerpt: "",
    featuredImage: "",
    authorId: "",
    readTime: "5 min read",
    tags: "",
    status: "draft",
    isFeatured: false,
    tableOfContents: [],
    keyTakeaways: [],
    content: [],
  });

  // Dynamic Section Add States
  const [currentBlockType, setCurrentBlockType] = useState("paragraph");
  const [blockHeadingText, setBlockHeadingText] = useState("");
  const [blockHeadingLevel, setBlockHeadingLevel] = useState(2);
  const [blockParagraphText, setBlockParagraphText] = useState("");
  const [blockImageUrl, setBlockImageUrl] = useState("");
  const [blockImageAlt, setBlockImageAlt] = useState("");
  const [blockCode, setBlockCode] = useState("");
  const [blockCodeLanguage, setBlockCodeLanguage] = useState("cpp");
  const [blockCalloutVariant, setBlockCalloutVariant] = useState("tip");
  const [blockCalloutTitle, setBlockCalloutTitle] = useState("");
  const [blockCalloutText, setBlockCalloutText] = useState("");
  const [blockTableHeaders, setBlockTableHeaders] = useState("");
  const [blockTableRows, setBlockTableRows] = useState("");
  const [blockQuoteText, setBlockQuoteText] = useState("");
  const [blockListItems, setBlockListItems] = useState("");

  // TOC and Takeaway Add States
  const [tocText, setTocText] = useState("");
  const [tocId, setTocId] = useState("");
  const [takeawayText, setTakeawayText] = useState("");

  // Author Management states
  const [showAuthorForm, setShowAuthorForm] = useState(false);
  const [editingAuthorId, setEditingAuthorId] = useState(null);
  const [authorFormData, setAuthorFormData] = useState({
    name: "",
    designation: "",
    bio: "",
    image: "",
    linkedin: "",
    twitter: "",
  });

  // -------------------- Existing Authentication --------------------
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await api.get("/api/admin/checkAdmin");
        if (res.status === 200 && res.data.admin?.role === "admin") {
          setIsAuthenticated(true);
          setShowLoginPrompt(false);
        } else {
          setIsAuthenticated(false);
          setShowLoginPrompt(true);
        }
      } catch (err) {
        console.error("User not authenticated:", err);
        setIsAuthenticated(false);
        setShowLoginPrompt(true);
      } finally {
        setIsLoading(false);
      }
    };
    checkAuth();
  }, []);

  // -------------------- Fetch Shop Categories --------------------
  useEffect(() => {
    if (!isAuthenticated) return;

    const fetchCategories = async () => {
      try {
        const catRes = await api.get("/api/categories/getallcategory");
        setCategories(catRes.data);
      } catch (error) {
        console.error("Failed to load categories", error);
      }
    };

    fetchCategories();
  }, [isAuthenticated]);

  // -------------------- Fetch Shop Subcategories --------------------
  useEffect(() => {
    if (!isAuthenticated || !projectData.categoryId) {
      setSubcategories([]);
      return;
    }

    const fetchSubcategories = async () => {
      try {
        const res = await api.get(
          `/api/subcategories/by-category/${projectData.categoryId}`
        );
        setSubcategories(res.data);
      } catch (error) {
        console.error("Failed to load subcategories:", error);
      }
    };

    fetchSubcategories();
  }, [projectData.categoryId, isAuthenticated]);

  // -------------------- Fetch Projects List --------------------
  const fetchProjectsList = async () => {
    try {
      const res = await api.get("/api/projects");
      const projects = Array.isArray(res.data) ? res.data : (res.data.data || res.data.projects || []);
      setProjectsList(projects);
    } catch (err) {
      console.error("Failed to fetch projects list:", err);
    }
  };

  useEffect(() => {
    if (!isAuthenticated || activeTab !== "projects") return;
    fetchProjectsList();
  }, [activeTab, isAuthenticated]);

  // -------------------- Fetch Orders & Checkouts --------------------
  const fetchOrdersList = async () => {
    setOrdersLoading(true);
    try {
      const res = await api.get("/api/orders");
      const orders = Array.isArray(res.data) ? res.data : (res.data.data || res.data.orders || []);
      setOrdersList(orders);
    } catch (err) {
      console.error("Failed to fetch orders:", err);
    } finally {
      setOrdersLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated || activeTab !== "orders") return;
    fetchOrdersList();
  }, [activeTab, isAuthenticated]);

  // -------------------- Fetch Global Discounts --------------------
  useEffect(() => {
    if (!isAuthenticated || activeTab !== "discounts") return;
    api.get("/api/discounts/global")
      .then((res) => {
        if (res.data.success && res.data.discount) {
          setGlobalDiscountData(res.data.discount);
        }
      })
      .catch((err) => console.error("Error fetching global discount:", err));
  }, [activeTab, isAuthenticated]);

  // -------------------- Fetch Home Content Sections --------------------
  useEffect(() => {
    if (!isAuthenticated || activeTab !== "home-sections") return;

    api.get("/api/home/diy-shorts").then((res) => setDiyShorts(res.data || [])).catch(console.error);
    api.get("/api/home/tutorials").then((res) => setTutorials(res.data || [])).catch(console.error);
    api.get("/api/home/testimonials").then((res) => setTestimonials(res.data || [])).catch(console.error);
    api.get("/api/home/services").then((res) => setCustomServices(res.data || [])).catch(console.error);
  }, [activeTab, isAuthenticated]);

  // -------------------- Fetch Blog lists --------------------
  useEffect(() => {
    if (!isAuthenticated || activeTab !== "blogs") return;

    fetchBlogDashboardData();
  }, [activeTab, isAuthenticated]);

  const fetchBlogDashboardData = async () => {
    try {
      const bRes = await blogService.adminGetBlogs();
      if (bRes.success) setBlogs(bRes.blogs || []);

      const aRes = await blogService.adminGetAuthors();
      if (aRes.success) setAuthors(aRes.authors || []);

      const cRes = await blogService.adminGetComments();
      if (cRes.success) setComments(cRes.comments || []);
    } catch (err) {
      console.error("Failed to load blog dashboard data:", err);
    }
  };

  // -------------------- Logout --------------------
  const handleLogout = async () => {
    try {
      const res = await api.post("/api/admin/logout", {}, { withCredentials: true });
      if (res.status === 200) {
        localStorage.removeItem("adminToken");
        alert("Logged out successfully");
        navigate("/adlogin");
      } else {
        alert("Logout failed");
      }
    } catch (err) {
      console.error("Logout error:", err);
      alert("An error occurred during logout");
    }
  };

  // -------------------- Add Category --------------------
  const handleAddCategory = async () => {
    if (!categoryName.trim()) {
      alert("Please enter category name");
      return;
    }
    try {
      const res = await api.post("/api/categories/create-category", {
        name: categoryName,
      });
      setCategories((prev) => [...prev, res.data]);
      setCategoryName("");
      alert("Category added successfully!");
    } catch (error) {
      console.error("Error adding category:", error);
      alert("Error adding category: " + (error.response?.data?.error || error.message));
    }
  };

  // -------------------- Add Subcategory --------------------
  const handleAddSubcategory = async () => {
    if (!subcategoryName.trim() || !selectedCategoryId) {
      alert("Please enter subcategory name and select a category");
      return;
    }
    try {
      const res = await api.post("/api/categories/create-subcategory", {
        name: subcategoryName,
        categoryId: selectedCategoryId,
      });
      setSubcategories((prev) => [...prev, res.data]);
      setSubcategoryName("");
      setSelectedCategoryId("");
      alert("Subcategory added successfully!");
    } catch (error) {
      console.error("Error adding subcategory:", error);
      alert("Error adding subcategory: " + (error.response?.data?.error || error.message));
    }
  };

  // -------------------- Upload Handler --------------------
  const uploadToHostinger = async (file) => {
    const data = new FormData();
    data.append("file", file);

    try {
      const res = await fetch("https://myuploads.getyourprojectdone.in/upload.php", {
        method: "POST",
        body: data,
      });
      const result = await res.json();
      if (result.url) return result.url;
      throw new Error("Upload failed");
    } catch (err) {
      console.error("Hostinger upload failed:", err);
      return null;
    }
  };

  // -------------------- Add Project --------------------
  const handleAddProject = async () => {
    setIsAddingProject(true);
    try {
      let imageUrl = imageFile ? await uploadToHostinger(imageFile) : null;
      let blockDiagramUrl = blockDiagramFile ? await uploadToHostinger(blockDiagramFile) : null;
      let abstractUrl = abstractFile ? await uploadToHostinger(abstractFile) : null;

      const payload = {
        ...projectData,
        components: JSON.stringify(projectData.components),
        technologies: JSON.stringify(projectData.technologies),
        image: imageUrl,
        block_diagram: blockDiagramUrl,
        abstract_file: abstractUrl,
      };

      await api.post("/api/projects/create-project", payload);
      alert("Project added successfully!");

      setProjectData({
        title: "",
        description: "",
        price: "",
        categoryId: "",
        subcategoryId: "",
        components: [],
        technologies: [],
        difficulty: "",
        details: "",
      });
      setImageFile(null);
      setBlockDiagramFile(null);
      setAbstractFile(null);
      fetchProjectsList();
    } catch (error) {
      console.error("Error adding project:", error);
      alert("Error adding project: " + (error.message || error));
    } finally {
      setIsAddingProject(false);
    }
  };

  // -------------------- Edit & Update Project Price / Details --------------------
  const handleEditProjectClick = (proj) => {
    setEditingProject(proj);
    setEditPriceValue(proj.price);
  };

  const handleUpdateProjectPrice = async (projId) => {
    if (!editPriceValue || isNaN(editPriceValue)) {
      alert("Please enter a valid price");
      return;
    }
    setIsUpdatingProject(true);
    try {
      await api.put(`/api/projects/${projId}`, {
        price: parseFloat(editPriceValue),
      });
      alert("Project price updated successfully!");
      setEditingProject(null);
      fetchProjectsList();
    } catch (err) {
      console.error("Error updating project price:", err);
      alert("Failed to update project price.");
    } finally {
      setIsUpdatingProject(false);
    }
  };

  const handleDeleteProject = async (projId) => {
    if (!window.confirm("Are you sure you want to delete this project?")) return;
    try {
      await api.delete(`/api/projects/${projId}`);
      alert("Project deleted successfully.");
      fetchProjectsList();
    } catch (err) {
      console.error("Error deleting project:", err);
      alert("Failed to delete project.");
    }
  };

  // -------------------- Order Status Update --------------------
  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    setUpdatingOrderId(orderId);
    try {
      await api.put(`/api/orders/${orderId}`, { status: newStatus });
      alert(`Order status updated to: ${newStatus}`);
      fetchOrdersList();
    } catch (err) {
      console.error("Error updating order status:", err);
      alert("Failed to update order status.");
    } finally {
      setUpdatingOrderId(null);
    }
  };

  // -------------------- Save Global Discount --------------------
  const handleSaveGlobalDiscount = async (e) => {
    e.preventDefault();
    setSavingDiscount(true);
    try {
      const res = await api.post("/api/discounts/admin/global", globalDiscountData);
      if (res.data.success) {
        alert("Global discount configuration updated!");
      }
    } catch (err) {
      console.error("Error saving discount:", err);
      alert("Failed to save discount.");
    } finally {
      setSavingDiscount(false);
    }
  };

  // -------------------- Home Content Shorts & Tutorials Handlers --------------------
  const handleAddDiyShort = async (e) => {
    e.preventDefault();
    if (!newShort.youtubeId || !newShort.title) {
      alert("Please fill Youtube ID and Title");
      return;
    }
    try {
      await api.post("/api/home/diy-shorts", newShort);
      alert("DIY Short added successfully!");
      setNewShort({ youtubeId: "", title: "", views: "45k views", likes: "2.4k likes" });
      const res = await api.get("/api/home/diy-shorts/admin");
      setDiyShorts(res.data || []);
    } catch (err) {
      console.error("Error adding DIY short:", err);
      alert("Failed to add DIY short.");
    }
  };

  const handleDeleteDiyShort = async (id) => {
    if (!window.confirm("Are you sure you want to delete this video short?")) return;
    try {
      await api.delete(`/api/home/diy-shorts/${id}`);
      setDiyShorts((prev) => prev.filter((s) => s.id !== id));
      alert("Video short deleted.");
    } catch (err) {
      console.error("Error deleting short:", err);
      alert("Failed to delete short.");
    }
  };

  const handleAddTutorial = async (e) => {
    e.preventDefault();
    if (!newTutorial.youtubeId || !newTutorial.title) {
      alert("Please fill Youtube ID and Title");
      return;
    }
    try {
      await api.post("/api/home/tutorials", newTutorial);
      alert("Tutorial added successfully!");
      setNewTutorial({ youtubeId: "", title: "", category: "IoT", duration: "15:00", views: "10k views" });
      const res = await api.get("/api/home/tutorials/admin");
      setTutorials(res.data || []);
    } catch (err) {
      console.error("Error adding tutorial:", err);
      alert("Failed to add tutorial.");
    }
  };

  const handleDeleteTutorial = async (id) => {
    if (!window.confirm("Are you sure you want to delete this tutorial?")) return;
    try {
      await api.delete(`/api/home/tutorials/${id}`);
      setTutorials((prev) => prev.filter((t) => t.id !== id));
      alert("Tutorial deleted.");
    } catch (err) {
      console.error("Error deleting tutorial:", err);
      alert("Failed to delete tutorial.");
    }
  };

  // -------------------- Blog Content Section Handlers --------------------
  const handleAddContentBlock = () => {
    let block = {};
    switch (currentBlockType) {
      case "heading":
        if (!blockHeadingText.trim()) return;
        block = { type: "heading", level: parseInt(blockHeadingLevel), text: blockHeadingText.trim() };
        setBlockHeadingText("");
        break;
      case "paragraph":
        if (!blockParagraphText.trim()) return;
        block = { type: "paragraph", text: blockParagraphText.trim() };
        setBlockParagraphText("");
        break;
      case "image":
        if (!blockImageUrl.trim()) return;
        block = { type: "image", url: blockImageUrl.trim(), alt: blockImageAlt.trim() };
        setBlockImageUrl("");
        setBlockImageAlt("");
        break;
      case "code":
        if (!blockCode.trim()) return;
        block = { type: "code", language: blockCodeLanguage, code: blockCode };
        setBlockCode("");
        break;
      case "callout":
        if (!blockCalloutText.trim()) return;
        block = {
          type: "callout",
          variant: blockCalloutVariant,
          title: blockCalloutTitle.trim() || (blockCalloutVariant === "tip" ? "Design Tip" : "Note"),
          text: blockCalloutText.trim(),
        };
        setBlockCalloutTitle("");
        setBlockCalloutText("");
        break;
      case "table":
        if (!blockTableHeaders.trim() || !blockTableRows.trim()) return;
        block = {
          type: "table",
          headers: blockTableHeaders.split(",").map((h) => h.trim()),
          rows: blockTableRows
            .split("\n")
            .map((row) => row.split(",").map((cell) => cell.trim()))
            .filter((row) => row.length > 0 && row[0] !== ""),
        };
        setBlockTableHeaders("");
        setBlockTableRows("");
        break;
      case "quote":
        if (!blockQuoteText.trim()) return;
        block = { type: "quote", text: blockQuoteText.trim() };
        setBlockQuoteText("");
        break;
      case "list":
      case "orderedlist":
        if (!blockListItems.trim()) return;
        block = {
          type: currentBlockType,
          items: blockListItems
            .split("\n")
            .map((item) => item.trim())
            .filter(Boolean),
        };
        setBlockListItems("");
        break;
      default:
        return;
    }

    setBlogFormData((prev) => ({
      ...prev,
      content: [...prev.content, block],
    }));
  };

  const handleRemoveContentBlock = (idx) => {
    setBlogFormData((prev) => ({
      ...prev,
      content: prev.content.filter((_, i) => i !== idx),
    }));
  };

  const handleMoveBlock = (idx, direction) => {
    const nextIdx = idx + direction;
    if (nextIdx < 0 || nextIdx >= blogFormData.content.length) return;

    setBlogFormData((prev) => {
      const list = [...prev.content];
      const temp = list[idx];
      list[idx] = list[nextIdx];
      list[nextIdx] = temp;
      return { ...prev, content: list };
    });
  };

  // TOC Handlers
  const handleAddToc = () => {
    if (!tocText.trim() || !tocId.trim()) return;
    setBlogFormData((prev) => ({
      ...prev,
      tableOfContents: [...prev.tableOfContents, { id: tocId.trim(), text: tocText.trim() }],
    }));
    setTocText("");
    setTocId("");
  };

  const handleRemoveToc = (idx) => {
    setBlogFormData((prev) => ({
      ...prev,
      tableOfContents: prev.tableOfContents.filter((_, i) => i !== idx),
    }));
  };

  // Takeaway Handlers
  const handleAddTakeaway = () => {
    if (!takeawayText.trim()) return;
    setBlogFormData((prev) => ({
      ...prev,
      keyTakeaways: [...prev.keyTakeaways, takeawayText.trim()],
    }));
    setTakeawayText("");
  };

  const handleRemoveTakeaway = (idx) => {
    setBlogFormData((prev) => ({
      ...prev,
      keyTakeaways: prev.keyTakeaways.filter((_, i) => i !== idx),
    }));
  };

  // Blog Form Submit CRUD
  const handleBlogSubmit = async (e) => {
    e.preventDefault();
    if (!blogFormData.title.trim() || !blogFormData.excerpt.trim()) {
      alert("Please fill out Title and Excerpt.");
      return;
    }

    try {
      const payload = {
        ...blogFormData,
        tags: blogFormData.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      };

      if (editingBlogId) {
        await blogService.adminUpdateBlog(editingBlogId, payload);
        alert("Blog post updated successfully!");
      } else {
        await blogService.adminCreateBlog(payload);
        alert("Blog post created successfully!");
      }

      setShowBlogForm(false);
      setEditingBlogId(null);
      resetBlogForm();
      fetchBlogDashboardData();
    } catch (err) {
      console.error("Error saving blog:", err);
      alert("Failed to save blog post: " + (err.response?.data?.message || err.message));
    }
  };

  const resetBlogForm = () => {
    setBlogFormData({
      title: "",
      category: "IoT & Wireless",
      excerpt: "",
      featuredImage: "",
      authorId: "",
      readTime: "5 min read",
      tags: "",
      status: "draft",
      isFeatured: false,
      tableOfContents: [],
      keyTakeaways: [],
      content: [],
    });
  };

  const handleEditBlogClick = (blog) => {
    setEditingBlogId(blog.id);
    setBlogFormData({
      title: blog.title,
      category: blog.category,
      excerpt: blog.excerpt,
      featuredImage: blog.featuredImage || "",
      authorId: blog.authorId || "",
      readTime: blog.readTime || "5 min read",
      tags: Array.isArray(blog.tags) ? blog.tags.join(", ") : "",
      status: blog.status,
      isFeatured: blog.isFeatured,
      tableOfContents: blog.tableOfContents || [],
      keyTakeaways: blog.keyTakeaways || [],
      content: blog.content || [],
    });
    setShowBlogForm(true);
  };

  const handleDeleteBlog = async (id) => {
    if (!window.confirm("Are you sure you want to delete this blog post?")) return;
    try {
      await blogService.adminDeleteBlog(id);
      alert("Blog deleted.");
      fetchBlogDashboardData();
    } catch (err) {
      console.error(err);
      alert("Failed to delete blog.");
    }
  };

  const handleStatusChange = async (id, action) => {
    try {
      if (action === "publish") {
        await blogService.adminPublishBlog(id);
      } else if (action === "archive") {
        await blogService.adminArchiveBlog(id);
      }
      fetchBlogDashboardData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleFeatured = async (id) => {
    try {
      await blogService.adminToggleFeaturedBlog(id);
      fetchBlogDashboardData();
    } catch (err) {
      console.error(err);
    }
  };

  // Author Form Submit CRUD
  const handleAuthorSubmit = async (e) => {
    e.preventDefault();
    if (!authorFormData.name.trim()) return;

    try {
      const payload = {
        name: authorFormData.name.trim(),
        designation: authorFormData.designation.trim(),
        bio: authorFormData.bio.trim(),
        image: authorFormData.image,
        socialLinks: {
          linkedin: authorFormData.linkedin.trim(),
          twitter: authorFormData.twitter.trim(),
        },
      };

      if (editingAuthorId) {
        await blogService.adminUpdateAuthor(editingAuthorId, payload);
        alert("Author profile updated!");
      } else {
        await blogService.adminCreateAuthor(payload);
        alert("Author profile created!");
      }

      setShowAuthorForm(false);
      setEditingAuthorId(null);
      setAuthorFormData({ name: "", designation: "", bio: "", image: "", linkedin: "", twitter: "" });
      fetchBlogDashboardData();
    } catch (err) {
      console.error(err);
      alert("Failed to save author.");
    }
  };

  const handleEditAuthorClick = (author) => {
    setEditingAuthorId(author.id);
    setAuthorFormData({
      name: author.name,
      designation: author.designation || "",
      bio: author.bio || "",
      image: author.image || "",
      linkedin: author.socialLinks?.linkedin || "",
      twitter: author.socialLinks?.twitter || "",
    });
    setShowAuthorForm(true);
  };

  const handleDeleteAuthor = async (id) => {
    if (!window.confirm("Are you sure you want to delete this author?")) return;
    try {
      await blogService.adminDeleteAuthor(id);
      fetchBlogDashboardData();
    } catch (err) {
      console.error(err);
      alert("Failed to delete author.");
    }
  };

  // Comment Moderation
  const handleCommentStatus = async (id, action) => {
    try {
      if (action === "approve") {
        await blogService.adminApproveComment(id);
      } else if (action === "reject") {
        await blogService.adminRejectComment(id);
      } else if (action === "delete") {
        if (!window.confirm("Delete this comment permanently?")) return;
        await blogService.adminDeleteComment(id);
      }
      fetchBlogDashboardData();
    } catch (err) {
      console.error(err);
    }
  };

  // Filtered lists
  const filteredProjects = projectsList.filter((p) =>
    (p.title || "").toLowerCase().includes(projectSearchQuery.toLowerCase())
  );

  const filteredOrders = ordersList.filter((o) =>
    (o.orderId || o.id || "").toString().toLowerCase().includes(orderSearchQuery.toLowerCase()) ||
    (o.customerName || "").toLowerCase().includes(orderSearchQuery.toLowerCase()) ||
    (o.mobile || "").toLowerCase().includes(orderSearchQuery.toLowerCase())
  );

  if (isLoading) return <p className="p-6 text-center text-gray-500 font-semibold">Checking admin authentication status...</p>;

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-8 bg-gray-50/50 min-h-screen">
      
      {/* 🔹 Dashboard Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b pb-4 gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight uppercase flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#003e8b]"></span>
            KitsIndia Master Admin Panel
          </h1>
          <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider mt-0.5">Control Center for Products, Prices, Discounts, Orders & Portal Content</p>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={handleLogout}
            className="px-4 py-2 bg-red-600 text-white text-xs font-bold rounded-lg hover:bg-red-700 transition-colors cursor-pointer shadow-sm"
          >
            Logout Admin
          </button>
        </div>
      </div>

      {/* 🔹 Tab Selection Dock */}
      <div className="flex flex-wrap items-center gap-2 bg-white border border-gray-200 p-2 rounded-xl shadow-sm">
        <button
          onClick={() => setActiveTab("projects")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-lg transition-all border cursor-pointer ${
            activeTab === "projects"
              ? "bg-[#003e8b] text-white border-[#003e8b] shadow-sm"
              : "bg-white text-gray-600 hover:bg-gray-50 border-gray-200"
          }`}
        >
          <Cpu className="w-4 h-4" />
          Projects & Prices
        </button>

        <button
          onClick={() => setActiveTab("orders")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-lg transition-all border cursor-pointer ${
            activeTab === "orders"
              ? "bg-[#003e8b] text-white border-[#003e8b] shadow-sm"
              : "bg-white text-gray-600 hover:bg-gray-50 border-gray-200"
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          Orders & Checkouts ({ordersList.length})
        </button>

        <button
          onClick={() => setActiveTab("discounts")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-lg transition-all border cursor-pointer ${
            activeTab === "discounts"
              ? "bg-[#003e8b] text-white border-[#003e8b] shadow-sm"
              : "bg-white text-gray-600 hover:bg-gray-50 border-gray-200"
          }`}
        >
          <Tag className="w-4 h-4" />
          Discounts & Offers
        </button>

        <button
          onClick={() => setActiveTab("home-sections")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-lg transition-all border cursor-pointer ${
            activeTab === "home-sections"
              ? "bg-[#003e8b] text-white border-[#003e8b] shadow-sm"
              : "bg-white text-gray-600 hover:bg-gray-50 border-gray-200"
          }`}
        >
          <Sparkles className="w-4 h-4" />
          Shorts & Tutorials
        </button>

        <button
          onClick={() => setActiveTab("blogs")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-lg transition-all border cursor-pointer ${
            activeTab === "blogs"
              ? "bg-[#003e8b] text-white border-[#003e8b] shadow-sm"
              : "bg-white text-gray-600 hover:bg-gray-50 border-gray-200"
          }`}
        >
          <FileText className="w-4 h-4" />
          Technical Blogs
        </button>
      </div>

      {/* ========================================================================= */}
      {/* 🔹 TAB 1: PROJECTS & PRICE MANAGEMENT */}
      {/* ========================================================================= */}
      {activeTab === "projects" && (
        <div className="space-y-8">
          
          {/* Top Bar: Search & Quick Add */}
          <div className="bg-white border border-gray-200 p-4 rounded-xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search projects by title..."
                value={projectSearchQuery}
                onChange={(e) => setProjectSearchQuery(e.target.value)}
                className="w-full border border-gray-200 rounded-lg pl-9 pr-3 py-2 text-xs font-medium outline-none focus:border-[#003e8b]"
              />
            </div>
            <span className="text-xs text-gray-500 font-bold">Total Items: {filteredProjects.length}</span>
          </div>

          {/* Projects Table & Price Manager */}
          <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm space-y-4">
            <h2 className="text-sm font-black text-gray-800 uppercase tracking-wider">Live Products & Price Catalog</h2>
            
            <div className="overflow-x-auto border border-gray-150 rounded-xl">
              <table className="min-w-full divide-y divide-gray-200 text-xs">
                <thead className="bg-gray-50 text-gray-700 font-extrabold uppercase">
                  <tr>
                    <th className="px-4 py-3 text-left">ID & Image</th>
                    <th className="px-4 py-3 text-left">Title</th>
                    <th className="px-4 py-3 text-left">Difficulty</th>
                    <th className="px-4 py-3 text-left">Price (₹)</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200 font-medium text-gray-600">
                  {filteredProjects.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center py-8 text-gray-400 italic">No projects found.</td>
                    </tr>
                  ) : (
                    filteredProjects.map((proj) => (
                      <tr key={proj.id} className="hover:bg-gray-50/50">
                        <td className="px-4 py-3 flex items-center gap-3">
                          <span className="font-bold text-gray-400 text-[10px]">#{proj.id}</span>
                          {proj.image ? (
                            <img src={proj.image} alt={proj.title} className="w-10 h-10 object-cover rounded border" />
                          ) : (
                            <div className="w-10 h-10 bg-gray-100 rounded border flex items-center justify-center text-[9px] text-gray-400">No Img</div>
                          )}
                        </td>
                        <td className="px-4 py-3 font-bold text-gray-800 max-w-xs truncate">{proj.title}</td>
                        <td className="px-4 py-3">
                          <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-blue-50 text-[#003e8b] border border-blue-200">
                            {proj.difficulty || "Standard"}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-extrabold text-green-700">
                          {editingProject?.id === proj.id ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                value={editPriceValue}
                                onChange={(e) => setEditPriceValue(e.target.value)}
                                className="w-20 border border-gray-300 rounded px-2 py-1 text-xs outline-none"
                              />
                              <button
                                onClick={() => handleUpdateProjectPrice(proj.id)}
                                disabled={isUpdatingProject}
                                className="bg-green-600 text-white p-1 rounded hover:bg-green-700"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setEditingProject(null)}
                                className="bg-gray-300 text-gray-700 p-1 rounded hover:bg-gray-400"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <span>₹{proj.price || 0}</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleEditProjectClick(proj)}
                              className="text-blue-600 hover:text-blue-800 p-1 rounded hover:bg-blue-50"
                              title="Edit Price"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteProject(proj.id)}
                              className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50"
                              title="Delete Project"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Add Category / Subcategory & Create Project Forms */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Left: Add Category & Subcategory */}
            <div className="space-y-6">
              <div className="border border-gray-200 bg-white p-5 rounded-2xl shadow-sm">
                <h2 className="text-sm font-black text-gray-800 uppercase tracking-wider mb-3">Add Category</h2>
                <div className="flex gap-2">
                  <input
                    className="border border-gray-200 rounded-lg p-2.5 text-xs font-medium focus:border-[#003e8b] outline-none flex-1"
                    type="text"
                    placeholder="Category Name"
                    value={categoryName}
                    onChange={(e) => setCategoryName(e.target.value)}
                  />
                  <button
                    className="bg-[#003e8b] text-white px-5 py-2.5 text-xs font-bold rounded-lg hover:bg-[#002e66]"
                    onClick={handleAddCategory}
                  >
                    Add
                  </button>
                </div>
              </div>

              <div className="border border-gray-200 bg-white p-5 rounded-2xl shadow-sm space-y-3">
                <h2 className="text-sm font-black text-gray-800 uppercase tracking-wider">Add Subcategory</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    className="border border-gray-200 rounded-lg p-2.5 text-xs font-medium focus:border-[#003e8b] outline-none"
                    type="text"
                    placeholder="Subcategory Name"
                    value={subcategoryName}
                    onChange={(e) => setSubcategoryName(e.target.value)}
                  />
                  <select
                    className="border border-gray-200 rounded-lg p-2.5 text-xs font-medium focus:border-[#003e8b] outline-none"
                    value={selectedCategoryId}
                    onChange={(e) => setSelectedCategoryId(e.target.value)}
                  >
                    <option value="">Select Category</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  className="bg-green-600 text-white px-5 py-2.5 text-xs font-bold rounded-lg hover:bg-green-700"
                  onClick={handleAddSubcategory}
                >
                  Add Subcategory
                </button>
              </div>
            </div>

            {/* Right: Add Project */}
            <div className="border border-gray-200 bg-white p-5 rounded-2xl shadow-sm space-y-4">
              <h2 className="text-sm font-black text-gray-800 uppercase tracking-wider mb-2">Create New Project</h2>
              <input
                className="border border-gray-200 rounded-lg p-2.5 w-full text-xs font-medium focus:border-[#003e8b] outline-none"
                type="text"
                placeholder="Project Title"
                value={projectData.title}
                onChange={(e) => setProjectData({ ...projectData, title: e.target.value })}
              />
              <textarea
                className="border border-gray-200 rounded-lg p-2.5 w-full text-xs font-medium focus:border-[#003e8b] outline-none h-20 resize-none"
                placeholder="Project Description"
                value={projectData.description}
                onChange={(e) => setProjectData({ ...projectData, description: e.target.value })}
              />
              <input
                className="border border-gray-200 rounded-lg p-2.5 w-full text-xs font-medium focus:border-[#003e8b] outline-none"
                type="number"
                placeholder="Project Price (₹)"
                value={projectData.price}
                onChange={(e) => setProjectData({ ...projectData, price: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  className="border border-gray-200 rounded-lg p-2.5 text-xs font-medium focus:border-[#003e8b] outline-none"
                  value={projectData.categoryId}
                  onChange={(e) =>
                    setProjectData({
                      ...projectData,
                      categoryId: e.target.value,
                      subcategoryId: "",
                    })
                  }
                >
                  <option value="">Select Category</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                <select
                  className="border border-gray-200 rounded-lg p-2.5 text-xs font-medium focus:border-[#003e8b] outline-none"
                  value={projectData.subcategoryId}
                  onChange={(e) => setProjectData({ ...projectData, subcategoryId: e.target.value })}
                  disabled={!projectData.categoryId}
                >
                  <option value="">Select Subcategory</option>
                  {subcategories.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <h3 className="text-xs font-extrabold text-gray-500 uppercase tracking-wider mb-1">Project Image</h3>
                <input
                  type="file"
                  accept="image/*"
                  className="border border-gray-200 rounded-lg p-2 w-full text-xs outline-none bg-gray-50 cursor-pointer"
                  onChange={(e) => setImageFile(e.target.files[0])}
                />
              </div>

              <button
                className="w-full bg-[#003e8b] text-white px-6 py-3 text-xs font-bold rounded-lg hover:bg-[#002e66] disabled:opacity-50 flex items-center justify-center gap-1.5"
                onClick={handleAddProject}
                disabled={isAddingProject}
              >
                {isAddingProject ? "Creating Project..." : "Add Project"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 🔹 TAB 2: ORDERS & CHECKOUTS MANAGEMENT */}
      {/* ========================================================================= */}
      {activeTab === "orders" && (
        <div className="space-y-6">
          <div className="bg-white border border-gray-200 p-4 rounded-xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search orders by customer name, mobile, order ID..."
                value={orderSearchQuery}
                onChange={(e) => setOrderSearchQuery(e.target.value)}
                className="w-full border border-gray-200 rounded-lg pl-9 pr-3 py-2 text-xs font-medium outline-none focus:border-[#003e8b]"
              />
            </div>
            <button onClick={fetchOrdersList} className="flex items-center gap-1 text-xs font-bold text-[#003e8b] hover:text-[#002e66]">
              <RefreshCw className="w-3.5 h-3.5" /> Refresh Orders
            </button>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm space-y-4">
            <h2 className="text-sm font-black text-gray-800 uppercase tracking-wider">Customer Orders & Checkouts</h2>
            
            {ordersLoading ? (
              <p className="text-center py-8 text-xs text-gray-400 animate-pulse">Loading customer orders...</p>
            ) : (
              <div className="overflow-x-auto border border-gray-150 rounded-xl">
                <table className="min-w-full divide-y divide-gray-200 text-xs">
                  <thead className="bg-gray-50 text-gray-700 font-extrabold uppercase">
                    <tr>
                      <th className="px-4 py-3 text-left">Order ID</th>
                      <th className="px-4 py-3 text-left">Customer</th>
                      <th className="px-4 py-3 text-left">Shipping Address</th>
                      <th className="px-4 py-3 text-left">Total Amount</th>
                      <th className="px-4 py-3 text-center">Payment Status</th>
                      <th className="px-4 py-3 text-right">Order Status</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200 font-medium text-gray-600">
                    {filteredOrders.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="text-center py-8 text-gray-400 italic">No customer orders recorded yet.</td>
                      </tr>
                    ) : (
                      filteredOrders.map((ord) => (
                        <tr key={ord.id || ord.orderId} className="hover:bg-gray-50/50">
                          <td className="px-4 py-3 font-extrabold text-[#003e8b]">
                            #{ord.orderId || ord.id}
                            <span className="block text-[9px] text-gray-400 font-normal">
                              {new Date(ord.createdAt).toLocaleDateString()}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className="font-bold text-gray-800 block">{ord.customerName || ord.User?.name || "Guest Customer"}</span>
                            <span className="text-[10px] text-gray-500 block">{ord.mobile || ord.User?.email || "No Phone"}</span>
                          </td>
                          <td className="px-4 py-3 text-[10px] text-gray-600 max-w-xs">
                            {ord.shippingAddress || ord.address ? (
                              <span>{ord.shippingAddress || `${ord.address || ""}, ${ord.city || ""}, ${ord.state || ""} - ${ord.pincode || ""}`}</span>
                            ) : (
                              <span className="italic text-gray-400">Address not provided</span>
                            )}
                          </td>
                          <td className="px-4 py-3 font-black text-gray-900">
                            ₹{ord.totalAmount || 0}
                            <span className="block text-[9px] text-gray-400 font-normal uppercase">{ord.paymentMethod || "Online"}</span>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded border ${
                              (ord.paymentStatus || "").toLowerCase() === "paid" || (ord.paymentStatus || "").toLowerCase() === "completed"
                                ? "bg-green-50 border-green-200 text-green-700"
                                : "bg-amber-50 border-amber-200 text-amber-600"
                            }`}>
                              {ord.paymentStatus || "Initiated"}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <select
                              value={ord.status || "pending"}
                              onChange={(e) => handleUpdateOrderStatus(ord.id || ord.orderId, e.target.value)}
                              disabled={updatingOrderId === (ord.id || ord.orderId)}
                              className="text-xs font-bold border border-gray-200 rounded px-2 py-1 outline-none bg-white focus:border-[#003e8b]"
                            >
                              <option value="pending">Pending</option>
                              <option value="confirmed">Confirmed</option>
                              <option value="shipping_pending">Shipping Pending</option>
                              <option value="shipped">Shipped</option>
                              <option value="delivered">Delivered</option>
                              <option value="cancelled">Cancelled</option>
                            </select>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 🔹 TAB 3: DISCOUNTS & PROMOTIONAL OFFERS */}
      {/* ========================================================================= */}
      {activeTab === "discounts" && (
        <div className="space-y-6 max-w-2xl">
          <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-5">
            <div className="border-b pb-3">
              <h2 className="text-sm font-black text-gray-900 uppercase tracking-wider flex items-center gap-2">
                <Tag className="w-4 h-4 text-[#003e8b]" />
                Manage Storewide Global Discount Banner
              </h2>
              <p className="text-[10px] text-gray-400 mt-1">Configure global discount badges shown on products across the portal.</p>
            </div>

            <form onSubmit={handleSaveGlobalDiscount} className="space-y-4">
              <div>
                <label className="text-[10px] font-extrabold text-gray-500 uppercase tracking-wider block mb-1">Discount Badge Text</label>
                <input
                  type="text"
                  value={globalDiscountData.label}
                  onChange={(e) => setGlobalDiscountData({ ...globalDiscountData, label: e.target.value })}
                  placeholder="e.g. 20% OFF or FLAT SALE"
                  className="w-full border border-gray-200 rounded-lg p-2.5 text-xs font-medium outline-none focus:border-[#003e8b]"
                  required
                />
              </div>

              <div>
                <label className="text-[10px] font-extrabold text-gray-500 uppercase tracking-wider block mb-1">Discount Percentage (%)</label>
                <input
                  type="number"
                  value={globalDiscountData.discountValue}
                  onChange={(e) => setGlobalDiscountData({ ...globalDiscountData, discountValue: parseFloat(e.target.value) })}
                  placeholder="20"
                  className="w-full border border-gray-200 rounded-lg p-2.5 text-xs font-medium outline-none focus:border-[#003e8b]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-extrabold text-gray-500 uppercase tracking-wider block mb-1">Badge Background Color</label>
                  <input
                    type="color"
                    value={globalDiscountData.backgroundColor || "#ef4444"}
                    onChange={(e) => setGlobalDiscountData({ ...globalDiscountData, backgroundColor: e.target.value })}
                    className="w-full h-10 border border-gray-200 rounded-lg cursor-pointer p-1"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-extrabold text-gray-500 uppercase tracking-wider block mb-1">Badge Text Color</label>
                  <input
                    type="color"
                    value={globalDiscountData.textColor || "#ffffff"}
                    onChange={(e) => setGlobalDiscountData({ ...globalDiscountData, textColor: e.target.value })}
                    className="w-full h-10 border border-gray-200 rounded-lg cursor-pointer p-1"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="discountActive"
                  checked={globalDiscountData.isActive}
                  onChange={(e) => setGlobalDiscountData({ ...globalDiscountData, isActive: e.target.checked })}
                  className="w-4 h-4 text-[#003e8b] rounded border-gray-300 cursor-pointer"
                />
                <label htmlFor="discountActive" className="text-xs font-bold text-gray-700 cursor-pointer">
                  Activate Storewide Discount Banner
                </label>
              </div>

              <button
                type="submit"
                disabled={savingDiscount}
                className="w-full bg-[#003e8b] text-white text-xs font-bold py-3 rounded-lg hover:bg-[#002e66] transition-colors cursor-pointer shadow-sm"
              >
                {savingDiscount ? "Saving..." : "Save Discount Configuration"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 🔹 TAB 4: DIY SHORTS & TUTORIALS MANAGEMENT */}
      {/* ========================================================================= */}
      {activeTab === "home-sections" && (
        <div className="space-y-8">
          {/* DIY Shorts Management */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-6">
            <div className="border-b pb-3">
              <h2 className="text-sm font-black text-gray-900 uppercase tracking-wider flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-red-600" />
                Manage DIY Video Shorts
              </h2>
              <p className="text-[10px] text-gray-400 mt-0.5">Add, view, and delete 60-second video shorts displayed on the home page shelf.</p>
            </div>

            <form onSubmit={handleAddDiyShort} className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-gray-50 p-4 rounded-xl border border-gray-200">
              <input
                type="text"
                placeholder="YouTube Video ID (e.g. uJ1T64w6-n0)"
                value={newShort.youtubeId}
                onChange={(e) => setNewShort({ ...newShort, youtubeId: e.target.value })}
                className="border border-gray-200 rounded-lg p-2.5 text-xs outline-none bg-white focus:border-[#003e8b]"
                required
              />
              <input
                type="text"
                placeholder="Short Title"
                value={newShort.title}
                onChange={(e) => setNewShort({ ...newShort, title: e.target.value })}
                className="border border-gray-200 rounded-lg p-2.5 text-xs outline-none bg-white focus:border-[#003e8b] md:col-span-2"
                required
              />
              <button
                type="submit"
                className="bg-red-600 text-white text-xs font-bold rounded-lg py-2.5 hover:bg-red-700 transition-colors flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add DIY Short
              </button>
            </form>

            <div className="overflow-x-auto border border-gray-150 rounded-xl">
              <table className="min-w-full divide-y divide-gray-200 text-xs">
                <thead className="bg-gray-50 text-gray-700 font-extrabold uppercase">
                  <tr>
                    <th className="px-4 py-3 text-left">YouTube ID</th>
                    <th className="px-4 py-3 text-left">Title</th>
                    <th className="px-4 py-3 text-left">Views</th>
                    <th className="px-4 py-3 text-left">Likes</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200 font-medium text-gray-600">
                  {diyShorts.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center py-6 text-gray-400 italic">No DIY Shorts registered yet.</td>
                    </tr>
                  ) : (
                    diyShorts.map((short) => (
                      <tr key={short.id} className="hover:bg-gray-50/50">
                        <td className="px-4 py-3 font-mono font-bold text-[#003e8b]">{short.youtubeId}</td>
                        <td className="px-4 py-3 font-bold text-gray-800">{short.title}</td>
                        <td className="px-4 py-3 text-gray-500">{short.views || "45k views"}</td>
                        <td className="px-4 py-3 text-gray-500">{short.likes || "2.4k likes"}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => handleDeleteDiyShort(short.id)}
                            className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Learn & Build Tutorials Management */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-6">
            <div className="border-b pb-3">
              <h2 className="text-sm font-black text-gray-900 uppercase tracking-wider flex items-center gap-2">
                <Cpu className="w-4 h-4 text-[#003e8b]" />
                Manage Learn & Build Tutorials
              </h2>
              <p className="text-[10px] text-gray-400 mt-0.5">Add, view, and delete video tutorials displayed on the home page video hub.</p>
            </div>

            <form onSubmit={handleAddTutorial} className="grid grid-cols-1 md:grid-cols-5 gap-3 bg-gray-50 p-4 rounded-xl border border-gray-200">
              <input
                type="text"
                placeholder="YouTube Video ID (e.g. d8_xXNcGYgo)"
                value={newTutorial.youtubeId}
                onChange={(e) => setNewTutorial({ ...newTutorial, youtubeId: e.target.value })}
                className="border border-gray-200 rounded-lg p-2.5 text-xs outline-none bg-white focus:border-[#003e8b]"
                required
              />
              <input
                type="text"
                placeholder="Tutorial Title"
                value={newTutorial.title}
                onChange={(e) => setNewTutorial({ ...newTutorial, title: e.target.value })}
                className="border border-gray-200 rounded-lg p-2.5 text-xs outline-none bg-white focus:border-[#003e8b] md:col-span-2"
                required
              />
              <input
                type="text"
                placeholder="Category (e.g. Microcontrollers)"
                value={newTutorial.category}
                onChange={(e) => setNewTutorial({ ...newTutorial, category: e.target.value })}
                className="border border-gray-200 rounded-lg p-2.5 text-xs outline-none bg-white focus:border-[#003e8b]"
                required
              />
              <button
                type="submit"
                className="bg-[#003e8b] text-white text-xs font-bold rounded-lg py-2.5 hover:bg-[#002e66] transition-colors flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Tutorial
              </button>
            </form>

            <div className="overflow-x-auto border border-gray-150 rounded-xl">
              <table className="min-w-full divide-y divide-gray-200 text-xs">
                <thead className="bg-gray-50 text-gray-700 font-extrabold uppercase">
                  <tr>
                    <th className="px-4 py-3 text-left">YouTube ID</th>
                    <th className="px-4 py-3 text-left">Title</th>
                    <th className="px-4 py-3 text-left">Category</th>
                    <th className="px-4 py-3 text-left">Duration</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200 font-medium text-gray-600">
                  {tutorials.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center py-6 text-gray-400 italic">No tutorials registered yet.</td>
                    </tr>
                  ) : (
                    tutorials.map((tut) => (
                      <tr key={tut.id} className="hover:bg-gray-50/50">
                        <td className="px-4 py-3 font-mono font-bold text-[#003e8b]">{tut.youtubeId}</td>
                        <td className="px-4 py-3 font-bold text-gray-800">{tut.title}</td>
                        <td className="px-4 py-3">
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-blue-50 text-[#003e8b]">
                            {tut.category || "General"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-500">{tut.duration || "12:00"} mins</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => handleDeleteTutorial(tut.id)}
                            className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 🔹 TAB 5: TECHNICAL BLOGS MANAGEMENT */}
      {/* ========================================================================= */}
      {activeTab === "blogs" && (
        <div className="space-y-8">
          
          {/* Author Form Overlay */}
          {showAuthorForm && (
            <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl border border-gray-200 p-6 max-w-md w-full space-y-4 shadow-xl">
                <div className="flex justify-between items-center border-b pb-2">
                  <h3 className="font-black text-sm text-gray-800 uppercase tracking-wider">
                    {editingAuthorId ? "Edit Author Profile" : "Create Author Profile"}
                  </h3>
                  <button onClick={() => setShowAuthorForm(false)} className="text-gray-400 hover:text-gray-600">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <form onSubmit={handleAuthorSubmit} className="space-y-3">
                  <div>
                    <label className="text-[9px] font-extrabold text-gray-500 uppercase block mb-1">Author Name</label>
                    <input
                      type="text"
                      className="w-full border border-gray-200 rounded-lg p-2.5 text-xs outline-none focus:border-[#003e8b]"
                      placeholder="Er. Amit Sharma"
                      value={authorFormData.name}
                      onChange={(e) => setAuthorFormData({ ...authorFormData, name: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[9px] font-extrabold text-gray-500 uppercase block mb-1">Designation</label>
                    <input
                      type="text"
                      className="w-full border border-gray-200 rounded-lg p-2.5 text-xs outline-none focus:border-[#003e8b]"
                      placeholder="Embedded Systems Specialist"
                      value={authorFormData.designation}
                      onChange={(e) => setAuthorFormData({ ...authorFormData, designation: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-[9px] font-extrabold text-gray-500 uppercase block mb-1">Bio Description</label>
                    <textarea
                      className="w-full border border-gray-200 rounded-lg p-2.5 text-xs outline-none focus:border-[#003e8b] h-20 resize-none"
                      placeholder="Bio description here..."
                      value={authorFormData.bio}
                      onChange={(e) => setAuthorFormData({ ...authorFormData, bio: e.target.value })}
                    />
                  </div>
                  <button type="submit" className="w-full bg-[#003e8b] text-white text-xs font-bold py-2.5 rounded-lg">
                    {editingAuthorId ? "Update Author" : "Create Author"}
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* Blog Form */}
          {showBlogForm ? (
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-6">
              <div className="flex justify-between items-center border-b pb-3">
                <h2 className="text-sm font-black text-gray-800 uppercase tracking-wider">
                  {editingBlogId ? "Edit Technical Blog Post" : "Create Technical Blog Post"}
                </h2>
                <button
                  onClick={() => {
                    setShowBlogForm(false);
                    setEditingBlogId(null);
                    resetBlogForm();
                  }}
                  className="px-4 py-2 border border-gray-200 text-xs font-bold rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>

              <form onSubmit={handleBlogSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-extrabold text-gray-500 uppercase tracking-wider">Article Title</label>
                    <input
                      type="text"
                      className="w-full border border-gray-200 rounded-lg p-2.5 text-xs outline-none focus:border-[#003e8b]"
                      placeholder="Top 5 Microcontrollers for IoT Projects in 2026"
                      value={blogFormData.title}
                      onChange={(e) => setBlogFormData({ ...blogFormData, title: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-extrabold text-gray-500 uppercase tracking-wider">Category</label>
                    <select
                      className="w-full border border-gray-200 rounded-lg p-2.5 text-xs outline-none focus:border-[#003e8b]"
                      value={blogFormData.category}
                      onChange={(e) => setBlogFormData({ ...blogFormData, category: e.target.value })}
                    >
                      <option value="IoT & Wireless">IoT & Wireless</option>
                      <option value="Hardware Design">Hardware Design</option>
                      <option value="Robotics">Robotics</option>
                      <option value="Embedded Systems">Embedded Systems</option>
                      <option value="PCB Design">PCB Design</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-extrabold text-gray-500 uppercase tracking-wider">Short Excerpt / Intro Summary</label>
                  <textarea
                    className="w-full border border-gray-200 rounded-lg p-2.5 text-xs outline-none focus:border-[#003e8b] h-16 resize-none"
                    placeholder="Provide a brief summary of the article..."
                    value={blogFormData.excerpt}
                    onChange={(e) => setBlogFormData({ ...blogFormData, excerpt: e.target.value })}
                    required
                  />
                </div>

                <div className="flex gap-2 pt-4">
                  <button type="submit" className="bg-[#003e8b] text-white text-xs font-bold px-6 py-3 rounded-lg flex items-center gap-1.5">
                    <Check className="w-4 h-4" /> Save Article Post
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
              <div className="xl:col-span-8 space-y-6">
                <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm space-y-4">
                  <div className="flex justify-between items-center">
                    <h2 className="text-sm font-black text-gray-800 uppercase tracking-wider">Published & Draft Blogs</h2>
                    <button
                      onClick={() => setShowBlogForm(true)}
                      className="bg-[#003e8b] text-white px-4 py-2 text-xs font-bold rounded-lg hover:bg-[#002e66] flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Create Blog Post
                    </button>
                  </div>

                  <div className="overflow-x-auto border border-gray-150 rounded-xl">
                    <table className="min-w-full divide-y divide-gray-200 text-xs">
                      <thead className="bg-gray-50 text-gray-700 font-extrabold uppercase">
                        <tr>
                          <th className="px-4 py-3 text-left">Title</th>
                          <th className="px-4 py-3 text-left">Category</th>
                          <th className="px-4 py-3 text-center">Status</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200 font-medium text-gray-600">
                        {blogs.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="text-center py-10 text-gray-400 italic">No blogs registered yet.</td>
                          </tr>
                        ) : (
                          blogs.map((b) => (
                            <tr key={b.id} className="hover:bg-gray-50/50">
                              <td className="px-4 py-3 font-extrabold text-gray-800">{b.title}</td>
                              <td className="px-4 py-3 font-bold text-gray-500 uppercase text-[10px]">{b.category}</td>
                              <td className="px-4 py-3 text-center">
                                <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${
                                  b.status === "published" ? "bg-green-50 text-green-700 border-green-200" : "bg-amber-50 text-amber-600 border-amber-200"
                                }`}>
                                  {b.status}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right">
                                <div className="flex items-center justify-end gap-2">
                                  <button onClick={() => handleEditBlogClick(b)} className="text-blue-600 hover:text-blue-800">
                                    <Edit2 className="w-4 h-4" />
                                  </button>
                                  <button onClick={() => handleDeleteBlog(b.id)} className="text-red-500 hover:text-red-700">
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>
      )}

    </div>
  );
};

export default ProjectAdminPanel;
