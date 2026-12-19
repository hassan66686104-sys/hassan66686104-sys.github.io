const routes=new Set(['home','class-list','class','teams','grades','board','paused'])
const classRoutes=new Set(['class','teams','grades','board'])
export const followClassId=id=>typeof id==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
const pageFor={classes:'home','classes-list':'class-list',class:'class',teams:'teams',grades:'grades',board:'board'}
export function followSnapshot(nav,blocked=false){
  if(blocked||!nav||nav.blocked)return {page:'paused'}
  const page=Object.hasOwn(pageFor,nav.tab)?pageFor[nav.tab]:'paused'
  if(!classRoutes.has(page))return {page}
  if(page==='board'&&!nav.classId)return {page}
  return followClassId(nav.classId)?{page,classId:nav.classId.toLowerCase()}:{page:'paused'}
}
export function acceptedFollowSnapshot(value){
  if(!value||!routes.has(value.page)||!Object.keys(value).every(k=>k==='page'||k==='classId'))return null
  const {page,classId}=value
  if(!classRoutes.has(page))return classId===undefined?{page}:null
  if(page==='board'&&classId===undefined)return {page}
  return followClassId(classId)?{page,classId:classId.toLowerCase()}:null
}
