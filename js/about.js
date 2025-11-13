const cards = document.querySelectorAll('.card');
const width = 600;
const height = 400;
let angle = 0;


const points = [
  { x: width/2, y: 0 },
  { x: width, y: height },
  { x: 0, y: height }
];

function animateCards() {
  cards.forEach((card,index) => {
    const t = (angle + index*0.33)%1; 
    const p1 = points[Math.floor(t*3)%3];
    const p2 = points[(Math.floor(t*3)+1)%3];
    const localT = (t*3)%1;

    const x = p1.x + (p2.x - p1.x)*localT - card.offsetWidth/2;
    const y = p1.y + (p2.y - p1.y)*localT - card.offsetHeight/2;

    card.style.transform = `translate(${x}px, ${y}px)`;
  });

  angle += 0.0015; 
  requestAnimationFrame(animateCards);
}

animateCards();
