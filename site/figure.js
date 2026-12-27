// A small, orthographic software renderer for the two-weight XRF figure.
(() => {
  'use strict';
  // Three print colours per material, from occluded to sunlit.
  const palettes=[
    ['#ab594b','#efac80','#ffe2b7'], ['#17213b','#273456','#536886'],
    ['#102664','#2149c1','#638eff'], ['#132952','#1e3672','#4062a3'],
    ['#13213b','#243856','#506688'], ['#9eacc2','#edeae0','#fffcf3'],
    ['#a93420','#e9582a','#ffac57'], ['#142037','#273959','#526987'],
    ['#455776','#879db8','#cdd9e6'], ['#512f32','#774333','#ac6852'],
    ['#8d443b','#c97a5b','#eba57c'], ['#203750','#4f748d','#a6c6d3'],
    ['#1744a1','#3077e3','#93caff'], ['#89a3c8','#d9e6f4','#fffdf6'],
    ['#243654','#475e85','#819abe'], ['#13213b','#1a2f60','#374e88']
  ];
  function rgb(value){
    if(typeof value!=='string')return value;
    const hex=value.replace(/^#/,'');
    const full=hex.length===3?hex.replace(/./g,d=>d+d):hex;
    return full.match(/../g).map(v=>parseInt(v,16));
  }
  let lastKey,tones;
  function palette(overrides){
    const key=JSON.stringify(overrides);
    if(tones&&lastKey===key)return tones;
    const rgba=new Uint8ClampedArray(16*256*4);
    palettes.forEach((r,m)=>{
      let a=overrides?.[m]??r;
      if(typeof a==='string'||typeof a[0]==='number'){
        const b=rgb(a);
        a=[b.map((v,k)=>v*.52+[9,14,30][k]),b,b.map(v=>v*.70+76)];
      }
      const [dark,base,light]=(a.base?[a.shadow,a.base,a.light]:a).map(rgb);
      for(let i=0;i<256;i++){
        const j=(m*256+i)*4,t=i/255;
        for(let k=0;k<3;k++)rgba[j+k]=t<.55?dark[k]+(base[k]-dark[k])*t/.55:base[k]+(light[k]-base[k])*(t-.55)/.45;
        rgba[j+3]=255;
      }
    });
    lastKey=key;return tones=new Uint32Array(rgba.buffer);
  }
  const bytes=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
  function decode(source){
    const r=bytes(source.points),ints=new DataView(r.buffer),n=r.length/12;
    const data=new Float32Array(9*n),p=new Float32Array(4*n);
    for(let i=0,j=0;i<r.length;i+=12,j+=9){
      for(let k=0;k<3;k++){
        data[j+k]=ints.getInt16(i+2*k,true)/16000;
        data[j+3+k]=ints.getInt8(i+6+k)/126;
      }
      data[j+6]=12*r[i+9];data[j+7]=12*r[i+10];data[j+8]=r[i+11]/255;
    }
    const f=new DataView(bytes(source.faces).buffer),faces=new Uint32Array(f.byteLength/2);
    for(let i=0;i<faces.length;i++)faces[i]=4*f.getUint16(i*2,true);
    return {source,materials:source.materials,data,p,faces,mat:source.materials?bytes(source.materials):new Uint8Array(faces.length/3).fill(2)};
  }
  // The lookup combines ambient fill, an upper left key and a narrow cool rim.
  function light(x,y,z){
    const key=-.61*x+.67*y+.424*z,edge=1-Math.min(1,Math.abs(z));
    const band=Math.max(0,Math.min(1,(key+.12)*1.9));
    return 66+39*y+84*Math.max(0,key)+42*band*band*(3-2*band)+edge*edge*(45*Math.max(0,x)-26);
  }
  const canvas=document.createElement('canvas'),pen=canvas.getContext('2d');
  let mesh,frame,colors,zbuf,shades,W=0,H=0;
  const paper=new Int8Array(16384);
  for(let j=0,r=7139;j<paper.length;j++){
    r=(Math.imul(1664525,r)+1013904223)>>>0;
    paper[j]=((r>>>24)+(r&255)-255)*.046;
  }
  // Camera coordinates and scale are in physical pixels. The caller may
  // translate or clip the destination context to position multiple figures.
  // Each palette override is a hex colour, RGB triplet, or a three-colour ramp.
  function paint(ctx,bones,cam,opts={}){
    const source=window.XRF_INK;
    if(!source)return;
    if(mesh?.source!==source||mesh.materials!==source.materials)mesh=decode(source);
    const {data,p,faces,mat}=mesh,{width,height,cx,cy,c,s,h,v,scale}=cam;
    const table=palette(opts.palettes),aa=opts.aa==null?(scale<315?2:1):opts.aa===2?2:1;
    let left=width,top=height,right=0,bottom=0;
    for(let i=0,j=0;i<data.length;i+=9,j+=4){
      const x=data[i],y=data[i+1],z=data[i+2],nx=data[i+3],ny=data[i+4],nz=data[i+5];
      const a=data[i+6],b=data[i+7],w=data[i+8],l=1-w;
      const a0=w*bones[a]+l*bones[b],a1=w*bones[a+1]+l*bones[b+1],a2=w*bones[a+2]+l*bones[b+2];
      const a4=w*bones[a+4]+l*bones[b+4],a5=w*bones[a+5]+l*bones[b+5],a6=w*bones[a+6]+l*bones[b+6];
      const a8=w*bones[a+8]+l*bones[b+8],a9=w*bones[a+9]+l*bones[b+9],a10=w*bones[a+10]+l*bones[b+10];
      const X=a0*x+a1*y+a2*z+w*bones[a+3]+l*bones[b+3];
      const Y=a4*x+a5*y+a6*z+w*bones[a+7]+l*bones[b+7];
      const Z=a8*x+a9*y+a10*z+w*bones[a+11]+l*bones[b+11];
      const dz=c*Z-s*X,px=cx+scale*(c*X+s*Z),py=cy+scale*(v*dz-h*Y);
      p[j]=px*aa;p[j+1]=py*aa;p[j+2]=h*dz+v*Y;
      left=Math.min(left,px);right=Math.max(right,px);top=Math.min(top,py);bottom=Math.max(bottom,py);
      const U=a0*nx+a1*ny+a2*nz,V=a4*nx+a5*ny+a6*nz,T=a8*nx+a9*ny+a10*nz;
      const inv=1/Math.sqrt(U*U+V*V+T*T||1),f=c*T-s*U;
      p[j+3]=light((c*U+s*T)*inv,(h*V-v*f)*inv,(h*f+v*V)*inv);
    }
    left=Math.max(0,Math.floor(left)-1);top=Math.max(0,Math.floor(top)-1);
    const dw=Math.ceil(Math.min(width,right+1)-left),dh=Math.ceil(Math.min(height,bottom+1)-top);
    if(dw<=0||dh<=0)return;
    const sw=dw*aa,sh=dh*aa,ox=left*aa,oy=top*aa;
    if(sw>W||sh>H){
      W=canvas.width=Math.ceil(Math.max(W,sw)/128)*128;
      H=canvas.height=Math.ceil(Math.max(H,sh)/128)*128;
      frame=pen.createImageData(W,H);colors=new Uint32Array(frame.data.buffer);
      zbuf=new Float32Array(W*H);shades=new Uint16Array(W*H);
    }
    zbuf.fill(-Infinity,0,Math.min(sh+1,H)*W);
    for(let i=0,k=0;i<faces.length;i+=3,k++){
      const a=faces[i],b=faces[i+1],d=faces[i+2];
      const ax=p[a],ay=p[a+1],az=p[a+2],bx=p[b],by=p[b+1],dx=p[d],dy=p[d+1];
      const ux=bx-ax,uy=by-ay,uz=p[b+2]-az,vx=dx-ax,vy=dy-ay,vz=p[d+2]-az;
      const area=vx*uy-vy*ux;
      if(area<=.0001)continue;
      const x0=Math.max(ox,Math.ceil(Math.min(ax,bx,dx)-.5)),x1=Math.min(ox+sw-1,Math.floor(Math.max(ax,bx,dx)-.5));
      const y0=Math.max(oy,Math.ceil(Math.min(ay,by,dy)-.5)),y1=Math.min(oy+sh-1,Math.floor(Math.max(ay,by,dy)-.5));
      const m=(mat[k]??2)&15,inv=1/area,lu=(p[b+3]-p[a+3])*inv,lv=(p[d+3]-p[a+3])*inv;
      const au=uz*inv,av=vz*inv;
      for(let y=y0;y<=y1;y++){
        let u=(y+.5-ay)*vx-(x0+.5-ax)*vy,q=(x0+.5-ax)*uy-(y+.5-ay)*ux;
        let j=(y-oy)*W+x0-ox;
        for(let x=x0;x<=x1;x++,j++,u-=vy,q+=uy){
          if(u<0||q<0||u+q>area)continue;
          const depth=az+u*au+q*av;
          if(depth<=zbuf[j])continue;
          zbuf[j]=depth;shades[j]=m*256+(Math.max(0,Math.min(255,p[a+3]+u*lu+q*lv))|0);
        }
      }
    }
    // Short depth taps darken contours and contact shadows where limbs overlap.
    const radius=Math.max(2,Math.round(scale*aa*.011)),diag=radius*(W+1),grain=opts.grain??1;
    for(let y=0;y<sh;y++){
      let j=y*W;
      for(let x=0;x<sw;x++,j++){
        const depth=zbuf[j];
        if(depth===-Infinity){colors[j]=0;continue}
        const key=shades[j],row=key&0xff00;
        let tone=(key&255)+grain*paper[(((oy+y)&127)<<7)+((ox+x)&127)];
        if(zbuf[j-1]<depth-.035||zbuf[j+1]<depth-.035||zbuf[j-W]<depth-.035||zbuf[j+W]<depth-.035)tone-=30;
        if(x>=radius&&zbuf[j-diag]>depth+.025)tone-=13;
        if(x>=2*radius&&zbuf[j-2*diag]>depth+.052)tone-=8;
        if(zbuf[j-radius*W]>depth+.028)tone-=6;
        colors[j]=table[row+(Math.max(0,Math.min(255,tone))|0)];
      }
    }
    // A scaled drawImage can sample just outside the source crop. Remove the
    // previous silhouette from unused rows and columns before compositing.
    pen.clearRect(0,0,W,H);
    pen.putImageData(frame,0,0,0,0,sw,sh);
    ctx.drawImage(canvas,0,0,sw,sh,left,top,dw,dh);
  }
  window.XRF_FIGURE={paint,palettes};
})();
