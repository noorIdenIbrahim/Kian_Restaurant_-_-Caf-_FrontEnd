/* =========================================================
   cart.js  ==>  سلة الطلب (مشترك بين المنيو وصفحة الحجز)

   الفكرة:
   - في المنيو: زر "أضف للطلب" بيضيف الصنف للسلة وبيضل بنفس الصفحة،
     وبيطلع شريط تحت فيه عدد الاصناف والمجموع وزر "إتمام الطلب".
   - في صفحة الحجز: بيظهر الطلب، وبتقدر تزيد او تنقص الكمية او تحذف صنف.
   - السلة محفوظة في localStorage عشان تضل موجودة لما ننتقل بين الصفحات.
   ========================================================= */

// اسم السلة المحفوظة في المتصفح
const CART_KEY = "kianCartEGP";

/* ---------- دوال السلة ---------- */

// قراءة السلة من المتصفح (مصفوفة من {name, price, qty, img})
function getCart() {
    try {
        return JSON.parse(localStorage.getItem(CART_KEY)) || [];
    } catch (e) {
        return [];
    }
}

function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    updateNavCart();
}


/* ---------- ايقونة السلة في الـ navbar (بكل الصفحات) ---------- */
function updateNavCart() {
    const link = document.getElementById("navCart");
    const countEl = document.getElementById("navCartCount");
    if (!link || !countEl) return;

    const count = cartCount(getCart());
    const oldCount = parseInt(countEl.textContent, 10) || 0;

    countEl.textContent = count > 99 ? "99+" : count;

    // فاضية = شكل باهت، فيها اصناف = ذهبي مع رقم احمر
    link.classList.toggle("nav-cart--full", count > 0);
    link.setAttribute("aria-label", count > 0
        ? "سلة الطلب: " + count + " أصناف"
        : "سلة الطلب فاضية");

    // نطّة صغيرة لما يزيد العدد
    if (count > oldCount && link.dataset.ready) {
        link.classList.remove("nav-cart--pop");
        void link.offsetWidth;
        link.classList.add("nav-cart--pop");
    }
    link.dataset.ready = "1";
}

// لو تغيرت السلة من تبويب ثاني، نحدث الايقونة هون كمان
window.addEventListener("storage", function (e) {
    if (e.key === CART_KEY) updateNavCart();
});

function addToCart(item) {
    const cart = getCart();
    const found = cart.find(function (x) { return x.name === item.name; });
    if (found) {
        found.qty += 1;
    } else {
        cart.push({ name: item.name, price: item.price, img: item.img, qty: 1 });
    }
    saveCart(cart);
}

// تغيير الكمية (+1 او -1)، ولو وصلت صفر بينحذف الصنف
function changeQty(name, step) {
    let cart = getCart();
    const found = cart.find(function (x) { return x.name === name; });
    if (!found) return;
    found.qty += step;
    if (found.qty <= 0) {
        cart = cart.filter(function (x) { return x.name !== name; });
    }
    saveCart(cart);
}

function removeFromCart(name) {
    saveCart(getCart().filter(function (x) { return x.name !== name; }));
}

function cartCount(cart) {
    return cart.reduce(function (sum, x) { return sum + x.qty; }, 0);
}

function cartTotal(cart) {
    return cart.reduce(function (sum, x) { return sum + x.qty * x.price; }, 0);
}


/* =========================================================
   1) صفحة المنيو
   ========================================================= */
function initMenuPage() {
    const buttons = document.querySelectorAll(".dish__btn");
    const bar = document.getElementById("cartBar");
    if (!buttons.length || !bar) return;

    const countEl = document.getElementById("cartCount");
    const totalEl = document.getElementById("cartTotal");

    // تحديث الشريط السفلي وشكل الازرار حسب السلة
    function refresh() {
        const cart = getCart();
        const count = cartCount(cart);

        countEl.textContent = count;
        totalEl.textContent = cartTotal(cart) + " ج.م";
        bar.classList.toggle("cart-bar--show", count > 0);

        buttons.forEach(function (btn) {
            const name = btn.closest(".dish").querySelector(".dish__name").textContent.trim();
            const item = cart.find(function (x) { return x.name === name; });
            if (item) {
                btn.textContent = "✓ بالطلب (" + item.qty + ")";
                btn.classList.add("dish__btn--added");
            } else {
                btn.textContent = "أضف للطلب";
                btn.classList.remove("dish__btn--added");
            }
        });
    }

    buttons.forEach(function (btn) {
        btn.addEventListener("click", function () {
            const card = btn.closest(".dish");
            addToCart({
                name: card.querySelector(".dish__name").textContent.trim(),
                price: parseFloat(card.querySelector(".dish__price").textContent),
                // مسار صورة الطبق عشان تظهر جنب الصنف بصفحة الحجز
                img: card.querySelector(".dish__img img").getAttribute("src")
            });
            refresh();

            // حركة صغيرة للشريط عشان المستخدم ينتبه انه انضاف
            bar.classList.remove("cart-bar--bump");
            void bar.offsetWidth;
            bar.classList.add("cart-bar--bump");
        });
    });

    refresh();
}


/* =========================================================
   2) صفحة الحجز
   ========================================================= */
function initReservationPage() {
    const form = document.getElementById("reservationForm");
    const list = document.getElementById("orderList");
    if (!form || !list) return;

    const emptyBox = document.getElementById("orderEmpty");
    const orderBox = document.getElementById("orderBox");
    const totalEl = document.getElementById("orderTotal");
    const orderInput = document.getElementById("orderInput");
    const success = document.getElementById("bookingSuccess");

    // ما بنسمح يختار تاريخ قبل اليوم
    const today = new Date();
    document.getElementById("date").min = today.getFullYear() + "-" +
        String(today.getMonth() + 1).padStart(2, "0") + "-" +
        String(today.getDate()).padStart(2, "0");

    // رسم قائمة الطلب
    function render() {
        const cart = getCart();
        list.innerHTML = "";

        emptyBox.hidden = cart.length > 0;
        orderBox.hidden = cart.length === 0;

        cart.forEach(function (item) {
            const li = document.createElement("li");
            li.className = "order-item";
            li.innerHTML =
                '<img class="order-item__img" alt="">' +
                '<div class="order-item__info">' +
                '   <h3 class="order-item__name"></h3>' +
                '   <span class="order-item__price"></span>' +
                '</div>' +
                '<div class="qty" role="group">' +
                '   <button type="button" class="qty__btn" data-step="1" aria-label="زيادة">+</button>' +
                '   <span class="qty__num"></span>' +
                '   <button type="button" class="qty__btn" data-step="-1" aria-label="نقصان">−</button>' +
                '</div>' +
                '<strong class="order-item__total"></strong>' +
                '<button type="button" class="order-item__remove" aria-label="حذف">×</button>';

            // textContent بدل innerHTML للبيانات عشان الامان
            // صورة الطبق، ولو مش موجودة نحط شعار المطعم
            li.querySelector(".order-item__img").src = (item.img || "Image/Logo.jpg").replace("../", "");
            li.querySelector(".order-item__name").textContent = item.name;
            li.querySelector(".order-item__price").textContent = item.price + " ج.م للواحد";
            li.querySelector(".qty__num").textContent = item.qty;
            li.querySelector(".order-item__total").textContent = item.qty * item.price + " ج.م";
            li.querySelector(".qty").setAttribute("aria-label", "كمية " + item.name);

            li.querySelectorAll(".qty__btn").forEach(function (b) {
                b.addEventListener("click", function () {
                    changeQty(item.name, parseInt(b.dataset.step, 10));
                    render();
                });
            });
            li.querySelector(".order-item__remove").addEventListener("click", function () {
                removeFromCart(item.name);
                render();
            });

            list.appendChild(li);
        });

        totalEl.textContent = cartTotal(cart) + " ج.م";

        // نحط الطلب كنص بحقل مخفي عشان يتبعت مع الفورم
        orderInput.value = cart.map(function (x) {
            return x.name + " × " + x.qty;
        }).join("، ");
    }

    // لما يضغط تأكيد الحجز (المتصفح بيتأكد من الحقول المطلوبة قبل)
    form.addEventListener("submit", function (e) {
        e.preventDefault();

        const cart = getCart();
        const name = document.getElementById("name").value.trim();
        let msg = "شكراً " + name + "، استلمنا طلب الحجز ورح نتواصل معك على " +
            document.getElementById("phone").value + " لتأكيده.";
        if (cart.length) {
            msg += " طلبك (" + cartCount(cart) + " أصناف بمجموع " + cartTotal(cart) + " ج.م) رح يكون جاهز على موعدك.";
        }

        success.querySelector("p").textContent = msg;
        success.hidden = false;
        success.scrollIntoView({ behavior: "smooth", block: "center" });

        form.reset();
        saveCart([]);
        render();
    });

    render();
}


updateNavCart();
initMenuPage();
initReservationPage();
