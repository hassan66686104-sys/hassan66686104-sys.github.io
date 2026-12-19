// Only proportions are shared. Actual CSS coordinates remain on the display.
export const LASER_GRID=10000
const unit = v => Number.isInteger(v)&&v>=0&&v<=LASER_GRID
const round = v => Math.round(Math.min(1,Math.max(0,v))*LASER_GRID)
export function clipLaserRect(...rects){
  const left=Math.max(...rects.map(r=>r.left)),top=Math.max(...rects.map(r=>r.top))
  const right=Math.min(...rects.map(r=>r.right)),bottom=Math.min(...rects.map(r=>r.bottom))
  return right-left>=8&&bottom-top>=8?{left,top,right,bottom}:null
}
export function describeLaserLayout(parts){
  const valid=parts.filter(p=>p.rect&&['board','pptx'].includes(p.kind))
  if(!valid.length)return null
  const left=Math.min(...valid.map(p=>p.rect.left)),top=Math.min(...valid.map(p=>p.rect.top))
  const right=Math.max(...valid.map(p=>p.rect.right)),bottom=Math.max(...valid.map(p=>p.rect.bottom))
  const width=right-left,height=bottom-top, aspect=Math.round(width/height*1000)/1000
  if(!Number.isFinite(aspect)||aspect<.22||aspect>5)return null
  return {left,top,width,height,parts:valid,spec:{aspect,parts:valid.map(p=>({kind:p.kind,x0:round((p.rect.left-left)/width),y0:round((p.rect.top-top)/height),x1:round((p.rect.right-left)/width),y1:round((p.rect.bottom-top)/height)}))}}
}
export function isLaserSpec(spec){
  return Boolean(spec&&Number.isFinite(spec.aspect)&&spec.aspect>=.22&&spec.aspect<=5&&Array.isArray(spec.parts)&&spec.parts.length>=1&&spec.parts.length<=2&&spec.parts.every(p=>p&&['board','pptx'].includes(p.kind)&&[p.x0,p.y0,p.x1,p.y1].every(unit)&&p.x0<p.x1&&p.y0<p.y1))
}
export function laserHit(spec,x,y){
  if(!unit(x)||!unit(y)||!spec)return -1
  return spec.parts.findIndex(p=>x>=p.x0&&x<=p.x1&&y>=p.y0&&y<=p.y1)
}
export function mappedLaserPoint(layout,x,y){
  const part=laserHit(layout?.spec,x,y)
  if(part<0)return null
  return {x:layout.left+layout.width*x/LASER_GRID,y:layout.top+layout.height*y/LASER_GRID,part}
}
