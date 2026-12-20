(function(P){
  'use strict';
  const words=['artificial intelligence','chatbot automation','data engineering','data modeling','enterprise systems','knowledge engineering','palantir foundry','prompt engineering'];
  function start(){
    const el=document.getElementById('typing-changing-word');
    if(!el||el.dataset.running||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    el.dataset.running='yes';
    let word=0, n=words[0].length, deleting=true;
    const tick=()=>{
      const text=words[word];
      n+=deleting?-1:1;
      el.textContent=text.slice(0,n);
      if(deleting&&n===0){word=(word+1)%words.length;deleting=false;setTimeout(tick,150);}
      else if(!deleting&&n===text.length){deleting=true;setTimeout(tick,1200);}
      else setTimeout(tick,deleting?60:100);
    };
    setTimeout(tick,1200);
  }
  P.typing={start,words};
})(window.Portfolio);
