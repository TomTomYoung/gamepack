"use strict";

// Indices and pips are paths so the same shapes fit the exposed strip on
// every platform, including browsers that substitute emoji for suit symbols.
const freecellDeck=(()=>{
  // Each suit is centered at (0,0) in a 20 × 20 box. Order follows cards.js.
  const shapes=[
    'M0-10C-3-6-9.5-3-9.5 2A5 5 0 0 0-1 5Q-1.3 8-4 10H4Q1.3 8 1 5A5 5 0 0 0 9.5 2C9.5-3 3-6 0-10Z',
    'M0 9.5C-2.4 6-10 1-10-4A5.3 5.3 0 0 1 0-6.5A5.3 5.3 0 0 1 10-4C10 1 2.4 6 0 9.5Z',
    'M0-10 8.3 0 0 10-8.3 0Z',
    'M-2.8-1A5 5 0 1 1 2.8-1A4.9 4.9 0 1 1 1 5Q1.5 8 4 10H-4Q-1.5 8-1 5A4.9 4.9 0 1 1-2.8-1Z'
  ];
  // Bold condensed lettering, 22 units tall. The ten has a wider advance.
  const letters={
    A:'M0 22 6.5 0H12L18.5 22H13.6L12.4 17H6L4.7 22ZM7 13H11.4L9.2 4.9Z',
    2:'M.6 6.8Q1 0 8 0C15.8 0 18 7.7 12.1 13L6.8 18H16V22H.5V18L9 9.9C12.4 6.7 10.8 4 8 4Q5 4 5 7.2Z',
    3:'M.6 6Q1 0 8 0C16 0 17.4 8.1 12.3 10.3C18.5 12.6 16.5 22.3 8 22.3Q.6 22.3 0 15.5L4.5 15Q5 18.5 8.1 18.5C13 18.5 12.9 12.5 7.4 12.5H5.6V9H7.4C12.2 9 11.9 3.7 8 3.7Q5.5 3.7 5 6.6Z',
    4:'M0 13.5 9.4 0H14V13H17V17H14V22H9.6V17H0ZM4.6 13H9.6V5.6Z',
    5:'M1.8 0H15V4H5.6L5 8.3C10.7 5.4 16.5 8.9 16.5 14.5C16.5 24.2 1.7 25.1 0 16.1L4.5 15.4C5.4 20 12 19.3 12 14.8C12 11.1 7.7 9.2 4.6 12.6L.6 12Z',
    6:'M16 5 12 6.2Q11 3.7 8.6 3.7Q5 3.7 4.6 10C8.7 5 16.7 8.2 16.7 14.6C16.7 24.8 0 26.1 0 11.5Q0 0 8.8 0Q14.5 0 16 5ZM5 14.7C5 19.9 12.1 19.9 12.1 14.7C12.1 9.7 5 9.7 5 14.7Z',
    7:'M0 0H16V3.6Q8.7 13.5 8.6 22H3.4Q3.9 13.8 10.8 4H0Z',
    8:'M3.6 10.3C-2 7 .9 0 8.2 0S18.4 7 12.8 10.3C19.4 13.5 16.8 22.2 8.2 22.2S-3 13.5 3.6 10.3ZM5.2 6.3C5.2 10.1 11.2 10.1 11.2 6.3S5.2 2.5 5.2 6.3ZM4.6 15.5C4.6 19.8 11.8 19.8 11.8 15.5S4.6 11.2 4.6 15.5Z',
    10:'M0 4 5 0H8V22H3.7V5.7L0 8ZM11 11Q11 0 18.7 0T26.4 11 18.7 22 11 11ZM15.5 11Q15.5 18.2 18.7 18.2T21.9 11 18.7 3.8 15.5 11Z',
    J:'M9.5 0H14.3V15Q14.3 22.2 7 22.2Q0 22.2 0 14.6H4.4Q4.4 18.2 7 18.2T9.5 15Z',
    Q:'M14.5 20.6Q12.5 22 9 22Q0 22 0 11T9 0 18.2 11Q18.2 15.4 16.8 17.8L19.4 20.3 17.1 23ZM11 17.5 8.2 15 10.5 12.4 13.2 14.7Q13.7 13.4 13.7 11Q13.7 3.9 9 3.9T4.6 11 9 18Q10 18 11 17.5Z',
    K:'M0 0H4.7V9.4L12.2 0H17.9L10 9.4 18.5 22H12.8L6.9 13 4.7 15.6V22H0Z'
  };
  function mark(s,x,y,size,flip=false){
    return `<path transform="translate(${x} ${y}) scale(${(flip?-size:size)/20})" d="${shapes[s]}"/>`;
  }
  function index(s,r){
    const advance=r==='10'?41:r==='J'?29:33;
    const turn=r==='9'?' transform="translate(16.7 22) rotate(180)"':'';
    return `<path fill-rule="evenodd"${turn} d="${letters[r==='9'?6:r]}"/>`+mark(s,advance,11,21);
  }
  // Coordinates are in a 100 × 137 card. Lower pips face the opposite end.
  function pips(s,n){
    const size=n<=3?23:n<=5?22:n<=8?20:17;
    const pip=(x,y)=>mark(s,x,y,size,y>68.5);
    const row=y=>pip(28,y)+pip(72,y);
    if(n<=3)return pip(50,42)+pip(50,95)+(n===3?pip(50,68.5):'');
    if(n<=5)return row(42)+row(95)+(n===5?pip(50,68.5):'');
    if(n<=8)return row(41)+row(68.5)+row(96)+(n>=7?pip(50,54.75):'')+(n===8?pip(50,82.25):'');
    return row(40)+row(59)+row(78)+row(97)+(n===9?pip(50,68.5):pip(50,49.5)+pip(50,87.5));
  }
  function ace(s){
    const star='M0-5 1.5-1.5 5 0 1.5 1.5 0 5-1.5 1.5-5 0-1.5-1.5Z';
    return `<g fill="#d49322"><path transform="translate(17 39)" d="${star}"/><path transform="translate(83 98)" d="${star}"/></g>
      <g stroke="#c78720" stroke-width=".5" stroke-linejoin="round" fill="none">${mark(s,50,68.5,65)}</g>${mark(s,50,68.5,56)}`;
  }
  // The atlas contains four suits across and J, Q, K down. The three
  // rows have different baselines. Crop in SVG to keep adjacent art out.
  function portrait(s,n){
    const [y,size]=[[0,350],[350,350],[705,366]][n-11];
    const x=180+360*s-size/2;
    return `<svg x="10" y="28.5" width="80" height="80" viewBox="${x} ${y} ${size} ${size}" overflow="hidden">
      <image href="assets/freecell/court.webp" width="1448" height="1086"/></svg>`;
  }
  const cache=[];
  function face(c){
    if(cache[c])return cache[c];
    const s=suit(c),n=rank(c)+1,corner=index(s,ranks[n-1]);
    const art=n===1?ace(s):n<=10?pips(s,n):portrait(s,n);
    return cache[c]=svg(`<g fill="currentColor">
      <g class="fc-index" transform="translate(6 5)">${corner}</g>
      <g class="fc-picture">${art}</g>
      <g class="fc-reverse" transform="translate(94 132) rotate(180) scale(.88)">${corner}</g>
    </g>`,'0 0 100 137','fc-face');
  }
  const homes=shapes.map((d)=>svg(`<path fill="currentColor" d="${d}"/>`,'-11 -11 22 22','fc-home'));
  return {face,homes};
})();
