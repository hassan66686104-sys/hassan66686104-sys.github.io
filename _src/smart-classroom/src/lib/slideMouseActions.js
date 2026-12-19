import {handlePptxReveal} from './pptxReveal'
const handlers=new WeakMap()
export function registerSlideMouse(stage,api){
  if(!stage)return
  handlers.set(stage,api)
  return ()=>{if(handlers.get(stage)===api)handlers.delete(stage)}
}
export function slideMouseAction(stage,action,x,y){
  const api=stage&&handlers.get(stage)
  if(!api||stage.dataset.boardPointable!=='pptx'||!stage.isConnected||!api.present())return 'stale'
  if(action==='primary')return handlePptxReveal(api.host(),{clientX:x,clientY:y})?'revealed':'none'
  if(action==='next'||action==='previous'){
    const p=api.position(),delta=action==='next'?1:-1
    if(!p?.n||p.i+delta<0||p.i+delta>=p.n)return 'boundary'
    api.go(delta);return 'turned'
  }
  return 'none'
}
