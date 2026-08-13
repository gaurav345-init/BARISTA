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
});

