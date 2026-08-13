history.scrollRestoration = "manual";

window.addEventListener("load", () => {
    window.scrollTo(0, 0);

    document.documentElement.classList.add("scroll-locked");
    document.body.classList.add("scroll-locked");
});

const card = document.querySelector('.hero');
const secretcard = document.querySelector('.secret');
const reveal  = document.querySelector('.reveal');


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

card.addEventListener("click", (event) => {
    reveal.style.setProperty("--mouse-x", `${event.clientX}px`);
    reveal.style.setProperty("--mouse-y", `${event.clientY}px`);

    reveal.classList.add("active");

    reveal.addEventListener("transitionend", () => {
    document.documentElement.classList.remove("scroll-locked");
    document.body.classList.remove("scroll-locked");
}, { once: true });

});

const section = document.querySelector(".process");
const bean = document.querySelector(".green-bean");

function getProcessProgress() {
    const rect = section.getBoundingClientRect();

    const scrollDistance =
        section.offsetHeight - window.innerHeight;

    const rawProgress =
        -rect.top / scrollDistance;

    return Math.max(0, Math.min(1, rawProgress));
}

function updateBean() {

    const progress = getProcessProgress();
    console.log(progress);

    const amplitude = 180;
    const cycles = 1.5;

    const x =
        Math.sin(progress * Math.PI * 2 * cycles)
        * amplitude;
    
    const y =
    progress *
    (
        window.innerHeight*1.9
    );



    const rotation =
        progress * 360;

    bean.style.transform =
        `translate(
            calc(-50% + ${x}px),
            ${y}px
        )
        rotate(${rotation}deg)`;
}

window.addEventListener("scroll", updateBean);
window.addEventListener("resize", updateBean);

updateBean();




