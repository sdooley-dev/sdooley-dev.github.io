(function(P){
  'use strict';
  P.navigation.init();
  if(location.hostname==='sdooley-dev.github.io'){
    const script=document.createElement('script');script.async=true;script.src='https://scripts.simpleanalyticscdn.com/latest.js';document.head.appendChild(script);
  }
})(window.Portfolio);
