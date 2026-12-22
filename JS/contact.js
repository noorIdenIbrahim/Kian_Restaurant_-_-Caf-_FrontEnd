/*
   contact.js  ==>  نموذج "أرسل لنا رسالة"
   المتصفح بيتأكد من الحقول المطلوبة، وبعدها بنطلع رسالة شكر
   وبنفضي النموذج (ما في سيرفر حقيقي يستقبل الرسالة).
 */


(function () {
    const form = document.getElementById("contactForm");
    const success = document.getElementById("contactSuccess");
    if (!form || !success) return;

    form.addEventListener("submit", function (e) {
        e.preventDefault();

        const name = document.getElementById("c-name").value.trim();
        const email = document.getElementById("c-email").value.trim();

        success.querySelector("p").textContent =
            "شكراً " + name + "، وصلتنا رسالتك ورح نرد عليك على " 
            + email + "    خلال 24 ساعة. ";
        success.hidden = false;

        form.reset();
        success.scrollIntoView({ behavior: "smooth", block: "center" });
    });
})();
