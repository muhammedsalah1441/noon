(() => {
  const STORAGE_LANG_KEY = "noon_store_lang";
  const STORAGE_CART_KEY = "noon_store_cart";

  const state = {
    lang: localStorage.getItem(STORAGE_LANG_KEY) === "en" ? "en" : "ar",
    activeCategory: "all",
    selectedVariantByProduct: {},
    cart: loadCart(),
    heroIdx: 0,
    modalProductId: null,
    lastOrderMessage: "",
  };

  PRODUCTS.forEach((p) => {
    state.selectedVariantByProduct[p.id] = p.variants[0].id;
  });

  const els = {
    langToggle: document.getElementById("langToggle"),
    langLabel: document.getElementById("langLabel"),
    productsGrid: document.getElementById("productsGrid"),
    filterBtns: document.querySelectorAll(".filter-btn"),
    cartTrigger: document.getElementById("cartTrigger"),
    cartCount: document.getElementById("cartCount"),
    cartDrawer: document.getElementById("cartDrawer"),
    cartBackdrop: document.getElementById("cartBackdrop"),
    cartCloseBtn: document.getElementById("cartCloseBtn"),
    cartBrowseBtn: document.getElementById("cartBrowseBtn"),
    cartDrawerCount: document.getElementById("cartDrawerCount"),
    cartEmptyState: document.getElementById("cartEmptyState"),
    cartFilledState: document.getElementById("cartFilledState"),
    cartItemsList: document.getElementById("cartItemsList"),
    cartSubtotal: document.getElementById("cartSubtotal"),
    checkoutForm: document.getElementById("checkoutForm"),
    customerName: document.getElementById("customerName"),
    customerPhone: document.getElementById("customerPhone"),
    customerGov: document.getElementById("customerGov"),
    customerAddress: document.getElementById("customerAddress"),
    customerNotes: document.getElementById("customerNotes"),
    checkoutError: document.getElementById("checkoutError"),
    orderSentBox: document.getElementById("orderSentBox"),
    waDirectLink: document.getElementById("waDirectLink"),
    copyOrderBtn: document.getElementById("copyOrderBtn"),
    productModalBackdrop: document.getElementById("productModalBackdrop"),
    modalCloseBtn: document.getElementById("modalCloseBtn"),
    modalBody: document.getElementById("modalBody"),
    heroShowcaseImg: document.getElementById("heroShowcaseImg"),
    heroFeaturedTitle: document.getElementById("heroFeaturedTitle"),
    heroFeaturedPrice: document.getElementById("heroFeaturedPrice"),
    heroFeaturedFit: document.getElementById("heroFeaturedFit"),
    heroThumbs: document.querySelectorAll(".hero-thumb"),
    toast: document.getElementById("toast"),
  };

  let toastTimer = null;

  function loadCart() {
    try {
      const raw = localStorage.getItem(STORAGE_CART_KEY);
      const parsed = JSON.parse(raw || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCart() {
    localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(state.cart));
  }

  function t(key) {
    return TRANSLATIONS[state.lang][key] || key;
  }

  function formatPrice(amount) {
    const currency = STORE_CONFIG.currency[state.lang];
    return `${amount} ${currency}`;
  }

  function getProduct(productId) {
    return PRODUCTS.find((p) => p.id === productId);
  }

  function getVariant(product, variantId) {
    return product.variants.find((v) => v.id === variantId) || product.variants[0];
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.remove("show");
    }, 2400);
  }

  function applyLanguage() {
    const isAr = state.lang === "ar";
    document.documentElement.lang = state.lang;
    document.documentElement.dir = isAr ? "rtl" : "ltr";
    document.title = t("pageTitle");
    els.langLabel.textContent = isAr ? "EN" : "عربي";

    document.querySelectorAll("[data-i18n]").forEach((node) => {
      const key = node.getAttribute("data-i18n");
      if (TRANSLATIONS[state.lang][key]) {
        node.textContent = TRANSLATIONS[state.lang][key];
      }
    });

    populateGovernorates();
    updateHeroShowcase(state.heroIdx);
    renderProducts();
    renderCart();
    if (state.modalProductId) {
      renderModal(state.modalProductId);
    }
  }

  function populateGovernorates() {
    const previous = els.customerGov.value;
    els.customerGov.innerHTML = "";

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = t("govPlaceholder");
    els.customerGov.appendChild(placeholder);

    GOVERNORATES.forEach((gov) => {
      const opt = document.createElement("option");
      opt.value = gov.ar;
      opt.textContent = state.lang === "ar" ? gov.ar : `${gov.en} (${gov.ar})`;
      els.customerGov.appendChild(opt);
    });

    if (previous) {
      els.customerGov.value = previous;
    }
  }

  function updateHeroShowcase(idx) {
    state.heroIdx = idx;
    const item = HERO_PREVIEWS[idx] || HERO_PREVIEWS[0];
    els.heroShowcaseImg.src = item.image;
    els.heroShowcaseImg.alt = item.title[state.lang];
    els.heroFeaturedTitle.textContent = item.title[state.lang];
    els.heroFeaturedPrice.textContent = formatPrice(item.price);
    els.heroFeaturedFit.textContent = item.fit[state.lang];

    els.heroThumbs.forEach((btn, i) => {
      btn.classList.toggle("active", i === idx);
    });
  }

  function renderProducts() {
    const filtered =
      state.activeCategory === "all"
        ? PRODUCTS
        : PRODUCTS.filter((p) => p.category === state.activeCategory);

    els.productsGrid.innerHTML = filtered
      .map((product) => {
        const activeVariantId = state.selectedVariantByProduct[product.id];
        const variant = getVariant(product, activeVariantId);

        const swatchesHtml = product.variants
          .map((v) => {
            const activeClass = v.id === variant.id ? "active" : "";
            return `
              <button
                type="button"
                class="swatch-btn ${activeClass}"
                data-action="select-variant"
                data-product-id="${product.id}"
                data-variant-id="${v.id}"
                aria-pressed="${v.id === variant.id}"
              >
                <span class="swatch-dot" style="background-color: ${v.swatchHex};"></span>
                <span>${v.colorName[state.lang]}</span>
              </button>
            `;
          })
          .join("");

        return `
          <article class="product-card" data-product-id="${product.id}">
            <div class="product-media" data-action="open-modal" data-product-id="${product.id}">
              <img src="${variant.image}" alt="${product.name[state.lang]} - ${variant.colorName[state.lang]}" loading="lazy" />
              <span class="product-fit-badge">${product.fit[state.lang]}</span>
              <button
                type="button"
                class="product-quick-btn"
                data-action="open-modal"
                data-product-id="${product.id}"
              >${t("quickView")}</button>
            </div>

            <div class="product-body">
              <div class="product-category-label">${product.categoryLabel[state.lang]}</div>
              <h3 class="product-title">${product.name[state.lang]}</h3>
              <p class="product-desc">${product.description[state.lang]}</p>

              <div class="color-selector">
                <div class="color-label-row">
                  <span>${t("colorLabel")}</span>
                  <strong>${variant.colorName[state.lang]}</strong>
                </div>
                <div class="swatch-list">${swatchesHtml}</div>
              </div>

              <div class="product-footer">
                <span class="product-price">${formatPrice(product.price)}</span>
                <button
                  type="button"
                  class="add-to-cart-btn"
                  data-action="add-to-cart"
                  data-product-id="${product.id}"
                >${t("addToCart")}</button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function addToCart(productId, variantId) {
    const product = getProduct(productId);
    if (!product) return;
    const chosenVariantId = variantId || state.selectedVariantByProduct[productId];
    const variant = getVariant(product, chosenVariantId);

    const existing = state.cart.find(
      (item) => item.productId === productId && item.variantId === variant.id
    );

    if (existing) {
      existing.qty += 1;
    } else {
      state.cart.push({
        productId,
        variantId: variant.id,
        qty: 1,
      });
    }

    saveCart();
    renderCart();
    showToast(t("addedToast"));
  }

  function updateCartQty(productId, variantId, delta) {
    const idx = state.cart.findIndex(
      (item) => item.productId === productId && item.variantId === variantId
    );
    if (idx === -1) return;

    state.cart[idx].qty += delta;
    if (state.cart[idx].qty <= 0) {
      state.cart.splice(idx, 1);
    }

    saveCart();
    renderCart();
  }

  function removeCartItem(productId, variantId) {
    state.cart = state.cart.filter(
      (item) => !(item.productId === productId && item.variantId === variantId)
    );
    saveCart();
    renderCart();
  }

  function renderCart() {
    const totalCount = state.cart.reduce((sum, item) => sum + item.qty, 0);
    els.cartCount.textContent = totalCount;
    els.cartDrawerCount.textContent = totalCount;

    if (state.cart.length === 0) {
      els.cartEmptyState.hidden = false;
      els.cartFilledState.hidden = true;
      els.orderSentBox.hidden = true;
      return;
    }

    els.cartEmptyState.hidden = true;
    els.cartFilledState.hidden = false;

    let subtotal = 0;
    els.cartItemsList.innerHTML = state.cart
      .map((item) => {
        const product = getProduct(item.productId);
        if (!product) return "";
        const variant = getVariant(product, item.variantId);
        const lineTotal = product.price * item.qty;
        subtotal += lineTotal;

        return `
          <div class="cart-item">
            <img class="cart-item-img" src="${variant.image}" alt="${product.name[state.lang]}" />
            <div class="cart-item-info">
              <div class="cart-item-top">
                <span class="cart-item-title">${product.name[state.lang]}</span>
                <button
                  type="button"
                  class="cart-remove-btn"
                  data-action="remove-cart"
                  data-product-id="${product.id}"
                  data-variant-id="${variant.id}"
                  aria-label="${t("removeLabel")}"
                >✕</button>
              </div>
              <div class="cart-item-meta">${t("colorLabel")} ${variant.colorName[state.lang]} • ${product.fit[state.lang]}</div>
              <div class="cart-item-bottom">
                <div class="qty-controls">
                  <button
                    type="button"
                    class="qty-btn"
                    data-action="qty-dec"
                    data-product-id="${product.id}"
                    data-variant-id="${variant.id}"
                    aria-label="Decrease quantity"
                  >-</button>
                  <span class="qty-val">${item.qty}</span>
                  <button
                    type="button"
                    class="qty-btn"
                    data-action="qty-inc"
                    data-product-id="${product.id}"
                    data-variant-id="${variant.id}"
                    aria-label="Increase quantity"
                  >+</button>
                </div>
                <span class="cart-item-price">${formatPrice(lineTotal)}</span>
              </div>
            </div>
          </div>
        `;
      })
      .join("");

    els.cartSubtotal.textContent = formatPrice(subtotal);
  }

  function openCart() {
    els.cartBackdrop.hidden = false;
    els.cartDrawer.classList.add("open");
    els.cartDrawer.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeCart() {
    els.cartDrawer.classList.remove("open");
    els.cartDrawer.setAttribute("aria-hidden", "true");
    els.cartBackdrop.hidden = true;
    document.body.style.overflow = "";
  }

  function renderModal(productId) {
    const product = getProduct(productId);
    if (!product) return;
    state.modalProductId = productId;
    const variant = getVariant(product, state.selectedVariantByProduct[productId]);

    const swatchesHtml = product.variants
      .map((v) => {
        const activeClass = v.id === variant.id ? "active" : "";
        return `
          <button
            type="button"
            class="swatch-btn ${activeClass}"
            data-action="modal-select-variant"
            data-product-id="${product.id}"
            data-variant-id="${v.id}"
          >
            <span class="swatch-dot" style="background-color: ${v.swatchHex};"></span>
            <span>${v.colorName[state.lang]}</span>
          </button>
        `;
      })
      .join("");

    const quickWaText = buildSingleItemWaMessage(product, variant);
    const quickWaUrl = `https://wa.me/${STORE_CONFIG.whatsappInternational}?text=${encodeURIComponent(quickWaText)}`;

    els.modalBody.innerHTML = `
      <div class="modal-grid">
        <div class="modal-img-wrap">
          <img src="${variant.image}" alt="${product.name[state.lang]}" />
        </div>
        <div class="modal-details">
          <div class="product-category-label">${product.categoryLabel[state.lang]}</div>
          <h3 id="modalTitle">${product.name[state.lang]}</h3>
          <div class="modal-price">${formatPrice(product.price)}</div>
          <p class="product-desc">${product.description[state.lang]}</p>

          <ul class="modal-meta-list">
            <li>• <strong>${t("fitLabel")}</strong> ${product.fit[state.lang]}</li>
            <li>• <strong>${t("paymentLabel")}:</strong> ${t("codBadge")}</li>
            <li>• <strong>${t("shippingLabel")}:</strong> ${t("shippingNoteShort")}</li>
          </ul>

          <div class="color-selector">
            <div class="color-label-row">
              <span>${t("colorLabel")}</span>
              <strong>${variant.colorName[state.lang]}</strong>
            </div>
            <div class="swatch-list">${swatchesHtml}</div>
          </div>

          <div class="modal-actions">
            <button
              type="button"
              class="btn btn-primary btn-full"
              data-action="modal-add-cart"
              data-product-id="${product.id}"
            >${t("addToCart")}</button>
            <a
              href="${quickWaUrl}"
              target="_blank"
              rel="noopener noreferrer"
              class="btn btn-whatsapp btn-full"
            >${t("directWaOrder")}</a>
          </div>
        </div>
      </div>
    `;

    els.productModalBackdrop.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    state.modalProductId = null;
    els.productModalBackdrop.hidden = true;
    if (!els.cartDrawer.classList.contains("open")) {
      document.body.style.overflow = "";
    }
  }

  function buildSingleItemWaMessage(product, variant) {
    if (state.lang === "en") {
      return [
        "Hello NOON,",
        "I would like to order:",
        `- Product: ${product.name.en} (${product.name.ar})`,
        `- Color: ${variant.colorName.en} (${variant.colorName.ar})`,
        `- Size Fit: ${product.fit.en}`,
        `- Price: ${product.price} EGP`,
        "- Payment: Cash on Delivery",
      ].join("\n");
    }
    return [
      "السلام عليكم، أريد طلب المنتج التالي من متجر NOON:",
      `- الموديل: ${product.name.ar}`,
      `- اللون: ${variant.colorName.ar}`,
      `- المقاس: ${product.fit.ar}`,
      `- السعر: ${product.price} ج.م`,
      "- طريقة الدفع: الدفع عند الاستلام",
    ].join("\n");
  }

  function buildCheckoutWaMessage(customer) {
    let subtotal = 0;
    const itemLines = state.cart.map((item, idx) => {
      const product = getProduct(item.productId);
      const variant = getVariant(product, item.variantId);
      const lineTotal = product.price * item.qty;
      subtotal += lineTotal;

      if (state.lang === "en") {
        return `${idx + 1}. ${product.name.en} (${product.name.ar}) | Color: ${variant.colorName.en} | Qty: ${item.qty} | ${lineTotal} EGP`;
      }
      return `${idx + 1}. ${product.name.ar} | اللون: ${variant.colorName.ar} | المقاس: ${product.fit.ar} | الكمية: ${item.qty} | السعر: ${lineTotal} ج.م`;
    });

    const govObj = GOVERNORATES.find((g) => g.ar === customer.gov);
    const govDisplay = govObj
      ? state.lang === "en"
        ? `${govObj.en} (${govObj.ar})`
        : govObj.ar
      : customer.gov;

    if (state.lang === "en") {
      const lines = [
        "✨ *New Order - NOON Store* ✨",
        "",
        "*Items:*",
        ...itemLines,
        "",
        `*Products Subtotal:* ${subtotal} EGP`,
        "*Shipping:* Determined by governorate",
        "*Payment Method:* Cash on Delivery",
        "",
        "*Delivery Details:*",
        `- Name: ${customer.name}`,
        `- Phone: ${customer.phone}`,
        `- Governorate: ${govDisplay}`,
        `- Address: ${customer.address}`,
      ];
      if (customer.notes) {
        lines.push(`- Notes: ${customer.notes}`);
      }
      return lines.join("\n");
    }

    const lines = [
      "✨ *طلب جديد من متجر NOON* ✨",
      "",
      "*المنتجات:*",
      ...itemLines,
      "",
      `*إجمالي المنتجات:* ${subtotal} ج.م`,
      "*الشحن:* يُحدد حسب المحافظة",
      "*طريقة الدفع:* الدفع عند الاستلام",
      "",
      "*بيانات التوصيل:*",
      `- الاسم: ${customer.name}`,
      `- الموبايل: ${customer.phone}`,
      `- المحافظة: ${govDisplay}`,
      `- العنوان: ${customer.address}`,
    ];
    if (customer.notes) {
      lines.push(`- ملاحظات: ${customer.notes}`);
    }
    return lines.join("\n");
  }

  // Event Listeners
  els.langToggle.addEventListener("click", () => {
    state.lang = state.lang === "ar" ? "en" : "ar";
    localStorage.setItem(STORAGE_LANG_KEY, state.lang);
    applyLanguage();
  });

  els.filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.activeCategory = btn.dataset.category;
      els.filterBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderProducts();
    });
  });

  els.heroThumbs.forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.heroIdx || 0);
      updateHeroShowcase(idx);
    });
  });

  els.productsGrid.addEventListener("click", (e) => {
    const target = e.target.closest("[data-action]");
    if (!target) return;
    const action = target.dataset.action;
    const productId = target.dataset.productId;

    if (action === "select-variant") {
      state.selectedVariantByProduct[productId] = target.dataset.variantId;
      renderProducts();
    } else if (action === "add-to-cart") {
      addToCart(productId);
    } else if (action === "open-modal") {
      renderModal(productId);
    }
  });

  els.modalBody.addEventListener("click", (e) => {
    const target = e.target.closest("[data-action]");
    if (!target) return;
    const action = target.dataset.action;
    const productId = target.dataset.productId;

    if (action === "modal-select-variant") {
      state.selectedVariantByProduct[productId] = target.dataset.variantId;
      renderProducts();
      renderModal(productId);
    } else if (action === "modal-add-cart") {
      addToCart(productId);
      closeModal();
      openCart();
    }
  });

  els.cartTrigger.addEventListener("click", openCart);
  els.cartCloseBtn.addEventListener("click", closeCart);
  els.cartBackdrop.addEventListener("click", closeCart);
  els.cartBrowseBtn.addEventListener("click", () => {
    closeCart();
    document.getElementById("collection").scrollIntoView({ behavior: "smooth" });
  });

  els.cartItemsList.addEventListener("click", (e) => {
    const target = e.target.closest("[data-action]");
    if (!target) return;
    const { action, productId, variantId } = target.dataset;
    if (action === "qty-inc") updateCartQty(productId, variantId, 1);
    if (action === "qty-dec") updateCartQty(productId, variantId, -1);
    if (action === "remove-cart") removeCartItem(productId, variantId);
  });

  els.checkoutForm.addEventListener("submit", (e) => {
    e.preventDefault();
    els.checkoutError.hidden = true;

    const name = els.customerName.value.trim();
    const phone = els.customerPhone.value.trim().replace(/\s+/g, "");
    const gov = els.customerGov.value;
    const address = els.customerAddress.value.trim();
    const notes = els.customerNotes.value.trim();

    if (!name || !phone || !gov || !address) {
      els.checkoutError.textContent = t("validationMissing");
      els.checkoutError.hidden = false;
      return;
    }

    if (!/^01[0125][0-9]{8}$/.test(phone) && !/^\+?[0-9]{10,15}$/.test(phone)) {
      els.checkoutError.textContent = t("validationPhone");
      els.checkoutError.hidden = false;
      return;
    }

    const message = buildCheckoutWaMessage({ name, phone, gov, address, notes });
    state.lastOrderMessage = message;
    const waUrl = `https://wa.me/${STORE_CONFIG.whatsappInternational}?text=${encodeURIComponent(message)}`;

    els.waDirectLink.href = waUrl;
    els.orderSentBox.hidden = false;
    window.open(waUrl, "_blank", "noopener,noreferrer");
  });

  els.copyOrderBtn.addEventListener("click", async () => {
    if (!state.lastOrderMessage) return;
    try {
      await navigator.clipboard.writeText(state.lastOrderMessage);
      showToast(t("copiedToast"));
    } catch {
      showToast(t("copiedToast"));
    }
  });

  els.modalCloseBtn.addEventListener("click", closeModal);
  els.productModalBackdrop.addEventListener("click", (e) => {
    if (e.target === els.productModalBackdrop) {
      closeModal();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!els.productModalBackdrop.hidden) closeModal();
      if (els.cartDrawer.classList.contains("open")) closeCart();
    }
  });

  // Initial render
  applyLanguage();
})();
