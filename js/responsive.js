/* OUTEXT · Device and viewport recovery layer.
 * Does not alter financial state or infer device identity from user-agent strings.
 */
(function installOutextResponsive(){
  'use strict';
  const root=document.documentElement;
  const coarse=window.matchMedia&&window.matchMedia('(pointer: coarse)');
  const noHover=window.matchMedia&&window.matchMedia('(hover: none)');
  let frame=0;
  function evaluate(){
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>{
      const sw=Number(window.screen&&window.screen.width)||window.innerWidth;
      const sh=Number(window.screen&&window.screen.height)||window.innerHeight;
      const physicalShort=Math.min(sw,sh);
      const viewportWidth=Math.max(document.documentElement.clientWidth||0,window.innerWidth||0);
      const touch=!!(coarse&&coarse.matches)&&!!(noHover&&noHover.matches);
      // Some mobile browsers keep a desktop-width layout viewport after "Desktop site".
      // Recover the phone composition only when the actual screen and touch capabilities agree.
      const desktopRequestedPhone=touch&&physicalShort<=600&&viewportWidth>760;
      root.classList.toggle('outext-touch-desktop',desktopRequestedPhone);
      root.dataset.outextLayout=desktopRequestedPhone?'phone-recovered':(
        touch&&physicalShort<=900?'touch':'viewport'
      );
    });
  }
  evaluate();
  window.addEventListener('resize',evaluate,{passive:true});
  window.addEventListener('orientationchange',evaluate,{passive:true});
  if(window.visualViewport)window.visualViewport.addEventListener('resize',evaluate,{passive:true});
  if(coarse)coarse.addEventListener?.('change',evaluate);
  if(noHover)noHover.addEventListener?.('change',evaluate);
})();
