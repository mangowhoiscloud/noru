// Open tools/brand-preview.html with Vite. Save __NORU_BRAND__ PNGs to public/icons
// (noru-social.png belongs in public/). Original: public/brand/noru-mascot.png.
const mascot=new Image();mascot.src='/brand/noru-mascot.png';await mascot.decode();
const assets:Record<string,string>={};
for(const [name,size] of [['icon-192',192],['icon-512',512],['maskable-512',512],['apple-touch-icon',180],['favicon-32',32]] as const){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
 canvas.getContext('2d')!.drawImage(mascot,0,0,size,size);
 assets[`${name}.png`]=canvas.toDataURL('image/png');
 if(name==='icon-512')document.body.append(canvas);
}
const font=new FontFace('NoruBrand','url(/fonts/GowunDodum-Regular.woff2)');
document.fonts.add(await font.load());
const social=document.createElement('canvas');social.width=1200;social.height=630;
const ctx=social.getContext('2d')!;
ctx.fillStyle='#fffef7';ctx.fillRect(0,0,1200,630);
ctx.save();ctx.beginPath();ctx.roundRect(654,56,518,518,72);ctx.clip();ctx.drawImage(mascot,654,56,518,518);ctx.restore();
ctx.fillStyle='#375e46';ctx.font='112px NoruBrand';ctx.fillText('노루',92,250);
ctx.font='38px NoruBrand';ctx.fillText('함께 떠나는 숲길',96,328);
ctx.fillStyle='#70816a';ctx.font='25px NoruBrand';ctx.fillText('길 위의 만남을 우리 마당으로',98,412);
assets['noru-social.png']=social.toDataURL('image/png');document.body.append(social);
(window as Window&{__NORU_BRAND__?:Record<string,string>}).__NORU_BRAND__=assets;
export {};
