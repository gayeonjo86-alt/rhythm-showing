// App screens: hovering a phone "plays" its screen. One shared WebGL canvas moves into the hovered display.
// Orb screens get a living fluid orb (swirling wisps, breathing scale, chromatic rim pulse); every screen gets
// a soft liquid ripple from the cursor and a breathing glow on its lit UI.
(function () {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  if (!matchMedia("(hover: hover)").matches) return;
  const ORBS = { splash: [.5, .515, .4], home: [.5, .353, .196] };
  const cv = document.createElement("canvas");
  cv.className = "screen-play";
  const gl = cv.getContext("webgl", { premultipliedAlpha: false, alpha: true });
  if (!gl) return;
  const vs = `attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}`;
  const fs = `precision highp float;varying vec2 v;uniform sampler2D T;uniform float t,h,asp;uniform vec3 orb;uniform vec2 m;
  float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*ns(p);p*=2.03;a*=.5;}return s;}
  vec2 toUV(vec2 p){return vec2(p.x,p.y/asp);}
  void main(){
    vec2 p=vec2(v.x,v.y*asp);
    vec2 suv=v; float k=0.; vec3 add=vec3(0.);
    // cursor ripple
    vec2 mp=vec2(m.x,m.y*asp); float md=length(p-mp);
    suv+=toUV(normalize(p-mp+1e-5)*sin(md*70.-t*7.)*.0011*h*exp(-md*9.));
    if(orb.z>0.){
      vec2 c=vec2(orb.x,orb.y*asp); float r=orb.z; vec2 d=p-c; float dist=length(d)/r;
      float w=smoothstep(1.02,.9,dist)*h;
      float br=1.+.035*sin(t*1.9)*h;
      vec2 q=d/br;
      float ang=w*(1.-dist*dist)*(1.1+.5*sin(t*.7));
      float ca=cos(ang*sin(t*.45)*1.6),sa=sin(ang*sin(t*.45)*1.6); q=mat2(ca,-sa,sa,ca)*q;
      q+=w*.05*r*(vec2(fbm(q*5./r+vec2(t*.35,0.)),fbm(q*5./r+vec2(3.,-t*.3)))-.5)*2.;
      suv=mix(suv,toUV(c+q),smoothstep(1.02,.96,dist));
      k=smoothstep(.55,1.,dist)*w*.012;
      float wisp=pow(fbm(q*7./r+vec2(t*.5,-t*.2)+fbm(q*3./r-t*.15)*2.),3.);
      add+=vec3(.62,.58,1.)*wisp*w*(1.-dist)*.9;
      float rim=exp(-abs(dist-1.)*22.)*h*(.55+.45*sin(t*2.4));
      add+=vec3(rim*.9,rim*.75,rim*1.15)*.5;
      // chromatic halo ring that breathes outward like the reference
      float ph=fract(t*.35); float rr=1.+ph*.35; float fade=(1.-ph)*h;
      add+=vec3(exp(-abs(dist-rr-.02)*40.),exp(-abs(dist-rr)*40.),exp(-abs(dist-rr+.02)*40.))*fade*.35;
    }
    vec2 dir=normalize(suv-.5+1e-5);
    vec3 col=vec3(texture2D(T,suv+toUV(dir*k)).r,texture2D(T,suv).g,texture2D(T,suv-toUV(dir*k)).b);
    float L=dot(col,vec3(.3,.59,.11));
    col+=col*smoothstep(.45,.95,L)*(.18+.12*sin(t*2.2))*h;
    // slow light sweep
    float sw=exp(-pow((v.y-fract(t*.18)*1.6+.3)*7.,2.))*.06*h;
    col+=vec3(.75,.7,1.)*sw;
    gl_FragColor=vec4(col+add,h);
  }`;
  const sh = (ty, s) => { const o = gl.createShader(ty); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
  const al = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(al); gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(pr, n);
  const uT = U("t"), uH = U("h"), uA = U("asp"), uO = U("orb"), uM = U("m");
  const texCache = new Map();
  const texFor = (img) => {
    if (texCache.has(img.currentSrc)) return texCache.get(img.currentSrc);
    const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    texCache.set(img.currentSrc, tx); return tx;
  };
  let cur = null, target = 0, hv = 0, raf = 0, t0 = performance.now(), mx = .5, my = .5, orb = [0, 0, 0];
  const frame = (now) => {
    raf = 0;
    hv += (target - hv) * .09;
    if (!cur || (target === 0 && hv < .01)) { hv = 0; cv.remove(); cur = null; return; }
    const r = cur.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h);
    gl.uniform1f(uT, (now - t0) / 1000); gl.uniform1f(uH, hv); gl.uniform1f(uA, r.height / r.width);
    gl.uniform3f(uO, orb[0], orb[1], orb[2]); gl.uniform2f(uM, mx, my);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    raf = requestAnimationFrame(frame);
  };
  const start = () => { if (!raf) raf = requestAnimationFrame(frame); };
  document.querySelectorAll(".app-screens .phone-trigger, .phone-grid .phone-trigger").forEach((btn) => {
    const disp = btn.querySelector(".phone-display"); const img = disp?.querySelector("img");
    if (!img) return;
    const cls = btn.closest(".phone").classList;
    if (["control", "light", "sound", "temperature", "sound-all", "sound-nature"].some((n) => cls.contains(n))) return;
    const key = [...cls].find((c) => ORBS[c]);
    btn.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse" || reduce.matches || !img.complete || !img.naturalWidth) return;
      if (cur !== disp) { hv = 0; }
      cur = disp; orb = key ? ORBS[key] : [0, 0, 0];
      gl.bindTexture(gl.TEXTURE_2D, texFor(img));
      disp.append(cv); target = 1; t0 = performance.now() - 2000; start();
    });
    btn.addEventListener("pointermove", (e) => { const r = disp.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width; my = (e.clientY - r.top) / r.height; });
    btn.addEventListener("pointerleave", () => { if (cur === disp) { target = 0; start(); } });
  });
})();
