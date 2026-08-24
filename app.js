history.scrollRestoration = "manual";

window.addEventListener("load", () => {
    window.scrollTo(0, 0);

    document.documentElement.classList.add("scroll-locked");
    document.body.classList.add("scroll-locked");
});
const musicIcon = document.querySelector("#musicIcon");
const musicBtn = document.querySelector(".musicbtn");
const music = document.querySelector("#bgMusic");
const musicControl = musicBtn.closest(".music");
music.volume = 0.8;

musicBtn.addEventListener("click", () => {
    if (music.paused) {
        music.play();
        musicIcon.src = "index.html-assets/music.png";

    } else {
        music.pause();
        musicIcon.src = "index.html-assets/muted.png";

    }
});

const card = document.querySelector('.hero');
const secretcard = document.querySelector('.secret');
const reveal  = document.querySelector('.reveal');
const footerFront = document.querySelector('.footer.front');


card.addEventListener("mousemove", (event) => {
    const rect = card.getBoundingClientRect();

    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    card.style.setProperty("--mouse-x", `${x}px`);
    card.style.setProperty("--mouse-y", `${y}px`);

    reveal.style.setProperty("--mouse-x", `${x}px`);
    reveal.style.setProperty("--mouse-y", `${y}px`);
    card.classList.add("mouse-active");

});

footerFront.addEventListener("pointermove", (event) => {
    const rect = footerFront.getBoundingClientRect();

    footerFront.style.setProperty("--mouse-x", `${event.clientX - rect.left}px`);
    footerFront.style.setProperty("--mouse-y", `${event.clientY - rect.top}px`);
    footerFront.classList.add("mouse-active");
});

footerFront.addEventListener("pointerleave", () => {
    footerFront.classList.remove("mouse-active");
});
const menus = document.querySelectorAll('.options');
const barbtn = document.querySelector('.barbtn');

for (const menu of menus) {
    menu.addEventListener("click", () => {
        if (menu.classList.contains("selected")) {
            menu.classList.remove("selected");
            menu.style.border = "none";
            barbtn.classList.add("invisible");
            return;
        }
        for (const otherMenu of menus) {
            otherMenu.classList.remove("selected");
            otherMenu.style.border = "1.5px solid transparent";
        }
        menu.classList.add("selected");
        menu.style.border = "1.5px solid white";
        menu.style.borderRadius = "2rem";
        barbtn.classList.remove("invisible");
    });
}


function goToBar() {
    window.location.href = "game.html";
}


card.addEventListener("click", (event) => {

    reveal.style.setProperty("--mouse-x", `${event.clientX}px`);
    reveal.style.setProperty("--mouse-y", `${event.clientY}px`);

    reveal.classList.add("active");

    reveal.addEventListener("transitionend", () => {

        reveal.classList.remove("active");
        reveal.style.visibility = "hidden";
        card.style.visibility = "hidden";
        card.style.pointerEvents = "none";
        secretcard.style.visibility = "visible";
        document.documentElement.classList.remove("scroll-locked");
        document.body.classList.remove("scroll-locked");

    }, { once: true });
});

function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}
const pageTwo = document.querySelector(".page-two");
const pageThree = document.querySelector(".page-three");
const pageFour = document.querySelector(".page-four");
const pageFive = document.querySelector(".page-five");
const quiz = document.querySelector(".quiz");
const footer = document.querySelector(".footer-stack");

function updatePageStack() {
    const viewport = window.innerHeight;
    const scrollPace = 1.25; // larger = slower transitions
    const position = window.scrollY / (viewport * scrollPace);
    const pageTwoIn = clamp(position, 0, 1);
    const pageTwoOut = clamp(position - 1, 0, 1);
    const pageFourIn = clamp(position - 2, 0, 1);
    const pageFourOut = clamp(position - 3, 0, 1);
    const quizIn = clamp(position-4,0,1);
    const footerHeight = footer.offsetHeight;
    const footerStart =
       (footer.offsetTop - viewport) / (viewport * scrollPace);
    const footerProgress = clamp(
       (position - footerStart) /
       (footerHeight / (viewport * scrollPace)),
       0,
       1
       );

    const quizOffset =
       (1 - quizIn) * viewport - footerProgress * footerHeight;

    quiz.style.transform = `translateY(${quizOffset}px)`;

    pageTwo.style.transform = pageTwoOut > 0
        ? `translateY(${-pageTwoOut * 100}%)`
        : `translateY(${(1 - pageTwoIn) * 100}%)`;

    pageFour.style.transform = pageFourOut > 0
        ? `translateY(${-pageFourOut * 100}%)`
        : `translateY(${(1 - pageFourIn) * 100}%)`;


    
    pageThree.style.visibility = position >= 1 ? "visible" : "hidden";
    pageFive.style.visibility = position >= 3 ? "visible" : "hidden";
    const footerIsVisible = footer.getBoundingClientRect().top < viewport;

    musicControl.classList.toggle("music-hidden", footerIsVisible);
}

window.addEventListener("scroll", updatePageStack, { passive: true });
window.addEventListener("resize", updatePageStack);
updatePageStack();









