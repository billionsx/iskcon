/* Derive the fixed, local land outline from Natural Earth v5.1.2 ne_50m_land.geojson.
   Usage: node prepare-world-map.cjs path/to/geojson > world-map.json
   Source: https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_50m_land.geojson
   Natural Earth geographic data are public domain; this script never uses a network. */
const fs=require("fs"),input=process.argv[2];
if(!input)throw Error("Natural Earth geojson required");
const geo=JSON.parse(fs.readFileSync(input,"utf8"));
function simplify(a,tol){
 const keep=new Uint8Array(a.length),stack=[[0,a.length-1]];keep[0]=keep[a.length-1]=1;
 while(stack.length){const [i,j]=stack.pop(),p=a[i],q=a[j],vx=q[0]-p[0],vy=q[1]-p[1],d=vx*vx+vy*vy;let max=tol*tol,k=-1;
  for(let k1=i+1;k1<j;k1++){const u=d?Math.max(0,Math.min(1,((a[k1][0]-p[0])*vx+(a[k1][1]-p[1])*vy)/d)):0,x=a[k1][0]-p[0]-u*vx,y=a[k1][1]-p[1]-u*vy,r=x*x+y*y;if(r>max){max=r;k=k1;}}
  if(k>=0){keep[k]=1;stack.push([i,k],[k,j]);}
 }
 return a.filter((_,i)=>keep[i]);
}
const paths=[];
for(const f of geo.features){
 const polys=f.geometry.type==="Polygon"?[f.geometry.coordinates]:f.geometry.type==="MultiPolygon"?f.geometry.coordinates:[];
 for(const poly of polys){const ring=poly[0],a=ring.map(([lon,lat])=>[(lon+180)*1000/360,(90-lat)*1000/360]);
  const p=simplify(a,.22).map(([x,y])=>[Math.round(x*10)/10,Math.round(y*10)/10]);
  if(p.length>=4)paths.push("M"+p.slice(0,-1).map(q=>q.join(" ")).join("L")+"Z");
 }
}
const map={w:1000,h:500,box:[-180,-90,180,90],k:1,land:paths.join(" "),rivers:"",from:"Natural Earth 1:50m land (v5.1.2, public domain)",source:"https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_50m_land.geojson",simplification:"Ramer–Douglas–Peucker 0.22 map units; rounded to 0.1; outer rings only (same land treatment as person_map.py)."};
process.stdout.write(JSON.stringify(map)+"\n");
