const revealElements = document.querySelectorAll(".reveal");

function handleScrollAnimation() {
  const triggerBottom = window.innerHeight * 0.85;

  revealElements.forEach((el) => {
    const rect = el.getBoundingClientRect().top;
    if (rect < triggerBottom) {
      el.classList.add("show");
    }
  });
}

window.addEventListener("scroll", handleScrollAnimation);
handleScrollAnimation();

const navLinks = document.querySelectorAll("nav a");
navLinks.forEach((link) => {
  if (link.href === window.location.href) {
    link.classList.add("active");
  }
});


document.querySelectorAll(".card, .project-card").forEach((card) => {
  card.addEventListener("mousemove", (e) => {
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    card.style.background = `radial-gradient(circle at ${x}px ${y}px, rgba(255,80,255,0.15), rgba(20,20,25,0.9))`;
  });
  card.addEventListener("mouseleave", () => {
    card.style.background = "rgba(20,20,25,0.85)";
  });
});

window.addEventListener("load", () => {
  const header = document.querySelector("header");
  header.style.opacity = "0";
  header.style.transform = "translateY(-20px)";
  setTimeout(() => {
    header.style.transition = "all 0.6s ease";
    header.style.opacity = "1";
    header.style.transform = "translateY(0)";
  }, 150);
});
