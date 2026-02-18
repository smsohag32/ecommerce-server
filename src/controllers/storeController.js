/* ================= DEFAULT STRUCTURES ================= */
const Store = require("../models/Store");
const DEFAULTS = {
   metaTags: [],
   shipping: {
      inside_dhaka: { enabled: true, price: 60 },
      outside_dhaka: { enabled: true, price: 120 },
      isFreeShipping: false,
   },
   payments: {
      cashOnDelivery: { enabled: true },
      ssl: { enabled: false },
   },
   tax: {
      enabled: true,
      rate: 8,
      label: "Sales Tax",
   },
   socials: {
      facebook: "",
      instagram: "",
      twitter: "",
      youtube: "",
   },
};

/* ================= HELPERS ================= */

/**
 * Force value into object/array safely
 * @param {*} value Incoming payload
 * @param {*} fallback Default value if invalid
 */
const normalizeJSON = (value, fallback) => {
   if (typeof value === "object" && value !== null) return value;

   if (typeof value === "string") {
      try {
         const parsed = JSON.parse(value);
         return typeof parsed === "object" && parsed !== null ? parsed : fallback;
      } catch {
         return fallback;
      }
   }

   return fallback;
};

/* ================= GET STORE ================= */

const getStore = async (req, res) => {
   try {
      const store = await Store.findOne();
      if (!store) {
         return res.status(404).json({ message: "Store not found" });
      }

      // Normalize before sending
      const data = store.toJSON();
      data.metaTags = normalizeJSON(data.metaTags, DEFAULTS.metaTags);
      data.shipping = normalizeJSON(data.shipping, DEFAULTS.shipping);
      data.payments = normalizeJSON(data.payments, DEFAULTS.payments);
      data.tax = normalizeJSON(data.tax, DEFAULTS.tax);
      data.socials = normalizeJSON(data.socials, DEFAULTS.socials);

      res.status(200).json(data);
   } catch (error) {
      console.error("Get store error:", error);
      res.status(500).json({ message: "Internal server error" });
   }
};

/* ================= UPSERT STORE ================= */

const upsertStore = async (req, res) => {
   try {
      const {
         name,
         email,
         description,
         phone,
         address,
         metaTitle,
         metaDescription,
         metaTags,
         shipping,
         payments,
         tax,
         socials,
      } = req.body;

      let store = await Store.findOne();

      // Normalize all JSON fields before saving
      const safeMetaTags = normalizeJSON(metaTags, DEFAULTS.metaTags);
      const safeShipping = normalizeJSON(shipping, DEFAULTS.shipping);
      const safePayments = normalizeJSON(payments, DEFAULTS.payments);
      const safeTax = normalizeJSON(tax, DEFAULTS.tax);
      const safeSocials = normalizeJSON(socials, DEFAULTS.socials);

      /* ===== CREATE ===== */
      if (!store) {
         if (!name || !email) {
            return res.status(400).json({ message: "Name and email are required" });
         }

         store = await Store.create({
            name,
            email,
            description: description || "",
            phone: phone || "",
            address: address || "",
            metaTitle: metaTitle || "",
            metaDescription: metaDescription || "",
            metaTags: safeMetaTags,
            shipping: safeShipping,
            payments: safePayments,
            tax: safeTax,
            socials: safeSocials,
         });

         return res.status(201).json(store);
      }

      /* ===== UPDATE ===== */
      if (name !== undefined) store.name = name;
      if (email !== undefined) store.email = email;
      if (description !== undefined) store.description = description;
      if (phone !== undefined) store.phone = phone;
      if (address !== undefined) store.address = address;
      if (metaTitle !== undefined) store.metaTitle = metaTitle;
      if (metaDescription !== undefined) store.metaDescription = metaDescription;

      store.metaTags = safeMetaTags;
      store.shipping = safeShipping;
      store.payments = safePayments;
      store.tax = safeTax;
      store.socials = safeSocials;

      await store.save();

      res.status(200).json(store);
   } catch (error) {
      console.error("Store upsert error:", error);
      res.status(500).json({ message: "Internal server error" });
   }
};

module.exports = {
   getStore,
   upsertStore,
};
